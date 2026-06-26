from flask_sqlalchemy import SQLAlchemy
from werkzeug.security import generate_password_hash, check_password_hash
from datetime import datetime

db = SQLAlchemy()

# 1. Role Model
class Role(db.Model):
    __tablename__ = 'roles'
    id = db.Column(db.Integer, primary_key=True)
    name = db.Column(db.String(50), unique=True, nullable=False)
    description = db.Column(db.String(255), nullable=True)
    users = db.relationship('User', backref='role', lazy=True)

    def to_json(self):
        return {
            'id': self.id,
            'name': self.name,
            'description': self.description
        }

# 2. User Model
class User(db.Model):
    __tablename__ = 'users'
    id = db.Column(db.Integer, primary_key=True)
    username = db.Column(db.String(100), unique=True, nullable=False)
    email = db.Column(db.String(100), unique=True, nullable=False)
    password_hash = db.Column(db.String(255), nullable=False)
    role_id = db.Column(db.Integer, db.ForeignKey('roles.id', ondelete='RESTRICT'), nullable=False)
    is_active = db.Column(db.Boolean, default=True)
    created_at = db.Column(db.DateTime, default=datetime.utcnow)
    updated_at = db.Column(db.DateTime, default=datetime.utcnow, onupdate=datetime.utcnow)

    # Relationships
    created_pos = db.relationship('PurchaseOrder', foreign_keys='PurchaseOrder.created_by_id', backref='creator', lazy=True)
    approved_pos = db.relationship('PurchaseOrder', foreign_keys='PurchaseOrder.approved_by_id', backref='approver', lazy=True)
    deliveries_received = db.relationship('Delivery', backref='received_by', lazy=True)
    managed_projects = db.relationship('Project', backref='manager', lazy=True)
    expenses_recorded = db.relationship('Expense', backref='recorder', lazy=True)
    assigned_enquiries = db.relationship('ClientEnquiry', backref='assignee', lazy=True)
    managed_labour = db.relationship('Labour', backref='supervisor', lazy=True)

    def set_password(self, password):
        self.password_hash = generate_password_hash(password)

    def check_password(self, password):
        return check_password_hash(self.password_hash, password)

    def to_json(self):
        return {
            'id': self.id,
            'username': self.username,
            'email': self.email,
            'role': self.role.name if self.role else None,
            'role_id': self.role_id,
            'is_active': self.is_active,
            'created_at': self.created_at.isoformat() if self.created_at else None
        }

# 3. Project Model
class Project(db.Model):
    __tablename__ = 'projects'
    id = db.Column(db.Integer, primary_key=True)
    name = db.Column(db.String(150), nullable=False)
    client_name = db.Column(db.String(150), nullable=False)
    location = db.Column(db.String(255), nullable=False)
    start_date = db.Column(db.Date, nullable=False)
    end_date = db.Column(db.Date, nullable=True)
    budget = db.Column(db.Numeric(15, 2), nullable=False, default=0.00)
    status = db.Column(db.String(50), nullable=False, default='Planning') # Planning, Active, Completed, Archived
    assigned_staff_id = db.Column(db.Integer, db.ForeignKey('users.id', ondelete='SET NULL'), nullable=True)
    created_at = db.Column(db.DateTime, default=datetime.utcnow)

    # Relationships
    purchase_orders = db.relationship('PurchaseOrder', backref='project', cascade="all, delete-orphan", lazy=True)
    expenses = db.relationship('Expense', backref='project', cascade="all, delete-orphan", lazy=True)
    milestones = db.relationship('Milestone', backref='project', cascade="all, delete-orphan", lazy=True)
    attendance_records = db.relationship('Attendance', backref='project', cascade="all, delete-orphan", lazy=True)
    equipment_allocated = db.relationship('Equipment', backref='project', lazy=True)

    def to_json(self):
        return {
            'id': self.id,
            'name': self.name,
            'client_name': self.client_name,
            'location': self.location,
            'start_date': self.start_date.isoformat() if self.start_date else None,
            'end_date': self.end_date.isoformat() if self.end_date else None,
            'budget': float(self.budget),
            'status': self.status,
            'assigned_staff_id': self.assigned_staff_id,
            'manager_name': self.manager.username if self.manager else None
        }

