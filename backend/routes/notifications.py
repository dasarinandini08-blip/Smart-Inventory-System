"""
Notifications routes
"""
from flask import Blueprint, request, jsonify
from flask_jwt_extended import jwt_required, get_jwt_identity
from models.models import db, Notification

notifications_bp = Blueprint("notifications", __name__)

@notifications_bp.route("/notifications", methods=["GET"])
@jwt_required()
def list_notifications():
    uid  = get_jwt_identity()
    page = request.args.get("page", 1, type=int)
    q    = Notification.query.filter(
        db.or_(Notification.user_id == uid, Notification.user_id == None)
    ).order_by(Notification.created_at.desc())
    paged = q.paginate(page=page, per_page=20, error_out=False)
    return jsonify({
        "notifications": [n.to_dict() for n in paged.items],
        "unread_count":  Notification.query.filter_by(is_read=False).count(),
    })

@notifications_bp.route("/notifications/<int:nid>/read", methods=["POST"])
@jwt_required()
def mark_read(nid):
    n = Notification.query.get_or_404(nid)
    n.is_read = True; db.session.commit()
    return jsonify({"message": "Marked as read"})

@notifications_bp.route("/notifications/read-all", methods=["POST"])
@jwt_required()
def mark_all_read():
    Notification.query.filter_by(is_read=False).update({"is_read": True})
    db.session.commit()
    return jsonify({"message": "All notifications marked as read"})
