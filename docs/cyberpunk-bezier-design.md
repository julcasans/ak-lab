# Design: Cyberpunk Cubic-Bezier Tool

**Intent:** docs/cyberpunk-bezier-intent.md
**Domain Profile:** agent-kit/domains/react-vite-ts-canvas.md
**Date:** 2026-03-15

## Domain Profile Selection Rationale

| Candidate Profile | Keyword Score | Excluded? | Reason |
|-------------------|---------------|-----------|--------|
| apps-sdk-mcp-lit-vite | 1 (vite) | Yes | Do Not Use When: "React-only" apps excluded; no MCP, Lit, or iframe involved |
| react-vite-ts-canvas | 6 (react, vite, typescript, canvas, animation, bezier) | No | Created for this exact stack |

**Selected Profile:** react-vite-ts-canvas
**Selection Basis:** New profile created — unique score ≥ 2 after creation; no competing candidates

## Architecture

### Stack

| Technology | Version | Verified Via | Purpose |
|-----------|---------|-------------|---------|
| React | 18 | `npm view react version` | UI framework |
| Vite | 5 | `npm view vite version` | Build tool + dev server |
| TypeScript | 5 | `npm view typescript version` | Type safety |
| Node.js | 20+ LTS | `node --version` | Runtime |

No runtime UI component library. All components custom-built.

### Project Directory

All code lives in `cyberpunk-bezier/` (not repo root).

```
cyberpunk-bezier/
├── package.json
├── tsconfig.json
├── vite.config.ts
├── index.html                    # App entry with Google Fonts + meta
└── src/
    ├── main.tsx                  # React mount point
    ├── App.tsx                   # Root: provides BezierContext + LibraryContext
    ├── types.ts                  # Shared types: BezierPoint, LibraryCurve, etc.
    ├── theme/
    │   └── tokens.css            # CSS custom properties, scanline overlay, neon utilities
    ├── hooks/
    │   ├── useBezier.ts          # Bezier state (p1, p2), URL hash sync, coordinate math
    │   └── useLibrary.ts         # localStorage CRUD, import/export, presets
    ├── canvas/
    │   └── bezierRenderer.ts     # Pure draw functions: curve, grid, handles, axes, glow
    └── components/
        ├── Header/
        │   └── Header.tsx        # Live cubic-bezier() value + copy controls + glitch title
        ├── CurveEditor/
        │   └── CurveEditor.tsx   # <canvas> + HiDPI setup + drag handlers + keyboard nudge
        ├── PreviewPanel/
        │   └── PreviewPanel.tsx  # Animation preview + compare + duration slider
        └── LibraryPanel/
            └── LibraryPanel.tsx  # Preset list + saved curves + save/rename/delete/import/export
```

### Data Flow

```
URL hash (#P1x,P1y,P2x,P2y)
        │
        ▼
useBezier hook (React state: p1, p2)
        │
        ├──────────────────────────┐
        ▼                          ▼
CurveEditor (canvas)          Header (display)
  ├─ bezierRenderer.ts           └─ copy to clipboard
  └─ drag events → useBezier
        │
        ▼
PreviewPanel (Web Animations API)
  └─ element.animate({ easing: 'cubic-bezier(...)' })

useLibrary hook (localStorage)
  ├─ preset curves (built-in)
  └─ saved curves (localStorage)
        │
        ▼
LibraryPanel (list + import/export)
  └─ compare selection → PreviewPanel
```

### Initialization Chain

1. `index.html` loads Google Fonts (Orbitron, Share Tech Mono) via `<link>`
2. `index.html` script tag loads `src/main.tsx`
3. `main.tsx` mounts `<App />` into `#root`
4. `App.tsx` initializes `useBezier` (reads URL hash → sets initial p1, p2)
5. `App.tsx` initializes `useLibrary` (loads localStorage → merges with presets)
6. `App.tsx` renders `Header`, `CurveEditor`, `PreviewPanel`, `LibraryPanel`
7. `CurveEditor` mounts canvas → `useEffect` sets up HiDPI scaling + ResizeObserver
8. `CurveEditor` renders first static frame via `bezierRenderer.ts`

### Dependencies

