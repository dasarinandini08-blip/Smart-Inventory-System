"""
Product routes – CRUD + search + filter
"""
import uuid
from flask import Blueprint, request, jsonify
from flask_jwt_extended import jwt_required, get_jwt_identity
from models.models import db, Product, Category, Supplier

products_bp = Blueprint("products", __name__)


def _generate_sku():
    return f"SKU-{uuid.uuid4().hex[:8].upper()}"


@products_bp.route("/products", methods=["GET"])
@jwt_required()
def list_products():
    page     = request.args.get("page",  1,    type=int)
    per_page = request.args.get("limit", 20,   type=int)
    search   = request.args.get("search", "").strip()
    cat_id   = request.args.get("category_id", type=int)
    status   = request.args.get("status", "")
    sort_by  = request.args.get("sort", "created_at")
    order    = request.args.get("order", "desc")

    q = Product.query.filter_by(is_active=True)
    if search:
        q = q.filter(
            db.or_(
                Product.name.ilike(f"%{search}%"),
                Product.sku.ilike(f"%{search}%"),
                Product.barcode.ilike(f"%{search}%"),
            )
        )
    if cat_id:
        q = q.filter_by(category_id=cat_id)
    if status == "low_stock":
        q = q.filter(Product.quantity > 0, Product.quantity <= Product.reorder_level)
    elif status == "out_of_stock":
        q = q.filter(Product.quantity == 0)
    elif status == "in_stock":
        q = q.filter(Product.quantity > Product.reorder_level)

    col = getattr(Product, sort_by, Product.created_at)
    q   = q.order_by(col.desc() if order == "desc" else col.asc())

    paged = q.paginate(page=page, per_page=per_page, error_out=False)
    return jsonify({
        "products": [p.to_dict() for p in paged.items],
        "total": paged.total, "pages": paged.pages, "page": page,
    })


@products_bp.route("/products/<int:pid>", methods=["GET"])
@jwt_required()
def get_product(pid):
    p = Product.query.get_or_404(pid)
    return jsonify({"product": p.to_dict()})


@products_bp.route("/products", methods=["POST"])
@jwt_required()
def create_product():
    data = request.get_json() or {}
    if not data.get("name") or not data.get("category_id"):
        return jsonify({"error": "name and category_id are required"}), 400
    if not Category.query.get(data["category_id"]):
        return jsonify({"error": "Category not found"}), 404

    p = Product(
        sku           = data.get("sku") or _generate_sku(),
        barcode       = data.get("barcode"),
        name          = data["name"].strip(),
        description   = data.get("description"),
        category_id   = data["category_id"],
        supplier_id   = data.get("supplier_id"),
        unit_price    = data.get("unit_price", 0),
        cost_price    = data.get("cost_price", 0),
        quantity      = data.get("quantity", 0),
        reorder_level = data.get("reorder_level", 10),
        reorder_qty   = data.get("reorder_qty", 50),
        unit          = data.get("unit", "unit"),
        location      = data.get("location"),
        image_url     = data.get("image_url"),
    )
    db.session.add(p)
    db.session.commit()
    return jsonify({"product": p.to_dict(), "message": "Product created"}), 201


@products_bp.route("/products/<int:pid>", methods=["PUT"])
@jwt_required()
def update_product(pid):
    p    = Product.query.get_or_404(pid)
    data = request.get_json() or {}
    fields = [
        "name", "description", "category_id", "supplier_id", "unit_price",
        "cost_price", "reorder_level", "reorder_qty", "unit", "location",
        "image_url", "barcode", "sku",
    ]
    for f in fields:
        if f in data:
            setattr(p, f, data[f])
    db.session.commit()
    return jsonify({"product": p.to_dict(), "message": "Product updated"})


@products_bp.route("/products/<int:pid>", methods=["DELETE"])
@jwt_required()
def delete_product(pid):
    p = Product.query.get_or_404(pid)
    p.is_active = False  # soft delete
    db.session.commit()
    return jsonify({"message": "Product deleted"})


@products_bp.route("/products/stats/summary", methods=["GET"])
@jwt_required()
def product_summary():
    total     = Product.query.filter_by(is_active=True).count()
    low       = Product.query.filter(Product.is_active == True, Product.quantity > 0, Product.quantity <= Product.reorder_level).count()
    out       = Product.query.filter_by(is_active=True, quantity=0).count()
    inv_value = db.session.query(
        db.func.sum(Product.cost_price * Product.quantity)
    ).filter_by(is_active=True).scalar() or 0
    return jsonify({
        "total_products": total, "low_stock": low,
        "out_of_stock": out, "inventory_value": float(inv_value),
    })
