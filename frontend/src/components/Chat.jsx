import React, { useState, useEffect, useRef } from 'react';
import { Send } from 'lucide-react';

const fmt = (ts) => {
  if (!ts) return '';
  const d = new Date(ts);
  return d.toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' });
};

const Chat = ({ socket, roomId, userName }) => {
  const [messages, setMessages] = useState([]);
  const [input, setInput] = useState('');
  const scrollRef = useRef();

  useEffect(() => {
    const onMessage = (msg) => setMessages(prev => [...prev, msg]);
    const onLoadChat = (history) => setMessages(history);

    socket.on('receive-message', onMessage);
    socket.on('load-chat', onLoadChat);

    return () => {
      socket.off('receive-message', onMessage);
      socket.off('load-chat', onLoadChat);
    };
  }, [socket]);

  useEffect(() => {
    scrollRef.current?.scrollIntoView({ behavior: 'smooth' });
  }, [messages]);

  const sendMessage = (e) => {
    e.preventDefault();
    if (!input.trim()) return;
    socket.emit('send-message', { roomId, text: input, sender: userName });
    setInput('');
  };

  return (
    <div className="chat-panel">
      <div className="messages">
        {messages.length === 0 && (
          <div style={{ textAlign: 'center', color: 'var(--text-muted)', fontSize: '0.75rem', marginTop: '2rem' }}>
            No messages yet. Say hello!
          </div>
        )}
        {messages.map((msg, i) => {
          const isOwn = msg.sender === userName;
          return (
            <div key={i} className={`message ${isOwn ? 'own' : 'other'}`}>
              {!isOwn && <div className="msg-sender">{msg.sender}</div>}
              <div className="msg-bubble">{msg.text}</div>
              <div className="msg-time">{fmt(msg.timestamp)}</div>
            </div>
          );
        })}
        <div ref={scrollRef} />
      </div>
      <form className="chat-input-area" onSubmit={sendMessage}>
        <input
          placeholder="Type a message…"
          value={input}
          onChange={(e) => setInput(e.target.value)}
        />
        <button className="send-btn" type="submit">
          <Send size={16} />
        </button>
      </form>
    </div>
  );
};

export default Chat;
