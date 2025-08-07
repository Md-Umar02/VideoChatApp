const socket = io();
let localStream;
let peer;

const localVideo = document.getElementById('localVideo');
const remoteVideo = document.getElementById('remoteVideo');

navigator.mediaDevices.getUserMedia({ video: true, audio: true })
    .then(stream => {
        localVideo.srcObject = stream;
        localStream = stream;
        socket.emit('ready');
    });

socket.on('matched', (partnerId) => {
    peer = new RTCPeerConnection();

    localStream.getTracks().forEach(track => peer.addTrack(track, localStream));

    peer.onicecandidate = e => {
        if (e.candidate) {
            socket.emit('signal', e.candidate);
        }
    };

    peer.ontrack = e => {
        remoteVideo.srcObject = e.streams[0];
    };

    peer.onnegotiationneeded = async () => {
        const offer = await peer.createOffer();
        await peer.setLocalDescription(offer);
        socket.emit('signal', peer.localDescription);
    };
});

socket.on('signal', async ({ data }) => {
    if (data.type === 'offer') {
        peer = new RTCPeerConnection();

        localStream.getTracks().forEach(track => peer.addTrack(track, localStream));

        peer.onicecandidate = e => {
            if (e.candidate) {
                socket.emit('signal', e.candidate);
            }
        };

        peer.ontrack = e => {
            remoteVideo.srcObject = e.streams[0];
        };

        await peer.setRemoteDescription(new RTCSessionDescription(data));
        const answer = await peer.createAnswer();
        await peer.setLocalDescription(answer);
        socket.emit('signal', peer.localDescription);
    } else if (data.type === 'answer') {
        await peer.setRemoteDescription(new RTCSessionDescription(data));
    } else if (data.candidate) {
        try {
            await peer.addIceCandidate(data);
        } catch (err) {
            console.error('Error adding ICE candidate:', err);
        }
    }
});

socket.on('disconnect', () => {
    alert("Your partner disconnected.");
    remoteVideo.srcObject = null;
});
