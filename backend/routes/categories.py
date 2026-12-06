"""
Categories, Suppliers, Customers, Notifications, Reports routes
"""
from flask import Blueprint, request, jsonify, make_response
from flask_jwt_extended import jwt_required
from models.models import db, Category, Supplier, Customer, Notification

categories_bp = Blueprint("categories", __name__)

@categories_bp.route("/categories", methods=["GET"])
@jwt_required()
def list_categories():
    cats = Category.query.order_by(Category.name).all()
    return jsonify({"categories": [c.to_dict() for c in cats]})

@categories_bp.route("/categories", methods=["POST"])
@jwt_required()
def create_category():
    data = request.get_json() or {}
    if not data.get("name"):
        return jsonify({"error": "name is required"}), 400
    c = Category(name=data["name"], description=data.get("description"), color=data.get("color","#3b82d4"))
    db.session.add(c); db.session.commit()
    return jsonify({"category": c.to_dict()}), 201

@categories_bp.route("/categories/<int:cid>", methods=["PUT"])
@jwt_required()
def update_category(cid):
    c = Category.query.get_or_404(cid)
    data = request.get_json() or {}
    if "name"        in data: c.name        = data["name"]
    if "description" in data: c.description = data["description"]
    if "color"       in data: c.color       = data["color"]
    db.session.commit()
    return jsonify({"category": c.to_dict()})

@categories_bp.route("/categories/<int:cid>", methods=["DELETE"])
@jwt_required()
def delete_category(cid):
    c = Category.query.get_or_404(cid)
    db.session.delete(c); db.session.commit()
    return jsonify({"message": "Category deleted"})
