from flask import Blueprint, request, jsonify
from flask_jwt_extended import jwt_required, get_jwt_identity
from models.models import db, Expense, Project, Notification, User
from middleware.auth import role_required
from database.connection import log_audit
from datetime import datetime
from sqlalchemy import func

expenses_bp = Blueprint('expenses', __name__)

@expenses_bp.route('', methods=['GET'])
@jwt_required()
def get_expenses():
    project_id = request.args.get('project_id')
    category = request.args.get('category')
    
    query = Expense.query
    if project_id:
        query = query.filter_by(project_id=project_id)
    if category:
        query = query.filter_by(category=category)
        
    expenses = query.all()
    return jsonify([e.to_json() for e in expenses]), 200

@expenses_bp.route('/<int:id>', methods=['GET'])
@jwt_required()
def get_expense_by_id(id):
    expense = Expense.query.get_or_404(id)
    return jsonify(expense.to_json()), 200

@expenses_bp.route('', methods=['POST'])
@jwt_required()
@role_required(['Construction Admin', 'Project Manager', 'Accounts Staff'])
def record_expense():
    data = request.get_json() or {}
    project_id = data.get('project_id')
    category = data.get('category')
    amount = float(data.get('amount', 0))
    date_str = data.get('date')
    description = data.get('description')
    
    if not project_id or not category or not amount or not date_str:
        return jsonify({"error": "Validation Error", "message": "Project, Category, Amount, and Date are required."}), 400
        
    project = Project.query.get(project_id)
    if not project:
        return jsonify({"error": "Not Found", "message": "Project not found."}), 404
        
    try:
        date = datetime.strptime(date_str, '%Y-%m-%d').date()
        recorded_by_id = int(get_jwt_identity())
        
        expense = Expense(
            project_id=project_id,
            category=category,
            amount=amount,
            date=date,
            description=description,
            recorded_by_id=recorded_by_id
        )
        db.session.add(expense)
        
        # Check if project budget is exceeded with this new expense
        total_expenses = db.session.query(func.sum(Expense.amount)).filter_by(project_id=project_id).scalar() or 0
        new_total = float(total_expenses) + amount
        
        budget_overrun = False
        if new_total > float(project.budget):
            budget_overrun = True
            
            # Send Notification to Admin & Project Manager
            notif_msg = f"Project '{project.name}' actual expenses of ₹{new_total:.2f} have exceeded the budget limit of ₹{project.budget:.2f}!"
            managers = User.query.filter(User.role_id.in_([1, 2])).all()
            for mgr in managers:
                notif = Notification(
                    user_id=mgr.id,
                    title="Budget Overrun Critical Alert",
                    message=notif_msg,
                    status='unread'
                )
                db.session.add(notif)
                
        db.session.commit()
        log_audit(recorded_by_id, "RECORD_EXPENSE", "expenses", expense.id, f"Logged expense category {category} of {amount} for Project {project.name}.")
        
        exp_json = expense.to_json()
        if budget_overrun:
            exp_json["budget_warning"] = "Warning: Total actual expenses exceed project budget."
            
        return jsonify(exp_json), 201
    except Exception as e:
        db.session.rollback()
        return jsonify({"error": "Database Error", "message": str(e)}), 500

@expenses_bp.route('/analysis/<int:project_id>', methods=['GET'])
@jwt_required()
def get_expense_analysis(project_id):
    """
    Returns expenses breakdown by category for charts, and budget utilization.
    """
    project = Project.query.get_or_404(project_id)
    
    # Get total spent
    total_spent = db.session.query(func.sum(Expense.amount)).filter_by(project_id=project_id).scalar() or 0
    total_spent = float(total_spent)
    
    # Get breakdown by category
    categories_data = db.session.query(
        Expense.category, func.sum(Expense.amount)
    ).filter_by(project_id=project_id).group_by(Expense.category).all()
    
    breakdown = []
    for cat, amt in categories_data:
        breakdown.append({
            "category": cat,
            "amount": float(amt),
            "percentage": round((float(amt) / total_spent * 100), 2) if total_spent > 0 else 0
        })
        
    return jsonify({
        "project_id": project_id,
        "project_name": project.name,
        "budget": float(project.budget),
        "total_spent": total_spent,
        "remaining_budget": max(0, float(project.budget) - total_spent),
        "utilization_percentage": round((total_spent / float(project.budget) * 100), 2) if float(project.budget) > 0 else 0,
        "breakdown": breakdown
    }), 200
