import os
from datetime import timedelta
from dotenv import load_dotenv

# Load environmental variables from .env
load_dotenv()

BASE_DIR = os.path.abspath(os.path.dirname(__file__))

class Config:
    SECRET_KEY = os.environ.get('SECRET_KEY', 'construction-vendor-system-super-secret-key')
    JWT_SECRET_KEY = os.environ.get('JWT_SECRET_KEY', 'jwt-construction-vendor-key-1928374')
    
    # Database Configuration: MySQL default, SQLite fallback
    # To connect to MySQL, user can provide DATABASE_URL=mysql+pymysql://username:password@localhost/construction_vendor_db
    # Otherwise, it falls back to SQLite vendor_management.db inside the backend directory.
    SQLALCHEMY_DATABASE_URI = os.environ.get('DATABASE_URL') or \
        'sqlite:///' + os.path.join(BASE_DIR, 'vendor_management.db')
        
    SQLALCHEMY_TRACK_MODIFICATIONS = False
    
    # Session / Token Expiry
    JWT_ACCESS_TOKEN_EXPIRES = timedelta(hours=8)
    
    # CORS
    CORS_HEADERS = 'Content-Type'
