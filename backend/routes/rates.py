from flask import Blueprint, request, jsonify
from flask_jwt_extended import jwt_required, get_jwt_identity
from models.models import db, Material, MaterialRate, Supplier
from middleware.auth import role_required
from database.connection import log_audit
from datetime import datetime

rates_bp = Blueprint('rates', __name__)

@rates_bp.route('/materials', methods=['GET'])
@jwt_required()
def get_materials():
    materials = Material.query.all()
    return jsonify([m.to_json() for m in materials]), 200

@rates_bp.route('/materials', methods=['POST'])
@jwt_required()
@role_required(['Construction Admin', 'Procurement Staff'])
def add_material():
    data = request.get_json() or {}
    name = data.get('name')
    category = data.get('category')
    unit = data.get('unit')
    description = data.get('description')
    
    if not name or not category or not unit:
        return jsonify({"error": "Validation Error", "message": "Name, category and unit are required."}), 400
        
    material = Material(name=name, category=category, unit=unit, description=description)
    try:
        db.session.add(material)
        db.session.commit()
        log_audit(get_jwt_identity(), "CREATE_MATERIAL", "materials", material.id, f"Created material {name}.")
        return jsonify(material.to_json()), 201
    except Exception as e:
        db.session.rollback()
        return jsonify({"error": "Conflict", "message": "Material name may already exist."}), 409

@rates_bp.route('', methods=['GET'])
@jwt_required()
def get_rates():
    rates = MaterialRate.query.all()
    return jsonify([r.to_json() for r in rates]), 200

@rates_bp.route('', methods=['POST'])
@jwt_required()
@role_required(['Construction Admin', 'Procurement Staff'])
def add_or_update_rate():
    data = request.get_json() or {}
    material_id = data.get('material_id')
    supplier_id = data.get('supplier_id')
    new_rate = data.get('rate')
    effective_date_str = data.get('effective_date')
    
    if not material_id or not supplier_id or new_rate is None:
        return jsonify({"error": "Validation Error", "message": "material_id, supplier_id, and rate are required."}), 400
        
    effective_date = datetime.strptime(effective_date_str, '%Y-%m-%d').date() if effective_date_str else datetime.utcnow().date()
    
    # Check if rate already exists
    rate_record = MaterialRate.query.filter_by(material_id=material_id, supplier_id=supplier_id).first()
    
    try:
        if rate_record:
            # Update existing
            rate_record.previous_rate = rate_record.current_rate
            rate_record.current_rate = new_rate
            rate_record.effective_date = effective_date
            action = "UPDATE_RATE"
            details = f"Updated rate of material {rate_record.material.name} from supplier {rate_record.supplier.name} to {new_rate}."
        else:
            # Create new
            rate_record = MaterialRate(
                material_id=material_id,
                supplier_id=supplier_id,
                current_rate=new_rate,
                previous_rate=0.00,
                effective_date=effective_date
            )
            db.session.add(rate_record)
            action = "CREATE_RATE"
            details = f"Set initial rate of material ID {material_id} from supplier ID {supplier_id} to {new_rate}."
            
        db.session.commit()
        log_audit(get_jwt_identity(), action, "material_rates", rate_record.id, details)
        return jsonify(rate_record.to_json()), 200
    except Exception as e:
        db.session.rollback()
        return jsonify({"error": "Database Error", "message": str(e)}), 500

@rates_bp.route('/recommendation', methods=['GET'])
@jwt_required()
def get_best_suppliers():
    """
    AI Recommendation algorithm:
    Finds the cheapest suppliers for each material, weighted with supplier rating.
    Score = (1 / current_rate) * 70% + (rating / 5) * 30%
    """
    materials = Material.query.all()
    recommendations = []
    
    for mat in materials:
        rates = MaterialRate.query.filter_by(material_id=mat.id).all()
        if not rates:
            continue
            
        best_rate = None
        best_score = -1
        
        for r in rates:
            rate_val = float(r.current_rate)
            rating_val = float(r.supplier.rating) if r.supplier.rating else 5.0
            
            # Simple scoring: lower rate is better, higher rating is better
            # Normalize rate: compare it to other rates for same material
            # Score = (Min Rate / Rate) * 70 + (Rating / 5) * 30
            # For a single comparison, let's find min rate
            min_rate = min(float(x.current_rate) for x in rates)
            
            score = (min_rate / rate_val) * 70.0 + (rating_val / 5.0) * 30.0
            
            if score > best_score:
                best_score = score
                best_rate = r
                
        if best_rate:
            recommendations.append({
                "material_id": mat.id,
                "material_name": mat.name,
                "category": mat.category,
                "unit": mat.unit,
                "best_supplier_id": best_rate.supplier_id,
                "best_supplier_name": best_rate.supplier.name,
                "company_name": best_rate.supplier.company_name,
                "best_rate": float(best_rate.current_rate),
                "rating": float(best_rate.supplier.rating),
                "score": round(best_score, 2)
            })
            
    return jsonify(recommendations), 200

@rates_bp.route('/trends/<int:material_id>', methods=['GET'])
@jwt_required()
def get_rate_trends(material_id):
    """
    Generates historical price trends for a material.
    In a real app, this reads from an audit or history table.
    We'll construct a mock historical data structure based on previous_rate and current_rate
    to simulate price trend lines.
    """
    rates = MaterialRate.query.filter_by(material_id=material_id).all()
    trends = []
    
    for r in rates:
        trends.append({
            "supplier_name": r.supplier.name,
            "history": [
                {"date": "2026-04-01", "rate": float(r.previous_rate) if float(r.previous_rate) > 0 else float(r.current_rate) * 0.95},
                {"date": "2026-05-01", "rate": float(r.previous_rate) if float(r.previous_rate) > 0 else float(r.current_rate) * 0.98},
                {"date": r.effective_date.isoformat(), "rate": float(r.current_rate)}
            ]
        })
    return jsonify(trends), 200
