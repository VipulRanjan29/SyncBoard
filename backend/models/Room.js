const mongoose = require('mongoose');

const RoomSchema = new mongoose.Schema({
  roomId: { type: String, required: true, unique: true },
  strokes: [{
    tool: String,
    color: String,
    size: Number,
    points: [{ x: Number, y: Number }],
    x1: Number, y1: Number, x2: Number, y2: Number, // for shapes
    text: String, x: Number, y: Number // for text
  }],
  chatMessages: [{
    sender: String,
    text: String,
    timestamp: { type: Date, default: Date.now }
  }],
  createdAt: { type: Date, default: Date.now, expires: 86400 } // Auto-delete after 24 hours
}, {
  // Disable buffering if MongoDB is down so commands fail fast instead of hanging
  bufferCommands: false,
  autoIndex: true
});

module.exports = mongoose.model('Room', RoomSchema);
