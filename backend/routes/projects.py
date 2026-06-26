from flask import Blueprint, request, jsonify
from flask_jwt_extended import jwt_required, get_jwt_identity
from models.models import db, Project, User
from middleware.auth import role_required
from database.connection import log_audit
from datetime import datetime

projects_bp = Blueprint('projects', __name__)

@projects_bp.route('', methods=['GET'])
@jwt_required()
def get_projects():
    status_filter = request.args.get('status')
    query = Project.query
    if status_filter:
        query = query.filter_by(status=status_filter)
    projects = query.all()
    return jsonify([p.to_json() for p in projects]), 200

@projects_bp.route('/<int:id>', methods=['GET'])
@jwt_required()
def get_project_by_id(id):
    project = Project.query.get_or_404(id)
    return jsonify(project.to_json()), 200

@projects_bp.route('', methods=['POST'])
@jwt_required()
@role_required(['Construction Admin', 'Project Manager'])
def create_project():
    data = request.get_json() or {}
    name = data.get('name')
    client_name = data.get('client_name')
    location = data.get('location')
    start_date_str = data.get('start_date')
    end_date_str = data.get('end_date')
    budget = data.get('budget', 0.00)
    assigned_staff_id = data.get('assigned_staff_id')
    status = data.get('status', 'Planning')
    
    if not name or not client_name or not location or not start_date_str:
        return jsonify({"error": "Validation Error", "message": "Name, client, location, and start date are required."}), 400
        
    try:
        start_date = datetime.strptime(start_date_str, '%Y-%m-%d').date()
        end_date = datetime.strptime(end_date_str, '%Y-%m-%d').date() if end_date_str else None
        
        project = Project(
            name=name,
            client_name=client_name,
            location=location,
            start_date=start_date,
            end_date=end_date,
            budget=budget,
            status=status,
            assigned_staff_id=assigned_staff_id
        )
        db.session.add(project)
        db.session.commit()
        
        # Log action
        log_audit(get_jwt_identity(), "CREATE_PROJECT", "projects", project.id, f"Created project {name} with budget {budget}.")
        
        return jsonify(project.to_json()), 201
    except Exception as e:
        db.session.rollback()
        return jsonify({"error": "Database Error", "message": str(e)}), 500

@projects_bp.route('/<int:id>', methods=['PUT'])
@jwt_required()
@role_required(['Construction Admin', 'Project Manager'])
def update_project(id):
    project = Project.query.get_or_404(id)
    data = request.get_json() or {}
    
    try:
        if 'name' in data:
            project.name = data['name']
        if 'client_name' in data:
            project.client_name = data['client_name']
        if 'location' in data:
            project.location = data['location']
        if 'start_date' in data:
            project.start_date = datetime.strptime(data['start_date'], '%Y-%m-%d').date()
        if 'end_date' in data:
            project.end_date = datetime.strptime(data['end_date'], '%Y-%m-%d').date() if data['end_date'] else None
        if 'budget' in data:
            project.budget = data['budget']
        if 'status' in data:
            project.status = data['status']
        if 'assigned_staff_id' in data:
            project.assigned_staff_id = data['assigned_staff_id']
            
        db.session.commit()
        log_audit(get_jwt_identity(), "UPDATE_PROJECT", "projects", project.id, f"Updated project {project.name}.")
        return jsonify(project.to_json()), 200
    except Exception as e:
        db.session.rollback()
        return jsonify({"error": "Database Error", "message": str(e)}), 500

@projects_bp.route('/<int:id>', methods=['DELETE'])
@jwt_required()
@role_required(['Construction Admin'])
def delete_project(id):
    project = Project.query.get_or_404(id)
    name = project.name
    try:
        db.session.delete(project)
        db.session.commit()
        log_audit(get_jwt_identity(), "DELETE_PROJECT", "projects", id, f"Deleted project {name}.")
        return jsonify({"message": f"Project '{name}' deleted successfully."}), 200
    except Exception as e:
        db.session.rollback()
        return jsonify({"error": "Database Error", "message": str(e)}), 500
