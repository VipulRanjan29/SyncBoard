import React, { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { v4 as uuidv4 } from 'uuid';
import { Users, Zap, Shield, ArrowRight, Plus, LogIn } from 'lucide-react';

const FEATURES = [
  { icon: <Zap size={16} />, label: 'Real-time sync' },
  { icon: <Users size={16} />, label: 'P2P Video calls' },
  { icon: <Shield size={16} />, label: 'Persistent rooms' },
];

const LandingPage = () => {
  const [roomId, setRoomId] = useState('');
  const [userName, setUserName] = useState('');
  const [tab, setTab] = useState('create'); // 'create' | 'join'
  const [shake, setShake] = useState(false);
  const navigate = useNavigate();

  const validate = () => {
    if (!userName.trim()) {
      setShake(true);
      setTimeout(() => setShake(false), 600);
      return false;
    }
    return true;
  };

  const handleCreate = (e) => {
    e.preventDefault();
    if (!validate()) return;
    const newRoomId = uuidv4();
    navigate(`/room/${newRoomId}`, { state: { userName } });
  };

  const handleJoin = (e) => {
    e.preventDefault();
    if (!validate() || !roomId.trim()) {
      setShake(true);
      setTimeout(() => setShake(false), 600);
      return;
    }
    navigate(`/room/${roomId.trim()}`, { state: { userName } });
  };

  return (
    <div className="landing-bg">
      {/* Animated blobs */}
      <div className="blob blob-1" />
      <div className="blob blob-2" />
      <div className="blob blob-3" />

      <div className="landing-center">
        {/* Hero */}
        <div className="landing-hero">
          <div className="landing-badge">
            <Zap size={13} /> Now in Beta
          </div>
          <h1 className="landing-title">
            Draw. Discuss.<br />
            <span className="gradient-text">Together.</span>
          </h1>
          <p className="landing-sub">
            SyncBoard is a real-time collaborative whiteboard with built-in video calling — no account needed.
          </p>
          <div className="landing-features">
            {FEATURES.map(f => (
              <div key={f.label} className="feature-pill">
                {f.icon} {f.label}
              </div>
            ))}
          </div>
        </div>

        {/* Card */}
        <div className="landing-card">
          {/* Tab switcher */}
          <div className="tab-switcher">
            <button
              className={`tab-btn ${tab === 'create' ? 'active' : ''}`}
              onClick={() => setTab('create')}
            >
              <Plus size={15} /> Create Room
            </button>
            <button
              className={`tab-btn ${tab === 'join' ? 'active' : ''}`}
              onClick={() => setTab('join')}
            >
              <LogIn size={15} /> Join Room
            </button>
          </div>

          <form
            onSubmit={tab === 'create' ? handleCreate : handleJoin}
            className={`landing-form ${shake ? 'shake' : ''}`}
          >
            <div className="input-group">
              <label>Your Name</label>
              <input
                id="landing-name"
                placeholder="e.g. Alex"
                value={userName}
                onChange={(e) => setUserName(e.target.value)}
                autoFocus
              />
            </div>

            {tab === 'join' && (
              <div className="input-group">
                <label>Room ID</label>
                <input
                  id="landing-room"
                  placeholder="Paste room ID here"
                  value={roomId}
                  onChange={(e) => setRoomId(e.target.value)}
                />
              </div>
            )}

            <button className="cta-btn" type="submit">
              {tab === 'create' ? 'Create & Enter Room' : 'Join Room'}
              <ArrowRight size={17} />
            </button>
          </form>

          {tab === 'join' && (
            <p className="landing-hint">
              Don't have a Room ID?{' '}
              <span className="link-text" onClick={() => setTab('create')}>Create a new room</span>
            </p>
          )}
        </div>
      </div>
    </div>
  );
};

export default LandingPage;