# 4. Supplier Model
class Supplier(db.Model):
    __tablename__ = 'suppliers'
    id = db.Column(db.Integer, primary_key=True)
    name = db.Column(db.String(150), nullable=False)
    company_name = db.Column(db.String(150), nullable=False)
    contact_person = db.Column(db.String(100), nullable=True)
    phone = db.Column(db.String(20), nullable=False)
    email = db.Column(db.String(100), unique=True, nullable=False)
    address = db.Column(db.Text, nullable=True)
    gst_number = db.Column(db.String(15), nullable=True)
    material_categories = db.Column(db.String(255), nullable=True) # e.g. "Cement, Steel"
    rating = db.Column(db.Numeric(3, 2), default=5.00)
    status = db.Column(db.String(50), default='Active') # Active, Inactive
    created_at = db.Column(db.DateTime, default=datetime.utcnow)

    # Relationships
    rates = db.relationship('MaterialRate', backref='supplier', cascade="all, delete-orphan", lazy=True)
    purchase_orders = db.relationship('PurchaseOrder', backref='supplier', lazy=True)
    payments = db.relationship('Payment', backref='supplier', lazy=True)

    def to_json(self):
        return {
            'id': self.id,
            'name': self.name,
            'company_name': self.company_name,
            'contact_person': self.contact_person,
            'phone': self.phone,
            'email': self.email,
            'address': self.address,
            'gst_number': self.gst_number,
            'material_categories': self.material_categories.split(',') if self.material_categories else [],
            'rating': float(self.rating),
            'status': self.status
        }

# 5. Material Model
class Material(db.Model):
    __tablename__ = 'materials'
    id = db.Column(db.Integer, primary_key=True)
    name = db.Column(db.String(150), unique=True, nullable=False)
    category = db.Column(db.String(100), nullable=False) # e.g. Cement, Steel, Sand, Electrical
    unit = db.Column(db.String(50), nullable=False) # e.g. Bags, Tons, Nos, Brass, Meters
    description = db.Column(db.Text, nullable=True)

    rates = db.relationship('MaterialRate', backref='material', cascade="all, delete-orphan", lazy=True)
    po_items = db.relationship('PurchaseOrderItem', backref='material', lazy=True)
    deliveries = db.relationship('Delivery', backref='material', lazy=True)

    def to_json(self):
        return {
            'id': self.id,
            'name': self.name,
            'category': self.category,
            'unit': self.unit,
            'description': self.description
        }

# 6. Material Rate Model
class MaterialRate(db.Model):
    __tablename__ = 'material_rates'
    id = db.Column(db.Integer, primary_key=True)
    material_id = db.Column(db.Integer, db.ForeignKey('materials.id', ondelete='CASCADE'), nullable=False)
    supplier_id = db.Column(db.Integer, db.ForeignKey('suppliers.id', ondelete='CASCADE'), nullable=False)
    current_rate = db.Column(db.Numeric(12, 2), nullable=False)
    previous_rate = db.Column(db.Numeric(12, 2), default=0.00)
    effective_date = db.Column(db.Date, nullable=False)
    updated_at = db.Column(db.DateTime, default=datetime.utcnow, onupdate=datetime.utcnow)

    __table_args__ = (db.UniqueConstraint('material_id', 'supplier_id', name='uq_material_supplier'),)

    def to_json(self):
        return {
            'id': self.id,
            'material_id': self.material_id,
            'material_name': self.material.name if self.material else None,
            'material_unit': self.material.unit if self.material else None,
            'supplier_id': self.supplier_id,
            'supplier_name': self.supplier.name if self.supplier else None,
            'current_rate': float(self.current_rate),
            'previous_rate': float(self.previous_rate),
            'effective_date': self.effective_date.isoformat() if self.effective_date else None
        }

# 7. Purchase Order Model
class PurchaseOrder(db.Model):
    __tablename__ = 'purchase_orders'
    id = db.Column(db.Integer, primary_key=True)
    po_number = db.Column(db.String(50), unique=True, nullable=False)
    project_id = db.Column(db.Integer, db.ForeignKey('projects.id', ondelete='CASCADE'), nullable=False)
    supplier_id = db.Column(db.Integer, db.ForeignKey('suppliers.id', ondelete='RESTRICT'), nullable=False)
    total_cost = db.Column(db.Numeric(15, 2), nullable=False, default=0.00)
    status = db.Column(db.String(50), nullable=False, default='Draft') # Draft, Pending Approval, Approved, Cancelled, Completed
    delivery_date = db.Column(db.Date, nullable=False)
    created_by_id = db.Column(db.Integer, db.ForeignKey('users.id', ondelete='SET NULL'), nullable=True)
    approved_by_id = db.Column(db.Integer, db.ForeignKey('users.id', ondelete='SET NULL'), nullable=True)
    created_at = db.Column(db.DateTime, default=datetime.utcnow)
    updated_at = db.Column(db.DateTime, default=datetime.utcnow, onupdate=datetime.utcnow)

    # Relationships
    items = db.relationship('PurchaseOrderItem', backref='purchase_order', cascade="all, delete-orphan", lazy=True)
    deliveries = db.relationship('Delivery', backref='purchase_order', cascade="all, delete-orphan", lazy=True)
    payments = db.relationship('Payment', backref='purchase_order', lazy=True)

    def to_json(self):
        return {
            'id': self.id,
            'po_number': self.po_number,
            'project_id': self.project_id,
            'project_name': self.project.name if self.project else None,
            'supplier_id': self.supplier_id,
            'supplier_name': self.supplier.name if self.supplier else None,
            'total_cost': float(self.total_cost),
            'status': self.status,
            'delivery_date': self.delivery_date.isoformat() if self.delivery_date else None,
            'created_by': self.creator.username if self.creator else None,
            'approved_by': self.approver.username if self.approver else None,
            'created_at': self.created_at.isoformat() if self.created_at else None,
            'items': [item.to_json() for item in self.items]
        }