**Production:**
- `react@18` — UI framework
- `react-dom@18` — DOM renderer

**Development:**
- `vite@5` — build tool
- `@vitejs/plugin-react@4` — Vite React plugin (JSX transform + HMR)
- `typescript@5` — type checking
- `@types/react@18` — React type definitions
- `@types/react-dom@18` — ReactDOM type definitions

No other runtime dependencies. All rendering, animation, and storage is via browser APIs.

## Decisions (ADRs)

| # | Decision | Choice | Alternatives Considered | Rationale |
|---|----------|--------|------------------------|-----------|
| 1 | Canvas rendering | Native 2D Canvas API | SVG, Konva.js, PixiJS | Full control of `ctx.shadowBlur` for neon glow; no library overhead; PRD explicitly specifies this |
| 2 | Animation preview | Web Animations API (`element.animate`) | CSS class toggle, GSAP, Framer Motion | Modern native API; accepts `cubic-bezier()` easing strings directly; no runtime dependency |
| 3 | State management | React context + hooks | Redux, Zustand, Jotai | Scope doesn't warrant external store; two pieces of shared state (bezier + library) fit cleanly in context |
| 4 | Permalink | URL hash `#P1x,P1y,P2x,P2y` | Query params, localStorage, server routes | Stateless; no router; no server; simple encode/decode |
| 5 | No router library | Direct `window.location.hash` | React Router hash mode, Wouter | Router hash mode conflicts with bezier encoding; no navigation needed |
| 6 | HiDPI | Scale canvas by `devicePixelRatio` | None (accept blurriness), CSS image-rendering | Required for crisp Retina rendering; PRD specifies this |
| 7 | Typography | Google Fonts CDN (Orbitron + Share Tech Mono) | Self-hosted, system fonts | Simpler for greenfield; CDN works for demo; can self-host later |
| 8 | Copy feedback | Glitch animation toast | Browser `alert()`, console.log | PRD specifies glitch animation on copy feedback; toast is the UX pattern |
| 9 | No UI library | Custom components | MUI, Chakra, Ant Design | PRD constraint: "No runtime UI component library — fully custom components for maximum theme control" |
| 10 | Canvas renderer isolation | Pure functions in `bezierRenderer.ts` | Methods on a class, inline in component | Testable in isolation; no React coupling; clear separation of concerns |

## Risks (Adversary Lens)

| Risk | Impact | Likelihood | Mitigation |
|------|--------|------------|------------|
| Canvas blurry on HiDPI | Visual quality degraded on Retina | Medium | Scale by `devicePixelRatio`; apply on mount + ResizeObserver |
| Y-axis outside 0–1 clips visually | Control point invisible; user confused | Medium | Clip display to canvas bounds but allow mathematical value; show value in header always |
| Drag coordinates wrong after window resize | Handles snap to wrong position | Medium | Recalculate `getBoundingClientRect()` on every pointer event, not cached |
| Shadow­Blur performance drop on drag | Dropped frames; janky interaction | Low–Medium | Limit `shadowBlur` to curve + handles only; grid lines get no blur |
| localStorage quota exceeded | Curve save silently fails | Low | Try/catch on `setItem`; user warning before failure |
| URL hash contains NaN/invalid values | App crashes on load | Low | Validate each parsed value; fallback to `ease` defaults |
| Old animation not cancelled | Element snaps on new play | Medium | Always `.cancel()` previous animation before `.animate()` |
| `prefers-reduced-motion` ignored | Accessibility violation | Low–Medium | Check `matchMedia` on load; disable glitch + canvas animation loop |
| StrictMode double-effect | Two RAF loops running | Medium (dev only) | RAF cleanup in `useEffect` return function |
| Google Fonts CDN unavailable | Wrong fonts loaded | Very Low | CSS font stack fallback: `monospace`, `sans-serif` |

## Adversary Questions Applied

