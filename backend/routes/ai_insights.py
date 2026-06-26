from flask import Blueprint, request, jsonify
from flask_jwt_extended import jwt_required, get_jwt_identity
from models.models import db, Project, Supplier, PurchaseOrder, Payment, Delivery, Material, Expense, Attendance, Notification, User, Milestone
from sqlalchemy import func
from datetime import datetime

ai_insights_bp = Blueprint('insights', __name__)

# ----------------- NOTIFICATIONS ENDPOINTS -----------------

@ai_insights_bp.route('/notifications', methods=['GET'])
@jwt_required()
def get_user_notifications():
    user_id = int(get_jwt_identity())
    notifs = Notification.query.filter_by(user_id=user_id).order_by(Notification.created_at.desc()).all()
    return jsonify([n.to_json() for n in notifs]), 200

@ai_insights_bp.route('/notifications/<int:id>/read', methods=['POST'])
@jwt_required()
def mark_notification_read(id):
    user_id = int(get_jwt_identity())
    notif = Notification.query.filter_by(id=id, user_id=user_id).first_or_404()
    notif.status = 'read'
    db.session.commit()
    return jsonify({"message": "Notification marked as read."}), 200

@ai_insights_bp.route('/notifications/read-all', methods=['POST'])
@jwt_required()
def mark_all_notifications_read():
    user_id = int(get_jwt_identity())
    Notification.query.filter_by(user_id=user_id, status='unread').update({Notification.status: 'read'})
    db.session.commit()
    return jsonify({"message": "All notifications marked as read."}), 200


# ----------------- MULTI-ROLE DASHBOARD STATS -----------------

@ai_insights_bp.route('/dashboard/admin', methods=['GET'])
@jwt_required()
def get_admin_dashboard():
    """
    Overview counters for Admin Dashboard.
    """
    total_projects = Project.query.count()
    total_suppliers = Supplier.query.count()
    active_pos = PurchaseOrder.query.filter(PurchaseOrder.status.in_(['Approved', 'Pending Approval'])).count()
    pending_payments = Payment.query.filter(Payment.status.in_(['Pending', 'Overdue'])).count()
    delayed_deliveries = Delivery.query.filter_by(status='Delayed').count()
    
    # Project status groups
    status_summary = db.session.query(
        Project.status, func.count(Project.id)
    ).group_by(Project.status).all()
    status_overview = {status: count for status, count in status_summary}
    
    return jsonify({
        "total_projects": total_projects,
        "total_suppliers": total_suppliers,
        "active_purchase_orders": active_pos,
        "pending_payments": pending_payments,
        "delayed_deliveries": delayed_deliveries,
        "project_status_overview": status_overview
    }), 200

@ai_insights_bp.route('/dashboard/procurement', methods=['GET'])
@jwt_required()
def get_procurement_dashboard():
    """
    Analytics for Procurement Dashboard.
    """
    total_materials = Material.query.count()
    suppliers_count = Supplier.query.count()
    
    # Vendor comparison sample: rank suppliers by rating
    top_vendors = Supplier.query.order_by(Supplier.rating.desc()).limit(5).all()
    
    # Purchase Order trends (monthly totals)
    date_expr = func.strftime('%Y-%m', PurchaseOrder.created_at) if db.engine.name == 'sqlite' else func.date_format(PurchaseOrder.created_at, '%Y-%m')
    po_trends_query = db.session.query(
        date_expr,
        func.sum(PurchaseOrder.total_cost)
    ).filter(PurchaseOrder.status != 'Cancelled').group_by(date_expr).all()
    
    po_trends = [{"month": row[0], "total_amount": float(row[1] or 0)} for row in po_trends_query]
    
    return jsonify({
        "total_materials": total_materials,
        "total_suppliers": suppliers_count,
        "top_rated_vendors": [v.to_json() for v in top_vendors],
        "purchase_trends": po_trends
    }), 200

@ai_insights_bp.route('/dashboard/accounts', methods=['GET'])
@jwt_required()
def get_accounts_dashboard():
    """
    Summarized financials for Accounts Dashboard.
    """
    total_invoiced = db.session.query(func.sum(Payment.amount)).scalar() or 0
    total_paid = db.session.query(func.sum(Payment.amount)).filter_by(status='Paid').scalar() or 0
    total_overdue = db.session.query(func.sum(Payment.amount)).filter_by(status='Overdue').scalar() or 0
    total_pending = db.session.query(func.sum(Payment.amount)).filter_by(status='Pending').scalar() or 0
    
    # Milestone payment tracking
    milestone_summary = db.session.query(
        Milestone.status, func.sum(Milestone.amount)
    ).group_by(Milestone.status).all()
    
    milestones = {status: float(amt or 0) for status, amt in milestone_summary}
    
    return jsonify({
        "total_invoiced": float(total_invoiced),
        "total_paid": float(total_paid),
        "total_pending": float(total_pending),
        "total_overdue": float(total_overdue),
        "milestone_payments": milestones
    }), 200

@ai_insights_bp.route('/dashboard/project/<int:project_id>', methods=['GET'])
@jwt_required()
def get_project_dashboard(project_id):
    """
    KPI summary for a specific Construction Project.
    """
    project = Project.query.get_or_404(project_id)
    
    # Calculate expenses
    total_expenses = db.session.query(func.sum(Expense.amount)).filter_by(project_id=project_id).scalar() or 0
    total_expenses = float(total_expenses)
    
    # Calculate purchase orders
    total_po_cost = db.session.query(func.sum(PurchaseOrder.total_cost)).filter_by(project_id=project_id).filter(PurchaseOrder.status != 'Cancelled').scalar() or 0
    total_po_cost = float(total_po_cost)
    
    # Daily labour presence today
    today = datetime.utcnow().date()
    labour_present_today = Attendance.query.filter_by(project_id=project_id, date=today, status='Present').count()
    
    # Budget usage ratio
    budget = float(project.budget)
    usage_percent = round((total_expenses / budget * 100), 2) if budget > 0 else 0
    
    # Milestone status list
    project_milestones = Milestone.query.filter_by(project_id=project_id).all()
    
    return jsonify({
        "project": project.to_json(),
        "budget": budget,
        "total_expenses": total_expenses,
        "total_purchase_orders": total_po_cost,
        "labour_present_today": labour_present_today,
        "budget_utilization_percent": usage_percent,
        "milestones": [m.to_json() for m in project_milestones]
    }), 200
