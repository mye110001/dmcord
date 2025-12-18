const socket = io();
let currentRoom = null;
let currentFriendId = null;
let currentFriendName = null;

socket.on('connect', () => console.log('Connected to server'));
socket.on('disconnect', () => {
    console.log('Disconnected from server');
    if (currentRoom) {
        socket.emit('send_message', {room: currentRoom, message: `${currentFriendName} disconnected`});
    }
});

async function loadFriends() {
    const res = await fetch('/api/friends');
    const data = await res.json();
    const friendsList = document.getElementById('friends-list');
    friendsList.innerHTML = '';
    // Friends
    data.friends.forEach(f => {
        const div = document.createElement('div');
        div.className = 'friend';
        div.textContent = `${f.username} (${f.status})`;
        div.onclick = () => selectDM(f.id, f.username);
        friendsList.appendChild(div);
    });
    // Pending received
    data.pending_received.forEach(f => {
        const div = document.createElement('div');
        div.className = 'pending';
        div.innerHTML = `${f.username} <button onclick="acceptFriend(${f.id})">Accept</button>`;
        friendsList.appendChild(div);
    });
    // Pending sent
    data.pending_sent.forEach(f => {
        const div = document.createElement('div');
        div.className = 'pending';
        div.textContent = `${f.username} (sent)`;
        friendsList.appendChild(div);
    });
}

function selectDM(friendId, username) {
    currentFriendId = friendId;
    currentFriendName = username;
    currentRoom = `dm:${Math.min(currentUserId, friendId)}_${Math.max(currentUserId, friendId)}`;
    document.getElementById('chat-header').textContent = username;
    document.getElementById('call-btn').style.display = 'inline';
    loadMessages();
    socket.emit('join_dm', {room: currentRoom});
}

async function loadMessages() {
    if (!currentRoom) return;
    const res = await fetch(`/api/messages?room=${currentRoom}`);
    const messages = await res.json();
    const messagesDiv = document.getElementById('messages');
    messagesDiv.innerHTML = '';
    messages.forEach((m, index) => {
        const div = document.createElement('div');
        div.className = 'flex items-start space-x-3 animate-fadeIn';
        div.style.animationDelay = `${index * 0.05}s`;
        div.innerHTML = `
            <div class="w-10 h-10 bg-gradient-to-br from-purple-600 to-pink-600 rounded-full flex items-center justify-center flex-shrink-0 shadow-lg">🚀</div>
            <div class="flex-1">
                <div class="flex items-baseline space-x-2">
                    <span class="font-semibold">${m.sender}</span>
                    <span class="text-xs text-gray-500">${m.timestamp}</span>
                </div>
                <div class="text-gray-300 mt-1 bg-gray-800/30 rounded-lg px-3 py-2 inline-block">${m.text}</div>
            </div>
        `;
        messagesDiv.appendChild(div);
    });
}

document.getElementById('send-btn').onclick = () => {
    const input = document.getElementById('message-input');
    const message = input.value.trim();
    if (message && currentRoom) {
        socket.emit('send_message', {room: currentRoom, message});
        input.value = '';
    }
};

socket.on('new_message', (data) => {
    if (currentRoom) {
        const messagesDiv = document.getElementById('messages');
        const div = document.createElement('div');
        div.className = 'flex items-start space-x-3 animate-fadeIn';
        div.innerHTML = `
            <div class="w-10 h-10 bg-gradient-to-br from-purple-600 to-pink-600 rounded-full flex items-center justify-center flex-shrink-0 shadow-lg">🚀</div>
            <div class="flex-1">
                <div class="flex items-baseline space-x-2">
                    <span class="font-semibold">${data.sender}</span>
                    <span class="text-xs text-gray-500">${data.timestamp}</span>
                </div>
                <div class="text-gray-300 mt-1 bg-gray-800/30 rounded-lg px-3 py-2 inline-block">${data.message}</div>
            </div>
        `;
        messagesDiv.appendChild(div);
        messagesDiv.scrollTop = messagesDiv.scrollHeight;
    }
});

// Search and add friend
document.getElementById('friends-tab').onclick = async () => {
    const search = prompt('Search user:');
    if (search) {
        const res = await fetch(`/api/search_users?q=${search}`);
        const users = await res.json();
        if (users.length > 0) {
            const user = users[0];
            const formData = new FormData();
            formData.append('user_id', user.id);
            await fetch('/api/add_friend', {method: 'POST', body: formData});
            loadFriends();
        } else {
            alert('This user is not yet in dmcord');
        }
    }
};

async function acceptFriend(friendId) {
    const formData = new FormData();
    formData.append('friend_id', friendId);
    await fetch('/api/accept_friend', {method: 'POST', body: formData});
    loadFriends();
}

loadFriends();