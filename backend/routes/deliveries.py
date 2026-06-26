from flask import Blueprint, request, jsonify
from flask_jwt_extended import jwt_required, get_jwt_identity
from models.models import db, Delivery, PurchaseOrder, PurchaseOrderItem, Notification, User
from middleware.auth import role_required
from database.connection import log_audit
from datetime import datetime

deliveries_bp = Blueprint('deliveries', __name__)

@deliveries_bp.route('', methods=['GET'])
@jwt_required()
def get_deliveries():
    status = request.args.get('status')
    po_id = request.args.get('purchase_order_id')
    
    # Auto check overdue deliveries
    today = datetime.utcnow().date()
    pending_deliveries = Delivery.query.filter_by(status='Pending').all()
    for d in pending_deliveries:
        if d.delivery_date < today:
            d.status = 'Delayed'
            # Trigger alert notification to Site Engineer / PM
            notif_msg = f"Delivery {d.delivery_id} for PO {d.purchase_order.po_number} is delayed. Scheduled date: {d.delivery_date}."
            managers = User.query.filter(User.role_id.in_([1, 2, 3])).all()
            for mgr in managers:
                notif = Notification(
                    user_id=mgr.id,
                    title="Delayed Delivery Alert",
                    message=notif_msg,
                    status='unread'
                )
                db.session.add(notif)
    db.session.commit()
    
    query = Delivery.query
    if status:
        query = query.filter_by(status=status)
    if po_id:
        query = query.filter_by(purchase_order_id=po_id)
        
    deliveries = query.all()
    return jsonify([d.to_json() for d in deliveries]), 200

@deliveries_bp.route('/<int:id>', methods=['GET'])
@jwt_required()
def get_delivery_by_id(id):
    delivery = Delivery.query.get_or_404(id)
    return jsonify(delivery.to_json()), 200

@deliveries_bp.route('', methods=['POST'])
@jwt_required()
@role_required(['Construction Admin', 'Site Engineer', 'Procurement Staff', 'Supplier'])
def create_delivery():
    data = request.get_json() or {}
    delivery_id = data.get('delivery_id') # Challan number
    purchase_order_id = data.get('purchase_order_id')
    material_id = data.get('material_id')
    quantity = float(data.get('quantity', 0))
    delivery_date_str = data.get('delivery_date')
    status = data.get('status', 'Pending')
    
    if not delivery_id or not purchase_order_id or not material_id or not quantity or not delivery_date_str:
        return jsonify({"error": "Validation Error", "message": "All fields (delivery_id, purchase_order_id, material_id, quantity, delivery_date) are required."}), 400
        
    po = PurchaseOrder.query.get(purchase_order_id)
    if not po:
        return jsonify({"error": "Not Found", "message": "Purchase Order not found."}), 404
        
    # Check if delivery id already exists
    if Delivery.query.filter_by(delivery_id=delivery_id).first():
        return jsonify({"error": "Conflict", "message": "Challan / Delivery ID already exists."}), 409
        
    try:
        delivery_date = datetime.strptime(delivery_date_str, '%Y-%m-%d').date()
        received_by_id = int(get_jwt_identity())
        
        vehicle_no = data.get('vehicle_no')
        quality_remarks = data.get('quality_remarks')
        
        delivery = Delivery(
            delivery_id=delivery_id,
            purchase_order_id=purchase_order_id,
            material_id=material_id,
            quantity=quantity,
            delivery_date=delivery_date,
            received_by_id=received_by_id,
            status=status,
            vehicle_no=vehicle_no,
            quality_remarks=quality_remarks
        )
        db.session.add(delivery)
        db.session.commit()
        
        log_audit(received_by_id, "CREATE_DELIVERY", "deliveries", delivery.id, f"Logged dispatch challan {delivery_id} for PO {po.po_number}.")
        return jsonify(delivery.to_json()), 201
    except Exception as e:
        db.session.rollback()
        return jsonify({"error": "Database Error", "message": str(e)}), 500

@deliveries_bp.route('/<int:id>', methods=['PUT'])
@jwt_required()
@role_required(['Construction Admin', 'Site Engineer', 'Procurement Staff'])
def update_delivery(id):
    delivery = Delivery.query.get_or_404(id)
    data = request.get_json() or {}
    user_id = int(get_jwt_identity())
    
    try:
        if 'status' in data:
            delivery.status = data['status']
            if data['status'] == 'Delivered':
                delivery.received_by_id = user_id
                
                # Check if this PO is now fully delivered
                # In simple terms, compare sum of delivered quantity per material with PO quantities
                po = delivery.purchase_order
                po_items = po.items
                fully_delivered = True
                
                for item in po_items:
                    # Sum delivered quantities
                    delivered_qty = db.session.query(db.func.sum(Delivery.quantity)).filter(
                        Delivery.purchase_order_id == po.id,
                        Delivery.material_id == item.material_id,
                        Delivery.status == 'Delivered'
                    ).scalar() or 0
                    
                    if float(delivered_qty) < float(item.quantity):
                        fully_delivered = False
                        break
                        
                if fully_delivered:
                    po.status = 'Completed'
                    
        if 'delivery_date' in data:
            delivery.delivery_date = datetime.strptime(data['delivery_date'], '%Y-%m-%d').date()
        if 'quantity' in data:
            delivery.quantity = data['quantity']
        if 'vehicle_no' in data:
            delivery.vehicle_no = data['vehicle_no']
        if 'quality_remarks' in data:
            delivery.quality_remarks = data['quality_remarks']
            
        db.session.commit()
        log_audit(user_id, "UPDATE_DELIVERY", "deliveries", delivery.id, f"Updated delivery challan {delivery.delivery_id} to status {delivery.status}.")
        return jsonify(delivery.to_json()), 200
    except Exception as e:
        db.session.rollback()
        return jsonify({"error": "Database Error", "message": str(e)}), 500
