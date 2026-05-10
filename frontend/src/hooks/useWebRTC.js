import { useEffect, useRef, useState } from 'react';
import Peer from 'simple-peer';

export const useWebRTC = (socket, roomId) => {
  const [peers, setPeers] = useState([]);
  const peersRef = useRef([]);
  const userVideo = useRef();
  const [stream, setStream] = useState(null);
  const streamRef = useRef(null);

  useEffect(() => {
    // 1. Setup signaling listeners IMMEDIATELY (don't wait for media)
    const onAllUsers = (users) => {
      console.log('Received all users for WebRTC:', users);
      const newPeers = [];
      users.forEach(({ socketId, userName }) => {
        // Only create peer if we have a stream, or allow peer without stream?
        // simple-peer works better if we have the stream ready
        const peer = createPeer(socketId, socket.id, streamRef.current);
        peersRef.current.push({ peerID: socketId, peer, userName });
        newPeers.push({ peerID: socketId, peer, userName });
      });
      setPeers(newPeers);
    };

    const onUserJoinedSignal = (payload) => {
      console.log('Received signal from joined user:', payload.callerId);
      const peer = addPeer(payload.signal, payload.callerId, streamRef.current);
      peersRef.current.push({ peerID: payload.callerId, peer, userName: payload.userName });
      setPeers((users) => [...users, { peerID: payload.callerId, peer, userName: payload.userName }]);
    };

    const onReceivingReturnedSignal = (payload) => {
      const item = peersRef.current.find((p) => p.peerID === payload.id);
      if (item) item.peer.signal(payload.signal);
    };

    const onUserLeft = (id) => {
      const peerObj = peersRef.current.find((p) => p.peerID === id);
      if (peerObj) peerObj.peer.destroy();
      peersRef.current = peersRef.current.filter((p) => p.peerID !== id);
      setPeers(peers => peers.filter((p) => p.peerID !== id));
    };

    socket.on('all-users', onAllUsers);
    socket.on('user-joined-signal', onUserJoinedSignal);
    socket.on('receiving-returned-signal', onReceivingReturnedSignal);
    socket.on('user-left', onUserLeft);

    // 2. Request media
    navigator.mediaDevices.getUserMedia({ video: true, audio: true })
      .then((s) => {
        streamRef.current = s;
        setStream(s);
        if (userVideo.current) {
          userVideo.current.srcObject = s;
        }
        
        // For existing peers, we might need to add the stream if it was created before we got ours
        // But simple-peer usually needs the stream at constructor time for 'initiator'
        // So we'll just let subsequent joins work or the user refresh if they blocked cam then allowed it
      })
      .catch((err) => {
        console.warn('Camera/mic not available:', err.message);
      });

    return () => {
      socket.off('all-users', onAllUsers);
      socket.off('user-joined-signal', onUserJoinedSignal);
      socket.off('receiving-returned-signal', onReceivingReturnedSignal);
      socket.off('user-left', onUserLeft);
      if (streamRef.current) {
        streamRef.current.getTracks().forEach(track => track.stop());
      }
    };
  }, [socket, roomId]);

  function createPeer(userToSignal, callerId, stream) {
    const peer = new Peer({ 
      initiator: true, 
      trickle: false, 
      stream: stream || undefined 
    });
    peer.on('signal', (signal) => {
      socket.emit('sending-signal', { userToSignal, callerId, signal, roomId });
    });
    return peer;
  }

  function addPeer(incomingSignal, callerId, stream) {
    const peer = new Peer({ 
      initiator: false, 
      trickle: false, 
      stream: stream || undefined 
    });
    peer.on('signal', (signal) => {
      socket.emit('returning-signal', { signal, callerId, roomId });
    });
    peer.signal(incomingSignal);
    return peer;
  }

  return { peers, userVideo, stream };
};
