import { useState, useCallback } from 'react';
import type { LibraryCurve, BezierCurve } from '../types';

const STORAGE_KEY = 'cyberpunk-bezier-library';

const PRESETS: LibraryCurve[] = [
  { id: 'ease',              name: 'ease',              curve: { p1: { x: 0.25, y: 0.1  }, p2: { x: 0.25, y: 1.0  } }, isPreset: true },
  { id: 'linear',            name: 'linear',            curve: { p1: { x: 0,    y: 0    }, p2: { x: 1,    y: 1    } }, isPreset: true },
  { id: 'ease-in',           name: 'ease-in',           curve: { p1: { x: 0.42, y: 0    }, p2: { x: 1,    y: 1    } }, isPreset: true },
  { id: 'ease-out',          name: 'ease-out',          curve: { p1: { x: 0,    y: 0    }, p2: { x: 0.58, y: 1    } }, isPreset: true },
  { id: 'ease-in-out',       name: 'ease-in-out',       curve: { p1: { x: 0.42, y: 0    }, p2: { x: 0.58, y: 1    } }, isPreset: true },
  { id: 'mat-standard',      name: 'Material Standard', curve: { p1: { x: 0.4,  y: 0    }, p2: { x: 0.2,  y: 1    } }, isPreset: true },
  { id: 'mat-decelerate',    name: 'Material Decelerate', curve: { p1: { x: 0,  y: 0    }, p2: { x: 0.2,  y: 1    } }, isPreset: true },
  { id: 'mat-accelerate',    name: 'Material Accelerate', curve: { p1: { x: 0.4, y: 0   }, p2: { x: 1,    y: 1    } }, isPreset: true },
  { id: 'spring-bounce',     name: 'Spring Bounce',     curve: { p1: { x: 0.34, y: 1.56 }, p2: { x: 0.64, y: 1    } }, isPreset: true },
  { id: 'spring-snappy',     name: 'Spring Snappy',     curve: { p1: { x: 0.2,  y: 1.4  }, p2: { x: 0.6,  y: 1    } }, isPreset: true },
  { id: 'sharp',             name: 'Sharp',             curve: { p1: { x: 0.4,  y: 0    }, p2: { x: 0.6,  y: 1    } }, isPreset: true },
];

function loadSaved(): LibraryCurve[] {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (!raw) return [];
    const parsed: unknown = JSON.parse(raw);
    if (!Array.isArray(parsed)) return [];
    return parsed as LibraryCurve[];
  } catch {
    return [];
  }
}

function saveToDisk(curves: LibraryCurve[]): { ok: boolean; error?: string } {
  try {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(curves));
    return { ok: true };
  } catch (e) {
    if (e instanceof DOMException && e.name === 'QuotaExceededError') {
      return { ok: false, error: 'Library is full. Export your curves before saving more.' };
    }
    return { ok: false, error: 'Failed to save curve.' };
  }
}

export interface UseLibraryResult {
  presets: LibraryCurve[];
  saved: LibraryCurve[];
  saveCurve: (name: string, curve: BezierCurve) => { ok: boolean; error?: string };
  deleteCurve: (id: string) => void;
  renameCurve: (id: string, name: string) => void;
  exportLibrary: () => void;
  importLibrary: (json: string) => { ok: boolean; error?: string };
}

export function useLibrary(): UseLibraryResult {
  const [saved, setSaved] = useState<LibraryCurve[]>(loadSaved);

  const saveCurve = useCallback(
    (name: string, curve: BezierCurve): { ok: boolean; error?: string } => {
      const newEntry: LibraryCurve = {
        id: `user-${Date.now()}`,
        name: name.trim() || 'Unnamed',
        curve,
      };
      const next = [...saved, newEntry];
      const result = saveToDisk(next);
      if (result.ok) setSaved(next);
      return result;
    },
    [saved],
  );

  const deleteCurve = useCallback(
    (id: string) => {
      const next = saved.filter(c => c.id !== id);
      saveToDisk(next);
      setSaved(next);
    },
    [saved],
  );

  const renameCurve = useCallback(
    (id: string, name: string) => {
      const next = saved.map(c => (c.id === id ? { ...c, name } : c));
      saveToDisk(next);
      setSaved(next);
    },
    [saved],
  );

  const exportLibrary = useCallback(() => {
    const data = JSON.stringify(saved, null, 2);
    const blob = new Blob([data], { type: 'application/json' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = 'cyberpunk-bezier-library.json';
    a.click();
    URL.revokeObjectURL(url);
  }, [saved]);

  const importLibrary = useCallback(
    (json: string): { ok: boolean; error?: string } => {
      try {
        const parsed: unknown = JSON.parse(json);
        if (!Array.isArray(parsed)) {
          return { ok: false, error: 'Invalid JSON: expected an array.' };
        }
        const existingIds = new Set(saved.map(c => c.id));
        const incoming = (parsed as LibraryCurve[])
          .filter(c => c && typeof c === 'object' && typeof c.name === 'string' && c.curve)
          .map(c => ({
            ...c,
            id: c.id && !existingIds.has(c.id) ? c.id : `user-${Date.now()}-${Math.random()}`,
            isPreset: false,
          }));
        const merged = [...saved, ...incoming];
        const result = saveToDisk(merged);
        if (result.ok) setSaved(merged);
        return result;
      } catch {
        return { ok: false, error: 'Failed to parse JSON file.' };
      }
    },
    [saved],
  );

  return { presets: PRESETS, saved, saveCurve, deleteCurve, renameCurve, exportLibrary, importLibrary };
}
