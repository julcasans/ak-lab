import { useState, useCallback } from 'react';
import type { UseBezierResult } from '../../hooks/useBezier';
import styles from './Header.module.css';

interface Props {
  bezier: UseBezierResult;
}

export function Header({ bezier }: Props) {
  const [toast, setToast] = useState<string | null>(null);
  const [toastFading, setToastFading] = useState(false);

  const showToast = useCallback((msg: string) => {
    setToastFading(false);
    setToast(msg);
    setTimeout(() => setToastFading(true), 1700);
    setTimeout(() => setToast(null), 2100);
  }, []);

  const copy = useCallback(
    async (text: string, label: string) => {
      try {
        await navigator.clipboard.writeText(text);
        showToast(`✓ Copied ${label}`);
      } catch {
        showToast('Copy failed');
      }
    },
    [showToast],
  );

  const cssValue = bezier.formatCSS();
  const animProp = `animation: name 1s ${cssValue} infinite`;

  return (
    <header className={styles.header}>
      <div className={styles.title}>
        <h1 className={`${styles.titleText} glitch`}>CYBERPUNK BEZIER</h1>
        <span className={styles.subtitle}>CSS Easing Function Editor</span>
      </div>

      <div className={styles.valueDisplay} aria-live="polite" aria-label="Current cubic-bezier value">
        <span className={styles.valueLabel}>cubic-bezier(</span>
        <span className={styles.value}>{bezier.formatValues()}</span>
        <span className={styles.valueLabel}>)</span>
      </div>

      <nav className={styles.copyControls} aria-label="Copy controls">
        <button className="neon-button" onClick={() => copy(bezier.formatValues(), 'values')} title="Copy raw values">
          Values
        </button>
        <button className="neon-button" onClick={() => copy(cssValue, 'CSS')} title="Copy full CSS value">
          CSS
        </button>
        <button className="neon-button" onClick={() => copy(animProp, 'animation')} title="Copy animation shorthand">
          Animation
        </button>
        <button className="neon-button" onClick={() => copy(window.location.href, 'permalink')} title="Copy permalink">
          Link
        </button>
      </nav>

      {toast && (
        <div
          className={`${styles.toast} ${toastFading ? styles.toastOut : ''}`}
          role="status"
          aria-live="polite"
        >
          {toast}
        </div>
      )}
    </header>
  );
}
