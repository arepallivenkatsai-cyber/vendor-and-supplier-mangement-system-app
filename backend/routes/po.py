from flask import Blueprint, request, jsonify
from flask_jwt_extended import jwt_required, get_jwt_identity
from models.models import db, PurchaseOrder, PurchaseOrderItem, Project, Supplier, Notification, Material
from middleware.auth import role_required
from database.connection import log_audit
from datetime import datetime
from sqlalchemy import func

po_bp = Blueprint('po', __name__)

@po_bp.route('', methods=['GET'])
@jwt_required()
def get_purchase_orders():
    project_id = request.args.get('project_id')
    status = request.args.get('status')
    
    query = PurchaseOrder.query
    if project_id:
        query = query.filter_by(project_id=project_id)
    if status:
        query = query.filter_by(status=status)
        
    pos = query.all()
    return jsonify([p.to_json() for p in pos]), 200

@po_bp.route('/<int:id>', methods=['GET'])
@jwt_required()
def get_po_by_id(id):
    po = PurchaseOrder.query.get_or_404(id)
    return jsonify(po.to_json()), 200

@po_bp.route('', methods=['POST'])
@jwt_required()
@role_required(['Construction Admin', 'Project Manager', 'Procurement Staff'])
def create_purchase_order():
    data = request.get_json() or {}
    project_id = data.get('project_id')
    supplier_id = data.get('supplier_id')
    delivery_date_str = data.get('delivery_date')
    items_data = data.get('items', []) # Array of dicts: {material_id, quantity, unit_price}
    
    if not project_id or not supplier_id or not delivery_date_str or not items_data:
        return jsonify({"error": "Validation Error", "message": "Project, Supplier, Delivery Date, and Items are required."}), 400
        
    project = Project.query.get(project_id)
    supplier = Supplier.query.get(supplier_id)
    if not project or not supplier:
        return jsonify({"error": "Not Found", "message": "Project or Supplier not found."}), 404
        
    try:
        # Generate PO number (PO-YYYY-XXXX)
        current_year = datetime.utcnow().year
        po_count = PurchaseOrder.query.filter(PurchaseOrder.po_number.like(f"PO-{current_year}-%")).count()
        po_number = f"PO-{current_year}-{po_count + 1:04d}"
        
        delivery_date = datetime.strptime(delivery_date_str, '%Y-%m-%d').date()
        created_by_id = int(get_jwt_identity())
        
        # Calculate totals
        total_cost = 0
        items_to_add = []
        
        for item in items_data:
            mat_id = item.get('material_id')
            qty = float(item.get('quantity', 0))
            price = float(item.get('unit_price', 0))
            cost = qty * price
            total_cost += cost
            
            # Double check material exists
            material = Material.query.get(mat_id)
            if not material:
                return jsonify({"error": "Validation Error", "message": f"Material ID {mat_id} not found."}), 400
                
            po_item = PurchaseOrderItem(
                material_id=mat_id,
                quantity=qty,
                unit_price=price,
                total_cost=cost
            )
            items_to_add.append(po_item)
            
        # AI Alert check: Project budget check
        # Total cost of this PO + current expenses vs Project Budget
        existing_expenses = db.session.query(func.sum(PurchaseOrder.total_cost)).filter(
            PurchaseOrder.project_id == project_id,
            PurchaseOrder.status != 'Cancelled'
        ).scalar() or 0
        
        # Trigger alert if budget overrun
        budget_overrun = False
        if float(existing_expenses) + total_cost > float(project.budget):
            budget_overrun = True
            
        # Create PO
        po = PurchaseOrder(
            po_number=po_number,
            project_id=project_id,
            supplier_id=supplier_id,
            total_cost=total_cost,
            status='Pending Approval', # Start with Pending Approval
            delivery_date=delivery_date,
            created_by_id=created_by_id
        )
        
        db.session.add(po)
        db.session.flush() # get po.id
        
        for po_item in items_to_add:
            po_item.purchase_order_id = po.id
            db.session.add(po_item)
            
        # Create user notification if budget is overrun
        if budget_overrun:
            notif_msg = f"Project '{project.name}' PO {po_number} total cost of ₹{total_cost:.2f} exceeds project budget of ₹{project.budget:.2f}!"
            # Notify Admin and PM
            managers = User.query.filter(User.role_id.in_([1, 2])).all()
            for mgr in managers:
                notif = Notification(
                    user_id=mgr.id,
                    title="Budget Overrun Warning",
                    message=notif_msg,
                    status='unread'
                )
                db.session.add(notif)
                
        db.session.commit()
        log_audit(created_by_id, "CREATE_PO", "purchase_orders", po.id, f"Generated PO {po_number} with total {total_cost}.")
        
        po_json = po.to_json()
        if budget_overrun:
            po_json["budget_warning"] = "Warning: Total cost exceeds project budget."
            
        return jsonify(po_json), 201
    except Exception as e:
        db.session.rollback()
        return jsonify({"error": "Database Error", "message": str(e)}), 500

@po_bp.route('/<int:id>/approve', methods=['POST'])
@jwt_required()
@role_required(['Construction Admin', 'Project Manager'])
def approve_po(id):
    po = PurchaseOrder.query.get_or_404(id)
    approver_id = int(get_jwt_identity())
    
    if po.status != 'Pending Approval':
        return jsonify({"error": "Conflict", "message": f"PO status is '{po.status}' and cannot be approved."}), 409
        
    try:
        po.status = 'Approved'
        po.approved_by_id = approver_id
        
        # Automatically generate default payment invoice shell
        from models.models import Payment
        import random
        invoice_number = f"INV-{po.po_number}-{random.randint(100, 999)}"
        payment = Payment(
            invoice_number=invoice_number,
            purchase_order_id=po.id,
            supplier_id=po.supplier_id,
            amount=po.total_cost,
            due_date=po.delivery_date, # due on delivery date
            status='Pending'
        )
        db.session.add(payment)
        
        db.session.commit()
        log_audit(approver_id, "APPROVE_PO", "purchase_orders", po.id, f"Approved PO {po.po_number}.")
        return jsonify(po.to_json()), 200
    except Exception as e:
        db.session.rollback()
        return jsonify({"error": "Database Error", "message": str(e)}), 500

@po_bp.route('/<int:id>/cancel', methods=['POST'])
@jwt_required()
@role_required(['Construction Admin', 'Project Manager', 'Procurement Staff'])
def cancel_po(id):
    po = PurchaseOrder.query.get_or_404(id)
    user_id = int(get_jwt_identity())
    
    if po.status in ['Completed', 'Cancelled']:
        return jsonify({"error": "Conflict", "message": f"PO is already {po.status}."}), 409
        
    try:
        po.status = 'Cancelled'
        db.session.commit()
        log_audit(user_id, "CANCEL_PO", "purchase_orders", po.id, f"Cancelled PO {po.po_number}.")
        return jsonify(po.to_json()), 200
    except Exception as e:
        db.session.rollback()
        return jsonify({"error": "Database Error", "message": str(e)}), 500