| Question | Answer for This Design |
|----------|----------------------|
| What happens if the user resizes the browser window while dragging a control point? | `getBoundingClientRect()` is called on every `pointermove` event — always uses current bounds. ResizeObserver re-scales canvas. Drag state re-maps correctly. |
| What happens if `devicePixelRatio` changes mid-session? | ResizeObserver fires on element resize (which changing DPR triggers via browser); canvas is re-initialized with new DPR. |
| What happens if `element.animate()` is called with an invalid easing string? | Preview uses `cubic-bezier(${p1x}, ${p1y}, ${p2x}, ${p2y})` — valid CSS format always. TypeScript types prevent non-number values from state. |
| What happens if the URL hash contains non-numeric values? | `parseFloat()` on each segment, checked with `isNaN()`. Any invalid value → entire hash ignored → defaults to `ease` (0.25, 0.1, 0.25, 1.0). |
| What happens if the user's localStorage is full when saving a curve? | `setItem` in try/catch; catch block shows a user-facing error message: "Library full — export your curves first." |
| What happens if P1y or P2y is outside 0–1? | Canvas clamps the visual position of the handle to the canvas bounds (with overflow allowed up to configurable margin). The mathematical value is preserved and shown in header. The curve itself can extend outside the canvas — this is expected behavior per PRD. |
| What happens if the user focuses a control point handle with Tab and the canvas rerenders during arrow-key nudge? | Focused handle is tracked in React state. After state update and re-render, the focused handle regains focus via `autoFocus` or programmatic `focus()` in `useEffect` if `document.activeElement` check passes. |
| What happens if `prefers-reduced-motion` is active? | `matchMedia('(prefers-reduced-motion: reduce)')` checked on mount; if true: disable glitch CSS classes, skip canvas animation loop (render static), skip Web Animations API preview (or use `duration: 0`). |
| What happens if the Web Animations API `animate()` call returns before the previous animation finishes? | The animation ref stores the current `Animation` object. Before each new `.animate()` call, `anim.cancel()` is called if the ref is non-null. |

## Domain Pitfalls Applied

| Pitfall | Applies? | How Addressed |
|---------|----------|---------------|
| Canvas blurriness on HiDPI | Yes | `CurveEditor` scales canvas width/height by `devicePixelRatio`, CSS size set separately, `ctx.scale(dpr, dpr)` applied |
| Y-axis inverted in Canvas 2D | Yes | Explicit coordinate mapping: `canvasY = (1 - normalizedY) * height`. No `ctx.scale(1,-1)` flip to avoid confusion with HiDPI scale |
| Mouse event coords without getBoundingClientRect | Yes | `getBoundingClientRect()` called in every pointer event handler; coords divided by `rect.width/height` for normalization |
| StrictMode double RAF loop | Yes | `useEffect` returns cleanup: `cancelAnimationFrame(rafIdRef.current)` |
| Web Animations API easing format | Yes | Always format as template literal: `` `cubic-bezier(${p1x}, ${p1y}, ${p2x}, ${p2y})` `` |
| localStorage quota error | Yes | All `setItem` calls in try/catch; quota error surfaced to user |
| URL hash + router conflict | Yes | No router library; direct `window.location.hash` R/W |
| shadowBlur performance | Yes | `shadowBlur` only on curve path + handles; grid lines drawn without blur |
| prefers-reduced-motion | Yes | `matchMedia` check on mount + listener for runtime changes |
| Vite asset URL in canvas code | N/A | No image assets in canvas renderer |

## Verification

| Gate | Command | Pass Criteria |
|------|---------|---------------|
| 0 | `npm install` | Exit 0, no unresolved deps |
| 1 | `npm run build` | Exit 0, `dist/index.html` exists |
| 2 | `npm run build && npm run typecheck` | Both exit 0, zero TypeScript errors |
| 4 | `rm -rf dist node_modules && npm install && npm run build && npm run typecheck` | All pass clean |

## Test Strategy

- **What to test:** Core bezier math (coordinate normalization, curve point calculation, URL hash parsing/encoding), `useBezier` hook state transitions, `useLibrary` localStorage CRUD
- **How:** No test framework configured in PRD; TypeScript strict mode acts as first-line verification; Gate 2 `typecheck` catches type errors
- **Coverage target:** TypeScript strict compilation (all paths typed)
- **What NOT to test:** Canvas rendering output (visual), Web Animations API timing, Google Fonts loading
