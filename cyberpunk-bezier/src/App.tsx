import { useState, useEffect } from 'react';
import { useBezier } from './hooks/useBezier';
import { useLibrary } from './hooks/useLibrary';
import { Header } from './components/Header/Header';
import { CurveEditor } from './components/CurveEditor/CurveEditor';
import { PreviewPanel } from './components/PreviewPanel/PreviewPanel';
import { LibraryPanel } from './components/LibraryPanel/LibraryPanel';
import type { LibraryCurve } from './types';
import styles from './App.module.css';

export default function App() {
  const bezier = useBezier();
  const library = useLibrary();
  const [compareCurve, setCompareCurve] = useState<LibraryCurve | null>(null);
  const [reducedMotion, setReducedMotion] = useState(
    () => window.matchMedia('(prefers-reduced-motion: reduce)').matches,
  );

  useEffect(() => {
    const mql = window.matchMedia('(prefers-reduced-motion: reduce)');
    const handler = (e: MediaQueryListEvent) => setReducedMotion(e.matches);
    mql.addEventListener('change', handler);
    return () => mql.removeEventListener('change', handler);
  }, []);

  return (
    <div className={styles.app}>
      <Header bezier={bezier} />
      <main className={styles.main}>
        <section className={`neon-panel ${styles.editorSection}`} aria-label="Curve Editor">
          <CurveEditor bezier={bezier} reducedMotion={reducedMotion} />
        </section>
        <aside className={styles.sidePanel} aria-label="Preview and Library">
          <PreviewPanel bezier={bezier} compareCurve={compareCurve} reducedMotion={reducedMotion} />
          <LibraryPanel
            library={library}
            bezier={bezier}
            onCompareSelect={setCompareCurve}
            compareSelected={compareCurve}
          />
        </aside>
      </main>
    </div>
  );
}
