"""
SmartInventory – SQLAlchemy Models
"""
from datetime import datetime
from flask_sqlalchemy import SQLAlchemy
from werkzeug.security import generate_password_hash, check_password_hash

db = SQLAlchemy()


# ─────────────────────────────────────────────────────────────────────────────
class User(db.Model):
    __tablename__ = "users"

    id         = db.Column(db.Integer, primary_key=True)
    name       = db.Column(db.String(100), nullable=False)
    email      = db.Column(db.String(150), nullable=False, unique=True)
    password   = db.Column(db.String(255), nullable=False)
    role       = db.Column(db.Enum("admin", "manager", "staff"), nullable=False, default="staff")
    avatar     = db.Column(db.String(255))
    is_active  = db.Column(db.Boolean, nullable=False, default=True)
    last_login = db.Column(db.DateTime)
    created_at = db.Column(db.DateTime, nullable=False, default=datetime.utcnow)
    updated_at = db.Column(db.DateTime, nullable=False, default=datetime.utcnow, onupdate=datetime.utcnow)

    def set_password(self, raw):
        self.password = generate_password_hash(raw)

    def check_password(self, raw):
        return check_password_hash(self.password, raw)

    def to_dict(self):
        return {
            "id": self.id, "name": self.name, "email": self.email,
            "role": self.role, "avatar": self.avatar,
            "is_active": self.is_active, "last_login": str(self.last_login or ""),
            "created_at": str(self.created_at),
        }


# ─────────────────────────────────────────────────────────────────────────────
class Category(db.Model):
    __tablename__ = "categories"

    id          = db.Column(db.Integer, primary_key=True)
    name        = db.Column(db.String(100), nullable=False, unique=True)
    description = db.Column(db.Text)
    color       = db.Column(db.String(7), default="#3b82d4")
    created_at  = db.Column(db.DateTime, nullable=False, default=datetime.utcnow)

    products    = db.relationship("Product", backref="category", lazy=True)

    def to_dict(self):
        return {
            "id": self.id, "name": self.name,
            "description": self.description, "color": self.color,
            "product_count": len(self.products),
        }


# ─────────────────────────────────────────────────────────────────────────────
class Supplier(db.Model):
    __tablename__ = "suppliers"

    id         = db.Column(db.Integer, primary_key=True)
    name       = db.Column(db.String(150), nullable=False)
    contact    = db.Column(db.String(100))
    email      = db.Column(db.String(150))
    phone      = db.Column(db.String(30))
    address    = db.Column(db.Text)
    country    = db.Column(db.String(80))
    rating     = db.Column(db.SmallInteger, default=5)
    is_active  = db.Column(db.Boolean, nullable=False, default=True)
    created_at = db.Column(db.DateTime, nullable=False, default=datetime.utcnow)
    updated_at = db.Column(db.DateTime, nullable=False, default=datetime.utcnow, onupdate=datetime.utcnow)

    products  = db.relationship("Product", backref="supplier", lazy=True)

    def to_dict(self):
        return {
            "id": self.id, "name": self.name, "contact": self.contact,
            "email": self.email, "phone": self.phone, "address": self.address,
            "country": self.country, "rating": self.rating, "is_active": self.is_active,
            "product_count": len(self.products), "created_at": str(self.created_at),
        }


# ─────────────────────────────────────────────────────────────────────────────
class Customer(db.Model):
    __tablename__ = "customers"

    id          = db.Column(db.Integer, primary_key=True)
    name        = db.Column(db.String(150), nullable=False)
    email       = db.Column(db.String(150))
    phone       = db.Column(db.String(30))
    address     = db.Column(db.Text)
    country     = db.Column(db.String(80))
    total_spent = db.Column(db.Numeric(12, 2), nullable=False, default=0.00)
    created_at  = db.Column(db.DateTime, nullable=False, default=datetime.utcnow)
    updated_at  = db.Column(db.DateTime, nullable=False, default=datetime.utcnow, onupdate=datetime.utcnow)

    def to_dict(self):
        return {
            "id": self.id, "name": self.name, "email": self.email,
            "phone": self.phone, "address": self.address, "country": self.country,
            "total_spent": float(self.total_spent), "created_at": str(self.created_at),
        }


