# PRD: Cyberpunk Cubic-Bezier Tool

> **Change name**: `cyberpunk-bezier`  
> **Status**: Proposal  
> **Date**: 2026-03-07

---

## Intent

Build a feature-complete clone of [cubic-bezier.com](https://cubic-bezier.com) with a cyberpunk aesthetic — giving CSS animators and web developers a visually immersive, neon-drenched tool for crafting and previewing `cubic-bezier()` easing functions. The original tool is functional but visually dated; this clone delivers the same utility wrapped in a high-contrast, neon-grid, CRT-inspired interface that feels at home in a dystopian future.

---

## Scope

### In Scope

- Interactive coordinate plane with draggable P1/P2 control points (including Y-axis values outside 0–1)
- Real-time `cubic-bezier()` curve rendering on canvas with neon glow effect
- Live value display in header: `cubic-bezier(P1x, P1y, P2x, P2y)`
- Copy controls: raw values, full CSS `cubic-bezier(...)` statement, and shorthand animation property
- Preview panel: animates a neon element using the current easing curve
- Compare panel: side-by-side animation of current curve vs. a library selection
- Duration slider (0.1s – 10s)
- Named curve library (saved to `localStorage`) with permalink sharing via URL hash
- Built-in preset curves: `ease`, `linear`, `ease-in`, `ease-out`, `ease-in-out`, plus popular Material / Spring presets
- Import / Export library as JSON
- Full cyberpunk visual theme:
  - Near-black background (`#0a0a0f`) with neon grid overlay
  - Neon cyan (`#00f5ff`) + magenta (`#ff00ff`) + electric yellow (`#ffff00`) color system
  - Scanline CRT overlay via CSS pseudo-element
  - Glitch animation on title and copy feedback toast
  - Orbitron / Share Tech Mono typography (Google Fonts or self-hosted)
  - Neon-glowing control point handles with pulse animation
  - Canvas glow via `ctx.shadowBlur` + `ctx.shadowColor`
  - Neon-bordered panels with inner shadow
- Responsive layout (desktop-first; minimum 768px supported)
- Keyboard accessibility: Tab-navigable controls, ARIA labels on canvas region, arrow-key nudge for P1/P2 (±0.01)

### Out of Scope

- Mobile touch drag on the canvas (deferred — complex touch event coordinate mapping)
- Server-side storage or user accounts
- Sharing via URL shortener or auto-generated social cards
- 3D / WebGL rendering
- Multi-point spline (only standard 2-handle cubic-bezier supported)
- Figma / design tool plugin integrations

---

## Approach

**Stack: React 18 + Vite 5 + TypeScript 5**

No runtime UI library — fully custom components for maximum theme control.

### Project Structure

```
src/
├── components/
│   ├── CurveEditor/     # Canvas coordinate plane + draggable P1/P2 handles
│   ├── PreviewPanel/    # Animation preview + compare + duration slider
│   ├── LibraryPanel/    # Saved curves, presets, import/export
│   └── Header/          # Live value display + copy controls
├── hooks/
│   ├── useBezier.ts     # Core bezier state and coordinate math
│   └── useLibrary.ts    # localStorage CRUD for named curves
├── canvas/
│   └── bezierRenderer.ts  # Draw functions: curve, grid, handles, glow
├── theme/
│   └── tokens.css       # CSS custom properties, scanline effect, neon utilities
└── index.html           # App entry with fonts and meta
```

### Key Technical Decisions

| Decision | Choice | Rationale |
|----------|--------|-----------|
| Canvas API | Native 2D Canvas | Full control of glow/blur; no library overhead |
| Animation preview | Web Animations API | Modern, no jQuery; `element.animate([...], { easing })` |
| State management | React hooks + context | No Redux needed for this scope |
| Glow / bloom | `ctx.shadowBlur` + CSS `filter: drop-shadow()` | Works in all modern browsers |
| HiDPI rendering | Scale canvas by `devicePixelRatio` | Crisp on Retina/2× displays |
| Permalink | Encode `P1x,P1y,P2x,P2y` as URL hash | Stateless; no server required |
| Fonts | Orbitron (headings) + Share Tech Mono (values) | Canonical cyberpunk typography |

---

## Affected Areas

| Area | Impact | Description |
|------|--------|-------------|
| `src/` | New | All application source code |
| `src/components/CurveEditor/` | New | Canvas coordinate plane + draggable handles |
| `src/components/PreviewPanel/` | New | Animation preview + compare + duration slider |
| `src/components/LibraryPanel/` | New | Saved curves, presets, import/export |
| `src/components/Header/` | New | Live value display + copy controls |
| `src/hooks/useBezier.ts` | New | Core bezier state and coordinate math |
| `src/hooks/useLibrary.ts` | New | localStorage CRUD for named curves |
| `src/canvas/bezierRenderer.ts` | New | Canvas draw functions (curve, grid, handles, glow) |
| `src/theme/tokens.css` | New | CSS custom properties, scanline effect, neon utilities |
| `index.html` | New | App entry point with cyberpunk meta/fonts |
| `vite.config.ts` | New | Vite + React + TypeScript config |

---

## Risks

| Risk | Likelihood | Mitigation |
|------|------------|------------|
| Canvas HiDPI blurriness | Medium | Scale canvas by `devicePixelRatio`; set CSS size separately |
| Y-axis outside 0–1 causes visual overflow | Medium | Clip coordinate plane display; allow mathematical overflow in calculations |
| Glow effects degrade on low-end GPU | Low | Respect `prefers-reduced-motion`; optional "lite" mode with no glow |
| `localStorage` quota exceeded on large library | Low | Warn user and offer export before save fails |
| Permalink hash conflicts with router | Low | No router used — hash is fully owned by permalink logic |
| Accessibility on canvas element | Medium | Add `aria-describedby` + keyboard nudge for P1/P2 (arrow keys ±0.01) |

---

## Rollback Plan

Greenfield project — no existing code is modified. Rollback = delete the branch. If deployed:

- Revert to previous deploy in hosting provider (Netlify / Vercel one-click rollback)
- No database migrations involved

---

## Dependencies

| Dependency | Version | Purpose |
|------------|---------|---------|
| Node.js | 20+ LTS | Runtime / build tooling |
| React | 18 | UI framework |
| Vite | 5 | Build tool + dev server |
| TypeScript | 5 | Type safety |
| Orbitron | latest | Cyberpunk heading font |
| Share Tech Mono | latest | Monospace value / code font |

No runtime UI component library — all components are custom-built.

---

## Success Criteria

- [ ] User can drag P1 and P2 handles and see the bezier curve update in real time
- [ ] Header always reflects the current `cubic-bezier(P1x, P1y, P2x, P2y)` value
- [ ] Copy button puts the correct CSS value on the clipboard
- [ ] Preview animation runs with the selected easing at the chosen duration
- [ ] Compare animation shows a library curve vs. the current curve side-by-side
- [ ] At least 10 preset curves available in the library by default
- [ ] Curves can be saved, renamed, deleted, and shared via permalink
- [ ] Import/Export round-trip works: export JSON → import JSON → same curves restored
- [ ] Full cyberpunk theme applied: neon glow, scanlines, glitch effects, correct fonts
- [ ] Canvas renders crisply on 2× HiDPI displays
- [ ] Keyboard users can Tab to P1/P2 and nudge values with arrow keys