# 8. Purchase Order Item Model
class PurchaseOrderItem(db.Model):
    __tablename__ = 'purchase_order_items'
    id = db.Column(db.Integer, primary_key=True)
    purchase_order_id = db.Column(db.Integer, db.ForeignKey('purchase_orders.id', ondelete='CASCADE'), nullable=False)
    material_id = db.Column(db.Integer, db.ForeignKey('materials.id', ondelete='RESTRICT'), nullable=False)
    quantity = db.Column(db.Numeric(12, 2), nullable=False)
    unit_price = db.Column(db.Numeric(12, 2), nullable=False)
    total_cost = db.Column(db.Numeric(15, 2), nullable=False)

    def to_json(self):
        return {
            'id': self.id,
            'material_id': self.material_id,
            'material_name': self.material.name if self.material else None,
            'material_unit': self.material.unit if self.material else None,
            'quantity': float(self.quantity),
            'unit_price': float(self.unit_price),
            'total_cost': float(self.total_cost)
        }

# 9. Payment Model
class Payment(db.Model):
    __tablename__ = 'payments'
    id = db.Column(db.Integer, primary_key=True)
    invoice_number = db.Column(db.String(100), unique=True, nullable=False)
    purchase_order_id = db.Column(db.Integer, db.ForeignKey('purchase_orders.id', ondelete='SET NULL'), nullable=True)
    supplier_id = db.Column(db.Integer, db.ForeignKey('suppliers.id', ondelete='RESTRICT'), nullable=False)
    amount = db.Column(db.Numeric(15, 2), nullable=False)
    due_date = db.Column(db.Date, nullable=False)
    paid_date = db.Column(db.Date, nullable=True)
    payment_mode = db.Column(db.String(50), nullable=True) # Bank Transfer, Cash, Cheque, UPI
    status = db.Column(db.String(50), nullable=False, default='Pending') # Pending, Paid, Overdue
    created_at = db.Column(db.DateTime, default=datetime.utcnow)

    def to_json(self):
        return {
            'id': self.id,
            'invoice_number': self.invoice_number,
            'purchase_order_id': self.purchase_order_id,
            'purchase_order_number': self.purchase_order.po_number if self.purchase_order else None,
            'supplier_id': self.supplier_id,
            'supplier_name': self.supplier.name if self.supplier else None,
            'amount': float(self.amount),
            'due_date': self.due_date.isoformat() if self.due_date else None,
            'paid_date': self.paid_date.isoformat() if self.paid_date else None,
            'payment_mode': self.payment_mode,
            'status': self.status
        }

# 10. Delivery Model
class Delivery(db.Model):
    __tablename__ = 'deliveries'
    id = db.Column(db.Integer, primary_key=True)
    delivery_id = db.Column(db.String(50), unique=True, nullable=False)
    purchase_order_id = db.Column(db.Integer, db.ForeignKey('purchase_orders.id', ondelete='CASCADE'), nullable=False)
    material_id = db.Column(db.Integer, db.ForeignKey('materials.id', ondelete='RESTRICT'), nullable=False)
    quantity = db.Column(db.Numeric(12, 2), nullable=False)
    delivery_date = db.Column(db.Date, nullable=False)
    received_by_id = db.Column(db.Integer, db.ForeignKey('users.id', ondelete='SET NULL'), nullable=True)
    status = db.Column(db.String(50), nullable=False, default='Pending') # Pending, Delivered, Delayed, Cancelled
    vehicle_no = db.Column(db.String(50), nullable=True)
    quality_remarks = db.Column(db.Text, nullable=True)
    created_at = db.Column(db.DateTime, default=datetime.utcnow)

    def to_json(self):
        return {
            'id': self.id,
            'delivery_id': self.delivery_id,
            'purchase_order_id': self.purchase_order_id,
            'purchase_order_number': self.purchase_order.po_number if self.purchase_order else None,
            'material_id': self.material_id,
            'material_name': self.material.name if self.material else None,
            'material_unit': self.material.unit if self.material else None,
            'quantity': float(self.quantity),
            'delivery_date': self.delivery_date.isoformat() if self.delivery_date else None,
            'received_by_name': self.received_by.username if self.received_by else None,
            'status': self.status,
            'vehicle_no': self.vehicle_no,
            'quality_remarks': self.quality_remarks
        }