# ─────────────────────────────────────────────────────────────────────────────
class Product(db.Model):
    __tablename__ = "products"

    id            = db.Column(db.Integer, primary_key=True)
    sku           = db.Column(db.String(50), nullable=False, unique=True)
    barcode       = db.Column(db.String(50))
    name          = db.Column(db.String(200), nullable=False)
    description   = db.Column(db.Text)
    category_id   = db.Column(db.Integer, db.ForeignKey("categories.id"), nullable=False)
    supplier_id   = db.Column(db.Integer, db.ForeignKey("suppliers.id"))
    unit_price    = db.Column(db.Numeric(10, 2), nullable=False, default=0.00)
    cost_price    = db.Column(db.Numeric(10, 2), nullable=False, default=0.00)
    quantity      = db.Column(db.Integer, nullable=False, default=0)
    reorder_level = db.Column(db.Integer, nullable=False, default=10)
    reorder_qty   = db.Column(db.Integer, nullable=False, default=50)
    unit          = db.Column(db.String(30), default="unit")
    location      = db.Column(db.String(100))
    image_url     = db.Column(db.String(255))
    is_active     = db.Column(db.Boolean, nullable=False, default=True)
    created_at    = db.Column(db.DateTime, nullable=False, default=datetime.utcnow)
    updated_at    = db.Column(db.DateTime, nullable=False, default=datetime.utcnow, onupdate=datetime.utcnow)

    @property
    def stock_status(self):
        if self.quantity == 0:
            return "out_of_stock"
        if self.quantity <= self.reorder_level:
            return "low_stock"
        return "in_stock"

    def to_dict(self):
        return {
            "id": self.id, "sku": self.sku, "barcode": self.barcode,
            "name": self.name, "description": self.description,
            "category_id": self.category_id,
            "category_name": self.category.name if self.category else None,
            "supplier_id": self.supplier_id,
            "supplier_name": self.supplier.name if self.supplier else None,
            "unit_price": float(self.unit_price), "cost_price": float(self.cost_price),
            "quantity": self.quantity, "reorder_level": self.reorder_level,
            "reorder_qty": self.reorder_qty, "unit": self.unit,
            "location": self.location, "image_url": self.image_url,
            "stock_status": self.stock_status, "is_active": self.is_active,
            "inventory_value": float(self.cost_price) * self.quantity,
            "created_at": str(self.created_at), "updated_at": str(self.updated_at),
        }


# ─────────────────────────────────────────────────────────────────────────────
class InventoryTransaction(db.Model):
    __tablename__ = "inventory_transactions"

    id           = db.Column(db.Integer, primary_key=True)
    product_id   = db.Column(db.Integer, db.ForeignKey("products.id"), nullable=False)
    type         = db.Column(db.Enum("stock_in", "stock_out", "adjustment", "return"), nullable=False)
    quantity     = db.Column(db.Integer, nullable=False)
    reference    = db.Column(db.String(100))
    notes        = db.Column(db.Text)
    performed_by = db.Column(db.Integer, db.ForeignKey("users.id"), nullable=False)
    created_at   = db.Column(db.DateTime, nullable=False, default=datetime.utcnow)

    product      = db.relationship("Product", backref="transactions")
    user         = db.relationship("User", backref="transactions")

    def to_dict(self):
        return {
            "id": self.id, "product_id": self.product_id,
            "product_name": self.product.name if self.product else None,
            "type": self.type, "quantity": self.quantity,
            "reference": self.reference, "notes": self.notes,
            "performed_by": self.performed_by,
            "user_name": self.user.name if self.user else None,
            "created_at": str(self.created_at),
        }


# ─────────────────────────────────────────────────────────────────────────────
class Purchase(db.Model):
    __tablename__ = "purchases"

    id           = db.Column(db.Integer, primary_key=True)
    po_number    = db.Column(db.String(50), nullable=False, unique=True)
    supplier_id  = db.Column(db.Integer, db.ForeignKey("suppliers.id"), nullable=False)
    status       = db.Column(db.Enum("pending", "received", "cancelled"), nullable=False, default="pending")
    total_amount = db.Column(db.Numeric(12, 2), nullable=False, default=0.00)
    notes        = db.Column(db.Text)
    ordered_by   = db.Column(db.Integer, db.ForeignKey("users.id"), nullable=False)
    received_at  = db.Column(db.DateTime)
    created_at   = db.Column(db.DateTime, nullable=False, default=datetime.utcnow)
    updated_at   = db.Column(db.DateTime, nullable=False, default=datetime.utcnow, onupdate=datetime.utcnow)

    supplier  = db.relationship("Supplier", backref="purchases")
    user      = db.relationship("User", backref="purchases")
    items     = db.relationship("PurchaseItem", backref="purchase", lazy=True, cascade="all, delete-orphan")

    def to_dict(self):
        return {
            "id": self.id, "po_number": self.po_number,
            "supplier_id": self.supplier_id,
            "supplier_name": self.supplier.name if self.supplier else None,
            "status": self.status, "total_amount": float(self.total_amount),
            "notes": self.notes, "ordered_by": self.ordered_by,
            "ordered_by_name": self.user.name if self.user else None,
            "received_at": str(self.received_at or ""),
            "created_at": str(self.created_at),
            "items": [i.to_dict() for i in self.items],
        }


class PurchaseItem(db.Model):
    __tablename__ = "purchase_items"

    id          = db.Column(db.Integer, primary_key=True)
    purchase_id = db.Column(db.Integer, db.ForeignKey("purchases.id"), nullable=False)
    product_id  = db.Column(db.Integer, db.ForeignKey("products.id"), nullable=False)
    quantity    = db.Column(db.Integer, nullable=False)
    unit_cost   = db.Column(db.Numeric(10, 2), nullable=False)

    product = db.relationship("Product")

    @property
    def total(self):
        return float(self.quantity * self.unit_cost)

    def to_dict(self):
        return {
            "id": self.id, "product_id": self.product_id,
            "product_name": self.product.name if self.product else None,
            "quantity": self.quantity, "unit_cost": float(self.unit_cost),
            "total": self.total,
        }


