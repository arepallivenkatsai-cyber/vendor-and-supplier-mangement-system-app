from functools import wraps
from flask import jsonify
from flask_jwt_extended import verify_jwt_in_request, get_jwt, get_jwt_identity
from models.models import User

def role_required(allowed_roles):
    """
    Decorator to restrict access to endpoints based on user roles.
    Accepts a list of strings representing allowed roles.
    Example: @role_required(['Construction Admin', 'Project Manager'])
    """
    if isinstance(allowed_roles, str):
        allowed_roles = [allowed_roles]
        
    def decorator(fn):
        @wraps(fn)
        def wrapper(*args, **kwargs):
            try:
                # Decodes and validates JWT token
                verify_jwt_in_request()
                claims = get_jwt()
                user_role = claims.get('role', None)
                
                if not user_role:
                    # Fallback to DB check if claim is missing
                    user_id = get_jwt_identity()
                    user = User.query.get(user_id)
                    if user and user.role:
                        user_role = user.role.name
                        
                if user_role not in allowed_roles:
                    return jsonify({
                        "error": "Forbidden",
                        "message": f"Access denied. User role '{user_role}' does not have permission for this resource."
                    }), 403
                    
                return fn(*args, **kwargs)
            except Exception as e:
                return jsonify({
                    "error": "Unauthorized",
                    "message": str(e)
                }), 401
        return wrapper
    return decorator
