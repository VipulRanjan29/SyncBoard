# SyncBoard

A premium real-time collaborative whiteboard with integrated P2P video calling, chat, and participant tracking.

## ✨ Features
- **Shared Whiteboard**: Real-time drawing, shapes (rectangle, circle), and text tools.
- **P2P Video Calling**: High-quality video communication built on WebRTC (Simple-Peer).
- **Interactive Chat**: Real-time messaging with timestamps and bubble UI.
- **Participant Tracking**: Live list of everyone in the room with the ability to rename yourself.
- **Export**: Save your creations as PNG images.
- **Premium UI**: Modern Figma-inspired design with smooth animations and dark/light modes.

## 🚀 How to Run Locally

### 1. Install Dependencies
Run from the root directory:
```bash
npm run install-all
```

### 2. Configure Environment
Create a `.env` file in the `backend/` directory:
```env
PORT=5001
MONGODB_URI=your_mongodb_uri
```

### 3. Start Development Servers
```bash
npm run dev
```
- Frontend: `http://localhost:5173`
- Backend: `http://localhost:5001`

## 🌍 Web Hosting (Deployment)

SyncBoard is ready to be deployed on platforms like **Heroku**, **Render**, or **Railway**.

### Automated Build
The root `package.json` includes scripts that most hosting providers will detect:
1. `npm install` installs dependencies.
2. `npm run build` builds the React frontend into the `dist/` folder.
3. `npm start` starts the Node.js backend, which serves the frontend static files.

### Critical Deployment Notes
1. **Environment Variables**: Ensure `NODE_ENV` is set to `production` in your hosting dashboard. This tells the backend to serve the frontend.
2. **HTTPS**: WebRTC (video/audio) and the Clipboard API (Share Link) require a secure context (**HTTPS**) to work in browsers. Most hosting providers provide SSL by default.
3. **MongoDB**: Ensure you provide a valid `MONGODB_URI` for persistent rooms. If omitted, the app will work in "real-time only" mode.
