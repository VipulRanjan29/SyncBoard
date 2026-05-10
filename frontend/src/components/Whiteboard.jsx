import React, { useEffect, useRef, useState, useCallback } from 'react';

const CURSOR_COLORS = ['#0ea5e9', '#a855f7', '#22c55e', '#ef4444', '#f97316', '#ec4899'];

const Whiteboard = ({ socket, roomId, userName, tool, color, size }) => {
  const canvasRef = useRef(null);
  const overlayRef = useRef(null); // for shape preview
  const [isDrawing, setIsDrawing] = useState(false);
  const currentStroke = useRef(null);
  const startPos = useRef({ x: 0, y: 0 });
  const [remoteCursors, setRemoteCursors] = useState({});
  const [textInput, setTextInput] = useState(null); // { x, y }
  const textRef = useRef('');
  const cursorColor = useRef(CURSOR_COLORS[userName.length % CURSOR_COLORS.length]);

  // ── Socket listeners ────────────────────────────────────────────────────────
  useEffect(() => {
    const canvas = canvasRef.current;
    const ctx = canvas.getContext('2d');

    const resizeCanvas = () => {
      const workspace = canvas.parentElement;
      const imageData = ctx.getImageData(0, 0, canvas.width, canvas.height);
      canvas.width = workspace.clientWidth;
      canvas.height = workspace.clientHeight;
      ctx.putImageData(imageData, 0, 0);
    };

    resizeCanvas();
    window.addEventListener('resize', resizeCanvas);

    socket.on('drawing-data', (stroke) => drawStroke(ctx, stroke));
    socket.on('load-board', (strokes) => strokes.forEach(s => drawStroke(ctx, s)));
    socket.on('clear-board', () => ctx.clearRect(0, 0, canvas.width, canvas.height));
    socket.on('cursor-move', ({ socketId, x, y, userName: uName, cursorColor: cc }) => {
      setRemoteCursors(prev => ({ ...prev, [socketId]: { x, y, userName: uName, cursorColor: cc } }));
    });
    socket.on('user-left', (id) => {
      setRemoteCursors(prev => { const n = { ...prev }; delete n[id]; return n; });
    });

    return () => {
      window.removeEventListener('resize', resizeCanvas);
      socket.off('drawing-data');
      socket.off('load-board');
      socket.off('clear-board');
      socket.off('cursor-move');
      socket.off('user-left');
    };
  }, [socket]);

  // ── Drawing helpers ─────────────────────────────────────────────────────────
  const drawStroke = (ctx, stroke) => {
    if (!stroke) return;
    ctx.save();
    ctx.strokeStyle = stroke.tool === 'eraser' ? '#f8fafc' : (stroke.color || '#000');
    ctx.fillStyle = stroke.color || '#000';
    ctx.lineWidth = stroke.size || 3;
    ctx.lineCap = 'round';
    ctx.lineJoin = 'round';

    if (stroke.tool === 'pen' || stroke.tool === 'eraser') {
      if (!stroke.points?.length) { ctx.restore(); return; }
      ctx.beginPath();
      ctx.moveTo(stroke.points[0].x, stroke.points[0].y);
      stroke.points.forEach(p => ctx.lineTo(p.x, p.y));
      ctx.stroke();
    } else if (stroke.tool === 'rect') {
      const { x1, y1, x2, y2 } = stroke;
      ctx.beginPath();
      ctx.rect(x1, y1, x2 - x1, y2 - y1);
      ctx.stroke();
    } else if (stroke.tool === 'circle') {
      const { x1, y1, x2, y2 } = stroke;
      const rx = Math.abs(x2 - x1) / 2;
      const ry = Math.abs(y2 - y1) / 2;
      const cx = Math.min(x1, x2) + rx;
      const cy = Math.min(y1, y2) + ry;
      ctx.beginPath();
      ctx.ellipse(cx, cy, rx, ry, 0, 0, 2 * Math.PI);
      ctx.stroke();
    } else if (stroke.tool === 'text') {
      ctx.font = `${stroke.size * 5 + 8}px Inter, sans-serif`;
      ctx.fillText(stroke.text || '', stroke.x, stroke.y);
    }
    ctx.restore();
  };

  const drawShapePreview = (x2, y2) => {
    const overlay = overlayRef.current;
    if (!overlay) return;
    const ctx = overlay.getContext('2d');
    ctx.clearRect(0, 0, overlay.width, overlay.height);
    const { x: x1, y: y1 } = startPos.current;

    ctx.save();
    ctx.strokeStyle = color;
    ctx.lineWidth = size;
    ctx.lineCap = 'round';
    ctx.setLineDash([6, 3]);

    if (tool === 'rect') {
      ctx.strokeRect(x1, y1, x2 - x1, y2 - y1);
    } else if (tool === 'circle') {
      const rx = Math.abs(x2 - x1) / 2;
      const ry = Math.abs(y2 - y1) / 2;
      const cx = Math.min(x1, x2) + rx;
      const cy = Math.min(y1, y2) + ry;
      ctx.beginPath();
      ctx.ellipse(cx, cy, rx, ry, 0, 0, 2 * Math.PI);
      ctx.stroke();
    }
    ctx.restore();
  };

  // ── Event handlers ──────────────────────────────────────────────────────────
  const startDrawing = (e) => {
    if (tool === 'select') return;
    const { offsetX, offsetY } = e.nativeEvent;

    if (tool === 'text') {
      setTextInput({ x: offsetX, y: offsetY });
      textRef.current = '';
      return;
    }

    setIsDrawing(true);
    startPos.current = { x: offsetX, y: offsetY };

    if (tool === 'pen' || tool === 'eraser') {
      currentStroke.current = { tool, color, size, points: [{ x: offsetX, y: offsetY }] };
    } else {
      currentStroke.current = { tool, color, size, x1: offsetX, y1: offsetY };
    }
  };

  const draw = (e) => {
    const { offsetX, offsetY } = e.nativeEvent;

    // Broadcast cursor
    socket.emit('cursor-move', { roomId, x: offsetX, y: offsetY, userName, cursorColor: cursorColor.current });

    if (!isDrawing) return;

    if (tool === 'pen' || tool === 'eraser') {
      const ctx = canvasRef.current.getContext('2d');
      const lastPoint = currentStroke.current.points[currentStroke.current.points.length - 1];
      ctx.strokeStyle = tool === 'eraser' ? '#f8fafc' : color;
      ctx.lineWidth = size;
      ctx.lineCap = 'round';
      ctx.lineJoin = 'round';
      ctx.beginPath();
      ctx.moveTo(lastPoint.x, lastPoint.y);
      ctx.lineTo(offsetX, offsetY);
      ctx.stroke();
      currentStroke.current.points.push({ x: offsetX, y: offsetY });
    } else if (tool === 'rect' || tool === 'circle') {
      drawShapePreview(offsetX, offsetY);
    }
  };

  const stopDrawing = (e) => {
    if (!isDrawing) return;
    setIsDrawing(false);

    // Clear preview overlay
    const overlay = overlayRef.current;
    if (overlay) {
      overlay.getContext('2d').clearRect(0, 0, overlay.width, overlay.height);
    }

    const { offsetX, offsetY } = e.nativeEvent;

    let stroke = currentStroke.current;
    if (tool === 'rect' || tool === 'circle') {
      stroke = { ...stroke, x2: offsetX, y2: offsetY };
      // Draw final shape on main canvas
      drawStroke(canvasRef.current.getContext('2d'), stroke);
    }

    socket.emit('drawing-data', { roomId, stroke });
    currentStroke.current = null;
  };

  const commitText = () => {
    if (!textInput || !textRef.current.trim()) {
      setTextInput(null);
      return;
    }
    const stroke = {
      tool: 'text',
      color,
      size,
      x: textInput.x,
      y: textInput.y,
      text: textRef.current,
    };
    drawStroke(canvasRef.current.getContext('2d'), stroke);
    socket.emit('drawing-data', { roomId, stroke });
    setTextInput(null);
    textRef.current = '';
  };

  const getCursor = () => {
    if (tool === 'eraser') return 'cell';
    if (tool === 'text') return 'text';
    if (tool === 'select') return 'default';
    return 'crosshair';
  };

  return (
    <div style={{ width: '100%', height: '100%', position: 'relative' }}>
      {/* Main canvas */}
      <canvas
        ref={canvasRef}
        style={{ position: 'absolute', top: 0, left: 0, cursor: getCursor() }}
        onMouseDown={startDrawing}
        onMouseMove={draw}
        onMouseUp={stopDrawing}
        onMouseLeave={stopDrawing}
      />
      {/* Shape preview overlay */}
      <canvas
        ref={el => {
          overlayRef.current = el;
          if (el) {
            const parent = el.parentElement;
            el.width = parent?.clientWidth || 0;
            el.height = parent?.clientHeight || 0;
          }
        }}
        style={{ position: 'absolute', top: 0, left: 0, pointerEvents: 'none' }}
      />

      {/* Inline text input */}
      {textInput && (
        <input
          autoFocus
          className="text-tool-input"
          style={{ left: textInput.x, top: textInput.y - (size * 5 + 8), fontSize: size * 5 + 8, color }}
          onChange={e => { textRef.current = e.target.value; }}
          onKeyDown={e => { if (e.key === 'Enter') commitText(); if (e.key === 'Escape') setTextInput(null); }}
          onBlur={commitText}
        />
      )}

      {/* Remote cursors */}
      {Object.entries(remoteCursors).map(([id, data]) => (
        <div
          key={id}
          className="remote-cursor"
          style={{ left: data.x, top: data.y, '--cursor-color': data.cursorColor }}
        >
          <svg width="20" height="20" viewBox="0 0 20 20" fill="none">
            <path d="M3 2L17 9L10 11L7 18L3 2Z" fill={data.cursorColor} stroke="white" strokeWidth="1.5" strokeLinejoin="round"/>
          </svg>
          <div className="cursor-tag">{data.userName}</div>
        </div>
      ))}
    </div>
  );
};

export default Whiteboard;
