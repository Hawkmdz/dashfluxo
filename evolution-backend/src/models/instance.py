from src.models.user import db
from datetime import datetime

class Instance(db.Model):
    __tablename__ = 'instances'
    
    id = db.Column(db.Integer, primary_key=True)
    instance_name = db.Column(db.String(100), unique=True, nullable=False)
    instance_id = db.Column(db.String(100), unique=True, nullable=True)
    api_key = db.Column(db.String(200), nullable=True)
    status = db.Column(db.String(50), default='created')
    webhook_url = db.Column(db.String(200), nullable=True)
    created_at = db.Column(db.DateTime, default=datetime.utcnow)
    updated_at = db.Column(db.DateTime, default=datetime.utcnow, onupdate=datetime.utcnow)
    
    # Relacionamento com métricas
    metrics = db.relationship('InstanceMetrics', backref='instance', lazy=True, cascade='all, delete-orphan')
    
    def to_dict(self):
        return {
            'id': self.id,
            'instance_name': self.instance_name,
            'instance_id': self.instance_id,
            'status': self.status,
            'created_at': self.created_at.isoformat() if self.created_at else None,
            'updated_at': self.updated_at.isoformat() if self.updated_at else None
        }

class InstanceMetrics(db.Model):
    __tablename__ = 'instance_metrics'
    
    id = db.Column(db.Integer, primary_key=True)
    instance_id = db.Column(db.Integer, db.ForeignKey('instances.id'), nullable=False)
    messages_sent = db.Column(db.Integer, default=0)
    messages_received = db.Column(db.Integer, default=0)
    leads_received = db.Column(db.Integer, default=0)
    last_activity = db.Column(db.DateTime, default=datetime.utcnow)
    
    def to_dict(self):
        return {
            'messages_sent': self.messages_sent,
            'messages_received': self.messages_received,
            'leads_received': self.leads_received,
            'last_activity': self.last_activity.isoformat() if self.last_activity else None
        }

class WebhookEvent(db.Model):
    __tablename__ = 'webhook_events'
    
    id = db.Column(db.Integer, primary_key=True)
    instance_name = db.Column(db.String(100), nullable=False)
    event_type = db.Column(db.String(50), nullable=False)
    event_data = db.Column(db.Text, nullable=True)
    processed = db.Column(db.Boolean, default=False)
    created_at = db.Column(db.DateTime, default=datetime.utcnow)
    
    def to_dict(self):
        return {
            'id': self.id,
            'instance_name': self.instance_name,
            'event_type': self.event_type,
            'event_data': self.event_data,
            'processed': self.processed,
            'created_at': self.created_at.isoformat() if self.created_at else None
        }