# 11. Labour Model
class Labour(db.Model):
    __tablename__ = 'labour'
    id = db.Column(db.Integer, primary_key=True)
    name = db.Column(db.String(150), nullable=False)
    daily_wage = db.Column(db.Numeric(10, 2), nullable=False, default=0.00)
    overtime_rate = db.Column(db.Numeric(10, 2), nullable=False, default=0.00) # per hour
    supervisor_id = db.Column(db.Integer, db.ForeignKey('users.id', ondelete='SET NULL'), nullable=True)
    trade = db.Column(db.String(100), nullable=False) # e.g. Mason, Helper, Electrician, Plumber
    status = db.Column(db.String(50), nullable=False, default='Active')

    attendance_records = db.relationship('Attendance', backref='labour', cascade="all, delete-orphan", lazy=True)

    def to_json(self):
        return {
            'id': self.id,
            'name': self.name,
            'daily_wage': float(self.daily_wage),
            'overtime_rate': float(self.overtime_rate),
            'supervisor_id': self.supervisor_id,
            'supervisor_name': self.supervisor.username if self.supervisor else None,
            'trade': self.trade,
            'status': self.status
        }

# 12. Attendance Model
class Attendance(db.Model):
    __tablename__ = 'attendance'
    id = db.Column(db.Integer, primary_key=True)
    labour_id = db.Column(db.Integer, db.ForeignKey('labour.id', ondelete='CASCADE'), nullable=False)
    date = db.Column(db.Date, nullable=False)
    status = db.Column(db.String(50), nullable=False) # Present, Absent, Half Day
    overtime_hours = db.Column(db.Numeric(4, 2), default=0.00)
    project_id = db.Column(db.Integer, db.ForeignKey('projects.id', ondelete='CASCADE'), nullable=False)

    __table_args__ = (db.UniqueConstraint('labour_id', 'date', name='uq_labour_date'),)

    def to_json(self):
        return {
            'id': self.id,
            'labour_id': self.labour_id,
            'labour_name': self.labour.name if self.labour else None,
            'labour_trade': self.labour.trade if self.labour else None,
            'date': self.date.isoformat() if self.date else None,
            'status': self.status,
            'overtime_hours': float(self.overtime_hours),
            'project_id': self.project_id,
            'project_name': self.project.name if self.project else None
        }

# 13. Expense Model
class Expense(db.Model):
    __tablename__ = 'expenses'
    id = db.Column(db.Integer, primary_key=True)
    project_id = db.Column(db.Integer, db.ForeignKey('projects.id', ondelete='CASCADE'), nullable=False)
    category = db.Column(db.String(100), nullable=False) # e.g. Materials, Fuel, Labour
    amount = db.Column(db.Numeric(15, 2), nullable=False)
    date = db.Column(db.Date, nullable=False)
    description = db.Column(db.Text, nullable=True)
    recorded_by_id = db.Column(db.Integer, db.ForeignKey('users.id', ondelete='SET NULL'), nullable=True)
    created_at = db.Column(db.DateTime, default=datetime.utcnow)

    def to_json(self):
        return {
            'id': self.id,
            'project_id': self.project_id,
            'project_name': self.project.name if self.project else None,
            'category': self.category,
            'amount': float(self.amount),
            'date': self.date.isoformat() if self.date else None,
            'description': self.description,
            'recorded_by': self.recorder.username if self.recorder else None
        }

