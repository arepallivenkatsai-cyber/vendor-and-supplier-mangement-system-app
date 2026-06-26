import os
import logging
from flask import Flask, jsonify
from flask_jwt_extended import JWTManager
from flask_cors import CORS

from config import Config
from database.connection import init_db
from models.models import db, User

# Configure loggers
logging.basicConfig(level=logging.INFO, format='%(asctime)s %(levelname)s: %(message)s')

def create_app(config_class=Config):
    app = Flask(__name__)
    app.config.from_object(config_class)
    
    # 1. CORS Setup
    CORS(app, resources={r"/api/*": {"origins": "*"}})
    
    # 2. JWT Manager Setup
    jwt = JWTManager(app)
    
    # Set JWT claim loaders to inject roles and username
    @jwt.additional_claims_loader
    def add_claims_to_access_token(identity):
        user = User.query.get(int(identity))
        if user:
            return {
                "role": user.role.name,
                "username": user.username
            }
        return {}
        
    # 3. Database Initialize
    init_db(app)
    
    # 4. Import & Register Blueprints
    from routes.auth import auth_bp
    from routes.projects import projects_bp
    from routes.suppliers import suppliers_bp
    from routes.rates import rates_bp
    from routes.po import po_bp
    from routes.payments import payments_bp
    from routes.deliveries import deliveries_bp
    from routes.labour import labour_bp
    from routes.expenses import expenses_bp
    from routes.CRM import crm_bp
    from routes.milestones import milestones_bp
    from routes.equipment import equipment_bp
    from routes.ai_insights import ai_insights_bp
    from routes.reports import reports_bp
    
    app.register_blueprint(auth_bp, url_prefix='/api/auth')
    app.register_blueprint(projects_bp, url_prefix='/api/projects')
    app.register_blueprint(suppliers_bp, url_prefix='/api/suppliers')
    app.register_blueprint(rates_bp, url_prefix='/api/rates')
    app.register_blueprint(po_bp, url_prefix='/api/purchase-orders')
    app.register_blueprint(payments_bp, url_prefix='/api/payments')
    app.register_blueprint(deliveries_bp, url_prefix='/api/deliveries')
    app.register_blueprint(labour_bp, url_prefix='/api/labour')
    app.register_blueprint(expenses_bp, url_prefix='/api/expenses')
    app.register_blueprint(crm_bp, url_prefix='/api/crm')
    app.register_blueprint(milestones_bp, url_prefix='/api/milestones')
    app.register_blueprint(equipment_bp, url_prefix='/api/equipment')
    app.register_blueprint(ai_insights_bp, url_prefix='/api/insights')
    app.register_blueprint(reports_bp, url_prefix='/api/reports')
    
    # 5. Global Error Handling
    @app.errorhandler(400)
    def bad_request(error):
        return jsonify({"error": "Bad Request", "message": str(error.description or "Malformed request payload.")}), 400
        
    @app.errorhandler(404)
    def not_found(error):
        return jsonify({"error": "Not Found", "message": "The requested resource could not be found."}), 404
        
    @app.errorhandler(405)
    def method_not_allowed(error):
        return jsonify({"error": "Method Not Allowed", "message": "The HTTP method is not allowed for this endpoint."}), 405
        
    @app.errorhandler(500)
    def internal_error(error):
        app.logger.error(f"Server Error: {error}")
        return jsonify({"error": "Internal Server Error", "message": "An unexpected error occurred on the server."}), 500
        
    @app.route('/health', methods=['GET'])
    def health_check():
        return jsonify({"status": "healthy", "database": str(db.engine.url.drivername)}), 200
        
    return app

if __name__ == '__main__':
    app = create_app()
    port = int(os.environ.get('PORT', 5000))
    app.run(host='0.0.0.0', port=port, debug=True)
