from flask import Blueprint, request, jsonify
from flask_jwt_extended import jwt_required, get_jwt_identity
from models.models import db, Milestone, Project, Notification, User
from middleware.auth import role_required
from database.connection import log_audit
from datetime import datetime

milestones_bp = Blueprint('milestones', __name__)

@milestones_bp.route('', methods=['GET'])
@jwt_required()
def get_milestones():
    project_id = request.args.get('project_id')
    status = request.args.get('status')
    
    # Auto mark milestones as overdue
    today = datetime.utcnow().date()
    pending = Milestone.query.filter(Milestone.status != 'Paid').all()
    for m in pending:
        if m.due_date < today and m.status != 'Overdue':
            m.status = 'Overdue'
            # Trigger alert notification
            notif_msg = f"Milestone '{m.milestone_name}' for Project '{m.project.name}' is overdue! Due date: {m.due_date}."
            managers = User.query.filter(User.role_id.in_([1, 2, 5])).all()
            for mgr in managers:
                notif = Notification(
                    user_id=mgr.id,
                    title="Milestone Overdue Alert",
                    message=notif_msg,
                    status='unread'
                )
                db.session.add(notif)
    db.session.commit()
    
    query = Milestone.query
    if project_id:
        query = query.filter_by(project_id=project_id)
    if status:
        query = query.filter_by(status=status)
        
    milestones = query.all()
    return jsonify([m.to_json() for m in milestones]), 200

@milestones_bp.route('/<int:id>', methods=['GET'])
@jwt_required()
def get_milestone_by_id(id):
    milestone = Milestone.query.get_or_404(id)
    return jsonify(milestone.to_json()), 200

@milestones_bp.route('', methods=['POST'])
@jwt_required()
@role_required(['Construction Admin', 'Project Manager'])
def create_milestone():
    data = request.get_json() or {}
    project_id = data.get('project_id')
    milestone_name = data.get('milestone_name')
    amount = float(data.get('amount', 0))
    due_date_str = data.get('due_date')
    status = data.get('status', 'Pending')
    
    if not project_id or not milestone_name or not amount or not due_date_str:
        return jsonify({"error": "Validation Error", "message": "Project, Milestone Name, Amount, and Due Date are required."}), 400
        
    project = Project.query.get(project_id)
    if not project:
        return jsonify({"error": "Not Found", "message": "Project not found."}), 404
        
    try:
        due_date = datetime.strptime(due_date_str, '%Y-%m-%d').date()
        milestone = Milestone(
            project_id=project_id,
            milestone_name=milestone_name,
            amount=amount,
            due_date=due_date,
            status=status
        )
        db.session.add(milestone)
        db.session.commit()
        
        log_audit(get_jwt_identity(), "CREATE_MILESTONE", "milestones", milestone.id, f"Created milestone '{milestone_name}' for Project {project.name}.")
        return jsonify(milestone.to_json()), 201
    except Exception as e:
        db.session.rollback()
        return jsonify({"error": "Database Error", "message": str(e)}), 500

@milestones_bp.route('/<int:id>', methods=['PUT'])
@jwt_required()
@role_required(['Construction Admin', 'Project Manager', 'Accounts Staff'])
def update_milestone(id):
    milestone = Milestone.query.get_or_404(id)
    data = request.get_json() or {}
    
    try:
        if 'milestone_name' in data:
            milestone.milestone_name = data['milestone_name']
        if 'amount' in data:
            milestone.amount = data['amount']
        if 'due_date' in data:
            milestone.due_date = datetime.strptime(data['due_date'], '%Y-%m-%d').date()
        if 'status' in data:
            milestone.status = data['status']
            
        db.session.commit()
        log_audit(get_jwt_identity(), "UPDATE_MILESTONE", "milestones", milestone.id, f"Updated milestone '{milestone.milestone_name}' status to {milestone.status}.")
        return jsonify(milestone.to_json()), 200
    except Exception as e:
        db.session.rollback()
        return jsonify({"error": "Database Error", "message": str(e)}), 500
