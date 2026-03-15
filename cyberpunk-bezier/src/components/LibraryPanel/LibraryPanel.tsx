import { useState, useRef, useCallback } from 'react';
import type { UseLibraryResult } from '../../hooks/useLibrary';
import type { UseBezierResult } from '../../hooks/useBezier';
import type { LibraryCurve } from '../../types';
import styles from './LibraryPanel.module.css';

interface Props {
  library: UseLibraryResult;
  bezier: UseBezierResult;
  onCompareSelect: (curve: LibraryCurve | null) => void;
  compareSelected: LibraryCurve | null;
}

export function LibraryPanel({ library, bezier, onCompareSelect, compareSelected }: Props) {
  const [saveName, setSaveName] = useState('');
  const [saveError, setSaveError] = useState<string | null>(null);
  const [editingId, setEditingId] = useState<string | null>(null);
  const [editName, setEditName] = useState('');
  const fileInputRef = useRef<HTMLInputElement>(null);

  const handleSave = useCallback(() => {
    const result = library.saveCurve(saveName, bezier.curve);
    if (result.ok) {
      setSaveName('');
      setSaveError(null);
    } else {
      setSaveError(result.error ?? 'Save failed');
    }
  }, [library, bezier, saveName]);

  const handleFileChange = useCallback(
    (e: React.ChangeEvent<HTMLInputElement>) => {
      const file = e.target.files?.[0];
      if (!file) return;
      const reader = new FileReader();
      reader.onload = ev => {
        const json = ev.target?.result as string;
        const result = library.importLibrary(json);
        if (!result.ok) alert(result.error);
      };
      reader.readAsText(file);
      e.target.value = '';
    },
    [library],
  );

  const commitRename = useCallback(
    (id: string) => {
      if (editName.trim()) library.renameCurve(id, editName.trim());
      setEditingId(null);
      setEditName('');
    },
    [library, editName],
  );

  const startEdit = useCallback((id: string, name: string) => {
    setEditingId(id);
    setEditName(name);
  }, []);

  function CurveRow({ curve }: { curve: LibraryCurve }) {
    const isCompare = compareSelected?.id === curve.id;
    const { p1, p2 } = curve.curve;
    const valStr = `${p1.x}, ${p1.y}, ${p2.x}, ${p2.y}`;

    return (
      <div className={`${styles.row} ${isCompare ? styles.compareActive : ''}`}>
        <button
          className={styles.applyBtn}
          onClick={() => bezier.setCurve(curve.curve)}
          title={`Apply ${curve.name}`}
        >
          {editingId === curve.id ? (
            <input
              className={styles.renameInput}
              value={editName}
              autoFocus
              onChange={e => setEditName(e.target.value)}
              onBlur={() => commitRename(curve.id)}
              onKeyDown={e => {
                if (e.key === 'Enter') commitRename(curve.id);
                if (e.key === 'Escape') { setEditingId(null); setEditName(''); }
                e.stopPropagation();
              }}
              onClick={e => e.stopPropagation()}
            />
          ) : (
            <span className={styles.curveName}>{curve.name}</span>
          )}
          <span className={styles.curveVals}>{valStr}</span>
        </button>

        <div className={styles.rowActions}>
          <button
            className={`neon-button ${isCompare ? 'magenta' : ''}`}
            onClick={() => onCompareSelect(isCompare ? null : curve)}
            title={isCompare ? 'Remove from compare' : 'Compare with current'}
            aria-pressed={isCompare}
          >
            ≈
          </button>
          {!curve.isPreset && (
            <>
              <button
                className="neon-button"
                onClick={() => startEdit(curve.id, curve.name)}
                title="Rename curve"
                aria-label={`Rename ${curve.name}`}
              >
                ✏
              </button>
              <button
                className="neon-button"
                onClick={() => library.deleteCurve(curve.id)}
                title="Delete curve"
                aria-label={`Delete ${curve.name}`}
              >
                ✕
              </button>
            </>
          )}
        </div>
      </div>
    );
  }

  return (
    <div className={`neon-panel ${styles.panel}`}>
      <h2 className={styles.heading}>Library</h2>

      <div className={styles.saveRow}>
        <input
          className={styles.nameInput}
          type="text"
          placeholder="Name this curve…"
          value={saveName}
          onChange={e => setSaveName(e.target.value)}
          onKeyDown={e => e.key === 'Enter' && handleSave()}
          aria-label="Curve name"
        />
        <button className="neon-button" onClick={handleSave} aria-label="Save current curve">
          Save
        </button>
      </div>
      {saveError && <p className={styles.error} role="alert">{saveError}</p>}

      <div className={styles.ioRow}>
        <button
          className="neon-button"
          onClick={library.exportLibrary}
          disabled={library.saved.length === 0}
          title="Export saved curves as JSON"
        >
          Export JSON
        </button>
        <button
          className="neon-button"
          onClick={() => fileInputRef.current?.click()}
          title="Import curves from JSON file"
        >
          Import JSON
        </button>
        <input
          ref={fileInputRef}
          type="file"
          accept=".json,application/json"
          className={styles.hiddenInput}
          onChange={handleFileChange}
          aria-label="Import JSON file"
        />
      </div>

      <section aria-label="Preset curves">
        <div className={styles.sectionLabel}>Presets</div>
        <div className={styles.curveList}>
          {library.presets.map(c => <CurveRow key={c.id} curve={c} />)}
        </div>
      </section>

      {library.saved.length > 0 && (
        <section aria-label="Saved curves">
          <div className={styles.sectionLabel}>Saved ({library.saved.length})</div>
          <div className={styles.curveList}>
            {library.saved.map(c => <CurveRow key={c.id} curve={c} />)}
          </div>
        </section>
      )}
    </div>
  );
}
