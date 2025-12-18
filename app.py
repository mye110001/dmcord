import os
from flask import Flask, render_template, request, redirect, url_for, flash, jsonify
from flask_socketio import SocketIO, emit, join_room
from flask_login import LoginManager, login_user, login_required, logout_user, current_user
from werkzeug.security import generate_password_hash, check_password_hash
from models import db, User, Message, Friend

app = Flask(__name__)
app.config['SECRET_KEY'] = os.environ.get('SECRET_KEY', 'your-secret-key')
app.config['SQLALCHEMY_DATABASE_URI'] = 'sqlite:///chat.db'
app.config['SQLALCHEMY_TRACK_MODIFICATIONS'] = False

db.init_app(app)
socketio = SocketIO(app)

login_manager = LoginManager()
login_manager.init_app(app)
login_manager.login_view = 'login'

@login_manager.user_loader
def load_user(user_id):
    return db.session.get(User, int(user_id))

with app.app_context():
    db.create_all()

@app.route('/')
def index():
    if current_user.is_authenticated:
        return redirect(url_for('main'))
    return redirect(url_for('login'))

@app.route('/register', methods=['GET', 'POST'])
def register():
    if request.method == 'POST':
        username = request.form['username']
        password = request.form['password']
        confirm_password = request.form['confirm_password']

        if password != confirm_password:
            flash('Passwords do not match')
            return redirect(url_for('register'))

        if User.query.filter_by(username=username).first():
            flash('Username already exists')
            return redirect(url_for('register'))

        hashed_password = generate_password_hash(password)
        new_user = User(username=username, password_hash=hashed_password)
        db.session.add(new_user)
        db.session.commit()

        flash('Registration successful! Please log in.')
        return redirect(url_for('login'))

    return render_template('register.html')

@app.route('/login', methods=['GET', 'POST'])
def login():
    if request.method == 'POST':
        username = request.form['username']
        password = request.form['password']

        user = User.query.filter_by(username=username).first()
        if user and check_password_hash(user.password_hash, password):
            login_user(user)
            user.status = 'online'
            db.session.commit()
            return redirect(url_for('main'))
        else:
            flash('Invalid username or password')

    return render_template('login.html')

@app.route('/logout')
@login_required
def logout():
    current_user.status = 'offline'
    db.session.commit()
    logout_user()
    return redirect(url_for('login'))

@app.route('/main')
@login_required
def main():
    return render_template('main.html')

@app.route('/api/friends')
@login_required
def get_friends():
    friends = Friend.query.filter(
        ((Friend.requester_id == current_user.id) | (Friend.addressee_id == current_user.id)) &
        (Friend.status == 'accepted')
    ).all()
    pending_sent = Friend.query.filter_by(requester_id=current_user.id, status='pending').all()
    pending_received = Friend.query.filter_by(addressee_id=current_user.id, status='pending').all()

    friends_list = []
    for f in friends:
        friend_id = f.addressee_id if f.requester_id == current_user.id else f.requester_id
        friend = User.query.get(friend_id)
        friends_list.append({'id': friend.id, 'username': friend.username, 'status': friend.status})

    pending_sent_list = [{'id': User.query.get(f.addressee_id).id, 'username': User.query.get(f.addressee_id).username} for f in pending_sent]
    pending_received_list = [{'id': f.id, 'username': User.query.get(f.requester_id).username} for f in pending_received]

    return jsonify({'friends': friends_list, 'pending_sent': pending_sent_list, 'pending_received': pending_received_list})

@app.route('/api/search_users')
@login_required
def search_users():
    q = request.args.get('q', '')
    users = User.query.filter(User.username.like(f'%{q}%'), User.id != current_user.id).limit(10).all()
    return jsonify([{'id': u.id, 'username': u.username} for u in users])

@app.route('/api/add_friend', methods=['POST'])
@login_required
def add_friend():
    user_id = request.form.get('user_id')
    if not user_id:
        return jsonify({'error': 'user_id required'}), 400
    user_id = int(user_id)
    if user_id == current_user.id:
        return jsonify({'error': 'cannot add self'}), 400
    existing = Friend.query.filter(
        ((Friend.requester_id == current_user.id) & (Friend.addressee_id == user_id)) |
        ((Friend.requester_id == user_id) & (Friend.addressee_id == current_user.id))
    ).first()
    if existing:
        return jsonify({'error': 'already friends or pending'}), 400
    friend = Friend(requester_id=current_user.id, addressee_id=user_id)
    db.session.add(friend)
    db.session.commit()
    return jsonify({'success': True})

@app.route('/api/accept_friend', methods=['POST'])
@login_required
def accept_friend():
    friend_id = request.form.get('friend_id')
    if not friend_id:
        return jsonify({'error': 'friend_id required'}), 400
    friend = Friend.query.filter_by(id=int(friend_id), addressee_id=current_user.id, status='pending').first()
    if not friend:
        return jsonify({'error': 'not found'}), 404
    friend.status = 'accepted'
    db.session.commit()
    return jsonify({'success': True})

@app.route('/api/messages')
@login_required
def get_messages():
    room = request.args.get('room')
    if not room:
        return jsonify({'error': 'room required'}), 400
    messages = Message.query.filter_by(room=room).order_by(Message.created_at).all()
    return jsonify([{
        'id': m.id,
        'sender': m.sender.username,
        'text': m.text,
        'timestamp': m.created_at.strftime('%Y-%m-%d %H:%M:%S')
    } for m in messages])

@socketio.on('connect')
def on_connect(auth=None):
    if current_user.is_authenticated:
        join_room(f"user_{current_user.id}")

@socketio.on('join_dm')
def on_join_dm(data):
    if not current_user.is_authenticated:
        return
    room = data['room']
    join_room(room)

@socketio.on('send_message')
def handle_send_message(data):
    try:
        if not current_user.is_authenticated:
            return
        room = data['room']
        text = data['message']
        new_message = Message(room=room, sender_id=current_user.id, text=text)
        db.session.add(new_message)
        db.session.commit()

        emit('new_message', {
            'sender': current_user.username,
            'message': text,
            'timestamp': new_message.created_at.strftime('%Y-%m-%d %H:%M:%S')
        }, room=room)
    except Exception as e:
        print(f"Error in handle_send_message: {e}")

@socketio.on('call_offer')
def handle_call_offer(data):
    target_id = data['target_id']
    data['from_id'] = current_user.id
    data['from_name'] = User.query.get(current_user.id).username
    emit('call_offer', data, room=f"user_{target_id}")

@socketio.on('call_answer')
def handle_call_answer(data):
    target_id = data['target_id']
    data['from_id'] = current_user.id
    data['from_name'] = User.query.get(current_user.id).username
    emit('call_answer', data, room=f"user_{target_id}")

@socketio.on('ice_candidate')
def handle_ice_candidate(data):
    target_id = data['target_id']
    emit('ice_candidate', data, room=f"user_{target_id}")

@socketio.on('end_call')
def handle_end_call(data):
    target_id = data['target_id']
    emit('end_call', data, room=f"user_{target_id}")

if __name__ == '__main__':
    with app.app_context():
        db.create_all()
    socketio.run(app, host="0.0.0.0", port=int(os.environ.get("PORT", 5000)))