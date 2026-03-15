import { useRef, useEffect, useCallback, useState } from 'react';
import type { BezierPoint } from '../../types';
import type { UseBezierResult } from '../../hooks/useBezier';
import { renderFrame, hitTestHandle, CANVAS_PADDING } from '../../canvas/bezierRenderer';
import styles from './CurveEditor.module.css';

interface Props {
  bezier: UseBezierResult;
  reducedMotion: boolean;
}

type Handle = 'p1' | 'p2';

export function CurveEditor({ bezier, reducedMotion }: Props) {
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const sizeRef = useRef({ w: 400, h: 400 });
  const draggingRef = useRef<Handle | null>(null);
  const [focusedHandle, setFocusedHandle] = useState<Handle | null>(null);

  /** Map pointer client coords → normalized bezier space using live bounding rect. */
  const toNormalized = useCallback((clientX: number, clientY: number): BezierPoint => {
    const canvas = canvasRef.current;
    if (!canvas) return { x: 0, y: 0 };
    const rect = canvas.getBoundingClientRect();
    const pad = CANVAS_PADDING;
    const drawW = rect.width - pad * 2;
    const drawH = rect.height - pad * 2;
    const x = (clientX - rect.left - pad) / drawW;
    const y = 1 - (clientY - rect.top - pad) / drawH;
    return { x, y };
  }, []);

  /** Draw one frame. */
  const draw = useCallback(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;
    renderFrame({
      ctx,
      width: sizeRef.current.w,
      height: sizeRef.current.h,
      p1x: bezier.curve.p1.x,
      p1y: bezier.curve.p1.y,
      p2x: bezier.curve.p2.x,
      p2y: bezier.curve.p2.y,
      focusedHandle,
      reducedMotion,
    });
  }, [bezier.curve, focusedHandle, reducedMotion]);

  /** Set up HiDPI canvas sizing and ResizeObserver. */
  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;

    const applySize = () => {
      const dpr = window.devicePixelRatio || 1;
      const rect = canvas.getBoundingClientRect();
      const w = rect.width || 400;
      const h = rect.height || 400;
      sizeRef.current = { w, h };
      canvas.width = Math.round(w * dpr);
      canvas.height = Math.round(h * dpr);
      const ctx = canvas.getContext('2d');
      if (ctx) ctx.scale(dpr, dpr);
    };

    applySize();
    draw();

    const ro = new ResizeObserver(() => {
      applySize();
      draw();
    });
    ro.observe(canvas);
    return () => ro.disconnect();
  }, [draw]);

  /** Re-draw whenever curve or focus changes. */
  useEffect(() => {
    draw();
  }, [draw]);

  const handlePointerDown = useCallback(
    (e: React.PointerEvent<HTMLCanvasElement>) => {
      const norm = toNormalized(e.clientX, e.clientY);
      const { p1, p2 } = bezier.curve;
      const hit = hitTestHandle(norm.x, norm.y, p1.x, p1.y, p2.x, p2.y);
      if (hit) {
        draggingRef.current = hit;
        setFocusedHandle(hit);
        (e.currentTarget as HTMLCanvasElement).setPointerCapture(e.pointerId);
      }
    },
    [bezier.curve, toNormalized],
  );

  const handlePointerMove = useCallback(
    (e: React.PointerEvent<HTMLCanvasElement>) => {
      if (!draggingRef.current) return;
      const norm = toNormalized(e.clientX, e.clientY);
      // Clamp X to [0,1]; Y can go outside for overshoot curves
      const pt: BezierPoint = { x: Math.max(0, Math.min(1, norm.x)), y: norm.y };
      if (draggingRef.current === 'p1') bezier.setP1(pt);
      else bezier.setP2(pt);
    },
    [bezier, toNormalized],
  );

  const handlePointerUp = useCallback(() => {
    draggingRef.current = null;
  }, []);

  const STEP = 0.01;

  const nudge = useCallback(
    (handle: Handle, key: string) => {
      const cur = handle === 'p1' ? bezier.curve.p1 : bezier.curve.p2;
      let { x, y } = cur;
      if (key === 'ArrowLeft')  x = Math.max(0, x - STEP);
      else if (key === 'ArrowRight') x = Math.min(1, x + STEP);
      else if (key === 'ArrowUp')    y = y + STEP;
      else if (key === 'ArrowDown')  y = y - STEP;
      else return false;
      if (handle === 'p1') bezier.setP1({ x, y });
      else bezier.setP2({ x, y });
      return true;
    },
    [bezier],
  );

  const handleCanvasKeyDown = useCallback(
    (e: React.KeyboardEvent) => {
      if (!focusedHandle) return;
      if (nudge(focusedHandle, e.key)) e.preventDefault();
    },
    [focusedHandle, nudge],
  );

  const makeHandleKeyDown = useCallback(
    (handle: Handle) => (e: React.KeyboardEvent<HTMLButtonElement>) => {
      if (nudge(handle, e.key)) e.preventDefault();
    },
    [nudge],
  );

  const { p1, p2 } = bezier.curve;
  const cssValue = bezier.formatCSS();

  return (
    <div className={styles.container}>
      <div className={styles.labelRow}>
        <span className={styles.handleLabel} style={{ color: 'var(--neon-cyan)' }}>P1</span>
        <span className={styles.coords}>({p1.x.toFixed(3)}, {p1.y.toFixed(3)})</span>
        <span className={styles.handleLabel} style={{ color: 'var(--neon-magenta)', marginLeft: '1.2rem' }}>P2</span>
        <span className={styles.coords}>({p2.x.toFixed(3)}, {p2.y.toFixed(3)})</span>
      </div>

      <div className={styles.canvasWrapper}>
        <canvas
          ref={canvasRef}
          className={styles.canvas}
          style={{ cursor: draggingRef.current ? 'grabbing' : 'crosshair' }}
          onPointerDown={handlePointerDown}
          onPointerMove={handlePointerMove}
          onPointerUp={handlePointerUp}
          onPointerCancel={handlePointerUp}
          onKeyDown={handleCanvasKeyDown}
          tabIndex={-1}
          role="img"
          aria-label={`Cubic bezier curve editor. Current value: ${cssValue}. Use the handle buttons below to adjust with arrow keys.`}
        />
      </div>

      {/* Keyboard-accessible handle controls */}
      <div className={styles.handleButtons} role="group" aria-label="Control point handles">
        <button
          className={styles.handleBtn}
          style={{ '--handle-color': 'var(--neon-cyan)' } as React.CSSProperties}
          onFocus={() => setFocusedHandle('p1')}
          onBlur={() => setFocusedHandle(null)}
          onKeyDown={makeHandleKeyDown('p1')}
          aria-label={`P1 control point: x=${p1.x.toFixed(3)}, y=${p1.y.toFixed(3)}. Arrow keys to nudge by 0.01.`}
        >
          <span className={styles.handleBtnLabel} style={{ color: 'var(--neon-cyan)' }}>P1</span>
          <span className={styles.handleBtnCoords}>({p1.x.toFixed(3)}, {p1.y.toFixed(3)})</span>
        </button>
        <button
          className={styles.handleBtn}
          style={{ '--handle-color': 'var(--neon-magenta)' } as React.CSSProperties}
          onFocus={() => setFocusedHandle('p2')}
          onBlur={() => setFocusedHandle(null)}
          onKeyDown={makeHandleKeyDown('p2')}
          aria-label={`P2 control point: x=${p2.x.toFixed(3)}, y=${p2.y.toFixed(3)}. Arrow keys to nudge by 0.01.`}
        >
          <span className={styles.handleBtnLabel} style={{ color: 'var(--neon-magenta)' }}>P2</span>
          <span className={styles.handleBtnCoords}>({p2.x.toFixed(3)}, {p2.y.toFixed(3)})</span>
        </button>
      </div>
    </div>
  );
}
