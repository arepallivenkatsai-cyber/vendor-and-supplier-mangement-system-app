from flask import Blueprint, request, jsonify
from flask_jwt_extended import jwt_required, get_jwt_identity
from models.models import db, ClientEnquiry, Notification, User
from middleware.auth import role_required
from database.connection import log_audit
from datetime import datetime

crm_bp = Blueprint('crm', __name__)

@crm_bp.route('', methods=['GET'])
@jwt_required()
def get_enquiries():
    status = request.args.get('status')
    
    # Check for upcoming/today follow-ups and log alerts
    today = datetime.utcnow().date()
    enquiries_today = ClientEnquiry.query.filter_by(follow_up_date=today).all()
    for enq in enquiries_today:
        # Avoid duplicate alarms by creating alert only if not recently notified
        # Create user notification
        notif_msg = f"Reminder: CRM follow-up scheduled today with client '{enq.client_name}' ({enq.phone})."
        # Notify the assigned staff or PM/Admin if unassigned
        assignee_id = enq.assigned_to_id
        if not assignee_id:
            # Send to Admin/PM
            admin_user = User.query.filter(User.role_id.in_([1, 2])).first()
            assignee_id = admin_user.id if admin_user else 1
            
        # Check if already notified today (mock safeguard: query latest unread notifs)
        already_notified = Notification.query.filter_by(
            user_id=assignee_id,
            title="CRM Follow-Up Reminder",
            message=notif_msg,
            status='unread'
        ).first()
        
        if not already_notified:
            notif = Notification(
                user_id=assignee_id,
                title="CRM Follow-Up Reminder",
                message=notif_msg,
                status='unread'
            )
            db.session.add(notif)
    db.session.commit()
    
    query = ClientEnquiry.query
    if status:
        query = query.filter_by(status=status)
        
    enquiries = query.all()
    return jsonify([e.to_json() for e in enquiries]), 200

@crm_bp.route('/<int:id>', methods=['GET'])
@jwt_required()
def get_enquiry_by_id(id):
    enq = ClientEnquiry.query.get_or_404(id)
    return jsonify(enq.to_json()), 200

@crm_bp.route('', methods=['POST'])
@jwt_required()
@role_required(['Construction Admin', 'Project Manager'])
def create_enquiry():
    data = request.get_json() or {}
    client_name = data.get('client_name')
    phone = data.get('phone')
    email = data.get('email')
    enquiry_type = data.get('enquiry_type')
    message = data.get('message')
    follow_up_date_str = data.get('follow_up_date')
    assigned_to_id = data.get('assigned_to_id')
    status = data.get('status', 'New')
    
    if not client_name or not phone or not enquiry_type:
        return jsonify({"error": "Validation Error", "message": "Client Name, Phone, and Enquiry Type are required."}), 400
        
    try:
        follow_up_date = datetime.strptime(follow_up_date_str, '%Y-%m-%d').date() if follow_up_date_str else None
        
        enquiry = ClientEnquiry(
            client_name=client_name,
            phone=phone,
            email=email,
            enquiry_type=enquiry_type,
            message=message,
            status=status,
            follow_up_date=follow_up_date,
            assigned_to_id=assigned_to_id
        )
        db.session.add(enquiry)
        db.session.commit()
        
        log_audit(get_jwt_identity(), "CREATE_CRM_ENQUIRY", "client_enquiries", enquiry.id, f"Logged CRM enquiry from {client_name}.")
        return jsonify(enquiry.to_json()), 201
    except Exception as e:
        db.session.rollback()
        return jsonify({"error": "Database Error", "message": str(e)}), 500

@crm_bp.route('/<int:id>', methods=['PUT'])
@jwt_required()
@role_required(['Construction Admin', 'Project Manager'])
def update_enquiry(id):
    enquiry = ClientEnquiry.query.get_or_404(id)
    data = request.get_json() or {}
    
    try:
        if 'client_name' in data:
            enquiry.client_name = data['client_name']
        if 'phone' in data:
            enquiry.phone = data['phone']
        if 'email' in data:
            enquiry.email = data['email']
        if 'enquiry_type' in data:
            enquiry.enquiry_type = data['enquiry_type']
        if 'message' in data:
            enquiry.message = data['message']
        if 'status' in data:
            enquiry.status = data['status']
        if 'follow_up_date' in data:
            enquiry.follow_up_date = datetime.strptime(data['follow_up_date'], '%Y-%m-%d').date() if data['follow_up_date'] else None
        if 'assigned_to_id' in data:
            enquiry.assigned_to_id = data['assigned_to_id']
            
        db.session.commit()
        log_audit(get_jwt_identity(), "UPDATE_CRM_ENQUIRY", "client_enquiries", enquiry.id, f"Updated CRM status to {enquiry.status} for client {enquiry.client_name}.")
        return jsonify(enquiry.to_json()), 200
    except Exception as e:
        db.session.rollback()
        return jsonify({"error": "Database Error", "message": str(e)}), 500
