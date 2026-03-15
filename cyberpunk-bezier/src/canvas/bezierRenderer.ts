// bezierRenderer.ts — pure canvas draw functions, no React imports

export const CANVAS_PADDING = 40;

export interface BezierRenderParams {
  ctx: CanvasRenderingContext2D;
  width: number;
  height: number;
  p1x: number;
  p1y: number;
  p2x: number;
  p2y: number;
  focusedHandle?: 'p1' | 'p2' | null;
  reducedMotion?: boolean;
}

/** Map normalized bezier space → canvas pixel space (Y-flipped). */
export function toCanvas(
  nx: number,
  ny: number,
  w: number,
  h: number,
  padding: number,
): [number, number] {
  const drawW = w - padding * 2;
  const drawH = h - padding * 2;
  return [padding + nx * drawW, padding + (1 - ny) * drawH];
}

/** Map canvas pixel → normalized bezier space. */
export function fromCanvas(
  px: number,
  py: number,
  w: number,
  h: number,
  padding: number,
): [number, number] {
  const drawW = w - padding * 2;
  const drawH = h - padding * 2;
  return [(px - padding) / drawW, 1 - (py - padding) / drawH];
}

export function drawGrid(
  ctx: CanvasRenderingContext2D,
  w: number,
  h: number,
  padding: number,
): void {
  const drawW = w - padding * 2;
  const drawH = h - padding * 2;

  ctx.save();

  // Fine grid
  ctx.strokeStyle = 'rgba(0, 245, 255, 0.06)';
  ctx.lineWidth = 1;
  for (let i = 0; i <= 10; i++) {
    const x = padding + (i / 10) * drawW;
    ctx.beginPath();
    ctx.moveTo(x, padding);
    ctx.lineTo(x, h - padding);
    ctx.stroke();

    const y = padding + (i / 10) * drawH;
    ctx.beginPath();
    ctx.moveTo(padding, y);
    ctx.lineTo(w - padding, y);
    ctx.stroke();
  }

  // Unit square boundary
  ctx.strokeStyle = 'rgba(0, 245, 255, 0.25)';
  ctx.lineWidth = 1;
  ctx.strokeRect(padding, padding, drawW, drawH);

  // Axis labels
  ctx.fillStyle = 'rgba(0, 245, 255, 0.45)';
  ctx.font = '10px "Share Tech Mono", monospace';
  ctx.textAlign = 'center';
  ctx.fillText('0', padding, h - padding + 14);
  ctx.fillText('1', w - padding, h - padding + 14);
  ctx.textAlign = 'right';
  ctx.fillText('1', padding - 6, padding + 4);

  ctx.restore();
}

export function drawCurve(
  ctx: CanvasRenderingContext2D,
  w: number,
  h: number,
  padding: number,
  p1x: number,
  p1y: number,
  p2x: number,
  p2y: number,
  reducedMotion = false,
): void {
  ctx.save();

  ctx.strokeStyle = '#00f5ff';
  ctx.lineWidth = 2.5;
  if (!reducedMotion) {
    ctx.shadowBlur = 18;
    ctx.shadowColor = '#00f5ff';
  }

  const [x0, y0] = toCanvas(0, 0, w, h, padding);
  const [cpx1, cpy1] = toCanvas(p1x, p1y, w, h, padding);
  const [cpx2, cpy2] = toCanvas(p2x, p2y, w, h, padding);
  const [x1, y1] = toCanvas(1, 1, w, h, padding);

  ctx.beginPath();
  ctx.moveTo(x0, y0);
  ctx.bezierCurveTo(cpx1, cpy1, cpx2, cpy2, x1, y1);
  ctx.stroke();

  ctx.restore();
}

