# Domain Profile: React + Vite + TypeScript + Canvas

**Domain:** Web Frontend
**Stack:** React 18 + Vite 5 + TypeScript 5 + Native 2D Canvas API
**Standards:** WCAG 2.1 (keyboard accessibility), OWASP basics (localStorage input validation)

## Selection Metadata (Operational Contract)

**Profile ID:** react-vite-ts-canvas
**Match Keywords:** react, vite, typescript, canvas, 2d canvas, web animations api, animation, bezier, easing, devicepixelratio, hidpi
**Use When:** Select this profile for React 18 + Vite 5 + TypeScript 5 apps that render interactive 2D canvas graphics and/or use the Web Animations API. Especially relevant for creative tools, data visualizations, and animation editors.
**Do Not Use When:** Do not use for server-side rendering (Next.js/Remix), non-React frameworks (Vue, Svelte, Angular), or apps that use a canvas abstraction library (Fabric.js, Konva, PixiJS) instead of the raw 2D Canvas API.

## Terminology Mapping

| Framework Term | Domain Term | Notes |
|---|---|---|
| Build/Compile | `npm run build` | Vite bundles to `dist/` |
| Type check | `npm run typecheck` | `tsc --noEmit` — separate from build |
| Test suite | `npm test` (if configured) | Vitest preferred |
| Dev server | `npm run dev` | Vite HMR dev server |
| Package/dependency | npm package | Runtime and build-time |
| Import/module | ES module / TypeScript module | Vite handles ESM natively |
| Deployment | Static hosting | `dist/` deployed to CDN/Netlify/Vercel |

## Verification Commands

**GATE 0 (Dependencies):**
- Command: `npm install`
- Expected output: lockfile created or updated, exit code 0, no unresolved dependency errors

**GATE 1 (Scaffold):**
- Command: `npm run build`
- Expected output: Vite bundle succeeds, `dist/` exists, `dist/index.html` exists, exit code 0

**GATE 2 (Feature):**
- Command: `npm run build && npm run typecheck`
- Expected output: build passes, TypeScript reports zero errors

**GATE 3 (Tests):**
- Command: `npm test` (if tests configured)
- Expected output: all tests pass
- Coverage command: `npm test -- --coverage`

**GATE 4 (Final):**
- Clean command (POSIX): `rm -rf dist node_modules && npm install && npm run build && npm run typecheck`
- Clean command (PowerShell): `if (Test-Path dist) { Remove-Item dist -Recurse -Force }; if (Test-Path node_modules) { Remove-Item node_modules -Recurse -Force }; npm install; npm run build; npm run typecheck`
- Expected output: clean install, build, and typecheck all pass from scratch

## Common Pitfalls

### Pitfall 1: Canvas blurriness on HiDPI / Retina displays
- **What goes wrong:** Canvas is sized with CSS pixel dimensions but not scaled by `window.devicePixelRatio`. On 2× displays, canvas renders at half resolution and CSS stretches it — causing blurry lines, fuzzy control points, and illegible grid text.
- **Correct approach:** On mount and on resize: `canvas.width = cssWidth * dpr; canvas.height = cssHeight * dpr; ctx.scale(dpr, dpr);`. Set CSS size separately (`canvas.style.width = cssWidth + 'px'`). Re-apply `ctx.scale(dpr, dpr)` after every `ctx.setTransform()` call.
- **Detection:** `rg "devicePixelRatio" src/` — must find scaling logic in canvas setup. If missing, HiDPI is broken.

### Pitfall 2: Canvas coordinate system mismatch (Y-axis inverted)
- **What goes wrong:** CSS / mathematical coordinate systems have Y increasing upward; Canvas 2D has Y increasing downward. Control points stored as math coordinates (0,0 = bottom-left) render upside-down if drawn without flipping.
- **Correct approach:** Apply a coordinate transform: `ctx.translate(0, canvasHeight); ctx.scale(1, -1);` before drawing, OR map coordinates explicitly: `canvasY = (1 - normalizedY) * height`. Document the chosen convention in code comments.
- **Detection:** Verify that a curve with P1y=0.1 renders near the bottom of the canvas (low in math space → low Y in visual space). If P1y=0.1 renders near the top, the Y-axis is not flipped.

### Pitfall 3: Mouse event coordinates not accounting for canvas CSS scaling
- **What goes wrong:** `event.clientX/Y` returns viewport coordinates. If the canvas is CSS-scaled (via `width: 100%` or explicit pixel CSS), the raw client coordinates map to wrong canvas positions. This causes control points to snap to wrong locations when dragging.
- **Correct approach:** Use `canvas.getBoundingClientRect()` to get the CSS-rendered size, then map: `x = (event.clientX - rect.left) / rect.width * LOGICAL_WIDTH`. This correctly handles both CSS scaling and any page scroll.
- **Detection:** `rg "getBoundingClientRect" src/` — must be used in pointer event handlers for canvas. If absent, drag coordinates may be off.

