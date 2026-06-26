from flask import Blueprint, request, jsonify
from flask_jwt_extended import jwt_required, get_jwt_identity
from models.models import db, Supplier, MaterialRate, PurchaseOrder
from middleware.auth import role_required
from database.connection import log_audit

suppliers_bp = Blueprint('suppliers', __name__)

@suppliers_bp.route('', methods=['GET'])
@jwt_required()
def get_suppliers():
    category = request.args.get('category')
    query = Supplier.query
    if category:
        query = query.filter(Supplier.material_categories.like(f"%{category}%"))
    suppliers = query.all()
    return jsonify([s.to_json() for s in suppliers]), 200

@suppliers_bp.route('/<int:id>', methods=['GET'])
@jwt_required()
def get_supplier_by_id(id):
    supplier = Supplier.query.get_or_404(id)
    return jsonify(supplier.to_json()), 200

@suppliers_bp.route('', methods=['POST'])
@jwt_required()
@role_required(['Construction Admin', 'Procurement Staff'])
def add_supplier():
    data = request.get_json() or {}
    name = data.get('name')
    company_name = data.get('company_name')
    contact_person = data.get('contact_person')
    phone = data.get('phone')
    email = data.get('email')
    address = data.get('address')
    gst_number = data.get('gst_number')
    categories = data.get('material_categories', [])
    rating = data.get('rating', 5.0)
    
    if not name or not company_name or not phone or not email:
        return jsonify({"error": "Validation Error", "message": "Name, company name, phone, and email are required."}), 400
        
    categories_str = ",".join(categories) if isinstance(categories, list) else categories
    
    supplier = Supplier(
        name=name,
        company_name=company_name,
        contact_person=contact_person,
        phone=phone,
        email=email,
        address=address,
        gst_number=gst_number,
        material_categories=categories_str,
        rating=rating,
        status='Active'
    )
    
    try:
        db.session.add(supplier)
        db.session.commit()
        log_audit(get_jwt_identity(), "ADD_SUPPLIER", "suppliers", supplier.id, f"Added supplier {name} ({company_name}).")
        return jsonify(supplier.to_json()), 201
    except Exception as e:
        db.session.rollback()
        return jsonify({"error": "Database Error", "message": str(e)}), 500

@suppliers_bp.route('/<int:id>', methods=['PUT'])
@jwt_required()
@role_required(['Construction Admin', 'Procurement Staff'])
def edit_supplier(id):
    supplier = Supplier.query.get_or_404(id)
    data = request.get_json() or {}
    
    try:
        if 'name' in data:
            supplier.name = data['name']
        if 'company_name' in data:
            supplier.company_name = data['company_name']
        if 'contact_person' in data:
            supplier.contact_person = data['contact_person']
        if 'phone' in data:
            supplier.phone = data['phone']
        if 'email' in data:
            supplier.email = data['email']
        if 'address' in data:
            supplier.address = data['address']
        if 'gst_number' in data:
            supplier.gst_number = data['gst_number']
        if 'material_categories' in data:
            cats = data['material_categories']
            supplier.material_categories = ",".join(cats) if isinstance(cats, list) else cats
        if 'rating' in data:
            supplier.rating = data['rating']
        if 'status' in data:
            supplier.status = data['status']
            
        db.session.commit()
        log_audit(get_jwt_identity(), "UPDATE_SUPPLIER", "suppliers", supplier.id, f"Updated supplier {supplier.name}.")
        return jsonify(supplier.to_json()), 200
    except Exception as e:
        db.session.rollback()
        return jsonify({"error": "Database Error", "message": str(e)}), 500

@suppliers_bp.route('/compare', methods=['GET'])
@jwt_required()
def compare_suppliers():
    """
    Compares suppliers based on the material rates they offer and performance ratings.
    URL parameters: ?material_id=1
    """
    material_id = request.args.get('material_id')
    if not material_id:
        return jsonify({"error": "Query Error", "message": "material_id query parameter is required."}), 400
        
    rates = MaterialRate.query.filter_by(material_id=material_id).all()
    
    comparison_list = []
    for rate in rates:
        supplier = rate.supplier
        # Calculate delivery stats: total POs and total delayed POs
        pos = PurchaseOrder.query.filter_by(supplier_id=supplier.id).all()
        total_pos = len(pos)
        completed_pos = sum(1 for p in pos if p.status == 'Completed')
        
        # Look at delivery delay logs
        delayed_deliveries = 0
        for po in pos:
            for d in po.deliveries:
                if d.status == 'Delayed':
                    delayed_deliveries += 1
                    break # count once per PO
                    
        delivery_accuracy = 100
        if completed_pos > 0:
            delivery_accuracy = max(0, int(((completed_pos - delayed_deliveries) / completed_pos) * 100))
            
        comparison_list.append({
            "supplier_id": supplier.id,
            "supplier_name": supplier.name,
            "company_name": supplier.company_name,
            "rating": float(supplier.rating),
            "rate": float(rate.current_rate),
            "previous_rate": float(rate.previous_rate),
            "unit": rate.material.unit,
            "delivery_accuracy_percent": delivery_accuracy,
            "total_orders": total_pos,
            "gst_number": supplier.gst_number
        })
        
    # Sort by rate ascending (lowest first)
    comparison_list.sort(key=lambda x: x['rate'])
    return jsonify(comparison_list), 200
