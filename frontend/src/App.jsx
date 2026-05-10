import React, { useState, useEffect, useMemo, useRef } from 'react';
import { BrowserRouter as Router, Routes, Route, useParams, useLocation, Navigate } from 'react-router-dom';
import io from 'socket.io-client';
import { Layers, Box, Settings, Copy, Check, Users, Edit2 } from 'lucide-react';
import Whiteboard from './components/Whiteboard';
import VideoGrid from './components/VideoGrid';
import Toolbar from './components/Toolbar';
import Chat from './components/Chat';
import LandingPage from './pages/LandingPage';
import { useWebRTC } from './hooks/useWebRTC';

// Detect if we are in production to use the same host for the socket
const SOCKET_URL = process.env.NODE_ENV === 'production' 
  ? window.location.origin 
  : 'http://localhost:5001';

const Dashboard = () => {
  const { roomId } = useParams();
  const location = useLocation();
  const initialName = location.state?.userName || `User_${Math.floor(Math.random() * 1000)}`;

  const socket = useMemo(() => io(SOCKET_URL, {
    autoConnect: false,
    reconnection: true
  }), []);

  const [userName, setUserName] = useState(initialName);
  const [isEditingName, setIsEditingName] = useState(false);
  const [nameInput, setNameInput] = useState(initialName);
  
  const [tool, setTool] = useState('pen');
  const [color, setColor] = useState('#000000');
  const [size, setSize] = useState(3);
  const [copied, setCopied] = useState(false);
  const [toast, setToast] = useState('');
  const [participants, setParticipants] = useState([]);

  const { peers: rtcPeers, userVideo, stream } = useWebRTC(socket, roomId);

  useEffect(() => {
    const joinRoom = () => {
      socket.emit('join-room', { roomId, userName });
    };

    socket.on('connect', joinRoom);
    
    socket.on('all-users-list', (list) => {
      setParticipants(list);
    });

    socket.on('user-joined', ({ socketId, userName: uName }) => {
      setParticipants(prev => {
        if (prev.find(p => p.socketId === socketId)) return prev;
        return [...prev, { socketId, userName: uName }];
      });
    });

    socket.on('user-left', (id) => {
      setParticipants(prev => prev.filter(p => p.socketId !== id));
    });

    socket.on('name-changed', ({ socketId, newName }) => {
      setParticipants(prev => prev.map(p => 
        p.socketId === socketId ? { ...p, userName: newName } : p
      ));
    });

    if (socket.disconnected) {
      socket.connect();
    } else {
      joinRoom();
    }

    return () => {
      socket.off('connect', joinRoom);
      socket.off('all-users-list');
      socket.off('user-joined');
      socket.off('user-left');
      socket.off('name-changed');
      socket.disconnect();
    };
  }, [roomId, socket]);

  const handleNameChange = (e) => {
    e.preventDefault();
    if (!nameInput.trim()) return;
    setUserName(nameInput);
    setIsEditingName(false);
    socket.emit('change-name', { roomId, newName: nameInput });
    showToast('Name updated');
  };

  const showToast = (msg) => {
    setToast(msg);
    setTimeout(() => setToast(''), 2500);
  };

  const handleShareLink = () => {
    const url = `${window.location.origin}/room/${roomId}`;
    navigator.clipboard.writeText(url).then(() => {
      setCopied(true);
      showToast('Room link copied!');
      setTimeout(() => setCopied(false), 2000);
    }).catch(() => {
      prompt('Copy this room link:', url);
    });
  };

  const onClear = () => socket.emit('clear-board', roomId);

  const onExport = () => {
    const canvas = document.querySelector('canvas');
    if (!canvas) return;
    const link = document.createElement('a');
    link.download = `syncboard-${roomId}.png`;
    link.href = canvas.toDataURL();
    link.click();
  };

  return (
    <div className="app-container">
      {toast && <div className="toast">{toast}</div>}

      {/* Left Sidebar */}
      <aside className="sidebar-left">
        <div className="sidebar-header">
          <div className="brand">
            <Box size={18} className="brand-icon" />
            <span>SyncBoard</span>
          </div>
        </div>

        <div className="sidebar-section">
          <div className="section-title">Pages</div>
          <div className="sidebar-item active-item">
            <Layers size={14} /> Whiteboard
          </div>
        </div>

        <div className="sidebar-section" style={{ flex: 1 }}>
          <div className="section-title">
            <Users size={12} style={{ display: 'inline', marginRight: 4 }} />
            Participants ({participants.length})
          </div>
          <div className="participant-list">
            {participants.map(p => {
              const isMe = p.socketId === socket.id;
              return (
                <div key={p.socketId} className="participant-item">
                  <div className="participant-avatar" style={{ background: isMe ? '#0ea5e9' : '#a855f7' }}>
                    {p.userName[0]?.toUpperCase()}
                  </div>
                  <div className="participant-info">
                    {isMe && isEditingName ? (
                      <form onSubmit={handleNameChange} className="name-edit-form">
                        <input 
                          autoFocus
                          value={nameInput}
                          onChange={(e) => setNameInput(e.target.value)}
                          onBlur={() => setIsEditingName(false)}
                        />
                      </form>
                    ) : (
                      <span className="participant-name">
                        {p.userName} {isMe && <span className="me-label">(you)</span>}
                      </span>
                    )}
                  </div>
                  {isMe && !isEditingName && (
                    <button className="edit-name-btn" onClick={() => setIsEditingName(true)}>
                      <Edit2 size={12} />
                    </button>
                  )}
                </div>
              );
            })}
          </div>
        </div>

        <div className="sidebar-footer">
          <button className="share-btn" onClick={handleShareLink}>
            {copied ? <Check size={15} /> : <Copy size={15} />}
            {copied ? 'Copied!' : 'Copy Room Link'}
          </button>
        </div>
      </aside>

      {/* Main Workspace */}
      <main className="workspace">
        <Whiteboard
          socket={socket}
          roomId={roomId}
          userName={userName}
          tool={tool}
          color={color}
          size={size}
        />

        <Toolbar
          tool={tool}
          setTool={setTool}
          color={color}
          setColor={setColor}
          onClear={onClear}
          onExport={onExport}
        />

        <div className="floating-video-grid">
          <VideoGrid peers={rtcPeers} userVideo={userVideo} stream={stream} />
        </div>
      </main>

      {/* Right Sidebar */}
      <aside className="sidebar-right">
        <div className="sidebar-header">
          <span>Properties</span>
          <Settings size={16} />
        </div>

        <div className="sidebar-section">
          <div className="section-title">Brush Settings</div>
          <div className="prop-row">
            <span className="prop-label">Color</span>
            <input
              type="color"
              value={color}
              onChange={(e) => { setColor(e.target.value); setTool('pen'); }}
              className="color-picker"
            />
          </div>
          <div className="prop-row" style={{ flexDirection: 'column', alignItems: 'flex-start', gap: 6 }}>
            <div style={{ display: 'flex', justifyContent: 'space-between', width: '100%' }}>
              <span className="prop-label">Stroke Size</span>
              <span className="prop-value">{size}px</span>
            </div>
            <input
              type="range" min="1" max="50" value={size}
              onChange={(e) => setSize(parseInt(e.target.value))}
              style={{ width: '100%' }}
            />
          </div>
        </div>

        <div className="sidebar-section" style={{ flex: 1, display: 'flex', flexDirection: 'column', overflow: 'hidden' }}>
          <div className="section-title">Chat</div>
          <Chat socket={socket} roomId={roomId} userName={userName} />
        </div>

        <div className="sidebar-footer" style={{ fontSize: '0.7rem', color: 'var(--text-muted)', fontFamily: 'monospace' }}>
          Room: {roomId.slice(0, 18)}…
        </div>
      </aside>
    </div>
  );
};

function App() {
  return (
    <Router>
      <Routes>
        <Route path="/" element={<LandingPage />} />
        <Route path="/room/:roomId" element={<Dashboard />} />
        <Route path="*" element={<Navigate to="/" />} />
      </Routes>
    </Router>
  );
}

export default App;