# ─────────────────────────────────────────────────────────────────────────────
class Sale(db.Model):
    __tablename__ = "sales"

    id             = db.Column(db.Integer, primary_key=True)
    invoice_number = db.Column(db.String(50), nullable=False, unique=True)
    customer_id    = db.Column(db.Integer, db.ForeignKey("customers.id"))
    status         = db.Column(db.Enum("pending", "completed", "cancelled", "refunded"), nullable=False, default="completed")
    subtotal       = db.Column(db.Numeric(12, 2), nullable=False, default=0.00)
    tax            = db.Column(db.Numeric(10, 2), nullable=False, default=0.00)
    discount       = db.Column(db.Numeric(10, 2), nullable=False, default=0.00)
    total_amount   = db.Column(db.Numeric(12, 2), nullable=False, default=0.00)
    payment_method = db.Column(db.Enum("cash", "card", "transfer", "other"), default="cash")
    notes          = db.Column(db.Text)
    sold_by        = db.Column(db.Integer, db.ForeignKey("users.id"), nullable=False)
    created_at     = db.Column(db.DateTime, nullable=False, default=datetime.utcnow)
    updated_at     = db.Column(db.DateTime, nullable=False, default=datetime.utcnow, onupdate=datetime.utcnow)

    customer = db.relationship("Customer", backref="sales")
    seller   = db.relationship("User", backref="sales")
    items    = db.relationship("SaleItem", backref="sale", lazy=True, cascade="all, delete-orphan")

    def to_dict(self):
        return {
            "id": self.id, "invoice_number": self.invoice_number,
            "customer_id": self.customer_id,
            "customer_name": self.customer.name if self.customer else "Walk-in",
            "status": self.status, "subtotal": float(self.subtotal),
            "tax": float(self.tax), "discount": float(self.discount),
            "total_amount": float(self.total_amount),
            "payment_method": self.payment_method,
            "sold_by": self.sold_by,
            "sold_by_name": self.seller.name if self.seller else None,
            "created_at": str(self.created_at),
            "items": [i.to_dict() for i in self.items],
        }


class SaleItem(db.Model):
    __tablename__ = "sale_items"

    id         = db.Column(db.Integer, primary_key=True)
    sale_id    = db.Column(db.Integer, db.ForeignKey("sales.id"), nullable=False)
    product_id = db.Column(db.Integer, db.ForeignKey("products.id"), nullable=False)
    quantity   = db.Column(db.Integer, nullable=False)
    unit_price = db.Column(db.Numeric(10, 2), nullable=False)
    discount   = db.Column(db.Numeric(10, 2), nullable=False, default=0.00)

    product = db.relationship("Product")

    @property
    def total(self):
        return float(self.quantity * self.unit_price) - float(self.discount)

    def to_dict(self):
        return {
            "id": self.id, "product_id": self.product_id,
            "product_name": self.product.name if self.product else None,
            "quantity": self.quantity, "unit_price": float(self.unit_price),
            "discount": float(self.discount), "total": self.total,
        }


# ─────────────────────────────────────────────────────────────────────────────
class AIPrediction(db.Model):
    __tablename__ = "ai_predictions"

    id              = db.Column(db.Integer, primary_key=True)
    product_id      = db.Column(db.Integer, db.ForeignKey("products.id"), nullable=False)
    prediction_date = db.Column(db.Date, nullable=False)
    predicted_demand = db.Column(db.Integer, nullable=False, default=0)
    reorder_qty     = db.Column(db.Integer, nullable=False, default=0)
    confidence      = db.Column(db.Float, nullable=False, default=0.0)
    model_version   = db.Column(db.String(20), default="1.0")
    notes           = db.Column(db.Text)
    created_at      = db.Column(db.DateTime, nullable=False, default=datetime.utcnow)

    product = db.relationship("Product", backref="predictions")

    def to_dict(self):
        return {
            "id": self.id, "product_id": self.product_id,
            "product_name": self.product.name if self.product else None,
            "prediction_date": str(self.prediction_date),
            "predicted_demand": self.predicted_demand,
            "reorder_qty": self.reorder_qty, "confidence": self.confidence,
            "model_version": self.model_version, "notes": self.notes,
            "created_at": str(self.created_at),
        }


# ─────────────────────────────────────────────────────────────────────────────
class Notification(db.Model):
    __tablename__ = "notifications"

    id         = db.Column(db.Integer, primary_key=True)
    user_id    = db.Column(db.Integer, db.ForeignKey("users.id"))
    type       = db.Column(db.Enum("low_stock", "out_of_stock", "restock", "ai_alert", "system"), nullable=False)
    title      = db.Column(db.String(200), nullable=False)
    message    = db.Column(db.Text, nullable=False)
    is_read    = db.Column(db.Boolean, nullable=False, default=False)
    created_at = db.Column(db.DateTime, nullable=False, default=datetime.utcnow)

    def to_dict(self):
        return {
            "id": self.id, "user_id": self.user_id, "type": self.type,
            "title": self.title, "message": self.message,
            "is_read": self.is_read, "created_at": str(self.created_at),
        }