### Pitfall 4: React StrictMode double-invocation breaks canvas useEffect
- **What goes wrong:** In React 18 StrictMode (dev mode), `useEffect` runs twice (mount → unmount → mount). Canvas refs are valid on both runs, but if the second setup call starts a `requestAnimationFrame` loop without canceling the first, two loops run in parallel — causing double-draw, performance issues, and glitch artifacts.
- **Correct approach:** Always return a cleanup function from canvas `useEffect` that cancels the animation frame: `return () => cancelAnimationFrame(rafId)`. Store `rafId` in a ref, not state, to avoid re-renders.
- **Detection:** `rg "requestAnimationFrame" src/` — every call must have a corresponding `cancelAnimationFrame` in a cleanup. Check that `rafId` is stored in `useRef`, not `useState`.

### Pitfall 5: Web Animations API `easing` string format mismatch
- **What goes wrong:** `element.animate([...], { easing: '...' })` requires the easing to be a valid CSS `<easing-function>` string. Passing raw numbers (e.g., `"0.25 0.1 0.25 1"`) instead of `"cubic-bezier(0.25, 0.1, 0.25, 1)"` causes the animation to silently fall back to `ease` with no error.
- **Correct approach:** Always format as `cubic-bezier(${p1x}, ${p1y}, ${p2x}, ${p2y})` before passing to `element.animate()`. Validate the format with a regex before use.
- **Detection:** `rg "element\.animate\|\.animate\(" src/` — check that easing string uses `cubic-bezier(...)` format, not raw numbers.

### Pitfall 6: localStorage writes without quota error handling
- **What goes wrong:** `localStorage.setItem()` throws a `QuotaExceededError` DOMException when storage is full. Uncaught, this crashes the save operation silently or shows an unformatted error.
- **Correct approach:** Wrap `localStorage.setItem()` in try/catch. On `QuotaExceededError`, show a user-facing warning: "Library is full — export your curves before saving more."
- **Detection:** `rg "localStorage\.setItem" src/` — each call must be inside a try/catch block. If any are bare, quota errors will crash silently.

### Pitfall 7: URL hash and React Router hash conflict
- **What goes wrong:** If a React Router (or any hash-based router) is added to the project, it intercepts `window.location.hash` changes and treats bezier parameters as route segments — breaking permalink sharing and causing navigation errors.
- **Correct approach:** Per PRD: no router library. Read and write `window.location.hash` directly. Use `window.addEventListener('hashchange', ...)` for reactive updates.
- **Detection:** `rg "react-router\|wouter\|@reach/router" package.json` — should have zero matches. If present, router hash behavior must be disabled.

### Pitfall 8: Glow/shadowBlur performance on every frame
- **What goes wrong:** `ctx.shadowBlur` is expensive. Setting a large `shadowBlur` (> 20) on every `requestAnimationFrame` or every canvas redraw causes dropped frames, especially on integrated GPUs. This is noticeable on the curve editor during drag.
- **Correct approach:** Only apply `shadowBlur` to elements that need glow (curve line, handles). Use `ctx.save()/restore()` to isolate glow state. For static elements (grid), draw once to an offscreen canvas and blit — avoid per-frame glow on grid lines.
- **Detection:** Profile canvas frame time in DevTools. If > 8ms per frame during drag, glow on non-essential elements is a likely cause.

### Pitfall 9: `prefers-reduced-motion` not respected for canvas animations
- **What goes wrong:** The canvas animation loop and CSS glitch effects run regardless of the user's OS accessibility setting. Screen-reader and vestibular-disorder users are exposed to fast motion effects they've disabled system-wide.
- **Correct approach:** Check `window.matchMedia('(prefers-reduced-motion: reduce)').matches` on load and on change. If true: disable canvas animation loop (render static frame only), remove CSS glitch keyframe classes, keep scanline overlay static.
- **Detection:** `rg "prefers-reduced-motion" src/` — must find at least one `matchMedia` check. If absent, motion accessibility is broken.

