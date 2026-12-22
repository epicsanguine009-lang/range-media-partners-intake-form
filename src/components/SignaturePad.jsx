import { useCallback, useEffect, useRef, useState } from 'react';
import { Eraser, PenTool, Type, Undo2 } from 'lucide-react';

const INK_COLOR = '#1c2d42';
const INK_WIDTH = 2.4;

function rasterizeTypedSignature(text) {
  const trimmed = text.trim();
  if (!trimmed) return '';
  const canvas = document.createElement('canvas');
  canvas.width = 900;
  canvas.height = 240;
  const ctx = canvas.getContext('2d');
  if (!ctx) return '';

  ctx.clearRect(0, 0, canvas.width, canvas.height);
  ctx.fillStyle = INK_COLOR;
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';

  let fontSize = 116;
  const maxWidth = canvas.width - 80;
  ctx.font = `500 ${fontSize}px "Caveat", "Brush Script MT", "Apple Chancery", cursive`;
  while (ctx.measureText(trimmed).width > maxWidth && fontSize > 48) {
    fontSize -= 6;
    ctx.font = `500 ${fontSize}px "Caveat", "Brush Script MT", "Apple Chancery", cursive`;
  }
  ctx.fillText(trimmed, canvas.width / 2, canvas.height / 2 + 6);
  return canvas.toDataURL('image/png');
}

