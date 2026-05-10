import React from 'react';
import { MousePointer2, Pencil, Eraser, Square, Circle, Type, Trash2, Download } from 'lucide-react';

const QUICK_COLORS = ['#000000', '#ef4444', '#f97316', '#eab308', '#22c55e', '#0ea5e9', '#a855f7', '#ec4899'];

const Toolbar = ({ tool, setTool, color, setColor, onClear, onExport }) => {
  return (
    <div className="floating-toolbar">
      <button
        className={`tool-btn ${tool === 'select' ? 'active' : ''}`}
        onClick={() => setTool('select')}
        title="Select"
      >
        <MousePointer2 size={17} />
      </button>
      <button
        className={`tool-btn ${tool === 'pen' ? 'active' : ''}`}
        onClick={() => setTool('pen')}
        title="Pen"
      >
        <Pencil size={17} />
      </button>
      <button
        className={`tool-btn ${tool === 'eraser' ? 'active' : ''}`}
        onClick={() => setTool('eraser')}
        title="Eraser"
      >
        <Eraser size={17} />
      </button>

      <div className="toolbar-divider" />

      <button
        className={`tool-btn ${tool === 'rect' ? 'active' : ''}`}
        onClick={() => setTool('rect')}
        title="Rectangle"
      >
        <Square size={17} />
      </button>
      <button
        className={`tool-btn ${tool === 'circle' ? 'active' : ''}`}
        onClick={() => setTool('circle')}
        title="Circle / Ellipse"
      >
        <Circle size={17} />
      </button>
      <button
        className={`tool-btn ${tool === 'text' ? 'active' : ''}`}
        onClick={() => setTool('text')}
        title="Text"
      >
        <Type size={17} />
      </button>

      <div className="toolbar-divider" />

      {/* Quick color swatches */}
      <div className="toolbar-colors">
        {QUICK_COLORS.map(c => (
          <button
            key={c}
            className={`color-dot ${color === c ? 'selected' : ''}`}
            style={{ background: c }}
            onClick={() => { setColor(c); if (tool === 'eraser' || tool === 'select') setTool('pen'); }}
            title={c}
          />
        ))}
      </div>

      <div className="toolbar-divider" />

      <button className="tool-btn danger" onClick={onClear} title="Clear canvas">
        <Trash2 size={17} />
      </button>
      <button className="tool-btn" onClick={onExport} title="Export as PNG">
        <Download size={17} />
      </button>
    </div>
  );
};

export default Toolbar;