### Pitfall 10: Vite does not process `new URL(asset, import.meta.url)` inside canvas code
- **What goes wrong:** If canvas code tries to load an image asset using `new URL('./some.png', import.meta.url)` (Vite's asset URL pattern), this works in component files but can fail if the canvas module is not inside Vite's module graph (e.g., a worker or dynamically-loaded script). Assets referenced this way may 404 in production.
- **Correct approach:** For this project (no image assets in canvas), this pitfall is avoided by design. If image assets are added later, load them in React components and pass as `ImageBitmap` or `HTMLImageElement` to the renderer.
- **Detection:** `rg "new URL.*import.meta.url" src/canvas/` — should have zero matches for image loading in canvas code.

### Pitfall 11: Child components declared inside parent component body
- **What goes wrong:** Defining a component like `function CurveRow() {}` inside another component's body causes React to create a new component reference on every parent render. React's reconciliation treats it as a different component type each time, unmounting and remounting list items. With many items, this causes visible flicker and poor performance.
- **Correct approach:** Hoist all component declarations to module scope (outside any other component function). Pass props explicitly.
- **Detection:** `rg "function [A-Z][a-zA-Z]+" src/components/` — check if any match appears inside another function body (indented or between `{` and `}` of a parent component).

### Pitfall 12: Multi-tab localStorage writes are last-write-wins
- **What goes wrong:** React state is in-memory per tab. If two tabs have the app open and both save curves, each tab calls `localStorage.setItem` with its own in-memory snapshot — silently overwriting the other tab's saves. No merge, no conflict detection.
- **Correct approach:** For v1 apps with no server: add a `window.addEventListener('storage', handler)` that re-reads localStorage when another tab writes. This syncs state between tabs without a server.
- **Detection:** `rg "addEventListener.*storage" src/` — if absent and the app uses localStorage as the persistence layer, multi-tab overwrites are possible.

## Adversary Questions

Answer these BEFORE writing code. Each targets a trap specific to this stack.

- What happens if the user resizes the browser window while dragging a control point? (Canvas pixel dimensions must update; the drag state must remap to the new coordinate space.)
- What happens if `devicePixelRatio` changes mid-session (e.g., user moves window between monitors)? (Canvas must re-scale; a `window.matchMedia('resolution')` listener or ResizeObserver handles this.)
- What happens if `element.animate()` is called with an invalid easing string? (Silent fallback to `ease` — the bug is invisible without a console warning.)
- What happens if the URL hash contains non-numeric values? (Parsing must validate and fall back to defaults gracefully.)
- What happens if the user's localStorage is full when saving a curve? (Quota error must be caught and surfaced as a user-facing message.)
- What happens if P1y or P2y is outside 0–1? (Canvas Y-axis clipping must handle this — the curve is mathematically valid but the control point may be outside the visible area.)
- What happens if the user focuses a control point handle with Tab and the canvas rerenders during arrow-key nudge? (Focus must not be lost; the focused handle must remain keyboard-active after rerender.)
- What happens if `prefers-reduced-motion` is active? (Glitch animations, canvas animation loop, and Web Animations API previews must all be disabled or reduced.)
- What happens if the Web Animations API `animate()` call returns before the previous animation finishes? (Old animation must be `.cancel()`-ed before starting a new one, or the element snaps to the start unexpectedly.)

## Integration Rules

### Data Flow: React state → Canvas renderer
- React state holds `{ p1: {x, y}, p2: {x, y} }` as normalized 0-to-1 (or beyond) values.
- Canvas renderer receives these as props/arguments and maps to pixel coordinates internally.
- The renderer does NOT hold its own copy of bezier state — it renders what it's given.

### Data Flow: Canvas mouse events → React state
- Canvas mouse/pointer event handlers compute normalized coordinates from pixel position.
- Handlers call React state setters (from `useState`) passed as callbacks to the canvas component.
- The canvas component does not store bezier state — it only receives and renders.

### Data Flow: React state → Web Animations API
- The preview panel reads bezier state from React context.
- On "Play", it cancels any running animation, then calls `element.animate()` with the formatted `cubic-bezier(...)` easing string.
- Animation playback is fully managed via the Animations API — no CSS class toggling.

### Type Boundaries
- Bezier coordinates: always `number` (not string). Formatted to 3 decimal places only at display/output boundaries (header display, copy, localStorage).
- URL hash parsing: always validate with `isNaN()` before using parsed values. Invalid → use defaults.
- localStorage: JSON.parse wrapped in try/catch; validate schema before use.

### Build/Compile Scoping
- Vite processes all files under `src/`.
- TypeScript strict mode enabled (`"strict": true` in tsconfig).
- `tsc --noEmit` (typecheck) runs separately from `vite build` — both must pass at Gate 2.

### Canvas Rendering Architecture
- `bezierRenderer.ts`: pure functions, no React imports. Receives canvas context + bezier params + theme tokens. Returns nothing (draws to context).
- Canvas component (`CurveEditor`): owns the `<canvas>` ref, sets up HiDPI scaling on mount and ResizeObserver, calls renderer functions on state change.
- Animation loop: only runs when a drag is in progress OR when explicitly triggered (preview play). Otherwise, renders a single static frame.

## Automated Checks

| Check | Command | Expected Result |
|-------|---------|-----------------|
| HiDPI scaling present | `rg "devicePixelRatio" src/` | At least one match in canvas setup |
| getBoundingClientRect used for mouse coords | `rg "getBoundingClientRect" src/` | Present in canvas pointer event handler |
| RAF cleanup in canvas effects | `rg "cancelAnimationFrame" src/` | Present; count matches `requestAnimationFrame` calls |
| No router library | `rg "react-router\|wouter" package.json` | No matches |
| localStorage in try/catch | `rg "localStorage.setItem" src/` | Every match inside try/catch block |
| prefers-reduced-motion check | `rg "prefers-reduced-motion" src/` | At least one match |
| cubic-bezier format in animate() | `rg "cubic-bezier" src/components/PreviewPanel` | Format string present |
| No inline router hash conflict | `rg "HashRouter\|BrowserRouter" src/` | No matches |
| TypeScript strict mode | `rg '"strict": true' tsconfig.json` | Present |
| Vite base config | `rg "base:" vite.config.ts` | Present (set to `'./'` for relative paths) |

## Decision History

| Date | Decision | Context | Constraint |
|------|----------|---------|------------|
| 2026-03-15 | Use `useRef` (not `useState`) for animation frame IDs | `useState` triggers re-renders; RAF IDs change every frame and must not cause renders | MUST store RAF IDs in `useRef` to avoid infinite render loops |
| 2026-03-15 | Separate `bezierRenderer.ts` from React components | Pure rendering functions are easier to test and reuse; canvas setup concerns belong in the component | MUST NOT import React in `bezierRenderer.ts`; renderer functions take context and params only |
| 2026-03-15 | URL hash is the only permalink mechanism (no router) | React Router hash mode conflicts with bezier hash encoding; no router is simpler and sufficient | MUST NOT add a router library; read/write `window.location.hash` directly |
| 2026-03-15 | `localStorage` writes must be try/catch guarded | `QuotaExceededError` is a real failure mode; silent crashes are worse than user-facing messages | MUST wrap all `localStorage.setItem` calls in try/catch |
| 2026-03-15 | `useEffect`-triggered canvas redraw (no RAF loop) is correct for on-demand rendering | For canvases that only redraw when state changes (not continuous animation), calling `draw()` from `useEffect` is sufficient and cleaner than a RAF loop with cancel logic | SHOULD use `useEffect` redraw (not RAF loop) when canvas only needs to update on state changes |
| 2026-03-15 | Do not define child components inside parent component body | React cannot memoize components created inside another component's render scope — each parent render creates a new reference, breaking React's reconciliation | MUST NOT define reusable components (especially list items) inside another component's body; hoist them to module scope |

## Review Checklist

- [ ] Canvas scales by `window.devicePixelRatio` on mount and resize
- [ ] Mouse/pointer event coordinates use `getBoundingClientRect()` for mapping
- [ ] Every `requestAnimationFrame` call has a corresponding `cancelAnimationFrame` in cleanup
- [ ] `useEffect` canvas setup returns a cleanup function
- [ ] `element.animate()` easing uses `cubic-bezier(...)` format string
- [ ] Old animation `.cancel()`-ed before starting new preview animation
- [ ] `localStorage.setItem` wrapped in try/catch with quota error user message
- [ ] URL hash parsing validates each value with `isNaN()`, falls back to defaults
- [ ] `prefers-reduced-motion` checked; glitch + canvas animation disabled when active
- [ ] `ctx.shadowBlur` only applied to elements that need glow (not grid lines)
- [ ] P1/P2 handles are Tab-focusable with ARIA labels
- [ ] Arrow key nudge (±0.01) implemented for focused handle
- [ ] No router library in `package.json`
- [ ] TypeScript strict mode enabled in `tsconfig.json`

## Constraints and Standards

- Desktop-first responsive layout; minimum 768px viewport supported.
- No runtime UI component library — all components custom-built.
- Canvas must render crisply on 2× HiDPI displays (scale by `devicePixelRatio`).
- ARIA labels required on canvas element; keyboard navigation required for P1/P2.
- `localStorage` is the only persistence mechanism — no backend.
- URL hash is the only sharing mechanism — no router library.
- `prefers-reduced-motion` must disable animations and glitch effects.
