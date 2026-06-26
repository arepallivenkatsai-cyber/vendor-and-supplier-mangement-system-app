from flask import Blueprint, request, jsonify
from flask_jwt_extended import jwt_required, get_jwt_identity
from models.models import db, Labour, Attendance, Project
from middleware.auth import role_required
from database.connection import log_audit
from datetime import datetime
from sqlalchemy import func

labour_bp = Blueprint('labour', __name__)

@labour_bp.route('', methods=['GET'])
@jwt_required()
def get_labour():
    trade = request.args.get('trade')
    query = Labour.query
    if trade:
        query = query.filter_by(trade=trade)
    labourers = query.all()
    return jsonify([l.to_json() for l in labourers]), 200

@labour_bp.route('/<int:id>', methods=['GET'])
@jwt_required()
def get_labour_by_id(id):
    lab = Labour.query.get_or_404(id)
    return jsonify(lab.to_json()), 200

@labour_bp.route('', methods=['POST'])
@jwt_required()
@role_required(['Construction Admin', 'Project Manager', 'Labour Supervisor'])
def add_labour():
    data = request.get_json() or {}
    name = data.get('name')
    daily_wage = data.get('daily_wage', 0.00)
    overtime_rate = data.get('overtime_rate', 0.00)
    trade = data.get('trade')
    supervisor_id = data.get('supervisor_id') or get_jwt_identity()
    
    if not name or not trade:
        return jsonify({"error": "Validation Error", "message": "Labour Name and Trade are required."}), 400
        
    labour = Labour(
        name=name,
        daily_wage=daily_wage,
        overtime_rate=overtime_rate,
        trade=trade,
        supervisor_id=supervisor_id,
        status='Active'
    )
    
    try:
        db.session.add(labour)
        db.session.commit()
        log_audit(get_jwt_identity(), "ADD_LABOUR", "labour", labour.id, f"Added labourer {name} (Trade: {trade}).")
        return jsonify(labour.to_json()), 201
    except Exception as e:
        db.session.rollback()
        return jsonify({"error": "Database Error", "message": str(e)}), 500

@labour_bp.route('/<int:id>', methods=['PUT'])
@jwt_required()
@role_required(['Construction Admin', 'Project Manager', 'Labour Supervisor'])
def update_labour(id):
    lab = Labour.query.get_or_404(id)
    data = request.get_json() or {}
    
    try:
        if 'name' in data:
            lab.name = data['name']
        if 'daily_wage' in data:
            lab.daily_wage = data['daily_wage']
        if 'overtime_rate' in data:
            lab.overtime_rate = data['overtime_rate']
        if 'trade' in data:
            lab.trade = data['trade']
        if 'supervisor_id' in data:
            lab.supervisor_id = data['supervisor_id']
        if 'status' in data:
            lab.status = data['status']
            
        db.session.commit()
        log_audit(get_jwt_identity(), "UPDATE_LABOUR", "labour", lab.id, f"Updated labourer {lab.name} profile.")
        return jsonify(lab.to_json()), 200
    except Exception as e:
        db.session.rollback()
        return jsonify({"error": "Database Error", "message": str(e)}), 500

# ----------------- ATTENDANCE SECTION -----------------

@labour_bp.route('/attendance', methods=['GET'])
@jwt_required()
def get_attendance():
    date_str = request.args.get('date')
    project_id = request.args.get('project_id')
    
    query = Attendance.query
    if date_str:
        date = datetime.strptime(date_str, '%Y-%m-%d').date()
        query = query.filter_by(date=date)
    if project_id:
        query = query.filter_by(project_id=project_id)
        
    records = query.all()
    return jsonify([r.to_json() for r in records]), 200