export function drawHandles(
  ctx: CanvasRenderingContext2D,
  w: number,
  h: number,
  padding: number,
  p1x: number,
  p1y: number,
  p2x: number,
  p2y: number,
  focusedHandle: 'p1' | 'p2' | null = null,
  reducedMotion = false,
): void {
  ctx.save();

  const [ox, oy] = toCanvas(0, 0, w, h, padding);
  const [ex, ey] = toCanvas(1, 1, w, h, padding);
  const [p1cx, p1cy] = toCanvas(p1x, p1y, w, h, padding);
  const [p2cx, p2cy] = toCanvas(p2x, p2y, w, h, padding);

  // Guide lines (dashed)
  ctx.setLineDash([4, 4]);
  ctx.lineWidth = 1;

  ctx.strokeStyle = 'rgba(0, 245, 255, 0.35)';
  ctx.beginPath();
  ctx.moveTo(ox, oy);
  ctx.lineTo(p1cx, p1cy);
  ctx.stroke();

  ctx.strokeStyle = 'rgba(255, 0, 255, 0.35)';
  ctx.beginPath();
  ctx.moveTo(ex, ey);
  ctx.lineTo(p2cx, p2cy);
  ctx.stroke();

  ctx.setLineDash([]);

  // Anchor points
  ctx.fillStyle = 'rgba(0, 245, 255, 0.7)';
  ctx.beginPath();
  ctx.arc(ox, oy, 4, 0, Math.PI * 2);
  ctx.fill();
  ctx.beginPath();
  ctx.arc(ex, ey, 4, 0, Math.PI * 2);
  ctx.fill();

  // P1 handle (cyan)
  const p1Focused = focusedHandle === 'p1';
  ctx.fillStyle = '#00f5ff';
  if (!reducedMotion) {
    ctx.shadowBlur = p1Focused ? 28 : 14;
    ctx.shadowColor = '#00f5ff';
  }
  ctx.beginPath();
  ctx.arc(p1cx, p1cy, p1Focused ? 8 : 6, 0, Math.PI * 2);
  ctx.fill();

  if (p1Focused) {
    ctx.shadowBlur = 0;
    ctx.strokeStyle = 'rgba(255,255,255,0.8)';
    ctx.lineWidth = 1.5;
    ctx.beginPath();
    ctx.arc(p1cx, p1cy, 11, 0, Math.PI * 2);
    ctx.stroke();
  }

  // P2 handle (magenta)
  const p2Focused = focusedHandle === 'p2';
  ctx.fillStyle = '#ff00ff';
  if (!reducedMotion) {
    ctx.shadowBlur = p2Focused ? 28 : 14;
    ctx.shadowColor = '#ff00ff';
  }
  ctx.beginPath();
  ctx.arc(p2cx, p2cy, p2Focused ? 8 : 6, 0, Math.PI * 2);
  ctx.fill();

  if (p2Focused) {
    ctx.shadowBlur = 0;
    ctx.strokeStyle = 'rgba(255,255,255,0.8)';
    ctx.lineWidth = 1.5;
    ctx.beginPath();
    ctx.arc(p2cx, p2cy, 11, 0, Math.PI * 2);
    ctx.stroke();
  }

  ctx.restore();
}

export function renderFrame(params: BezierRenderParams): void {
  const { ctx, width, height, p1x, p1y, p2x, p2y, focusedHandle, reducedMotion } = params;
  const padding = CANVAS_PADDING;

  ctx.clearRect(0, 0, width, height);
  drawGrid(ctx, width, height, padding);
  drawCurve(ctx, width, height, padding, p1x, p1y, p2x, p2y, reducedMotion);
  drawHandles(ctx, width, height, padding, p1x, p1y, p2x, p2y, focusedHandle ?? null, reducedMotion);
}

/** Hit test: which handle is near the given normalized coords? */
export function hitTestHandle(
  nx: number,
  ny: number,
  p1x: number,
  p1y: number,
  p2x: number,
  p2y: number,
  threshold = 0.06,
): 'p1' | 'p2' | null {
  const d1 = Math.sqrt((nx - p1x) ** 2 + (ny - p1y) ** 2);
  const d2 = Math.sqrt((nx - p2x) ** 2 + (ny - p2y) ** 2);
  if (d1 < threshold && d1 <= d2) return 'p1';
  if (d2 < threshold) return 'p2';
  return null;
}
