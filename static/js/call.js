let localStream;
let peerConnection;
let inCall = false;
let incomingCallData = null;
let isMuted = false;

function showCallOverlay(type, name) {
    const overlay = document.getElementById('call-overlay');
    const header = document.getElementById('call-header-text');
    const status = document.getElementById('call-status');
    const acceptBtn = document.getElementById('accept-btn');
    const declineBtn = document.getElementById('decline-btn');
    const hangupBtn = document.getElementById('hangup-btn');
    const muteBtn = document.getElementById('mute-btn');
    const screenShareBtn = document.getElementById('screen-share-btn');

    if (!overlay || !header || !status || !acceptBtn || !declineBtn || !hangupBtn || !muteBtn || !screenShareBtn) {
        console.error('Call overlay elements not found');
        return;
    }

    if (type === 'outgoing') {
        header.textContent = `Calling ${name}`;
        status.textContent = 'Ringing...';
        acceptBtn.style.display = 'none';
        declineBtn.style.display = 'none';
        hangupBtn.style.display = 'inline';
        muteBtn.style.display = 'none';
        screenShareBtn.style.display = 'none';
    } else if (type === 'incoming') {
        header.textContent = `Incoming Call from ${name}`;
        status.textContent = 'Ringing...';
        acceptBtn.style.display = 'inline';
        declineBtn.style.display = 'inline';
        hangupBtn.style.display = 'none';
        muteBtn.style.display = 'none';
        screenShareBtn.style.display = 'none';
    } else if (type === 'connected') {
        header.textContent = `Call with ${name}`;
        status.textContent = 'Connected';
        acceptBtn.style.display = 'none';
        declineBtn.style.display = 'none';
        hangupBtn.style.display = 'inline';
        muteBtn.style.display = 'inline';
        screenShareBtn.style.display = 'inline';
    }

    overlay.classList.add('show');
}

function hideCallOverlay() {
    const overlay = document.getElementById('call-overlay');
    if (overlay) {
        overlay.classList.remove('show');
    }
}

function acceptCall() {
    if (incomingCallData) {
        proceedAcceptCall(incomingCallData);
        incomingCallData = null;
    }
}

function declineCall() {
    if (incomingCallData) {
        socket.emit('end_call', {target_id: incomingCallData.from_id});
        incomingCallData = null;
        hideCallOverlay();
    }
}

function toggleMute() {
    if (localStream) {
        isMuted = !isMuted;
        localStream.getAudioTracks()[0].enabled = !isMuted;
        document.getElementById('mute-btn').textContent = isMuted ? 'Unmute' : 'Mute';
    }
}

async function startScreenShare() {
    try {
        const screenStream = await navigator.mediaDevices.getDisplayMedia({video: true});
        screenStream.getVideoTracks().forEach(track => {
            peerConnection.addTrack(track, screenStream);
        });
        console.log('Screen sharing started');
    } catch (e) {
        console.error('Error starting screen share:', e);
    }
}

window.addEventListener('DOMContentLoaded', () => {
    document.getElementById('call-btn').onclick = async () => {
        console.log('Call button clicked, inCall:', inCall, 'currentFriendId:', currentFriendId);
        if (inCall) {
            endCall();
            return;
        }
        if (currentFriendId == currentUserId) {
            alert("Cannot call yourself. Open another browser window with a different user account to test voice calls.");
            return;
        }
        startCall();
    };

    document.getElementById('accept-btn').onclick = acceptCall;
    document.getElementById('decline-btn').onclick = declineCall;
    document.getElementById('hangup-btn').onclick = endCall;
    document.getElementById('mute-btn').onclick = toggleMute;
    document.getElementById('screen-share-btn').onclick = startScreenShare;
});