function drawStroke(ctx, stroke) {
  if (!stroke || stroke.length === 0) return;
  ctx.save();
  ctx.strokeStyle = INK_COLOR;
  ctx.fillStyle = INK_COLOR;
  ctx.lineWidth = INK_WIDTH;
  ctx.lineCap = 'round';
  ctx.lineJoin = 'round';

  if (stroke.length === 1) {
    ctx.beginPath();
    ctx.arc(stroke[0].x, stroke[0].y, INK_WIDTH * 0.65, 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();
    return;
  }

  ctx.beginPath();
  ctx.moveTo(stroke[0].x, stroke[0].y);
  for (let i = 1; i < stroke.length - 1; i += 1) {
    const midX = (stroke[i].x + stroke[i + 1].x) / 2;
    const midY = (stroke[i].y + stroke[i + 1].y) / 2;
    ctx.quadraticCurveTo(stroke[i].x, stroke[i].y, midX, midY);
  }
  const last = stroke[stroke.length - 1];
  ctx.lineTo(last.x, last.y);
  ctx.stroke();
  ctx.restore();
}

export default function SignaturePad({
  mode,
  typedValue,
  dataUrl,
  signedDate,
  suggestedName,
  error,
  onChange,
}) {
  const stageRef = useRef(null);
  const canvasRef = useRef(null);
  const isDrawingRef = useRef(false);
  const currentStrokeRef = useRef([]);
  const strokesRef = useRef([]);
  const restoredImageRef = useRef(null);
  const lastEmittedRef = useRef(dataUrl);
  const [strokeCount, setStrokeCount] = useState(0);

  const renderCanvas = useCallback(() => {
    const canvas = canvasRef.current;
    const stage = stageRef.current;
    if (!canvas || !stage) return;

    const rect = stage.getBoundingClientRect();
    const width = Math.max(200, Math.floor(rect.width));
    const height = Math.max(120, Math.floor(rect.height));
    const dpr = Math.min(window.devicePixelRatio || 1, 2);

    canvas.width = width * dpr;
    canvas.height = height * dpr;

    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    ctx.clearRect(0, 0, width, height);

    if (restoredImageRef.current) {
      const img = restoredImageRef.current;
      const scale = Math.min(width / img.naturalWidth, height / img.naturalHeight, 1);
      const drawW = img.naturalWidth * scale;
      const drawH = img.naturalHeight * scale;
      ctx.drawImage(img, (width - drawW) / 2, (height - drawH) / 2, drawW, drawH);
    }

    for (const stroke of strokesRef.current) {
      drawStroke(ctx, stroke);
    }
    if (currentStrokeRef.current.length > 0) {
      drawStroke(ctx, currentStrokeRef.current);
    }
  }, []);

  // Re-size canvas cleanly when switching to draw mode or resizing viewport
  useEffect(() => {
    if (mode !== 'draw') return;
    renderCanvas();

    const handleResize = () => renderCanvas();
    window.addEventListener('resize', handleResize);
    return () => window.removeEventListener('resize', handleResize);
  }, [mode, renderCanvas]);

  // Restore saved drawn dataUrl on mount or external update (draft restore, load entry, clear form)
  useEffect(() => {
    if (mode !== 'draw') return;
    if (dataUrl === lastEmittedRef.current && (strokesRef.current.length > 0 || restoredImageRef.current)) {
      return;
    }

    if (!dataUrl) {
      strokesRef.current = [];
      currentStrokeRef.current = [];
      restoredImageRef.current = null;
      lastEmittedRef.current = '';
      renderCanvas();
      return;
    }

    lastEmittedRef.current = dataUrl;
    strokesRef.current = [];
    currentStrokeRef.current = [];
    const img = new Image();
    img.onload = () => {
      restoredImageRef.current = img;
      renderCanvas();
    };
    img.src = dataUrl;
  }, [mode, dataUrl, renderCanvas]);

  // Re-rasterize typed signature when font finishes loading or typed text changes
  useEffect(() => {
    if (mode !== 'type') return;
    let cancelled = false;

    const emitTyped = () => {
      if (cancelled) return;
      const png = rasterizeTypedSignature(typedValue);
      if (png !== dataUrl) {
        onChange({ signatureDataUrl: png });
      }
    };

    emitTyped();
    if (document.fonts && document.fonts.ready) {
      document.fonts.ready.then(emitTyped).catch(() => {});
    }

    return () => {
      cancelled = true;
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [mode, typedValue]);

  const getPoint = (event) => {
    const canvas = canvasRef.current;
    if (!canvas) return { x: 0, y: 0 };
    const rect = canvas.getBoundingClientRect();
    return {
      x: event.clientX - rect.left,
      y: event.clientY - rect.top,
    };
  };

  const commitCanvas = () => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const hasContent = strokesRef.current.length > 0 || Boolean(restoredImageRef.current);
    const nextUrl = hasContent ? canvas.toDataURL('image/png') : '';
    lastEmittedRef.current = nextUrl;
    onChange({ signatureDataUrl: nextUrl });
  };

  const handlePointerDown = (event) => {
    if (event.button !== undefined && event.button !== 0 && event.pointerType === 'mouse') {
      return;
    }
    event.preventDefault();
    event.currentTarget.setPointerCapture?.(event.pointerId);
    isDrawingRef.current = true;
    currentStrokeRef.current = [getPoint(event)];
    renderCanvas();
  };

  const handlePointerMove = (event) => {
    if (!isDrawingRef.current) return;
    event.preventDefault();
    currentStrokeRef.current.push(getPoint(event));
    renderCanvas();
  };

  const handlePointerUp = () => {
    if (!isDrawingRef.current) return;
    isDrawingRef.current = false;
    if (currentStrokeRef.current.length > 0) {
      strokesRef.current = [...strokesRef.current, currentStrokeRef.current];
      currentStrokeRef.current = [];
      setStrokeCount(strokesRef.current.length);
      renderCanvas();
      commitCanvas();
    }
  };

  const handleUndo = () => {
    if (strokesRef.current.length === 0) return;
    strokesRef.current = strokesRef.current.slice(0, -1);
    setStrokeCount(strokesRef.current.length);
    renderCanvas();
    commitCanvas();
  };

  const handleClear = () => {
    strokesRef.current = [];
    currentStrokeRef.current = [];
    restoredImageRef.current = null;
    lastEmittedRef.current = '';
    setStrokeCount(0);
    if (mode === 'draw') {
      renderCanvas();
      onChange({ signatureDataUrl: '' });
    } else {
      onChange({ signatureTyped: '', signatureDataUrl: '' });
    }
  };

  const switchMode = (nextMode) => {
    if (nextMode === mode) return;
    strokesRef.current = [];
    currentStrokeRef.current = [];
    restoredImageRef.current = null;
    setStrokeCount(0);

    if (nextMode === 'type') {
      const nextTyped = typedValue || '';
      const nextUrl = rasterizeTypedSignature(nextTyped);
      lastEmittedRef.current = nextUrl;
      onChange({
        signatureMode: 'type',
        signatureTyped: nextTyped,
        signatureDataUrl: nextUrl,
      });
    } else {
      lastEmittedRef.current = '';
      onChange({
        signatureMode: 'draw',
        signatureDataUrl: '',
      });
    }
  };

  const canClear = mode === 'draw' ? Boolean(dataUrl) || strokeCount > 0 : Boolean(typedValue);

  return (
    <div className="field">
      <div className="field-label">
        <label htmlFor={mode === 'type' ? 'signatureTyped' : undefined}>
          Client Signature<span className="req-mark">*</span>
        </label>
        <span className="field-optional">
          {dataUrl ? 'Signature captured' : 'Draw or type your legal name'}
        </span>
      </div>

      <div className={`sig-box ${error ? 'has-error' : ''}`} id="field-signatureDataUrl">
        <div className="sig-toolbar">
          <div className="sig-mode-tabs" role="tablist" aria-label="Signature input mode">
            <button
              type="button"
              role="tab"
              aria-selected={mode === 'draw'}
              className={`sig-tab ${mode === 'draw' ? 'is-active' : ''}`}
              onClick={() => switchMode('draw')}
            >
              <PenTool size={13} />
              Draw
            </button>
            <button
              type="button"
              role="tab"
              aria-selected={mode === 'type'}
              className={`sig-tab ${mode === 'type' ? 'is-active' : ''}`}
              onClick={() => switchMode('type')}
            >
              <Type size={13} />
              Type
            </button>
          </div>

          <div className="sig-actions">
            {mode === 'draw' && (
              <button
                type="button"
                className="btn btn-ghost btn-sm"
                onClick={handleUndo}
                disabled={strokeCount === 0}
                title="Undo last stroke"
              >
                <Undo2 size={13} />
                Undo
              </button>
            )}
            <button
              type="button"
              className="btn btn-ghost btn-sm"
              onClick={handleClear}
              disabled={!canClear}
              title="Clear signature"
            >
              <Eraser size={13} />
              Clear
            </button>
          </div>
        </div>

        {mode === 'draw' ? (
          <div className="sig-canvas-stage" ref={stageRef}>
            <canvas
              ref={canvasRef}
              className="sig-canvas"
              aria-label="Signature drawing pad"
              onPointerDown={handlePointerDown}
              onPointerMove={handlePointerMove}
              onPointerUp={handlePointerUp}
              onPointerCancel={handlePointerUp}
              onPointerLeave={handlePointerUp}
            />
            <div className="sig-baseline" aria-hidden="true">
              <span className="sig-x">×</span>
            </div>
            {!dataUrl && strokeCount === 0 && (
              <div className="sig-placeholder" aria-hidden="true">
                Sign here with mouse, trackpad, or touch
              </div>
            )}
          </div>
        ) : (
          <div className="sig-type-stage">
            <div className="sig-type-preview" aria-live="polite">
              {typedValue.trim() ? (
                <span className="sig-type-text">{typedValue}</span>
              ) : (
                <span className="sig-type-empty">Your typed signature will appear here</span>
              )}
              <div className="sig-baseline" aria-hidden="true" style={{ bottom: '18px' }}>
                <span className="sig-x">×</span>
              </div>
            </div>
            <div style={{ display: 'flex', gap: '8px', flexWrap: 'wrap' }}>
              <input
                id="signatureTyped"
                type="text"
                className="control"
                style={{ flex: '1 1 220px' }}
                placeholder="Type your full name to sign"
                value={typedValue}
                onChange={(e) => onChange({ signatureTyped: e.target.value })}
              />
              {suggestedName && suggestedName !== typedValue && (
                <button
                  type="button"
                  className="btn btn-secondary btn-sm"
                  onClick={() => onChange({ signatureTyped: suggestedName })}
                >
                  Use &ldquo;{suggestedName}&rdquo;
                </button>
              )}
            </div>
          </div>
        )}

        {/* Dedicated print representation so signatures render sharply in PDF output */}
        <div className="sig-print-image">
          {dataUrl ? (
            <img src={dataUrl} alt="Client signature" />
          ) : (
            <div className="sig-print-empty">Signature line</div>
          )}
        </div>

        <div className="sig-footer-note">
          <span>
            {mode === 'draw' ? 'Hand-drawn electronic signature' : 'Typed electronic signature'}
          </span>
          <span>Date signed: {signedDate || '—'}</span>
        </div>
      </div>

      {error && (
        <span className="field-error" role="alert">
          {error}
        </span>
      )}
    </div>
  );
}
