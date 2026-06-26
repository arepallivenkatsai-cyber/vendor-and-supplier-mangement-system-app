from flask import Blueprint, request, Response, send_file, jsonify
from flask_jwt_extended import jwt_required
from models.models import db, Supplier, PurchaseOrder, Payment, Project
from services.pdf_generator import generate_pdf_report
import csv
import io

reports_bp = Blueprint('reports', __name__)

# ----------------- SUPPLIERS REPORT -----------------

@reports_bp.route('/suppliers/csv', methods=['GET'])
@jwt_required()
def export_suppliers_csv():
    suppliers = Supplier.query.all()
    
    output = io.StringIO()
    writer = csv.writer(output)
    
    # Headers
    writer.writerow(['Supplier Name', 'Company Name', 'Contact Person', 'Phone', 'Email', 'GST Number', 'Rating', 'Status'])
    
    for s in suppliers:
        writer.writerow([s.name, s.company_name, s.contact_person, s.phone, s.email, s.gst_number, float(s.rating), s.status])
        
    response = Response(output.getvalue(), mimetype='text/csv')
    response.headers['Content-Disposition'] = 'attachment; filename=suppliers_report.csv'
    return response

@reports_bp.route('/suppliers/pdf', methods=['GET'])
@jwt_required()
def export_suppliers_pdf():
    suppliers = Supplier.query.all()
    
    headers = ['Supplier Name', 'Company Name', 'Phone', 'Email', 'GST', 'Rating']
    rows = []
    for s in suppliers:
        rows.append([s.name, s.company_name, s.phone, s.email, s.gst_number or 'N/A', f"{float(s.rating):.1f}"])
        
    pdf_data = generate_pdf_report("Vendor & Supplier Performance Report", headers, rows)
    return send_file(
        io.BytesIO(pdf_data),
        mimetype='application/pdf',
        as_attachment=True,
        download_name='suppliers_performance_report.pdf'
    )


# ----------------- PURCHASE ORDERS REPORT -----------------

@reports_bp.route('/purchase-orders/csv', methods=['GET'])
@jwt_required()
def export_po_csv():
    pos = PurchaseOrder.query.all()
    
    output = io.StringIO()
    writer = csv.writer(output)
    writer.writerow(['PO Number', 'Project Name', 'Supplier Name', 'Total Cost', 'Delivery Date', 'Status', 'Created At'])
    
    for p in pos:
        writer.writerow([p.po_number, p.project.name, p.supplier.name, float(p.total_cost), p.delivery_date.isoformat(), p.status, p.created_at.isoformat()])
        
    response = Response(output.getvalue(), mimetype='text/csv')
    response.headers['Content-Disposition'] = 'attachment; filename=purchase_orders_report.csv'
    return response

@reports_bp.route('/purchase-orders/pdf', methods=['GET'])
@jwt_required()
def export_po_pdf():
    pos = PurchaseOrder.query.all()
    
    headers = ['PO Number', 'Project', 'Supplier', 'Cost', 'Delivery Date', 'Status']
    rows = []
    for p in pos:
        rows.append([p.po_number, p.project.name, p.supplier.name, f"₹{float(p.total_cost):,.2f}", p.delivery_date.isoformat(), p.status])
        
    pdf_data = generate_pdf_report("Purchase Orders Master Report", headers, rows)
    return send_file(
        io.BytesIO(pdf_data),
        mimetype='application/pdf',
        as_attachment=True,
        download_name='purchase_orders_report.pdf'
    )


# ----------------- PAYMENTS REPORT -----------------

@reports_bp.route('/payments/csv', methods=['GET'])
@jwt_required()
def export_payments_csv():
    payments = Payment.query.all()
    
    output = io.StringIO()
    writer = csv.writer(output)
    writer.writerow(['Invoice Number', 'PO Number', 'Supplier Name', 'Amount', 'Due Date', 'Paid Date', 'Mode', 'Status'])
    
    for p in payments:
        writer.writerow([
            p.invoice_number,
            p.purchase_order.po_number if p.purchase_order else 'Direct',
            p.supplier.name,
            float(p.amount),
            p.due_date.isoformat(),
            p.paid_date.isoformat() if p.paid_date else 'Unpaid',
            p.payment_mode or 'N/A',
            p.status
        ])
        
    response = Response(output.getvalue(), mimetype='text/csv')
    response.headers['Content-Disposition'] = 'attachment; filename=payments_ledger_report.csv'
    return response

@reports_bp.route('/payments/pdf', methods=['GET'])
@jwt_required()
def export_payments_pdf():
    payments = Payment.query.all()
    
    headers = ['Invoice No', 'Supplier', 'Amount', 'Due Date', 'Paid Date', 'Status']
    rows = []
    for p in payments:
        rows.append([
            p.invoice_number,
            p.supplier.name,
            f"₹{float(p.amount):,.2f}",
            p.due_date.isoformat(),
            p.paid_date.isoformat() if p.paid_date else 'N/A',
            p.status
        ])
        
    pdf_data = generate_pdf_report("Accounts Payable Ledger Report", headers, rows)
    return send_file(
        io.BytesIO(pdf_data),
        mimetype='application/pdf',
        as_attachment=True,
        download_name='payments_ledger_report.pdf'
    )


# ----------------- PROJECTS SUMMARY REPORT -----------------

@reports_bp.route('/projects/csv', methods=['GET'])
@jwt_required()
def export_projects_csv():
    projects = Project.query.all()
    
    output = io.StringIO()
    writer = csv.writer(output)
    writer.writerow(['Project Name', 'Client Name', 'Location', 'Start Date', 'Budget', 'Status'])
    
    for p in projects:
        writer.writerow([p.name, p.client_name, p.location, p.start_date.isoformat(), float(p.budget), p.status])
        
    response = Response(output.getvalue(), mimetype='text/csv')
    response.headers['Content-Disposition'] = 'attachment; filename=projects_summary.csv'
    return response

@reports_bp.route('/projects/pdf', methods=['GET'])
@jwt_required()
def export_projects_pdf():
    projects = Project.query.all()
    
    headers = ['Project Name', 'Client Name', 'Location', 'Budget', 'Status']
    rows = []
    for p in projects:
        rows.append([p.name, p.client_name, p.location, f"₹{float(p.budget):,.2f}", p.status])
        
    pdf_data = generate_pdf_report("Construction Projects Summary Report", headers, rows)
    return send_file(
        io.BytesIO(pdf_data),
        mimetype='application/pdf',
        as_attachment=True,
        download_name='projects_summary_report.pdf'
    )
