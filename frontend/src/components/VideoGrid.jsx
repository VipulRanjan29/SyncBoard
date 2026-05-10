import React, { useEffect, useRef, useState } from 'react';
import { Mic, MicOff, Video as VideoIcon, VideoOff } from 'lucide-react';

const Video = ({ peer, userName }) => {
  const ref = useRef();

  useEffect(() => {
    peer.on('stream', (stream) => {
      if (ref.current) ref.current.srcObject = stream;
    });
  }, [peer]);

  return (
    <div className="video-container">
      <video playsInline autoPlay ref={ref} />
      <div className="video-label">{userName || 'Peer'}</div>
    </div>
  );
};

const VideoGrid = ({ peers, userVideo, stream }) => {
  const [micOn, setMicOn] = useState(true);
  const [camOn, setCamOn] = useState(true);

  const toggleMic = () => {
    if (!stream) return;
    stream.getAudioTracks().forEach(t => { t.enabled = !micOn; });
    setMicOn(v => !v);
  };

  const toggleCam = () => {
    if (!stream) return;
    stream.getVideoTracks().forEach(t => { t.enabled = !camOn; });
    setCamOn(v => !v);
  };

  return (
    <>
      <div className="video-container local-video">
        <video playsInline muted autoPlay ref={userVideo} style={{ opacity: camOn ? 1 : 0.3 }} />
        <div className="video-label">You</div>
        <div className="video-controls">
          <button className={`vid-ctrl-btn ${!micOn ? 'off' : ''}`} onClick={toggleMic} title={micOn ? 'Mute mic' : 'Unmute mic'}>
            {micOn ? <Mic size={13} /> : <MicOff size={13} />}
          </button>
          <button className={`vid-ctrl-btn ${!camOn ? 'off' : ''}`} onClick={toggleCam} title={camOn ? 'Hide camera' : 'Show camera'}>
            {camOn ? <VideoIcon size={13} /> : <VideoOff size={13} />}
          </button>
        </div>
      </div>
      {peers.map((peer) => (
        <Video key={peer.peerID} peer={peer.peer} userName={peer.userName} />
      ))}
    </>
  );
};

export default VideoGrid;
