(() => {
  'use strict';

  const canvas = document.getElementById('tessellation-canvas');
  const canvasShell = document.querySelector('.canvas-shell');
  const ctx = canvas.getContext('2d');
  const form = document.getElementById('controls-form');
  const toast = document.getElementById('toast');
  const tileCountEl = document.getElementById('tileCount');
  const fpsEl = document.getElementById('fpsValue');
  const resolutionEl = document.getElementById('resolutionValue');
  const randomizeBtn = document.getElementById('randomizeBtn');
  const resetBtn = document.getElementById('resetBtn');
  const downloadBtn = document.getElementById('downloadBtn');
  const shareBtn = document.getElementById('shareBtn');
  const presetButtons = document.querySelectorAll('.preset-btn');

  const defaults = {
    tiling: 'hexagon',
    cellSize: 68,
    gap: 6,
    canvasPadding: 40,
    maxTiles: 2600,
    rotation: 0,
    inset: 2,
    scaleVariance: 8,
    angleJitter: 4,
    mirrorX: false,
    mirrorY: false,
    animate: true,
    waveAmp: 16,
    waveFreq: 18,
    waveSpeed: 28,
    swirl: 12,
    pulse: 14,
    drift: 1.1,
    jitter: 4,
    seed: 1337,
    palettePreset: 'aurora',
    colorMode: 'palette',
    primaryColor: '#6f7bff',
    secondaryColor: '#ff6fa6',
    accentColor: '#ffd166',
    hueShift: 0,
    colorNoise: 10,
    opacity: 92,
    lineWidth: 1.2,
    stroke: true,
    strokeColor: '#f8fbff',
    strokeAlpha: 38,
    blendMode: 'source-over',
    bgColor: '#090f1f',
    bgAccent: '#1d3158',
    bgGradient: 42,
    backgroundTexture: 26,
    shadowBlur: 0,
    shadowColor: '#000000',
    showGuides: false,
  };

  const presets = {
    auroraBurst: {
      tiling: 'hexagon',
      cellSize: 56,
      gap: 5,
      rotation: 28,
      waveAmp: 24,
      waveFreq: 24,
      waveSpeed: 42,
      swirl: 38,
      pulse: 26,
      jitter: 7,
      palettePreset: 'aurora',
      colorMode: 'gradient',
      blendMode: 'screen',
      bgColor: '#070d1c',
      bgAccent: '#213f74',
      shadowBlur: 8,
      showGuides: false,
    },
    solarInk: {
      tiling: 'triangle',
      cellSize: 74,
      gap: 7,
      rotation: 332,
      waveAmp: 12,
      waveFreq: 14,
      waveSpeed: 16,
      swirl: -58,
      pulse: 8,
      jitter: 2,
      palettePreset: 'ember',
      colorMode: 'duotone',
      primaryColor: '#ffd166',
      secondaryColor: '#ff5a5f',
      accentColor: '#3c1642',
      blendMode: 'overlay',
      bgColor: '#0f0812',
      bgAccent: '#421b1b',
      shadowBlur: 12,
      opacity: 88,
    },
    monoWave: {
      tiling: 'square',
      cellSize: 62,
      gap: 10,
      rotation: 45,
      waveAmp: 34,
      waveFreq: 20,
      waveSpeed: 48,
      swirl: 0,
      pulse: 30,
      jitter: 3,
      palettePreset: 'custom',
      colorMode: 'mono',
      primaryColor: '#c8d5ff',
      secondaryColor: '#8ea7ff',
      accentColor: '#5c76d7',
      blendMode: 'source-over',
      bgColor: '#080c18',
      bgAccent: '#182238',
      shadowBlur: 0,
      opacity: 96,
      strokeAlpha: 30,
    },
    neonGrid: {
      tiling: 'square',
      cellSize: 40,
      gap: 4,
      rotation: 0,
      waveAmp: 9,
      waveFreq: 36,
      waveSpeed: 62,
      swirl: 15,
      pulse: 38,
      jitter: 5,
      palettePreset: 'sunset',
      colorMode: 'palette',
      hueShift: 36,
      colorNoise: 24,
      blendMode: 'lighten',
      bgColor: '#040611',
      bgAccent: '#151f4a',
      shadowBlur: 13,
      shadowColor: '#1327ff',
      opacity: 90,
      lineWidth: 1.6,
      strokeAlpha: 54,
    },
  };

  const palettes = {
    aurora: ['#6f7bff', '#57c7ff', '#8bf1d8', '#f7aef8', '#ff6fa6'],
    sunset: ['#ff5f6d', '#ffc371', '#ff8c42', '#ff4f87', '#ffd166'],
    ocean: ['#0ea5e9', '#1d4ed8', '#38bdf8', '#0891b2', '#7dd3fc'],
    forest: ['#4caf50', '#8bc34a', '#2e7d32', '#43a047', '#c5e1a5'],
    frost: ['#e6f4ff', '#b3d9ff', '#82b4ff', '#5d8adf', '#edf6ff'],
    ember: ['#ff4d00', '#ff7a00', '#ffba08', '#d7263d', '#6a040f'],
  };

  const integerKeys = new Set([
    'cellSize',
    'gap',
    'canvasPadding',
    'maxTiles',
    'rotation',
    'waveAmp',
    'waveFreq',
    'waveSpeed',
    'swirl',
    'pulse',
    'seed',
    'hueShift',
    'colorNoise',
    'opacity',
    'strokeAlpha',
    'bgGradient',
    'backgroundTexture',
    'shadowBlur',
  ]);

  const controls = Array.from(form.querySelectorAll('input, select'));
  const valueEls = Array.from(document.querySelectorAll('.value[data-for]'));
  const controlByName = new Map(controls.map((input) => [input.name, input]));
  const valueByName = new Map(valueEls.map((el) => [el.dataset.for, el]));
  const state = { ...defaults };

  const scene = {
    width: 0,
    height: 0,
    dpr: Math.min(2, window.devicePixelRatio || 1),
    phase: 0,
    lastTs: performance.now(),
    fps: 0,
    tileCount: 0,
    raf: 0,
    hydrating: false,
    toastTimer: 0,
  };

  function clamp(value, min, max) {
    return Math.min(max, Math.max(min, value));
  }

  function toRadians(deg) {
    return (deg * Math.PI) / 180;
  }

  function randomUnit(seed, index) {
    const value = Math.sin((index + 1) * 127.1 + seed * 311.7) * 43758.5453123;
    return value - Math.floor(value);
  }

  function randomSigned(seed, index) {
    return randomUnit(seed, index) * 2 - 1;
  }

  function normalizeHex(hex) {
    if (typeof hex !== 'string') return '#ffffff';
    let value = hex.trim().replace('#', '');
    if (value.length === 3) {
      value = value
        .split('')
        .map((char) => char + char)
        .join('');
    }
    if (!/^[0-9a-fA-F]{6}$/.test(value)) return '#ffffff';
    return `#${value.toLowerCase()}`;
  }

  function hexToRgb(hex) {
    const safe = normalizeHex(hex).slice(1);
    return {
      r: parseInt(safe.slice(0, 2), 16),
      g: parseInt(safe.slice(2, 4), 16),
      b: parseInt(safe.slice(4, 6), 16),
    };
  }

  function rgbToCss(rgb, alpha = 1) {
    return `rgba(${Math.round(rgb.r)}, ${Math.round(rgb.g)}, ${Math.round(rgb.b)}, ${clamp(alpha, 0, 1)})`;
  }

  function rgbToHex(rgb) {
    const channelToHex = (channel) => clamp(Math.round(channel), 0, 255).toString(16).padStart(2, '0');
    return `#${channelToHex(rgb.r)}${channelToHex(rgb.g)}${channelToHex(rgb.b)}`;
  }

  function rgbToHsl({ r, g, b }) {
    const nr = r / 255;
    const ng = g / 255;
    const nb = b / 255;
    const max = Math.max(nr, ng, nb);
    const min = Math.min(nr, ng, nb);
    const delta = max - min;
    let h = 0;
    let s = 0;
    const l = (max + min) / 2;

    if (delta !== 0) {
      s = delta / (1 - Math.abs(2 * l - 1));
      switch (max) {
        case nr:
          h = ((ng - nb) / delta) % 6;
          break;
        case ng:
          h = (nb - nr) / delta + 2;
          break;
        default:
          h = (nr - ng) / delta + 4;
          break;
      }
      h *= 60;
      if (h < 0) h += 360;
    }

    return { h, s: s * 100, l: l * 100 };
  }

  function hslToRgb({ h, s, l }) {
    const hue = ((h % 360) + 360) % 360;
    const sat = clamp(s, 0, 100) / 100;
    const light = clamp(l, 0, 100) / 100;
    const c = (1 - Math.abs(2 * light - 1)) * sat;
    const x = c * (1 - Math.abs(((hue / 60) % 2) - 1));
    const m = light - c / 2;

    let r = 0;
    let g = 0;
    let b = 0;
    if (hue < 60) {
      r = c;
      g = x;
    } else if (hue < 120) {
      r = x;
      g = c;
    } else if (hue < 180) {
      g = c;
      b = x;
    } else if (hue < 240) {
      g = x;
      b = c;
    } else if (hue < 300) {
      r = x;
      b = c;
    } else {
      r = c;
      b = x;
    }

    return {
      r: (r + m) * 255,
      g: (g + m) * 255,
      b: (b + m) * 255,
    };
  }

  function mixHexColors(colorA, colorB, amount) {
    const a = hexToRgb(colorA);
    const b = hexToRgb(colorB);
    const t = clamp(amount, 0, 1);
    return rgbToHex({
      r: a.r + (b.r - a.r) * t,
      g: a.g + (b.g - a.g) * t,
      b: a.b + (b.b - a.b) * t,
    });
  }

  function adjustedColor(hex, hueShift, lightShift, satShift = 0, alpha = 1) {
    const base = rgbToHsl(hexToRgb(hex));
    const h = base.h + hueShift;
    const l = clamp(base.l + lightShift, 4, 96);
    const s = clamp(base.s + satShift, 2, 99);
    return rgbToCss(hslToRgb({ h, s, l }), alpha);
  }

  function randomColorHex(seedOffset = 0) {
    const h = Math.floor(randomUnit(state.seed + seedOffset, seedOffset + performance.now()) * 360);
    const s = 62 + Math.floor(randomUnit(state.seed + seedOffset + 13, seedOffset + 3) * 25);
    const l = 48 + Math.floor(randomUnit(state.seed + seedOffset + 29, seedOffset + 9) * 18);
    const rgb = hslToRgb({ h, s, l });
    const toHex = (channel) => Math.round(channel).toString(16).padStart(2, '0');
    return `#${toHex(rgb.r)}${toHex(rgb.g)}${toHex(rgb.b)}`;
  }

  function showToast(message) {
    toast.textContent = message;
    toast.classList.add('visible');
    clearTimeout(scene.toastTimer);
    scene.toastTimer = setTimeout(() => {
      toast.classList.remove('visible');
    }, 1900);
  }

  function buildPalette() {
    const source =
      state.palettePreset === 'custom'
        ? [state.primaryColor, state.secondaryColor, state.accentColor]
        : palettes[state.palettePreset] || palettes.aurora;
    const expanded = [];
    for (let i = 0; i < source.length; i += 1) {
      const current = source[i];
      const next = source[(i + 1) % source.length];
      expanded.push(current);
      expanded.push(mixHexColors(current, next, 0.5));
    }
    return expanded;
  }

  function getInputValue(input) {
    if (input.type === 'checkbox') return input.checked;
    if (input.type === 'range' || input.type === 'number') {
      const parsed = Number.parseFloat(input.value);
      return Number.isFinite(parsed) ? parsed : 0;
    }
    return input.value;
  }

  function setInputValue(input, value) {
    if (input.type === 'checkbox') {
      input.checked = Boolean(value);
      return;
    }
    input.value = String(value);
  }

  function formatValue(name, value) {
    if (typeof value === 'boolean') {
      return value ? 'On' : 'Off';
    }
    switch (name) {
      case 'rotation':
      case 'hueShift':
      case 'bgGradient':
      case 'swirl':
        return `${Math.round(value)}°`;
      case 'opacity':
      case 'strokeAlpha':
      case 'scaleVariance':
      case 'pulse':
      case 'colorNoise':
      case 'backgroundTexture':
        return `${Math.round(value)}%`;
      case 'lineWidth':
      case 'inset':
      case 'jitter':
      case 'drift':
        return Number(value).toFixed(1);
      case 'maxTiles':
      case 'cellSize':
      case 'gap':
      case 'canvasPadding':
      case 'waveAmp':
      case 'waveFreq':
      case 'waveSpeed':
      case 'seed':
      case 'angleJitter':
      case 'shadowBlur':
        return Math.round(value).toString();
      default:
        return String(value);
    }
  }

  function refreshValueLabels() {
    for (const [name, valueEl] of valueByName.entries()) {
      valueEl.textContent = formatValue(name, state[name]);
    }
  }

  function syncStateToControls() {
    scene.hydrating = true;
    for (const input of controls) {
      if (Object.hasOwn(state, input.name)) {
        setInputValue(input, state[input.name]);
      }
    }
    refreshValueLabels();
    scene.hydrating = false;
  }

  function applyPreset(name) {
    const patch = presets[name];
    if (!patch) return;
    Object.assign(state, defaults, patch);
    state.seed = Math.floor(Math.random() * 8999) + 1000;
    syncStateToControls();
    scheduleFrame();
    showToast(`Preset "${name}" applied`);
  }

  function updateFromInput(input) {
    const name = input.name;
    if (!name || !Object.hasOwn(state, name)) return;
    let next = getInputValue(input);
    if (integerKeys.has(name)) next = Math.round(next);
    state[name] = next;

    if (
      !scene.hydrating &&
      (name === 'primaryColor' || name === 'secondaryColor' || name === 'accentColor') &&
      state.palettePreset !== 'custom'
    ) {
      state.palettePreset = 'custom';
      const paletteInput = controlByName.get('palettePreset');
      if (paletteInput) paletteInput.value = 'custom';
    }

    refreshValueLabels();
    scheduleFrame();
  }

  function randomizeState() {
    for (const input of controls) {
      const { name } = input;
      if (!Object.hasOwn(state, name)) continue;

      if (input.type === 'checkbox') {
        state[name] = Math.random() > 0.5;
        continue;
      }
      if (input.type === 'color') {
        state[name] = randomColorHex(name.length);
        continue;
      }
      if (input.tagName.toLowerCase() === 'select') {
        const options = Array.from(input.options).map((option) => option.value);
        state[name] = options[Math.floor(Math.random() * options.length)];
        continue;
      }
      if (input.type === 'range' || input.type === 'number') {
        const min = Number.parseFloat(input.min || '0');
        const max = Number.parseFloat(input.max || '100');
        const step = Number.parseFloat(input.step || '1');
        let value = min + Math.random() * (max - min);
        value = Math.round(value / step) * step;
        value = clamp(value, min, max);
        if (integerKeys.has(name)) value = Math.round(value);
        state[name] = value;
      }
    }

    state.maxTiles = clamp(Math.round(state.maxTiles), 500, 6000);
    state.seed = Math.floor(Math.random() * 9998) + 1;
    syncStateToControls();
    scheduleFrame();
    showToast('Randomized configuration');
  }

  function sanitizeIncomingState(candidate) {
    if (!candidate || typeof candidate !== 'object') return;
    for (const [key, defaultValue] of Object.entries(defaults)) {
      if (!Object.hasOwn(candidate, key)) continue;
      const value = candidate[key];

      if (typeof defaultValue === 'boolean') {
        state[key] = Boolean(value);
      } else if (typeof defaultValue === 'number') {
        const parsed = Number.parseFloat(value);
        if (Number.isFinite(parsed)) {
          state[key] = integerKeys.has(key) ? Math.round(parsed) : parsed;
        }
      } else if (typeof defaultValue === 'string') {
        state[key] = String(value);
      }
    }
  }

  function encodeStateToHash() {
    try {
      const serialized = JSON.stringify(state);
      return `#state=${encodeURIComponent(btoa(serialized))}`;
    } catch {
      return '';
    }
  }

  function restoreStateFromHash() {
    if (!window.location.hash.startsWith('#state=')) return;
    try {
      const encoded = window.location.hash.replace('#state=', '');
      const decoded = atob(decodeURIComponent(encoded));
      sanitizeIncomingState(JSON.parse(decoded));
      showToast('Loaded state from URL');
    } catch {
      showToast('State link could not be parsed');
    }
  }

  function regularPolygon(cx, cy, radius, sides, rotation) {
    const pts = [];
    for (let i = 0; i < sides; i += 1) {
      const angle = rotation + (Math.PI * 2 * i) / sides;
      pts.push({
        x: cx + radius * Math.cos(angle),
        y: cy + radius * Math.sin(angle),
      });
    }
    return pts;
  }

  function generateTiles() {
    const tiles = [];
    const limit = Math.max(100, state.maxTiles);
    const pad = Math.max(0, state.canvasPadding) + state.cellSize;
    let id = 0;

    function addTile(cx, cy, radius, sides, rotation) {
      if (id >= limit) return false;
      tiles.push({ id, cx, cy, radius, sides, rotation });
      id += 1;
      return true;
    }

    if (state.tiling === 'square') {
      const size = Math.max(8, state.cellSize);
      const step = Math.max(8, size + state.gap);
      for (let y = -pad; y <= scene.height + pad; y += step) {
        for (let x = -pad; x <= scene.width + pad; x += step) {
          if (!addTile(x + size * 0.5, y + size * 0.5, size / Math.SQRT2, 4, Math.PI / 4)) return tiles;
        }
      }
      return tiles;
    }

    if (state.tiling === 'triangle') {
      const side = Math.max(8, state.cellSize);
      const triHeight = (Math.sqrt(3) / 2) * side;
      const xStep = Math.max(4, side / 2 + state.gap * 0.55);
      const yStep = Math.max(4, triHeight + state.gap * 0.9);
      const cols = Math.ceil((scene.width + pad * 2) / xStep) + 4;
      const rows = Math.ceil((scene.height + pad * 2) / yStep) + 4;

      for (let row = -2; row < rows; row += 1) {
        const baseY = row * yStep - pad;
        for (let col = -2; col < cols; col += 1) {
          const baseX = col * xStep - pad;
          const up = (row + col) % 2 === 0;
          const cx = baseX + side * 0.5;
          const cy = baseY + (up ? (2 * triHeight) / 3 : triHeight / 3);
          const rotation = up ? -Math.PI / 2 : Math.PI / 2;
          if (!addTile(cx, cy, side / Math.sqrt(3), 3, rotation)) return tiles;
        }
      }
      return tiles;
    }

    const radius = Math.max(6, state.cellSize / 2);
    const xStep = Math.max(6, Math.sqrt(3) * radius + state.gap);
    const yStep = Math.max(6, 1.5 * radius + state.gap);
    const cols = Math.ceil((scene.width + pad * 2) / xStep) + 4;
    const rows = Math.ceil((scene.height + pad * 2) / yStep) + 4;

    for (let row = -2; row < rows; row += 1) {
      const y = row * yStep - pad;
      const offsetX = (row % 2) * (xStep / 2);
      for (let col = -2; col < cols; col += 1) {
        const x = col * xStep + offsetX - pad;
        if (!addTile(x + radius, y + radius, radius, 6, -Math.PI / 2)) return tiles;
      }
    }
    return tiles;
  }

  function transformTile(tile) {
    const n1 = randomUnit(state.seed, tile.id * 19 + 7);
    const n2 = randomUnit(state.seed, tile.id * 19 + 11);
    const n3 = randomUnit(state.seed, tile.id * 19 + 17);

    const waveFreq = state.waveFreq * 0.0135;
    const localPhase = scene.phase + n3 * Math.PI * 2;
    const waveX = Math.cos(tile.cy * waveFreq + localPhase) * state.waveAmp;
    const waveY = Math.sin(tile.cx * waveFreq + localPhase) * state.waveAmp;
    const jitterX = randomSigned(state.seed, tile.id * 31 + 13) * state.jitter;
    const jitterY = randomSigned(state.seed, tile.id * 31 + 29) * state.jitter;

    let cx = tile.cx + waveX + jitterX;
    let cy = tile.cy + waveY + jitterY;

    const centerX = scene.width / 2;
    const centerY = scene.height / 2;
    const dx = cx - centerX;
    const dy = cy - centerY;
    const dist = Math.hypot(dx, dy);
    const maxDist = Math.hypot(centerX, centerY) || 1;
    const swirl = toRadians(state.swirl) * (dist / maxDist);
    const cos = Math.cos(swirl);
    const sin = Math.sin(swirl);
    cx = centerX + dx * cos - dy * sin;
    cy = centerY + dx * sin + dy * cos;

    let scale = 1 + randomSigned(state.seed, tile.id * 41 + 3) * (state.scaleVariance / 100);
    if (state.animate) {
      const pulse = (state.pulse / 100) * 0.2;
      const wobble = Math.sin(scene.phase * (0.75 + state.drift * 0.18) + tile.id * 0.12) * pulse;
      scale += wobble;
    }
    scale = Math.max(0.08, scale);

    const radius = tile.radius * scale - state.inset;
    if (radius <= 0.6) return null;

    const angleJitter = toRadians(state.angleJitter) * randomSigned(state.seed, tile.id * 37 + 5);
    const rotation = tile.rotation + angleJitter;
    const points = regularPolygon(cx, cy, radius, tile.sides, rotation);
    return { points, cx, cy, radius, n1, n2, n3 };
  }

  function getTileFill(tileIndex, transformed, palette) {
    const noise = transformed.n3 * 2 - 1;
    const hueShift = state.hueShift + noise * (state.colorNoise * 0.65);
    const lightShift = noise * (state.colorNoise * 0.52);

    if (state.colorMode === 'gradient') {
      const colorA = adjustedColor(
        palette[tileIndex % palette.length],
        hueShift,
        lightShift,
        noise * 10
      );
      const colorB = adjustedColor(
        palette[(tileIndex + 2) % palette.length],
        -hueShift * 0.3,
        -lightShift * 0.8,
        -noise * 12
      );
      const gradientAngle = toRadians(state.bgGradient + tileIndex * 11);
      const dx = Math.cos(gradientAngle) * transformed.radius;
      const dy = Math.sin(gradientAngle) * transformed.radius;
      const gradient = ctx.createLinearGradient(
        transformed.cx - dx,
        transformed.cy - dy,
        transformed.cx + dx,
        transformed.cy + dy
      );
      gradient.addColorStop(0, colorA);
      gradient.addColorStop(1, colorB);
      return gradient;
    }

    if (state.colorMode === 'duotone') {
      const base = tileIndex % 2 === 0 ? state.primaryColor : state.secondaryColor;
      return adjustedColor(base, hueShift, lightShift, noise * 8);
    }

    if (state.colorMode === 'mono') {
      return adjustedColor(state.primaryColor, hueShift * 0.42, lightShift * 1.2, noise * 6);
    }

    const base = palette[tileIndex % palette.length];
    return adjustedColor(base, hueShift, lightShift, noise * 8);
  }

  function reflectedPoints(points, mirrorX, mirrorY) {
    if (!mirrorX && !mirrorY) return points;
    const centerX = scene.width / 2;
    const centerY = scene.height / 2;
    return points.map((pt) => ({
      x: mirrorX ? centerX * 2 - pt.x : pt.x,
      y: mirrorY ? centerY * 2 - pt.y : pt.y,
    }));
  }

  function drawPolygon(points, fillStyle) {
    if (!points.length) return;
    ctx.beginPath();
    ctx.moveTo(points[0].x, points[0].y);
    for (let i = 1; i < points.length; i += 1) {
      ctx.lineTo(points[i].x, points[i].y);
    }
    ctx.closePath();
    ctx.fillStyle = fillStyle;
    ctx.fill();
    if (state.stroke && state.lineWidth > 0) {
      ctx.lineWidth = state.lineWidth;
      ctx.strokeStyle = adjustedColor(state.strokeColor, 0, 0, 0, state.strokeAlpha / 100);
      ctx.stroke();
    }
  }

  function drawBackground() {
    const angle = toRadians(state.bgGradient);
    const centerX = scene.width / 2;
    const centerY = scene.height / 2;
    const span = Math.max(scene.width, scene.height) * 0.75;
    const dx = Math.cos(angle) * span;
    const dy = Math.sin(angle) * span;
    const gradient = ctx.createLinearGradient(
      centerX - dx,
      centerY - dy,
      centerX + dx,
      centerY + dy
    );
    gradient.addColorStop(0, adjustedColor(state.bgColor, -10, -2));
    gradient.addColorStop(1, adjustedColor(state.bgAccent, 10, -1));
    ctx.fillStyle = gradient;
    ctx.fillRect(0, 0, scene.width, scene.height);

    const textureLevel = state.backgroundTexture / 100;
    if (textureLevel > 0) {
      const speckles = Math.floor((scene.width * scene.height * textureLevel) / 32000);
      const alpha = 0.016 + textureLevel * 0.05;
      for (let i = 0; i < speckles; i += 1) {
        const px = randomUnit(state.seed + 801, i * 3 + 17) * scene.width;
        const py = randomUnit(state.seed + 799, i * 5 + 23) * scene.height;
        const size = 0.4 + randomUnit(state.seed + 557, i * 7 + 5) * 1.6;
        ctx.fillStyle = adjustedColor(state.bgAccent, i % 7, 12, 0, alpha * randomUnit(state.seed, i + 701));
        ctx.fillRect(px, py, size, size);
      }
    }

    const vignette = ctx.createRadialGradient(
      centerX,
      centerY,
      Math.min(scene.width, scene.height) * 0.18,
      centerX,
      centerY,
      Math.max(scene.width, scene.height) * 0.84
    );
    vignette.addColorStop(0, 'rgba(0, 0, 0, 0)');
    vignette.addColorStop(1, 'rgba(0, 0, 0, 0.42)');
    ctx.fillStyle = vignette;
    ctx.fillRect(0, 0, scene.width, scene.height);
  }

  function drawGuides() {
    if (!state.showGuides) return;
    const centerX = scene.width / 2;
    const centerY = scene.height / 2;
    ctx.save();
    ctx.strokeStyle = 'rgba(180, 205, 255, 0.34)';
    ctx.lineWidth = 1;
    ctx.setLineDash([6, 6]);
    ctx.beginPath();
    ctx.moveTo(centerX, 0);
    ctx.lineTo(centerX, scene.height);
    ctx.moveTo(0, centerY);
    ctx.lineTo(scene.width, centerY);
    ctx.stroke();
    ctx.restore();
  }

  function updateStats(deltaSec) {
    tileCountEl.textContent = scene.tileCount.toLocaleString();
    if (state.animate && deltaSec > 0) {
      const instantFps = 1 / deltaSec;
      scene.fps = scene.fps === 0 ? instantFps : scene.fps * 0.86 + instantFps * 0.14;
    } else if (!state.animate) {
      scene.fps = 0;
    }
    fpsEl.textContent = Math.round(scene.fps).toString();
  }

  function render(ts) {
    const deltaSec = Math.min(0.05, Math.max(0.0001, (ts - scene.lastTs) / 1000));
    scene.lastTs = ts;
    if (state.animate) {
      scene.phase += deltaSec * state.waveSpeed * 0.09;
    }

    ctx.setTransform(scene.dpr, 0, 0, scene.dpr, 0, 0);
    ctx.clearRect(0, 0, scene.width, scene.height);
    drawBackground();

    const tiles = generateTiles();
    const palette = buildPalette();
    const reflections = [{ x: false, y: false }];
    if (state.mirrorX) reflections.push({ x: true, y: false });
    if (state.mirrorY) reflections.push({ x: false, y: true });
    if (state.mirrorX && state.mirrorY) reflections.push({ x: true, y: true });

    ctx.save();
    ctx.translate(scene.width / 2, scene.height / 2);
    ctx.rotate(toRadians(state.rotation));
    ctx.translate(-scene.width / 2, -scene.height / 2);
    ctx.globalAlpha = clamp(state.opacity / 100, 0.05, 1);
    ctx.globalCompositeOperation = state.blendMode;
    ctx.shadowBlur = state.shadowBlur;
    ctx.shadowColor = adjustedColor(state.shadowColor, 0, 0, 0, 0.52);

    for (const tile of tiles) {
      const transformed = transformTile(tile);
      if (!transformed) continue;
      const fillStyle = getTileFill(tile.id, transformed, palette);
      for (const mode of reflections) {
        const points = reflectedPoints(transformed.points, mode.x, mode.y);
        drawPolygon(points, fillStyle);
      }
    }

    ctx.restore();
    drawGuides();

    scene.tileCount = tiles.length * reflections.length;
    updateStats(deltaSec);

    if (state.animate) {
      scheduleFrame();
    }
  }

  function scheduleFrame() {
    if (scene.raf) return;
    scene.raf = requestAnimationFrame((ts) => {
      scene.raf = 0;
      render(ts);
    });
  }

  function resizeCanvas() {
    const bounds = canvasShell.getBoundingClientRect();
    scene.width = Math.max(300, Math.floor(bounds.width));
    scene.height = Math.max(260, Math.floor(bounds.height));
    scene.dpr = Math.min(2, window.devicePixelRatio || 1);
    canvas.width = Math.floor(scene.width * scene.dpr);
    canvas.height = Math.floor(scene.height * scene.dpr);
    canvas.style.width = `${scene.width}px`;
    canvas.style.height = `${scene.height}px`;
    resolutionEl.textContent = `${scene.width} × ${scene.height}`;
    scheduleFrame();
  }

  async function copyText(text) {
    if (navigator.clipboard && navigator.clipboard.writeText) {
      await navigator.clipboard.writeText(text);
      return;
    }
    const fallback = document.createElement('textarea');
    fallback.value = text;
    fallback.setAttribute('readonly', '');
    fallback.style.position = 'absolute';
    fallback.style.left = '-9999px';
    document.body.appendChild(fallback);
    fallback.select();
    document.execCommand('copy');
    document.body.removeChild(fallback);
  }

  function downloadImage() {
    render(performance.now());
    const link = document.createElement('a');
    link.href = canvas.toDataURL('image/png');
    link.download = `tessellation-${Date.now()}.png`;
    link.click();
  }

  restoreStateFromHash();
  syncStateToControls();
  resizeCanvas();

  controls.forEach((input) => {
    input.addEventListener('input', () => updateFromInput(input));
    input.addEventListener('change', () => updateFromInput(input));
  });

  presetButtons.forEach((button) => {
    button.addEventListener('click', () => applyPreset(button.dataset.preset));
  });

  randomizeBtn.addEventListener('click', randomizeState);

  resetBtn.addEventListener('click', () => {
    Object.assign(state, defaults);
    syncStateToControls();
    scheduleFrame();
    showToast('Defaults restored');
  });

  downloadBtn.addEventListener('click', () => {
    downloadImage();
    showToast('PNG exported');
  });

  shareBtn.addEventListener('click', async () => {
    try {
      const hash = encodeStateToHash();
      const url = `${window.location.origin}${window.location.pathname}${hash}`;
      await copyText(url);
      showToast('Share link copied');
    } catch {
      showToast('Could not copy share link');
    }
  });

  window.addEventListener('resize', resizeCanvas);
  window.addEventListener('hashchange', () => {
    restoreStateFromHash();
    syncStateToControls();
    scheduleFrame();
  });

  if (window.ResizeObserver) {
    const observer = new ResizeObserver(() => resizeCanvas());
    observer.observe(canvasShell);
  }

  scheduleFrame();
})();
