import os
import requests
import json
from flask import Blueprint, request, jsonify
from src.models.instance import db, Instance, InstanceMetrics, WebhookEvent
from src.routes.auth import login_required
from datetime import datetime

evolution_bp = Blueprint('evolution', __name__)

# Configurações da Evolution API (devem ser definidas como variáveis de ambiente)
EVOLUTION_API_URL = os.getenv('EVOLUTION_API_URL', 'https://your-evolution-api-url.com')
EVOLUTION_API_KEY = os.getenv('EVOLUTION_API_KEY', 'your-api-key')

@evolution_bp.route('/instances', methods=['POST'])
@login_required
def create_instance():
    """Criar uma nova instância na Evolution API"""
    try:
        data = request.get_json()
        instance_name = data.get('instanceName')
        
        if not instance_name:
            return jsonify({'error': 'instanceName é obrigatório'}), 400
        
        # Verificar se já existe uma instância com este nome
        existing_instance = Instance.query.filter_by(instance_name=instance_name).first()
        if existing_instance:
            return jsonify({'error': 'Já existe uma instância com este nome'}), 400
        
        # Preparar dados para a Evolution API
        evolution_data = {
            'instanceName': instance_name,
            'qrcode': True,
            'webhook': f"{request.host_url}api/evolution/webhook",
            'webhook_by_events': True,
            'events': [
                'MESSAGES_UPSERT',
                'MESSAGES_UPDATE',
                'CONNECTION_UPDATE'
            ]
        }
        
        # Fazer requisição para a Evolution API
        headers = {
            'Content-Type': 'application/json',
            'apikey': EVOLUTION_API_KEY
        }
        
        # Para demonstração, vamos simular a resposta da Evolution API
        # Em produção, descomente as linhas abaixo:
        # response = requests.post(f'{EVOLUTION_API_URL}/instance/create', 
        #                         json=evolution_data, headers=headers)
        # if response.status_code != 201:
        #     return jsonify({'error': 'Erro ao criar instância na Evolution API'}), 500
        # evolution_response = response.json()
        
        # Simulação da resposta da Evolution API
        evolution_response = {
            'instance': {
                'instanceName': instance_name,
                'instanceId': f'evo-{instance_name.lower().replace(" ", "-")}-{datetime.now().strftime("%Y%m%d%H%M%S")}',
                'status': 'created'
            },
            'hash': {
                'apikey': f'api-key-{instance_name.lower().replace(" ", "-")}'
            }
        }
        
        # Salvar instância no banco de dados
        new_instance = Instance(
            instance_name=instance_name,
            instance_id=evolution_response['instance']['instanceId'],
            api_key=evolution_response['hash']['apikey'],
            status='waiting_qr',
            webhook_url=f"{request.host_url}api/evolution/webhook"
        )
        
        db.session.add(new_instance)
        
        # Criar métricas iniciais
        metrics = InstanceMetrics(instance=new_instance)
        db.session.add(metrics)
        
        db.session.commit()
        
        return jsonify({
            'success': True,
            'instance': new_instance.to_dict(),
            'evolution_response': evolution_response
        }), 201
        
    except Exception as e:
        db.session.rollback()
        return jsonify({'error': str(e)}), 500

@evolution_bp.route('/instances/<instance_name>/qrcode', methods=['GET'])
@login_required
def get_qrcode(instance_name):
    """Obter QR code de uma instância"""
    try:
        instance = Instance.query.filter_by(instance_name=instance_name).first()
        if not instance:
            return jsonify({'error': 'Instância não encontrada'}), 404
        
        # Para demonstração, vamos simular a resposta da Evolution API
        # Em produção, descomente as linhas abaixo:
        # headers = {'apikey': instance.api_key}
        # response = requests.get(f'{EVOLUTION_API_URL}/instance/connect/{instance.instance_id}', 
        #                        headers=headers)
        # if response.status_code != 200:
        #     return jsonify({'error': 'Erro ao obter QR code'}), 500
        # qr_data = response.json()
        
        # Simulação da resposta da Evolution API
        qr_data = {
            'pairingCode': 'WZYEH1YY',
            'code': f'evolution-api-{instance.instance_id}-{datetime.now().strftime("%Y%m%d%H%M%S")}',
            'count': 1
        }
        
        return jsonify({
            'success': True,
            'qrcode': qr_data['code'],
            'pairingCode': qr_data['pairingCode']
        })
        
    except Exception as e:
        return jsonify({'error': str(e)}), 500

