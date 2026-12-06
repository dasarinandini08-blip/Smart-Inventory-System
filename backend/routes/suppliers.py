"""
Suppliers routes
"""
from flask import Blueprint, request, jsonify
from flask_jwt_extended import jwt_required
from models.models import db, Supplier

suppliers_bp = Blueprint("suppliers", __name__)

@suppliers_bp.route("/suppliers", methods=["GET"])
@jwt_required()
def list_suppliers():
    page     = request.args.get("page", 1, type=int)
    per_page = request.args.get("limit", 20, type=int)
    search   = request.args.get("search", "").strip()
    q = Supplier.query
    if search:
        q = q.filter(Supplier.name.ilike(f"%{search}%"))
    paged = q.order_by(Supplier.name).paginate(page=page, per_page=per_page, error_out=False)
    return jsonify({"suppliers": [s.to_dict() for s in paged.items], "total": paged.total})

@suppliers_bp.route("/suppliers/<int:sid>", methods=["GET"])
@jwt_required()
def get_supplier(sid):
    s = Supplier.query.get_or_404(sid)
    return jsonify({"supplier": s.to_dict()})

@suppliers_bp.route("/suppliers", methods=["POST"])
@jwt_required()
def create_supplier():
    data = request.get_json() or {}
    if not data.get("name"):
        return jsonify({"error": "name is required"}), 400
    s = Supplier(**{k: data.get(k) for k in ["name","contact","email","phone","address","country","rating"] if data.get(k) is not None})
    db.session.add(s); db.session.commit()
    return jsonify({"supplier": s.to_dict()}), 201

@suppliers_bp.route("/suppliers/<int:sid>", methods=["PUT"])
@jwt_required()
def update_supplier(sid):
    s    = Supplier.query.get_or_404(sid)
    data = request.get_json() or {}
    for f in ["name","contact","email","phone","address","country","rating","is_active"]:
        if f in data: setattr(s, f, data[f])
    db.session.commit()
    return jsonify({"supplier": s.to_dict()})

@suppliers_bp.route("/suppliers/<int:sid>", methods=["DELETE"])
@jwt_required()
def delete_supplier(sid):
    s = Supplier.query.get_or_404(sid)
    s.is_active = False; db.session.commit()
    return jsonify({"message": "Supplier deactivated"})
