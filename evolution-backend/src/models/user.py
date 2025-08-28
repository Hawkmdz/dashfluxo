from flask_sqlalchemy import SQLAlchemy
from datetime import datetime
import hashlib
import secrets

db = SQLAlchemy()

class User(db.Model):
    __tablename__ = 'users'
    
    id = db.Column(db.Integer, primary_key=True)
    username = db.Column(db.String(80), unique=True, nullable=False)
    email = db.Column(db.String(120), unique=True, nullable=False)
    password_hash = db.Column(db.String(128), nullable=False)
    salt = db.Column(db.String(32), nullable=False)
    is_active = db.Column(db.Boolean, default=True)
    created_at = db.Column(db.DateTime, default=datetime.utcnow)
    last_login = db.Column(db.DateTime)
    
    def __init__(self, username, email, password):
        self.username = username
        self.email = email
        self.salt = secrets.token_hex(16)
        self.password_hash = self._hash_password(password)
    
    def _hash_password(self, password):
        """Hash da senha com salt"""
        return hashlib.pbkdf2_hmac('sha256', 
                                   password.encode('utf-8'), 
                                   self.salt.encode('utf-8'), 
                                   100000).hex()
    
    def check_password(self, password):
        """Verifica se a senha está correta"""
        return self.password_hash == self._hash_password(password)
    
    def update_last_login(self):
        """Atualiza o timestamp do último login"""
        self.last_login = datetime.utcnow()
    
    def __repr__(self):
        return f'<User {self.username}>'

    def to_dict(self):
        """Converte o usuário para dicionário (sem dados sensíveis)"""
        return {
            'id': self.id,
            'username': self.username,
            'email': self.email,
            'is_active': self.is_active,
            'created_at': self.created_at.isoformat() if self.created_at else None,
            'last_login': self.last_login.isoformat() if self.last_login else None
        }
