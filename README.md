# Tessellation Studio

A highly customizable tessellation web app with a modern UI and real-time canvas rendering.

## Features

- Multiple tessellation types:
  - Hexagon
  - Square
  - Triangle
- Deep customization controls across:
  - Geometry (cell size, gap, tile cap, inset, rotation, mirroring, angle jitter)
  - Motion/distortion (wave amplitude/frequency/speed, swirl, pulse, drift, jitter, seed)
  - Color/material (palette presets, custom colors, hue shift, color noise, blend modes, stroke styling)
  - Lighting/background (gradient angle, texture, shadow controls, guide overlays)
- Preset styles for quick inspiration
- Randomize and reset actions
- Export current artwork as PNG
- Copy shareable configuration links via encoded URL hash
- Responsive "glass" UI optimized for desktop and tablet

## Run locally

No build step is required.

### Option 1: Open directly

Open `index.html` in your browser.

### Option 2: Serve locally

From the repository root:

```bash
python -m http.server 8080
```

Then open:

`http://localhost:8080`

## Project structure

- `index.html` — app layout and controls
- `styles.css` — UI design and responsive styling
- `app.js` — tessellation engine, state management, rendering, actions