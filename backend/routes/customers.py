"""
Customers routes
"""
from flask import Blueprint, request, jsonify
from flask_jwt_extended import jwt_required
from models.models import db, Customer

customers_bp = Blueprint("customers", __name__)

@customers_bp.route("/customers", methods=["GET"])
@jwt_required()
def list_customers():
    page     = request.args.get("page", 1, type=int)
    per_page = request.args.get("limit", 20, type=int)
    search   = request.args.get("search", "").strip()
    q = Customer.query
    if search:
        q = q.filter(db.or_(Customer.name.ilike(f"%{search}%"), Customer.email.ilike(f"%{search}%")))
    paged = q.order_by(Customer.name).paginate(page=page, per_page=per_page, error_out=False)
    return jsonify({"customers": [c.to_dict() for c in paged.items], "total": paged.total})

@customers_bp.route("/customers/<int:cid>", methods=["GET"])
@jwt_required()
def get_customer(cid):
    c = Customer.query.get_or_404(cid)
    return jsonify({"customer": c.to_dict()})

@customers_bp.route("/customers", methods=["POST"])
@jwt_required()
def create_customer():
    data = request.get_json() or {}
    if not data.get("name"):
        return jsonify({"error": "name is required"}), 400
    c = Customer(**{k: data.get(k) for k in ["name","email","phone","address","country"] if data.get(k) is not None})
    db.session.add(c); db.session.commit()
    return jsonify({"customer": c.to_dict()}), 201

@customers_bp.route("/customers/<int:cid>", methods=["PUT"])
@jwt_required()
def update_customer(cid):
    c    = Customer.query.get_or_404(cid)
    data = request.get_json() or {}
    for f in ["name","email","phone","address","country"]:
        if f in data: setattr(c, f, data[f])
    db.session.commit()
    return jsonify({"customer": c.to_dict()})
