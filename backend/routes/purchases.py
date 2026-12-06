"""
Purchase routes – create PO, receive, list
"""
import uuid
from datetime import datetime
from flask import Blueprint, request, jsonify
from flask_jwt_extended import jwt_required, get_jwt_identity
from models.models import db, Purchase, PurchaseItem, Product, InventoryTransaction

purchases_bp = Blueprint("purchases", __name__)


def _po_number():
    return f"PO-{datetime.utcnow().strftime('%Y%m')}-{uuid.uuid4().hex[:6].upper()}"


@purchases_bp.route("/purchases", methods=["GET"])
@jwt_required()
def list_purchases():
    page     = request.args.get("page",  1,  type=int)
    per_page = request.args.get("limit", 20, type=int)
    status   = request.args.get("status", "")

    q = Purchase.query
    if status:
        q = q.filter_by(status=status)
    q = q.order_by(Purchase.created_at.desc())

    paged = q.paginate(page=page, per_page=per_page, error_out=False)
    return jsonify({
        "purchases": [p.to_dict() for p in paged.items],
        "total": paged.total, "pages": paged.pages,
    })


@purchases_bp.route("/purchases/<int:pid>", methods=["GET"])
@jwt_required()
def get_purchase(pid):
    p = Purchase.query.get_or_404(pid)
    return jsonify({"purchase": p.to_dict()})


@purchases_bp.route("/purchases", methods=["POST"])
@jwt_required()
def create_purchase():
    uid  = get_jwt_identity()
    data = request.get_json() or {}
    items = data.get("items", [])
    if not data.get("supplier_id"):
        return jsonify({"error": "supplier_id is required"}), 400
    if not items:
        return jsonify({"error": "At least one item required"}), 400

    total = sum(float(it["unit_cost"]) * int(it["quantity"]) for it in items)
    po = Purchase(
        po_number   = _po_number(),
        supplier_id = data["supplier_id"],
        status      = "pending",
        total_amount = total,
        notes       = data.get("notes"),
        ordered_by  = uid,
    )
    db.session.add(po)
    db.session.flush()

    for it in items:
        product = Product.query.get(it["product_id"])
        if not product:
            return jsonify({"error": f"Product {it['product_id']} not found"}), 404
        db.session.add(PurchaseItem(
            purchase_id = po.id,
            product_id  = it["product_id"],
            quantity    = int(it["quantity"]),
            unit_cost   = float(it["unit_cost"]),
        ))
    db.session.commit()
    return jsonify({"purchase": po.to_dict(), "message": "Purchase order created"}), 201


@purchases_bp.route("/purchases/<int:pid>/receive", methods=["POST"])
@jwt_required()
def receive_purchase(pid):
    uid = get_jwt_identity()
    po  = Purchase.query.get_or_404(pid)
    if po.status != "pending":
        return jsonify({"error": "Purchase order is not pending"}), 400

    po.status      = "received"
    po.received_at = datetime.utcnow()

    for item in po.items:
        item.product.quantity += item.quantity
        db.session.add(InventoryTransaction(
            product_id   = item.product_id,
            type         = "stock_in",
            quantity     = item.quantity,
            reference    = po.po_number,
            notes        = f"Received via PO {po.po_number}",
            performed_by = uid,
        ))
    db.session.commit()
    return jsonify({"message": "Purchase received and stock updated", "purchase": po.to_dict()})


@purchases_bp.route("/purchases/<int:pid>/cancel", methods=["POST"])
@jwt_required()
def cancel_purchase(pid):
    po = Purchase.query.get_or_404(pid)
    if po.status != "pending":
        return jsonify({"error": "Only pending orders can be cancelled"}), 400
    po.status = "cancelled"
    db.session.commit()
    return jsonify({"message": "Purchase order cancelled"})