@labour_bp.route('/attendance', methods=['POST'])
@jwt_required()
@role_required(['Construction Admin', 'Site Engineer', 'Labour Supervisor'])
def submit_attendance():
    """
    Submits attendance list for multiple labourers on a specific date and project.
    Payload:
    {
       "project_id": 1,
       "date": "2026-06-16",
       "attendance": [
          {"labour_id": 1, "status": "Present", "overtime_hours": 1.5},
          {"labour_id": 2, "status": "Absent", "overtime_hours": 0.0}
       ]
    }
    """
    data = request.get_json() or {}
    project_id = data.get('project_id')
    date_str = data.get('date')
    records = data.get('attendance', [])
    
    if not project_id or not date_str or not records:
        return jsonify({"error": "Validation Error", "message": "Project, Date, and Attendance records are required."}), 400
        
    try:
        date = datetime.strptime(date_str, '%Y-%m-%d').date()
        
        for rec in records:
            labour_id = rec.get('labour_id')
            status = rec.get('status', 'Present') # Present, Absent, Half Day
            overtime = float(rec.get('overtime_hours', 0.0))
            
            # Check if record already exists, update if yes, create if no
            att = Attendance.query.filter_by(labour_id=labour_id, date=date).first()
            if att:
                att.status = status
                att.overtime_hours = overtime
                att.project_id = project_id
            else:
                att = Attendance(
                    labour_id=labour_id,
                    date=date,
                    status=status,
                    overtime_hours=overtime,
                    project_id=project_id
                )
                db.session.add(att)
                
        db.session.commit()
        log_audit(get_jwt_identity(), "SUBMIT_ATTENDANCE", "attendance", project_id, f"Submitted attendance sheet for project ID {project_id} on {date_str}.")
        return jsonify({"message": "Attendance records saved successfully."}), 200
    except Exception as e:
        db.session.rollback()
        return jsonify({"error": "Database Error", "message": str(e)}), 500

# ----------------- WAGE REPORTS SECTION -----------------

@labour_bp.route('/wage-report', methods=['GET'])
@jwt_required()
def get_wage_report():
    """
    Calculates monthly or custom date range wages for labourers.
    Query parameters: ?start_date=2026-06-01&end_date=2026-06-30
    """
    start_str = request.args.get('start_date')
    end_str = request.args.get('end_date')
    project_id = request.args.get('project_id')
    
    if not start_str or not end_str:
        return jsonify({"error": "Query Error", "message": "start_date and end_date parameters are required."}), 400
        
    try:
        start_date = datetime.strptime(start_str, '%Y-%m-%d').date()
        end_date = datetime.strptime(end_str, '%Y-%m-%d').date()
        
        # Build query
        query = Attendance.query.filter(Attendance.date.between(start_date, end_date))
        if project_id:
            query = query.filter_by(project_id=project_id)
            
        records = query.all()
        
        # Group calculations by labourer
        wage_report = {}
        for r in records:
            lab_id = r.labour_id
            if lab_id not in wage_report:
                wage_report[lab_id] = {
                    "labour_id": lab_id,
                    "labour_name": r.labour.name,
                    "trade": r.labour.trade,
                    "daily_wage": float(r.labour.daily_wage),
                    "overtime_rate": float(r.labour.overtime_rate),
                    "days_present": 0,
                    "days_half": 0,
                    "days_absent": 0,
                    "total_overtime_hours": 0.0,
                    "total_wage": 0.0
                }
                
            entry = wage_report[lab_id]
            if r.status == 'Present':
                entry["days_present"] += 1
                entry["total_wage"] += entry["daily_wage"]
            elif r.status == 'Half Day':
                entry["days_half"] += 1
                entry["total_wage"] += (entry["daily_wage"] * 0.5)
            else:
                entry["days_absent"] += 1
                
            entry["total_overtime_hours"] += float(r.overtime_hours)
            entry["total_wage"] += float(r.overtime_hours) * entry["overtime_rate"]
            
        # Format output
        report_list = list(wage_report.values())
        for rep in report_list:
            rep["total_wage"] = round(rep["total_wage"], 2)
            
        return jsonify(report_list), 200
    except Exception as e:
        return jsonify({"error": "Reporting Error", "message": str(e)}), 500
