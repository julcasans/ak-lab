# Intent: Cyberpunk Cubic-Bezier Tool

**Date:** 2026-03-15
**Size:** Full
**Domain Profile:** New — `agent-kit/domains/react-vite-ts-canvas.md` (created for this project)
**Supersedes:** —

## Goal

Build a feature-complete, cyberpunk-themed clone of cubic-bezier.com that lets CSS animators interactively craft and preview `cubic-bezier()` easing functions — with draggable control points, real-time curve rendering, animation preview/compare, a named curve library, and a full neon/CRT visual aesthetic.

## Behavior

- **Given** the app loads, **when** no URL hash is present, **then** the curve defaults to `cubic-bezier(0.25, 0.1, 0.25, 1.0)` (CSS `ease`) and the header reflects those values
- **Given** the app loads with a URL hash `#P1x,P1y,P2x,P2y`, **when** the page renders, **then** the curve is initialized from the hash values
- **Given** the coordinate plane is visible, **when** the user drags a control point handle, **then** the bezier curve redraws in real time and the header value updates
- **Given** a control point is focused via Tab, **when** the user presses an arrow key, **then** the corresponding coordinate nudges by ±0.01 and the curve updates
- **Given** the current curve is displayed, **when** the user clicks "Copy CSS", **then** `cubic-bezier(P1x, P1y, P2x, P2y)` is written to the clipboard and a glitch-animated toast confirms it
- **Given** the preview panel is visible, **when** the user clicks "Play", **then** a neon element animates from left to right using the current easing at the chosen duration
- **Given** the compare panel is visible and a library curve is selected, **when** the user clicks "Compare", **then** two elements animate side-by-side: current curve on top, library curve on bottom
- **Given** the library panel is visible, **when** the user types a name and clicks "Save", **then** the curve is saved to localStorage and appears in the library list
- **Given** the library contains curves, **when** the user clicks "Export", **then** a JSON file downloads with all saved curves
- **Given** the user clicks "Import" and selects a valid JSON file, **when** parsing succeeds, **then** the library is merged and restored

## Decisions

| Decision | Choice | Rejected | Why |
|----------|--------|----------|-----|
| Framework | React 18 + Vite 5 + TypeScript 5 | Vue, Svelte, vanilla | PRD specifies this stack |
| Canvas rendering | Native 2D Canvas API | SVG, WebGL, Canvas library | Full glow/blur control; no library overhead |
| Animation preview | Web Animations API (`element.animate`) | CSS transitions, GSAP | Modern, no runtime dependency; easing string passthrough |
| State management | React hooks + context | Redux, Zustand | Scope doesn't warrant external store |
| Permalink | URL hash `#P1x,P1y,P2x,P2y` | Query params, server route | Stateless; no router conflicts |
| Fonts | Google Fonts CDN (Orbitron + Share Tech Mono) | Self-hosted | Simpler for greenfield; can swap later |
| HiDPI | Scale canvas by `devicePixelRatio` | None | Required for crisp Retina rendering |
| No UI library | All custom components | MUI, Chakra | Maximum theme control (PRD constraint) |

## Constraints

**MUST:**
- All project code in `cyberpunk-bezier/` directory (not repo root)
- React 18, Vite 5, TypeScript 5
- Native 2D Canvas API for curve rendering
- Neon glow: `ctx.shadowBlur` + CSS `filter: drop-shadow()`
- HiDPI: scale canvas by `window.devicePixelRatio`
- Permalink via URL hash
- Keyboard: Tab-navigable, arrow-key nudge ±0.01 for P1/P2
- ARIA labels on canvas region
- `localStorage` for named curve library
- At least 10 preset curves (ease, linear, ease-in, ease-out, ease-in-out + Material/Spring)
- Import/Export library as JSON
- Scanline CRT overlay via CSS pseudo-element
- Glitch animation on title and copy toast
- Orbitron (headings) + Share Tech Mono (values)
- `prefers-reduced-motion` respected (disable glow / animations)

**MUST NOT:**
- No runtime UI component library (MUI, Chakra, Ant Design, etc.)
- No mobile touch drag on canvas (deferred per PRD)
- No server-side storage or user accounts
- No router library (hash is owned by permalink logic)
- No 3D / WebGL
- No multi-point spline

**SHOULD:**
- Desktop-first responsive layout (768px minimum supported)
- `localStorage` quota guard: warn user before save fails

## Scope

**IN:**
- Interactive coordinate plane with draggable P1/P2 (Y outside 0–1 allowed)
- Real-time bezier curve on canvas with neon glow
- Live `cubic-bezier()` display in header
- Copy: raw values, full CSS statement, shorthand animation property
- Preview panel: Web Animations API animation at chosen duration (0.1s–10s)
- Compare panel: current curve vs. library selection side-by-side
- Duration slider (0.1s–10s)
- Named curve library (localStorage) + permalink sharing
- Built-in preset curves (10+)
- Import/Export library as JSON
- Full cyberpunk theme (neon glow, scanlines, glitch, correct fonts)
- HiDPI canvas rendering
- Keyboard accessibility

**OUT:**
- Mobile touch drag on canvas
- Server-side storage / user accounts
- URL shortener / social cards
- 3D / WebGL
- Multi-point spline
- Figma plugin

## Acceptance

- `cd cyberpunk-bezier && npm install && npm run build` exits 0 with no errors
- `npm run typecheck` exits 0 with no TypeScript errors
- User can drag P1/P2 handles and see curve + header update in real time
- Copy button writes correct CSS to clipboard
- Preview animation uses current easing at selected duration
- Compare animation shows two curves side-by-side
- At least 10 preset curves in library
- Save / rename / delete / permalink round-trip works
- Import/Export JSON round-trip restores same curves
- Full cyberpunk theme: neon, scanlines, glitch, Orbitron font
- Canvas renders crisply at `devicePixelRatio` > 1
- P1/P2 reachable by Tab; arrow keys nudge ±0.01
