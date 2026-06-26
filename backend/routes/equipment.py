from flask import Blueprint, request, jsonify
from flask_jwt_extended import jwt_required, get_jwt_identity
from models.models import db, Equipment, Notification, User
from middleware.auth import role_required
from database.connection import log_audit
from datetime import datetime, timedelta

equipment_bp = Blueprint('equipment', __name__)

@equipment_bp.route('', methods=['GET'])
@jwt_required()
def get_equipment():
    project_id = request.args.get('project_id')
    status = request.args.get('status')
    
    # Check for upcoming service dates (next 7 days) and raise alerts
    today = datetime.utcnow().date()
    warning_date = today + timedelta(days=7)
    upcoming_services = Equipment.query.filter(
        Equipment.service_date.between(today, warning_date)
    ).all()
    
    for eq in upcoming_services:
        notif_msg = f"Equipment Service Warning: '{eq.name}' (S/N: {eq.serial_number}) is due for maintenance service on {eq.service_date}."
        managers = User.query.filter(User.role_id.in_([1, 2, 3])).all()
        for mgr in managers:
            already_notified = Notification.query.filter_by(
                user_id=mgr.id,
                title="Equipment Maintenance Notice",
                message=notif_msg,
                status='unread'
            ).first()
            if not already_notified:
                notif = Notification(
                    user_id=mgr.id,
                    title="Equipment Maintenance Notice",
                    message=notif_msg,
                    status='unread'
                )
                db.session.add(notif)
    db.session.commit()
    
    query = Equipment.query
    if project_id:
        query = query.filter_by(project_id=project_id)
    if status:
        query = query.filter_by(repair_status=status)
        
    equipments = query.all()
    return jsonify([eq.to_json() for eq in equipments]), 200

@equipment_bp.route('/<int:id>', methods=['GET'])
@jwt_required()
def get_equipment_by_id(id):
    eq = Equipment.query.get_or_404(id)
    return jsonify(eq.to_json()), 200

@equipment_bp.route('', methods=['POST'])
@jwt_required()
@role_required(['Construction Admin', 'Project Manager', 'Site Engineer'])
def add_equipment():
    data = request.get_json() or {}
    name = data.get('name')
    model = data.get('model')
    serial_number = data.get('serial_number')
    project_id = data.get('project_id')
    service_date_str = data.get('service_date')
    repair_status = data.get('repair_status', 'Available')
    usage_hours = float(data.get('usage_hours', 0))
    
    if not name:
        return jsonify({"error": "Validation Error", "message": "Equipment Name is required."}), 400
        
    try:
        service_date = datetime.strptime(service_date_str, '%Y-%m-%d').date() if service_date_str else None
        
        equipment = Equipment(
            name=name,
            model=model,
            serial_number=serial_number,
            project_id=project_id,
            service_date=service_date,
            repair_status=repair_status,
            usage_hours=usage_hours
        )
        db.session.add(equipment)
        db.session.commit()
        
        log_audit(get_jwt_identity(), "ADD_EQUIPMENT", "equipment", equipment.id, f"Registered machinery {name}.")
        return jsonify(equipment.to_json()), 201
    except Exception as e:
        db.session.rollback()
        return jsonify({"error": "Conflict", "message": f"Serial number may already exist or DB error: {e}"}), 409

@equipment_bp.route('/<int:id>', methods=['PUT'])
@jwt_required()
@role_required(['Construction Admin', 'Project Manager', 'Site Engineer'])
def update_equipment(id):
    equipment = Equipment.query.get_or_404(id)
    data = request.get_json() or {}
    
    try:
        if 'name' in data:
            equipment.name = data['name']
        if 'model' in data:
            equipment.model = data['model']
        if 'serial_number' in data:
            equipment.serial_number = data['serial_number']
        if 'project_id' in data:
            equipment.project_id = data['project_id']
        if 'service_date' in data:
            equipment.service_date = datetime.strptime(data['service_date'], '%Y-%m-%d').date() if data['service_date'] else None
        if 'repair_status' in data:
            equipment.repair_status = data['repair_status']
        if 'usage_hours' in data:
            equipment.usage_hours = data['usage_hours']
            
        db.session.commit()
        log_audit(get_jwt_identity(), "UPDATE_EQUIPMENT", "equipment", equipment.id, f"Updated machinery log for {equipment.name}.")
        return jsonify(equipment.to_json()), 200
    except Exception as e:
        db.session.rollback()
        return jsonify({"error": "Database Error", "message": str(e)}), 500
