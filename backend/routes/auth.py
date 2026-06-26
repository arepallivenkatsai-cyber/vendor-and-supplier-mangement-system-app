from flask import Blueprint, request, jsonify
from flask_jwt_extended import create_access_token, jwt_required, get_jwt_identity
from models.models import db, User, Role
from database.connection import log_audit

auth_bp = Blueprint('auth', __name__)

@auth_bp.route('/login', methods=['POST'])
def login():
    data = request.get_json() or {}
    username = data.get('username')
    password = data.get('password')
    
    if not username or not password:
        return jsonify({"error": "Missing credentials", "message": "Username and password are required."}), 400
        
    user = User.query.filter_by(username=username).first()
    if not user or not user.is_active or not user.check_password(password):
        return jsonify({"error": "Invalid credentials", "message": "Wrong username or password."}), 401
        
    # Generate token with additional claims
    claims = {"role": user.role.name, "username": user.username}
    token = create_access_token(identity=str(user.id), additional_claims=claims)
    
    # Audit trail
    log_audit(user.id, "LOGIN", "users", user.id, f"User {user.username} logged in successfully.")
    
    return jsonify({
        "token": token,
        "user": user.to_json()
    }), 200

@auth_bp.route('/profile', methods=['GET'])
@jwt_required()
def profile():
    user_id = get_jwt_identity()
    user = User.query.get(user_id)
    if not user:
        return jsonify({"error": "Not Found", "message": "User session not found."}), 404
        
    return jsonify(user.to_json()), 200

@auth_bp.route('/register', methods=['POST'])
@jwt_required()
def register():
    # Only Admin can create new users
    current_user_id = get_jwt_identity()
    creator = User.query.get(current_user_id)
    if not creator or creator.role.name != 'Construction Admin':
        return jsonify({"error": "Forbidden", "message": "Only Construction Admin can register new users."}), 403
        
    data = request.get_json() or {}
    username = data.get('username')
    email = data.get('email')
    password = data.get('password')
    role_id = data.get('role_id')
    
    if not username or not email or not password or not role_id:
        return jsonify({"error": "Validation Error", "message": "All fields are required."}), 400
        
    if User.query.filter_by(username=username).first() or User.query.filter_by(email=email).first():
        return jsonify({"error": "Conflict", "message": "Username or Email already exists."}), 409
        
    user = User(username=username, email=email, role_id=role_id, is_active=True)
    user.set_password(password)
    
    db.session.add(user)
    db.session.commit()
    
    log_audit(creator.id, "CREATE_USER", "users", user.id, f"Registered new user {username} with role {user.role.name}.")
    
    return jsonify({"message": "User registered successfully", "user": user.to_json()}), 201

@auth_bp.route('/roles', methods=['GET'])
@jwt_required()
def get_roles():
    roles = Role.query.all()
    return jsonify([r.to_json() for r in roles]), 200

@auth_bp.route('/users', methods=['GET'])
@jwt_required()
def get_users():
    users = User.query.all()
    return jsonify([u.to_json() for u in users]), 200
