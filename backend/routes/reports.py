"""
Reports routes – inventory, sales, purchase + CSV export
"""
import csv
import io
from flask import Blueprint, request, jsonify, make_response
from flask_jwt_extended import jwt_required
from models.models import db, Product, Sale, Purchase, SaleItem
from datetime import datetime

reports_bp = Blueprint("reports", __name__)


@reports_bp.route("/reports/inventory", methods=["GET"])
@jwt_required()
def inventory_report():
    products = Product.query.filter_by(is_active=True).all()
    data = [p.to_dict() for p in products]
    export = request.args.get("export", "")
    if export == "csv":
        return _csv_response(
            ["ID","SKU","Name","Category","Supplier","Qty","Unit Price","Cost Price","Value","Status"],
            [[p["id"],p["sku"],p["name"],p["category_name"],p["supplier_name"],
              p["quantity"],p["unit_price"],p["cost_price"],p["inventory_value"],p["stock_status"]]
             for p in data],
            "inventory_report.csv",
        )
    return jsonify({"report": data, "count": len(data), "generated_at": str(datetime.utcnow())})


@reports_bp.route("/reports/sales", methods=["GET"])
@jwt_required()
def sales_report():
    start = request.args.get("start")
    end   = request.args.get("end")
    q     = Sale.query.filter_by(status="completed")
    if start:
        q = q.filter(Sale.created_at >= start)
    if end:
        q = q.filter(Sale.created_at <= end)
    sales   = q.order_by(Sale.created_at.desc()).all()
    data    = [s.to_dict() for s in sales]
    total   = sum(s["total_amount"] for s in data)
    export  = request.args.get("export", "")
    if export == "csv":
        return _csv_response(
            ["Invoice","Customer","Date","Items","Subtotal","Tax","Discount","Total","Payment"],
            [[s["invoice_number"],s["customer_name"],s["created_at"],
              len(s["items"]),s["subtotal"],s["tax"],s["discount"],s["total_amount"],s["payment_method"]]
             for s in data],
            "sales_report.csv",
        )
    return jsonify({
        "report": data, "count": len(data), "total_revenue": total,
        "generated_at": str(datetime.utcnow()),
    })


@reports_bp.route("/reports/purchases", methods=["GET"])
@jwt_required()
def purchase_report():
    start = request.args.get("start")
    end   = request.args.get("end")
    q     = Purchase.query
    if start:
        q = q.filter(Purchase.created_at >= start)
    if end:
        q = q.filter(Purchase.created_at <= end)
    purchases = q.order_by(Purchase.created_at.desc()).all()
    data      = [p.to_dict() for p in purchases]
    export    = request.args.get("export", "")
    if export == "csv":
        return _csv_response(
            ["PO Number","Supplier","Status","Total","Created","Received"],
            [[p["po_number"],p["supplier_name"],p["status"],
              p["total_amount"],p["created_at"],p["received_at"]] for p in data],
            "purchase_report.csv",
        )
    return jsonify({"report": data, "count": len(data), "generated_at": str(datetime.utcnow())})


def _csv_response(headers, rows, filename):
    output = io.StringIO()
    writer = csv.writer(output)
    writer.writerow(headers)
    writer.writerows(rows)
    resp = make_response(output.getvalue())
    resp.headers["Content-Type"]        = "text/csv"
    resp.headers["Content-Disposition"] = f"attachment; filename={filename}"
    return resp
