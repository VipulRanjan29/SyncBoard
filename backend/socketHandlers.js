const Room = require('./models/Room');

const socketHandlers = (io) => {
  // roomId -> Map<socketId, userName>
  const rooms = new Map();

  io.on('connection', (socket) => {
    console.log('User connected:', socket.id);

    socket.on('join-room', async ({ roomId, userName }) => {
      socket.join(roomId);

      if (!rooms.has(roomId)) {
        rooms.set(roomId, new Map());
      }
      rooms.get(roomId).set(socket.id, userName);

      // Notify others in the room with the new user's info
      socket.to(roomId).emit('user-joined', { socketId: socket.id, userName });

      // 1. Send ALL users for the UI list
      const allUsers = Array.from(rooms.get(roomId).entries())
        .map(([id, name]) => ({ socketId: id, userName: name }));
      socket.emit('all-users-list', allUsers);

      // 2. Send OTHER users for WebRTC signaling
      const otherUsers = allUsers.filter(u => u.socketId !== socket.id);
      socket.emit('all-users', otherUsers);

      try {
        const roomData = await Room.findOne({ roomId });
        if (roomData) {
          socket.emit('load-board', roomData.strokes);
          socket.emit('load-chat', roomData.chatMessages);
        }
      } catch (err) {
        console.warn('MongoDB unavailable — skipping room load:', err.message);
      }
    });

    socket.on('change-name', ({ roomId, newName }) => {
      if (rooms.has(roomId) && rooms.get(roomId).has(socket.id)) {
        rooms.get(roomId).set(socket.id, newName);
        io.to(roomId).emit('name-changed', { socketId: socket.id, newName });
      }
    });

    socket.on('drawing-data', ({ roomId, stroke }) => {
      socket.to(roomId).emit('drawing-data', stroke);
      Room.findOneAndUpdate(
        { roomId },
        { $push: { strokes: stroke } },
        { upsert: true }
      ).catch(() => {});
    });

    socket.on('clear-board', async (roomId) => {
      socket.to(roomId).emit('clear-board');
      try {
        await Room.findOneAndUpdate({ roomId }, { $set: { strokes: [] } });
      } catch (err) {}
    });

    socket.on('cursor-move', ({ roomId, x, y, userName, cursorColor }) => {
      socket.to(roomId).emit('cursor-move', { socketId: socket.id, x, y, userName, cursorColor });
    });

    socket.on('sending-signal', (payload) => {
      io.to(payload.userToSignal).emit('user-joined-signal', {
        signal: payload.signal,
        callerId: payload.callerId,
        userName: rooms.get(payload.roomId)?.get(payload.callerId) || 'User'
      });
    });

    socket.on('returning-signal', (payload) => {
      io.to(payload.callerId).emit('receiving-returned-signal', {
        signal: payload.signal,
        id: socket.id,
      });
    });

    socket.on('send-message', async ({ roomId, text, sender }) => {
      const message = { sender, text, timestamp: new Date() };
      io.to(roomId).emit('receive-message', message);

      try {
        await Room.findOneAndUpdate(
          { roomId },
          { $push: { chatMessages: message } },
          { upsert: true }
        );
      } catch (err) {}
    });

    socket.on('disconnecting', () => {
      socket.rooms.forEach(roomId => {
        if (rooms.has(roomId)) {
          rooms.get(roomId).delete(socket.id);
          socket.to(roomId).emit('user-left', socket.id);
          if (rooms.get(roomId).size === 0) {
            rooms.delete(roomId);
          }
        }
      });
    });

    socket.on('disconnect', () => {
      console.log('User disconnected:', socket.id);
    });
  });
};

module.exports = socketHandlers;
