"""
Sales routes – record, list, detail, cancel
"""
import uuid
from datetime import datetime
from flask import Blueprint, request, jsonify
from flask_jwt_extended import jwt_required, get_jwt_identity
from models.models import db, Sale, SaleItem, Product, Customer, Notification

sales_bp = Blueprint("sales", __name__)


def _invoice():
    return f"INV-{datetime.utcnow().strftime('%Y%m')}-{uuid.uuid4().hex[:6].upper()}"


@sales_bp.route("/sales", methods=["GET"])
@jwt_required()
def list_sales():
    page     = request.args.get("page",  1,  type=int)
    per_page = request.args.get("limit", 20, type=int)
    search   = request.args.get("search", "").strip()
    status   = request.args.get("status", "")

    q = Sale.query
    if search:
        q = q.filter(Sale.invoice_number.ilike(f"%{search}%"))
    if status:
        q = q.filter_by(status=status)
    q = q.order_by(Sale.created_at.desc())

    paged = q.paginate(page=page, per_page=per_page, error_out=False)
    return jsonify({
        "sales": [s.to_dict() for s in paged.items],
        "total": paged.total, "pages": paged.pages, "page": page,
    })


@sales_bp.route("/sales/<int:sid>", methods=["GET"])
@jwt_required()
def get_sale(sid):
    s = Sale.query.get_or_404(sid)
    return jsonify({"sale": s.to_dict()})


@sales_bp.route("/sales", methods=["POST"])
@jwt_required()
def create_sale():
    uid  = get_jwt_identity()
    data = request.get_json() or {}
    items = data.get("items", [])
    if not items:
        return jsonify({"error": "At least one item is required"}), 400

    subtotal = 0.0
    sale_items = []
    for it in items:
        product = Product.query.get(it.get("product_id"))
        if not product or not product.is_active:
            return jsonify({"error": f"Product {it.get('product_id')} not found"}), 404
        qty  = int(it.get("quantity", 1))
        disc = float(it.get("discount", 0))
        if product.quantity < qty:
            return jsonify({"error": f"Insufficient stock for {product.name}"}), 400
        price = float(it.get("unit_price", product.unit_price))
        subtotal += qty * price - disc
        sale_items.append((product, qty, price, disc))

    tax      = float(data.get("tax", 0))
    discount = float(data.get("discount", 0))
    total    = subtotal + tax - discount

    sale = Sale(
        invoice_number = _invoice(),
        customer_id    = data.get("customer_id"),
        status         = "completed",
        subtotal       = subtotal,
        tax            = tax,
        discount       = discount,
        total_amount   = total,
        payment_method = data.get("payment_method", "cash"),
        notes          = data.get("notes"),
        sold_by        = uid,
    )
    db.session.add(sale)
    db.session.flush()

    for product, qty, price, disc in sale_items:
        db.session.add(SaleItem(
            sale_id=sale.id, product_id=product.id,
            quantity=qty, unit_price=price, discount=disc,
        ))
        product.quantity -= qty
        # Trigger low-stock notification
        if product.quantity <= product.reorder_level:
            notif_type = "out_of_stock" if product.quantity == 0 else "low_stock"
            db.session.add(Notification(
                type=notif_type,
                title=f"{'Out of Stock' if notif_type == 'out_of_stock' else 'Low Stock'}: {product.name}",
                message=f"{product.name} has {product.quantity} units remaining (reorder level: {product.reorder_level}).",
            ))

    # Update customer total spent
    if sale.customer_id:
        cust = Customer.query.get(sale.customer_id)
        if cust:
            cust.total_spent = float(cust.total_spent) + total

    db.session.commit()
    return jsonify({"sale": sale.to_dict(), "message": "Sale recorded"}), 201


@sales_bp.route("/sales/<int:sid>/cancel", methods=["POST"])
@jwt_required()
def cancel_sale(sid):
    sale = Sale.query.get_or_404(sid)
    if sale.status != "completed":
        return jsonify({"error": "Only completed sales can be cancelled"}), 400
    sale.status = "cancelled"
    # Restore stock
    for item in sale.items:
        item.product.quantity += item.quantity
    db.session.commit()
    return jsonify({"message": "Sale cancelled and stock restored"})


@sales_bp.route("/sales/analytics/monthly", methods=["GET"])
@jwt_required()
def monthly_sales():
    year = request.args.get("year", datetime.utcnow().year, type=int)
    rows = db.session.query(
        db.func.month(Sale.created_at).label("month"),
        db.func.sum(Sale.total_amount).label("revenue"),
        db.func.count(Sale.id).label("count"),
    ).filter(
        db.func.year(Sale.created_at) == year,
        Sale.status == "completed",
    ).group_by("month").order_by("month").all()

    months = ["Jan","Feb","Mar","Apr","May","Jun","Jul","Aug","Sep","Oct","Nov","Dec"]
    data   = {m: {"revenue": 0, "count": 0} for m in months}
    for r in rows:
        data[months[r.month - 1]] = {"revenue": float(r.revenue or 0), "count": r.count}
    return jsonify({"year": year, "monthly": data})
