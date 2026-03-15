import { useState, useCallback, useEffect } from 'react';
import type { BezierCurve, BezierPoint } from '../types';

const DEFAULT_CURVE: BezierCurve = {
  p1: { x: 0.25, y: 0.1 },
  p2: { x: 0.25, y: 1.0 },
};

function round3(n: number): number {
  return Math.round(n * 1000) / 1000;
}

function parseHash(): BezierCurve | null {
  const hash = window.location.hash.slice(1);
  if (!hash) return null;
  const parts = hash.split(',').map(Number);
  if (parts.length !== 4 || parts.some(isNaN)) return null;
  return {
    p1: { x: parts[0], y: parts[1] },
    p2: { x: parts[2], y: parts[3] },
  };
}

function encodeHash(curve: BezierCurve): string {
  const { p1, p2 } = curve;
  return `${round3(p1.x)},${round3(p1.y)},${round3(p2.x)},${round3(p2.y)}`;
}

export interface UseBezierResult {
  curve: BezierCurve;
  setCurve: (c: BezierCurve) => void;
  setP1: (p: BezierPoint) => void;
  setP2: (p: BezierPoint) => void;
  formatCSS: () => string;
  formatValues: () => string;
}

export function useBezier(): UseBezierResult {
  const [curve, setCurveState] = useState<BezierCurve>(() => parseHash() ?? DEFAULT_CURVE);

  const setCurve = useCallback((c: BezierCurve) => {
    setCurveState(c);
    history.replaceState(null, '', '#' + encodeHash(c));
  }, []);

  const setP1 = useCallback((p: BezierPoint) => {
    setCurveState(prev => {
      const next = { ...prev, p1: p };
      history.replaceState(null, '', '#' + encodeHash(next));
      return next;
    });
  }, []);

  const setP2 = useCallback((p: BezierPoint) => {
    setCurveState(prev => {
      const next = { ...prev, p2: p };
      history.replaceState(null, '', '#' + encodeHash(next));
      return next;
    });
  }, []);

  useEffect(() => {
    const handler = () => {
      const parsed = parseHash();
      if (parsed) setCurveState(parsed);
    };
    window.addEventListener('hashchange', handler);
    return () => window.removeEventListener('hashchange', handler);
  }, []);

  const formatCSS = useCallback((): string => {
    const { p1, p2 } = curve;
    return `cubic-bezier(${round3(p1.x)}, ${round3(p1.y)}, ${round3(p2.x)}, ${round3(p2.y)})`;
  }, [curve]);

  const formatValues = useCallback((): string => {
    const { p1, p2 } = curve;
    return `${round3(p1.x)}, ${round3(p1.y)}, ${round3(p2.x)}, ${round3(p2.y)}`;
  }, [curve]);

  return { curve, setCurve, setP1, setP2, formatCSS, formatValues };
}
