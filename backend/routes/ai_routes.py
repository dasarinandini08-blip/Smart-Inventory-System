"""
AI Routes – run predictions, get insights, recommendations
"""
from flask import Blueprint, request, jsonify
from flask_jwt_extended import jwt_required
from models.models import db, Product, AIPrediction
from ai.predictor import InventoryPredictor
from datetime import date, datetime

ai_bp = Blueprint("ai", __name__)
_predictor = InventoryPredictor()


@ai_bp.route("/ai/train", methods=["POST"])
@jwt_required()
def train():
    """Re-train the model with latest sales data."""
    result = _predictor.train()
    return jsonify(result)


@ai_bp.route("/ai/predict/<int:product_id>", methods=["GET"])
@jwt_required()
def predict_product(product_id):
    product = Product.query.get_or_404(product_id)
    days    = request.args.get("days", 30, type=int)
    result  = _predictor.predict_demand(product_id, days)
    return jsonify({"product": product.name, "prediction": result})


@ai_bp.route("/ai/recommendations", methods=["GET"])
@jwt_required()
def recommendations():
    """Return smart restock recommendations for all low-stock products."""
    products = Product.query.filter(
        Product.is_active == True,
        Product.quantity <= Product.reorder_level * 1.5,
    ).all()

    recs = []
    for p in products:
        pred = _predictor.predict_demand(p.id, 30)
        recs.append({
            "product_id":       p.id,
            "product_name":     p.name,
            "sku":              p.sku,
            "current_stock":    p.quantity,
            "reorder_level":    p.reorder_level,
            "stock_status":     p.stock_status,
            "predicted_demand": pred.get("predicted_demand", 0),
            "recommended_qty":  pred.get("recommended_reorder", p.reorder_qty),
            "confidence":       pred.get("confidence", 0),
            "supplier_name":    p.supplier.name if p.supplier else None,
        })
    recs.sort(key=lambda x: x["current_stock"])
    return jsonify({"recommendations": recs, "count": len(recs)})


@ai_bp.route("/ai/insights", methods=["GET"])
@jwt_required()
def insights():
    """AI-generated inventory insights."""
    result = _predictor.generate_insights()
    return jsonify(result)


@ai_bp.route("/ai/seasonal-trends", methods=["GET"])
@jwt_required()
def seasonal_trends():
    product_id = request.args.get("product_id", type=int)
    result = _predictor.seasonal_trends(product_id)
    return jsonify(result)


@ai_bp.route("/ai/moving-analysis", methods=["GET"])
@jwt_required()
def moving_analysis():
    """Classify products as fast-moving vs slow-moving."""
    result = _predictor.moving_analysis()
    return jsonify(result)


@ai_bp.route("/ai/predictions", methods=["GET"])
@jwt_required()
def list_predictions():
    preds = AIPrediction.query.order_by(AIPrediction.created_at.desc()).limit(100).all()
    return jsonify({"predictions": [p.to_dict() for p in preds]})
