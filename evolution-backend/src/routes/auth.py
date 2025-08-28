from flask import Blueprint, request, jsonify, session
from models.user import User, db
from functools import wraps
import secrets

auth_bp = Blueprint('auth', __name__)

def login_required(f):
    """Decorator para verificar se o usuário está logado"""
    @wraps(f)
    def decorated_function(*args, **kwargs):
        if 'user_id' not in session:
            return jsonify({
                'success': False,
                'error': 'Acesso negado. Faça login para continuar.',
                'code': 'UNAUTHORIZED'
            }), 401
        return f(*args, **kwargs)
    return decorated_function

@auth_bp.route('/login', methods=['POST'])
def login():
    """Endpoint de login"""
    try:
        data = request.get_json()
        
        if not data:
            return jsonify({
                'success': False,
                'error': 'Dados não fornecidos'
            }), 400
        
        username = data.get('username', '').strip()
        password = data.get('password', '')
        
        if not username or not password:
            return jsonify({
                'success': False,
                'error': 'Usuário e senha são obrigatórios'
            }), 400
        
        # Buscar usuário no banco
        user = User.query.filter_by(username=username).first()
        
        if not user or not user.check_password(password):
            return jsonify({
                'success': False,
                'error': 'Usuário ou senha incorretos'
            }), 401
        
        if not user.is_active:
            return jsonify({
                'success': False,
                'error': 'Conta desativada. Entre em contato com o administrador.'
            }), 401
        
        # Atualizar último login
        user.update_last_login()
        db.session.commit()
        
        # Criar sessão
        session['user_id'] = user.id
        session['username'] = user.username
        session.permanent = True
        
        return jsonify({
            'success': True,
            'message': 'Login realizado com sucesso',
            'user': user.to_dict()
        })
        
    except Exception as e:
        return jsonify({
            'success': False,
            'error': f'Erro interno do servidor: {str(e)}'
        }), 500

@auth_bp.route('/logout', methods=['POST'])
@login_required
def logout():
    """Endpoint de logout"""
    try:
        session.clear()
        return jsonify({
            'success': True,
            'message': 'Logout realizado com sucesso'
        })
    except Exception as e:
        return jsonify({
            'success': False,
            'error': f'Erro ao fazer logout: {str(e)}'
        }), 500

@auth_bp.route('/check', methods=['GET'])
def check_auth():
    """Verifica se o usuário está autenticado"""
    try:
        if 'user_id' not in session:
            return jsonify({
                'success': False,
                'authenticated': False,
                'message': 'Usuário não autenticado'
            })
        
        user = User.query.get(session['user_id'])
        if not user or not user.is_active:
            session.clear()
            return jsonify({
                'success': False,
                'authenticated': False,
                'message': 'Sessão inválida'
            })
        
        return jsonify({
            'success': True,
            'authenticated': True,
            'user': user.to_dict()
        })
        
    except Exception as e:
        return jsonify({
            'success': False,
            'error': f'Erro ao verificar autenticação: {str(e)}'
        }), 500

@auth_bp.route('/register', methods=['POST'])
def register():
    """Endpoint de registro (apenas para desenvolvimento/teste)"""
    try:
        data = request.get_json()
        
        if not data:
            return jsonify({
                'success': False,
                'error': 'Dados não fornecidos'
            }), 400
        
        username = data.get('username', '').strip()
        email = data.get('email', '').strip()
        password = data.get('password', '')
        
        if not username or not email or not password:
            return jsonify({
                'success': False,
                'error': 'Usuário, email e senha são obrigatórios'
            }), 400
        
        # Verificar se usuário já existe
        existing_user = User.query.filter(
            (User.username == username) | (User.email == email)
        ).first()
        
        if existing_user:
            return jsonify({
                'success': False,
                'error': 'Usuário ou email já cadastrado'
            }), 409
        
        # Criar novo usuário
        new_user = User(username=username, email=email, password=password)
        db.session.add(new_user)
        db.session.commit()
        
        return jsonify({
            'success': True,
            'message': 'Usuário criado com sucesso',
            'user': new_user.to_dict()
        }), 201
        
    except Exception as e:
        db.session.rollback()
        return jsonify({
            'success': False,
            'error': f'Erro ao criar usuário: {str(e)}'
        }), 500

