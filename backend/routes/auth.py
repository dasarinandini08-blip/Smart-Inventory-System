"""
Auth routes – register, login, refresh, profile
"""
from datetime import datetime
from flask import Blueprint, request, jsonify
from flask_jwt_extended import (
    create_access_token, create_refresh_token,
    jwt_required, get_jwt_identity,
)
from models.models import db, User
from utils.helpers import validate_email, validate_password

auth_bp = Blueprint("auth", __name__)


@auth_bp.route("/auth/register", methods=["POST"])
def register():
    data = request.get_json() or {}
    name     = (data.get("name") or "").strip()
    email    = (data.get("email") or "").strip().lower()
    password = data.get("password", "")
    role     = data.get("role", "staff")

    if not name or not email or not password:
        return jsonify({"error": "name, email and password are required"}), 400
    if not validate_email(email):
        return jsonify({"error": "Invalid email address"}), 400
    ok, msg = validate_password(password)
    if not ok:
        return jsonify({"error": msg}), 400
    if role not in ("admin", "manager", "staff"):
        role = "staff"
    if User.query.filter_by(email=email).first():
        return jsonify({"error": "Email already registered"}), 409

    user = User(name=name, email=email, role=role)
    user.set_password(password)
    db.session.add(user)
    db.session.commit()

    access  = create_access_token(identity=user.id)
    refresh = create_refresh_token(identity=user.id)
    return jsonify({
        "message": "Registration successful",
        "access_token": access, "refresh_token": refresh,
        "user": user.to_dict(),
    }), 201


@auth_bp.route("/auth/login", methods=["POST"])
def login():
    data  = request.get_json() or {}
    email = (data.get("email") or "").strip().lower()
    pwd   = data.get("password", "")

    user = User.query.filter_by(email=email, is_active=True).first()
    if not user or not user.check_password(pwd):
        return jsonify({"error": "Invalid credentials"}), 401

    user.last_login = datetime.utcnow()
    db.session.commit()

    access  = create_access_token(identity=user.id)
    refresh = create_refresh_token(identity=user.id)
    return jsonify({
        "access_token": access, "refresh_token": refresh,
        "user": user.to_dict(),
    })


@auth_bp.route("/auth/refresh", methods=["POST"])
@jwt_required(refresh=True)
def refresh():
    uid    = get_jwt_identity()
    access = create_access_token(identity=uid)
    return jsonify({"access_token": access})


@auth_bp.route("/auth/me", methods=["GET"])
@jwt_required()
def me():
    uid  = get_jwt_identity()
    user = User.query.get_or_404(uid)
    return jsonify({"user": user.to_dict()})


@auth_bp.route("/auth/me", methods=["PUT"])
@jwt_required()
def update_profile():
    uid  = get_jwt_identity()
    user = User.query.get_or_404(uid)
    data = request.get_json() or {}

    if "name"  in data: user.name  = data["name"].strip()
    if "avatar" in data: user.avatar = data["avatar"]
    if "password" in data:
        ok, msg = validate_password(data["password"])
        if not ok:
            return jsonify({"error": msg}), 400
        user.set_password(data["password"])

    db.session.commit()
    return jsonify({"user": user.to_dict()})


@auth_bp.route("/auth/users", methods=["GET"])
@jwt_required()
def list_users():
    uid  = get_jwt_identity()
    me_  = User.query.get_or_404(uid)
    if me_.role not in ("admin", "manager"):
        return jsonify({"error": "Forbidden"}), 403
    users = User.query.order_by(User.created_at.desc()).all()
    return jsonify({"users": [u.to_dict() for u in users]})
