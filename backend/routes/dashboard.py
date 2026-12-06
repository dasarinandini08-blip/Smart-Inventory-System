"""
Dashboard summary route
"""
from flask import Blueprint, jsonify
from flask_jwt_extended import jwt_required
from models.models import db, Product, Sale, Purchase, Notification, Customer
from datetime import datetime, timedelta

dashboard_bp = Blueprint("dashboard", __name__)


@dashboard_bp.route("/dashboard", methods=["GET"])
@jwt_required()
def dashboard():
    now   = datetime.utcnow()
    month_start = now.replace(day=1, hour=0, minute=0, second=0)

    # ── Product stats ────────────────────────────────────
    total_products = Product.query.filter_by(is_active=True).count()
    low_stock      = Product.query.filter(
        Product.is_active == True,
        Product.quantity > 0,
        Product.quantity <= Product.reorder_level,
    ).count()
    out_of_stock   = Product.query.filter_by(is_active=True, quantity=0).count()
    inv_value      = db.session.query(
        db.func.sum(Product.cost_price * Product.quantity)
    ).filter_by(is_active=True).scalar() or 0

    # ── Sales stats ──────────────────────────────────────
    month_sales = db.session.query(
        db.func.sum(Sale.total_amount),
        db.func.count(Sale.id),
    ).filter(
        Sale.status == "completed",
        Sale.created_at >= month_start,
    ).first()

    total_sales_revenue = float(month_sales[0] or 0)
    total_sales_count   = int(month_sales[1] or 0)

    # ── Top-selling products (last 30 days) ──────────────
    from models.models import SaleItem
    top = db.session.query(
        Product.name,
        db.func.sum(SaleItem.quantity).label("units_sold"),
        db.func.sum(SaleItem.quantity * SaleItem.unit_price).label("revenue"),
    ).join(SaleItem, SaleItem.product_id == Product.id)\
     .join(Sale, Sale.id == SaleItem.sale_id)\
     .filter(Sale.created_at >= now - timedelta(days=30), Sale.status == "completed")\
     .group_by(Product.id)\
     .order_by(db.text("units_sold DESC"))\
     .limit(5).all()

    top_products = [
        {"name": r.name, "units_sold": int(r.units_sold or 0), "revenue": float(r.revenue or 0)}
        for r in top
    ]

    # ── Recent notifications ──────────────────────────────
    notifs = Notification.query.order_by(Notification.created_at.desc()).limit(10).all()

    return jsonify({
        "total_products":        total_products,
        "low_stock_count":       low_stock,
        "out_of_stock_count":    out_of_stock,
        "inventory_value":       float(inv_value),
        "monthly_revenue":       total_sales_revenue,
        "monthly_sales_count":   total_sales_count,
        "total_customers":       Customer.query.count(),
        "top_products":          top_products,
        "recent_notifications":  [n.to_dict() for n in notifs],
    })