async function startCall() {
    try {
        console.log('Starting call to', currentFriendId);
        localStream = await navigator.mediaDevices.getUserMedia({audio: {noiseSuppression: false, echoCancellation: true}});
        console.log('Got local stream');
        peerConnection = new RTCPeerConnection({iceServers: [{urls: 'stun:stun.l.google.com:19302'}]});
        localStream.getTracks().forEach(track => peerConnection.addTrack(track, localStream));

        peerConnection.onicecandidate = (event) => {
            if (event.candidate) {
                console.log('Sending ICE candidate');
                socket.emit('ice_candidate', {target_id: currentFriendId, candidate: event.candidate});
            }
        };

        peerConnection.ontrack = (event) => {
            console.log('Received remote track');
            const remoteAudio = new Audio();
            remoteAudio.srcObject = event.streams[0];
            remoteAudio.play();
        };

        const offer = await peerConnection.createOffer();
        await peerConnection.setLocalDescription(offer);
        console.log('Created offer, sending');

        socket.emit('call_offer', {target_id: currentFriendId, offer});

        inCall = true;
        const callBtn = document.getElementById('call-btn');
        if (callBtn) callBtn.textContent = 'End Call';
        showCallOverlay('outgoing', currentFriendName);
    } catch (e) {
        console.error('Error starting call:', e);
        inCall = false;
        const callBtn = document.getElementById('call-btn');
        if (callBtn) callBtn.textContent = 'Call';
        hideCallOverlay();
    }
}

socket.on('call_offer', async (data) => {
    console.log('Received call offer from', data.from_id);
    incomingCallData = data;
    showCallOverlay('incoming', data.from_name);
});

async function proceedAcceptCall(data) {
    try {
        console.log('Accepting call');
        localStream = await navigator.mediaDevices.getUserMedia({audio: {noiseSuppression: false, echoCancellation: true}});
        console.log('Got local stream for answer');
        peerConnection = new RTCPeerConnection({iceServers: [{urls: 'stun:stun.l.google.com:19302'}]});
        localStream.getTracks().forEach(track => peerConnection.addTrack(track, localStream));

        peerConnection.onicecandidate = (event) => {
            if (event.candidate) {
                console.log('Sending ICE candidate from answerer');
                socket.emit('ice_candidate', {target_id: data.from_id, candidate: event.candidate});
            }
        };

        peerConnection.ontrack = (event) => {
            console.log('Received remote track in answerer');
            const remoteAudio = new Audio();
            remoteAudio.srcObject = event.streams[0];
            remoteAudio.play();
        };

        await peerConnection.setRemoteDescription(new RTCSessionDescription(data.offer));
        const answer = await peerConnection.createAnswer();
        await peerConnection.setLocalDescription(answer);
        console.log('Created answer, sending');

        socket.emit('call_answer', {target_id: data.from_id, answer});

        inCall = true;
        document.getElementById('call-btn').textContent = 'End Call';
        showCallOverlay('connected', data.from_name);
    } catch (e) {
        console.error('Error accepting call:', e);
        inCall = false;
        document.getElementById('call-btn').textContent = 'Call';
        hideCallOverlay();
    }
}

socket.on('call_answer', async (data) => {
    console.log('Received call answer');
    await peerConnection.setRemoteDescription(new RTCSessionDescription(data.answer));
    showCallOverlay('connected', currentFriendName);
});

socket.on('ice_candidate', async (data) => {
    console.log('Received ICE candidate');
    if (peerConnection) {
        await peerConnection.addIceCandidate(new RTCIceCandidate(data.candidate));
    }
});

socket.on('end_call', () => {
    endCall();
});

function endCall() {
    console.log('Ending call');
    try {
        if (peerConnection) {
            peerConnection.close();
            peerConnection = null;
        }
    } catch (e) {
        console.error('Error closing peerConnection:', e);
    }
    try {
        if (localStream) {
            localStream.getTracks().forEach(track => track.stop());
            localStream = null;
        }
    } catch (e) {
        console.error('Error stopping localStream:', e);
    }
    inCall = false;
    incomingCallData = null;
    isMuted = false;
    const callBtn = document.getElementById('call-btn');
    if (callBtn) callBtn.textContent = 'Call';
    socket.emit('end_call', {target_id: currentFriendId});
    hideCallOverlay();
}