@evolution_bp.route('/instances/<instance_name>/status', methods=['GET'])
@login_required
def get_instance_status(instance_name):
    """Obter status de uma instância"""
    try:
        instance = Instance.query.filter_by(instance_name=instance_name).first()
        if not instance:
            return jsonify({'error': 'Instância não encontrada'}), 404
        
        # Para demonstração, vamos simular diferentes status
        # Em produção, consulte a Evolution API para obter o status real
        
        return jsonify({
            'success': True,
            'status': instance.status,
            'instance': instance.to_dict()
        })
        
    except Exception as e:
        return jsonify({'error': str(e)}), 500

@evolution_bp.route('/instances/<instance_name>/metrics', methods=['GET'])
@login_required
def get_instance_metrics(instance_name):
    """Obter métricas de uma instância"""
    try:
        instance = Instance.query.filter_by(instance_name=instance_name).first()
        if not instance:
            return jsonify({'error': 'Instância não encontrada'}), 404
        
        metrics = InstanceMetrics.query.filter_by(instance_id=instance.id).first()
        if not metrics:
            # Criar métricas se não existirem
            metrics = InstanceMetrics(instance_id=instance.id)
            db.session.add(metrics)
            db.session.commit()
        
        return jsonify({
            'success': True,
            'metrics': metrics.to_dict()
        })
        
    except Exception as e:
        return jsonify({'error': str(e)}), 500

@evolution_bp.route('/instances', methods=['GET'])
@login_required
def list_instances():
    """Listar todas as instâncias"""
    try:
        instances = Instance.query.all()
        return jsonify({
            'success': True,
            'instances': [instance.to_dict() for instance in instances]
        })
        
    except Exception as e:
        return jsonify({'error': str(e)}), 500

@evolution_bp.route('/webhook', methods=['POST'])
def webhook_receiver():
    """Receber webhooks da Evolution API"""
    try:
        data = request.get_json()
        
        # Salvar evento no banco de dados
        webhook_event = WebhookEvent(
            instance_name=data.get('instance', 'unknown'),
            event_type=data.get('event', 'unknown'),
            event_data=json.dumps(data)
        )
        
        db.session.add(webhook_event)
        
        # Processar evento baseado no tipo
        event_type = data.get('event')
        instance_name = data.get('instance')
        
        if instance_name:
            instance = Instance.query.filter_by(instance_name=instance_name).first()
            if instance:
                metrics = InstanceMetrics.query.filter_by(instance_id=instance.id).first()
                if not metrics:
                    metrics = InstanceMetrics(instance_id=instance.id)
                    db.session.add(metrics)
                
                # Processar diferentes tipos de eventos
                if event_type == 'MESSAGES_UPSERT':
                    message_data = data.get('data', {})
                    if message_data.get('key', {}).get('fromMe'):
                        # Mensagem enviada
                        metrics.messages_sent += 1
                    else:
                        # Mensagem recebida
                        metrics.messages_received += 1
                        
                        # Verificar se é um novo lead (primeira mensagem de um contato)
                        remote_jid = message_data.get('key', {}).get('remoteJid')
                        if remote_jid:
                            # Lógica simplificada para identificar novos leads
                            # Em produção, você pode implementar uma lógica mais sofisticada
                            existing_events = WebhookEvent.query.filter_by(
                                instance_name=instance_name,
                                event_type='MESSAGES_UPSERT'
                            ).filter(
                                WebhookEvent.event_data.contains(remote_jid)
                            ).count()
                            
                            if existing_events == 1:  # Primeira mensagem deste contato
                                metrics.leads_received += 1
                
                elif event_type == 'CONNECTION_UPDATE':
                    connection_data = data.get('data', {})
                    if connection_data.get('state') == 'open':
                        instance.status = 'connected'
                    elif connection_data.get('state') == 'close':
                        instance.status = 'disconnected'
                
                metrics.last_activity = datetime.utcnow()
                instance.updated_at = datetime.utcnow()
        
        webhook_event.processed = True
        db.session.commit()
        
        return jsonify({'success': True, 'message': 'Webhook processado'}), 200
        
    except Exception as e:
        db.session.rollback()
        return jsonify({'error': str(e)}), 500

