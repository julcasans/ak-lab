export interface BezierPoint {
  x: number;
  y: number;
}

export interface BezierCurve {
  p1: BezierPoint;
  p2: BezierPoint;
}

export interface LibraryCurve {
  id: string;
  name: string;
  curve: BezierCurve;
  isPreset?: boolean;
}
