from flask import Blueprint, request, jsonify
from flask_jwt_extended import jwt_required, get_jwt_identity
from models.models import db, Payment, Supplier
from middleware.auth import role_required
from database.connection import log_audit
from datetime import datetime
from sqlalchemy import func

payments_bp = Blueprint('payments', __name__)

@payments_bp.route('', methods=['GET'])
@jwt_required()
def get_payments():
    status = request.args.get('status')
    supplier_id = request.args.get('supplier_id')
    
    # Check/Update overdue payments on the fly
    today = datetime.utcnow().date()
    pending_payments = Payment.query.filter_by(status='Pending').all()
    for p in pending_payments:
        if p.due_date < today:
            p.status = 'Overdue'
    db.session.commit()
    
    query = Payment.query
    if status:
        query = query.filter_by(status=status)
    if supplier_id:
        query = query.filter_by(supplier_id=supplier_id)
        
    payments = query.all()
    return jsonify([p.to_json() for p in payments]), 200

@payments_bp.route('/<int:id>', methods=['GET'])
@jwt_required()
def get_payment_by_id(id):
    payment = Payment.query.get_or_404(id)
    return jsonify(payment.to_json()), 200

@payments_bp.route('/<int:id>', methods=['PUT'])
@jwt_required()
@role_required(['Construction Admin', 'Accounts Staff'])
def update_payment(id):
    payment = Payment.query.get_or_404(id)
    data = request.get_json() or {}
    
    try:
        if 'status' in data:
            payment.status = data['status']
            if data['status'] == 'Paid':
                payment.paid_date = datetime.strptime(data.get('paid_date', datetime.utcnow().strftime('%Y-%m-%d')), '%Y-%m-%d').date()
                payment.payment_mode = data.get('payment_mode', 'Bank Transfer')
        if 'due_date' in data:
            payment.due_date = datetime.strptime(data['due_date'], '%Y-%m-%d').date()
        if 'amount' in data:
            payment.amount = data['amount']
            
        db.session.commit()
        log_audit(get_jwt_identity(), "UPDATE_PAYMENT", "payments", payment.id, f"Updated payment status to {payment.status} for invoice {payment.invoice_number}.")
        return jsonify(payment.to_json()), 200
    except Exception as e:
        db.session.rollback()
        return jsonify({"error": "Database Error", "message": str(e)}), 500

@payments_bp.route('/stats', methods=['GET'])
@jwt_required()
def get_payment_stats():
    """
    Computes summary metrics for Accounts Dashboard.
    """
    # Force check overdue status
    today = datetime.utcnow().date()
    Payment.query.filter(Payment.status == 'Pending', Payment.due_date < today).update({Payment.status: 'Overdue'})
    db.session.commit()
    
    total_paid = db.session.query(func.sum(Payment.amount)).filter_by(status='Paid').scalar() or 0
    total_pending = db.session.query(func.sum(Payment.amount)).filter_by(status='Pending').scalar() or 0
    total_overdue = db.session.query(func.sum(Payment.amount)).filter_by(status='Overdue').scalar() or 0
    
    paid_count = Payment.query.filter_by(status='Paid').count()
    pending_count = Payment.query.filter_by(status='Pending').count()
    overdue_count = Payment.query.filter_by(status='Overdue').count()
    
    return jsonify({
        "total_paid": float(total_paid),
        "total_pending": float(total_pending),
        "total_overdue": float(total_overdue),
        "paid_count": paid_count,
        "pending_count": pending_count,
        "overdue_count": overdue_count
    }), 200
