import os
import re
from models.models import db, Role, User, Supplier, Material, Project
from sqlalchemy import text

def init_db(app):
    db.init_app(app)
    
    with app.app_context():
        # Auto-create tables if they don't exist
        db.create_all()
        
        # Check if we need to seed
        if Role.query.count() == 0:
            print("Database is empty. Starting seed process...")
            
            # 1. Execute Seed SQL File
            seed_file_path = os.path.join(os.path.abspath(os.path.dirname(__file__)), 'seed.sql')
            if os.path.exists(seed_file_path):
                print(f"Reading seed data from {seed_file_path}")
                with open(seed_file_path, 'r', encoding='utf-8') as f:
                    content = f.read()
                    # Split statements by semicolon, avoiding inside text
                    statements = re.split(r';(?=(?:[^\']*\'[^\']*\')*[^\']*$)', content)
                    for statement in statements:
                        # Clean SQL comments line-by-line
                        lines = [line.strip() for line in statement.split('\n') if not line.strip().startswith('--')]
                        statement = ' '.join(lines).strip()
                        
                        if not statement or statement.startswith('USE') or statement.startswith('CREATE DATABASE'):
                            continue
                        try:
                            db.session.execute(text(statement))
                        except Exception as e:
                            print(f"Skipping seed query due to error: {e}")
                db.session.commit()
            
            # 2. Seed Default Users with secure hashes
            seed_users = [
                {"username": "admin", "email": "admin@construction.com", "password": "admin123", "role_name": "Construction Admin"},
                {"username": "manager", "email": "pm@construction.com", "password": "manager123", "role_name": "Project Manager"},
                {"username": "engineer", "email": "engineer@construction.com", "password": "engineer123", "role_name": "Site Engineer"},
                {"username": "procurement", "email": "procure@construction.com", "password": "procure123", "role_name": "Procurement Staff"},
                {"username": "accounts", "email": "accounts@construction.com", "password": "account123", "role_name": "Accounts Staff"},
                {"username": "owner", "email": "owner@construction.com", "password": "owner123", "role_name": "Owner"},
                {"username": "supplier", "email": "supplier@construction.com", "password": "supplier123", "role_name": "Supplier"},
                {"username": "contractor", "email": "contractor@construction.com", "password": "contractor123", "role_name": "Contractor"},
                {"username": "supervisor", "email": "supervisor@construction.com", "password": "super123", "role_name": "Labour Supervisor"}
            ]
            
            for u_data in seed_users:
                role = Role.query.filter_by(name=u_data["role_name"]).first()
                if role:
                    user = User(
                        username=u_data["username"],
                        email=u_data["email"],
                        role_id=role.id,
                        is_active=True
                    )
                    user.set_password(u_data["password"])
                    db.session.add(user)
            
            db.session.commit()
            print("Database seeding completed successfully!")
        else:
            print("Database already contains records. Skipping seed process.")
            
def log_audit(user_id, action, table_name, record_id, details=None):
    """Utility helper to log system audits."""
    from models.models import AuditLog
    try:
        log = AuditLog(
            user_id=user_id,
            action=action,
            table_name=table_name,
            record_id=record_id,
            details=details
        )
        db.session.add(log)
        db.session.commit()
    except Exception as e:
        print(f"Error logging audit: {e}")
        db.session.rollback()
