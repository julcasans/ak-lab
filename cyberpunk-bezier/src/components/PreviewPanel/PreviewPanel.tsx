import { useRef, useState, useCallback, useEffect } from 'react';
import type { UseBezierResult } from '../../hooks/useBezier';
import type { LibraryCurve } from '../../types';
import styles from './PreviewPanel.module.css';

interface Props {
  bezier: UseBezierResult;
  compareCurve: LibraryCurve | null;
  reducedMotion: boolean;
}

export function PreviewPanel({ bezier, compareCurve, reducedMotion }: Props) {
  const [duration, setDuration] = useState(1);
  const primaryRef = useRef<HTMLDivElement>(null);
  const compareRef = useRef<HTMLDivElement>(null);
  const primaryAnimRef = useRef<Animation | null>(null);
  const compareAnimRef = useRef<Animation | null>(null);

  const animate = useCallback(
    (el: HTMLDivElement, animRef: React.MutableRefObject<Animation | null>, easing: string) => {
      animRef.current?.cancel();
      if (reducedMotion) return;
      animRef.current = el.animate(
        [{ transform: 'translateX(0px)' }, { transform: 'translateX(calc(100% + 8px))' }],
        { duration: duration * 1000, easing, fill: 'none' },
      );
    },
    [duration, reducedMotion],
  );

  const handlePlay = useCallback(() => {
    if (primaryRef.current) {
      animate(primaryRef.current, primaryAnimRef, bezier.formatCSS());
    }
    if (compareRef.current && compareCurve) {
      const { p1, p2 } = compareCurve.curve;
      animate(
        compareRef.current,
        compareAnimRef,
        `cubic-bezier(${p1.x}, ${p1.y}, ${p2.x}, ${p2.y})`,
      );
    }
  }, [animate, bezier, compareCurve]);

  useEffect(() => {
    return () => {
      primaryAnimRef.current?.cancel();
      compareAnimRef.current?.cancel();
    };
  }, []);

  return (
    <div className={`neon-panel ${styles.panel}`}>
      <h2 className={styles.heading}>Preview</h2>

      <div className={styles.track}>
        <span className={styles.trackLabel} style={{ color: 'var(--neon-cyan)' }}>Current</span>
        <div className={styles.trackArea} aria-label="Animation preview track for current curve">
          <div
            ref={primaryRef}
            className={styles.ball}
            style={{ background: 'var(--neon-cyan)', boxShadow: '0 0 12px var(--neon-cyan)' }}
          />
        </div>
      </div>

      {compareCurve && (
        <div className={styles.track}>
          <span className={styles.trackLabel} style={{ color: 'var(--neon-magenta)' }}>
            {compareCurve.name}
          </span>
          <div className={styles.trackArea} aria-label={`Animation preview track for ${compareCurve.name}`}>
            <div
              ref={compareRef}
              className={styles.ball}
              style={{ background: 'var(--neon-magenta)', boxShadow: '0 0 12px var(--neon-magenta)' }}
            />
          </div>
        </div>
      )}

      <div className={styles.controls}>
        <div className={styles.durationRow}>
          <label className={styles.sliderLabel} htmlFor="duration-slider">
            Duration:&nbsp;
            <span className={styles.durationVal}>{duration.toFixed(1)}s</span>
          </label>
          <input
            id="duration-slider"
            type="range"
            min="0.1"
            max="10"
            step="0.1"
            value={duration}
            onChange={e => setDuration(parseFloat(e.target.value))}
            className={styles.slider}
            aria-label={`Animation duration: ${duration.toFixed(1)} seconds`}
          />
        </div>
        <button
          className="neon-button magenta"
          onClick={handlePlay}
          disabled={reducedMotion}
          title={reducedMotion ? 'Animation disabled (prefers-reduced-motion is on)' : 'Play preview animation'}
        >
          ▶ Play
        </button>
      </div>
    </div>
  );
}