# 14. Client CRM Enquiry Model
class ClientEnquiry(db.Model):
    __tablename__ = 'client_enquiries'
    id = db.Column(db.Integer, primary_key=True)
    client_name = db.Column(db.String(150), nullable=False)
    phone = db.Column(db.String(20), nullable=False)
    email = db.Column(db.String(100), nullable=True)
    enquiry_type = db.Column(db.String(100), nullable=False) # e.g. Commercial, Residential
    message = db.Column(db.Text, nullable=True)
    status = db.Column(db.String(50), nullable=False, default='New') # New, Contacted, Converted, Lost
    follow_up_date = db.Column(db.Date, nullable=True)
    assigned_to_id = db.Column(db.Integer, db.ForeignKey('users.id', ondelete='SET NULL'), nullable=True)
    created_at = db.Column(db.DateTime, default=datetime.utcnow)

    def to_json(self):
        return {
            'id': self.id,
            'client_name': self.client_name,
            'phone': self.phone,
            'email': self.email,
            'enquiry_type': self.enquiry_type,
            'message': self.message,
            'status': self.status,
            'follow_up_date': self.follow_up_date.isoformat() if self.follow_up_date else None,
            'assigned_to_name': self.assignee.username if self.assignee else None
        }

# 15. Milestone Model
class Milestone(db.Model):
    __tablename__ = 'milestones'
    id = db.Column(db.Integer, primary_key=True)
    project_id = db.Column(db.Integer, db.ForeignKey('projects.id', ondelete='CASCADE'), nullable=False)
    milestone_name = db.Column(db.String(150), nullable=False)
    amount = db.Column(db.Numeric(15, 2), nullable=False)
    due_date = db.Column(db.Date, nullable=False)
    status = db.Column(db.String(50), nullable=False, default='Pending') # Pending, Invoiced, Paid, Overdue
    created_at = db.Column(db.DateTime, default=datetime.utcnow)

    def to_json(self):
        return {
            'id': self.id,
            'project_id': self.project_id,
            'project_name': self.project.name if self.project else None,
            'milestone_name': self.milestone_name,
            'amount': float(self.amount),
            'due_date': self.due_date.isoformat() if self.due_date else None,
            'status': self.status
        }

# 16. Equipment Model
class Equipment(db.Model):
    __tablename__ = 'equipment'
    id = db.Column(db.Integer, primary_key=True)
    name = db.Column(db.String(150), nullable=False)
    model = db.Column(db.String(100), nullable=True)
    serial_number = db.Column(db.String(100), unique=True, nullable=True)
    project_id = db.Column(db.Integer, db.ForeignKey('projects.id', ondelete='SET NULL'), nullable=True)
    service_date = db.Column(db.Date, nullable=True)
    repair_status = db.Column(db.String(50), nullable=False, default='Available') # Available, Under Maintenance, Repairing, Broken
    usage_hours = db.Column(db.Numeric(10, 2), default=0.00)

    def to_json(self):
        return {
            'id': self.id,
            'name': self.name,
            'model': self.model,
            'serial_number': self.serial_number,
            'project_id': self.project_id,
            'project_name': self.project.name if self.project else None,
            'service_date': self.service_date.isoformat() if self.service_date else None,
            'repair_status': self.repair_status,
            'usage_hours': float(self.usage_hours)
        }

# 17. Notification Model
class Notification(db.Model):
    __tablename__ = 'notifications'
    id = db.Column(db.Integer, primary_key=True)
    user_id = db.Column(db.Integer, db.ForeignKey('users.id', ondelete='CASCADE'), nullable=False)
    title = db.Column(db.String(150), nullable=False)
    message = db.Column(db.Text, nullable=False)
    status = db.Column(db.String(50), nullable=False, default='unread') # unread, read
    created_at = db.Column(db.DateTime, default=datetime.utcnow)

    def to_json(self):
        return {
            'id': self.id,
            'user_id': self.user_id,
            'title': self.title,
            'message': self.message,
            'status': self.status,
            'created_at': self.created_at.isoformat() if self.created_at else None
        }

# 18. AuditLog Model
class AuditLog(db.Model):
    __tablename__ = 'audit_logs'
    id = db.Column(db.Integer, primary_key=True)
    user_id = db.Column(db.Integer, db.ForeignKey('users.id', ondelete='SET NULL'), nullable=True)
    action = db.Column(db.String(255), nullable=False)
    table_name = db.Column(db.String(100), nullable=True)
    record_id = db.Column(db.Integer, nullable=True)
    details = db.Column(db.Text, nullable=True)
    timestamp = db.Column(db.DateTime, default=datetime.utcnow)

    def to_json(self):
        return {
            'id': self.id,
            'user_id': self.user_id,
            'user_name': self.user.username if self.user else 'System',
            'action': self.action,
            'table_name': self.table_name,
            'record_id': self.record_id,
            'details': self.details,
            'timestamp': self.timestamp.isoformat() if self.timestamp else None
        }
