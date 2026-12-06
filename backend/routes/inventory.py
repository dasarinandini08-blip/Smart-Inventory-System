"""
Inventory transaction routes – stock in/out/adjust
"""
from flask import Blueprint, request, jsonify
from flask_jwt_extended import jwt_required, get_jwt_identity
from models.models import db, InventoryTransaction, Product

inventory_bp = Blueprint("inventory", __name__)


@inventory_bp.route("/inventory/transactions", methods=["GET"])
@jwt_required()
def list_transactions():
    page       = request.args.get("page",  1,  type=int)
    per_page   = request.args.get("limit", 20, type=int)
    product_id = request.args.get("product_id", type=int)
    txn_type   = request.args.get("type", "")

    q = InventoryTransaction.query
    if product_id:
        q = q.filter_by(product_id=product_id)
    if txn_type:
        q = q.filter_by(type=txn_type)
    q = q.order_by(InventoryTransaction.created_at.desc())

    paged = q.paginate(page=page, per_page=per_page, error_out=False)
    return jsonify({
        "transactions": [t.to_dict() for t in paged.items],
        "total": paged.total, "pages": paged.pages,
    })


@inventory_bp.route("/inventory/stock-in", methods=["POST"])
@jwt_required()
def stock_in():
    uid  = get_jwt_identity()
    data = request.get_json() or {}
    product = Product.query.get_or_404(data.get("product_id"))
    qty = int(data.get("quantity", 0))
    if qty <= 0:
        return jsonify({"error": "Quantity must be positive"}), 400

    product.quantity += qty
    txn = InventoryTransaction(
        product_id=product.id, type="stock_in", quantity=qty,
        reference=data.get("reference"), notes=data.get("notes"),
        performed_by=uid,
    )
    db.session.add(txn)
    db.session.commit()
    return jsonify({"message": "Stock added", "new_quantity": product.quantity, "transaction": txn.to_dict()}), 201


@inventory_bp.route("/inventory/stock-out", methods=["POST"])
@jwt_required()
def stock_out():
    uid  = get_jwt_identity()
    data = request.get_json() or {}
    product = Product.query.get_or_404(data.get("product_id"))
    qty = int(data.get("quantity", 0))
    if qty <= 0:
        return jsonify({"error": "Quantity must be positive"}), 400
    if product.quantity < qty:
        return jsonify({"error": "Insufficient stock"}), 400

    product.quantity -= qty
    txn = InventoryTransaction(
        product_id=product.id, type="stock_out", quantity=qty,
        reference=data.get("reference"), notes=data.get("notes"),
        performed_by=uid,
    )
    db.session.add(txn)
    db.session.commit()
    return jsonify({"message": "Stock removed", "new_quantity": product.quantity, "transaction": txn.to_dict()}), 201


@inventory_bp.route("/inventory/adjust", methods=["POST"])
@jwt_required()
def adjust():
    uid  = get_jwt_identity()
    data = request.get_json() or {}
    product  = Product.query.get_or_404(data.get("product_id"))
    new_qty  = int(data.get("quantity", 0))
    diff     = new_qty - product.quantity
    product.quantity = new_qty
    txn = InventoryTransaction(
        product_id=product.id, type="adjustment", quantity=abs(diff),
        reference=data.get("reference"),
        notes=f"Adjusted from {product.quantity - diff} to {new_qty}. {data.get('notes', '')}",
        performed_by=uid,
    )
    db.session.add(txn)
    db.session.commit()
    return jsonify({"message": "Stock adjusted", "new_quantity": product.quantity})
