(() => {
  'use strict';

  // =========================================================================
  // 1. 主題配色與 36 區色相直方圖動態取色（1:1 移植自 VinylTheme.kt）
  // =========================================================================
  const THEME_PRESETS = [
    {
      id: 'ocean', label: '深海藍', swatch: '#6EA8FE', isDynamic: false,
      colors: {
        accent: '#A8C7FA', soft: '#D3E3FD', muted: '#7B93B2',
        surface: '#0D1B2A', playPill: '#1A3656', trackBg: '#132233',
        discLight: '#132438', discMid: '#101F30', discDark: '#070C14'
      }
    },
    {
      id: 'mono', label: '純白銀', swatch: '#E8EAED', isDynamic: false,
      colors: {
        accent: '#E6E8EC', soft: '#FFFFFF', muted: '#9AA0A6',
        surface: '#181A1D', playPill: '#2E3238', trackBg: '#22252A',
        discLight: '#282B30', discMid: '#1B1D21', discDark: '#0B0C0E'
      }
    },
    {
      id: 'gold', label: '香檳金', swatch: '#E8C48B', isDynamic: false,
      colors: {
        accent: '#F3D5A5', soft: '#FFEBD0', muted: '#B39B76',
        surface: '#221A10', playPill: '#42311A', trackBg: '#2C2215',
        discLight: '#332615', discMid: '#251B0F', discDark: '#100B06'
      }
    },
    {
      id: 'mint', label: '鼠尾草綠', swatch: '#8FD6B5', isDynamic: false,
      colors: {
        accent: '#A7E3C6', soft: '#D6F5E5', muted: '#7AA38F',
        surface: '#0E2019', playPill: '#1B3D30', trackBg: '#142B22',
        discLight: '#183328', discMid: '#11261E', discDark: '#07110D'
      }
    },
    {
      id: 'lavender', label: '霧薰衣草', swatch: '#C5A8FA', isDynamic: false,
      colors: {
        accent: '#D4BDFD', soft: '#ECE0FF', muted: '#9683B5',
        surface: '#1B1429', playPill: '#342450', trackBg: '#241B36',
        discLight: '#2C2042', discMid: '#201730', discDark: '#0C0814'
      }
    },
    {
      id: 'rose', label: '柔霧玫瑰', swatch: '#F4A4B8', isDynamic: false,
      colors: {
        accent: '#F8BBD0', soft: '#FCE4EC', muted: '#B58090',
        surface: '#26131A', playPill: '#4A2230', trackBg: '#331922',
        discLight: '#3B1D27', discMid: '#2B141C', discDark: '#12080B'
      }
    },
    {
      id: 'crimson', label: '復古緋紅', swatch: '#E57373', isDynamic: false,
      colors: {
        accent: '#F29B9B', soft: '#FFD6D6', muted: '#B07272',
        surface: '#261010', playPill: '#4D1D1D', trackBg: '#331515',
        discLight: '#3D1717', discMid: '#2B1010', discDark: '#120606'
      }
    },
    {
      id: 'dynamic', label: '專輯取色', swatch: '#A8C7FA', isDynamic: true,
      colors: {
        accent: '#A8C7FA', soft: '#D3E3FD', muted: '#7B93B2',
        surface: '#0D1B2A', playPill: '#1A3656', trackBg: '#132233',
        discLight: '#132438', discMid: '#101F30', discDark: '#070C14'
      }
    }
  ];

  const COLOR_KEYS = ['accent', 'soft', 'muted', 'surface', 'playPill', 'trackBg', 'discLight', 'discMid', 'discDark'];

  function clamp(v, lo, hi) {
    return Math.min(hi, Math.max(lo, v));
  }

  function hexToRgb(hex) {
    const h = hex.replace('#', '');
    return [
      parseInt(h.slice(0, 2), 16),
      parseInt(h.slice(2, 4), 16),
      parseInt(h.slice(4, 6), 16)
    ];
  }

  function rgbToCss(rgb, alpha = 1) {
    const r = Math.round(clamp(rgb[0], 0, 255));
    const g = Math.round(clamp(rgb[1], 0, 255));
    const b = Math.round(clamp(rgb[2], 0, 255));
    return alpha >= 0.999 ? `rgb(${r},${g},${b})` : `rgba(${r},${g},${b},${clamp(alpha, 0, 1).toFixed(3)})`;
  }

  function lerpRgb(a, b, t) {
    return [
      a[0] + (b[0] - a[0]) * t,
      a[1] + (b[1] - a[1]) * t,
      a[2] + (b[2] - a[2]) * t
    ];
  }

  function hsvToRgb(h, s, v) {
    s = clamp(s, 0, 1);
    v = clamp(v, 0, 1);
    h = ((h % 360) + 360) % 360;
    const c = v * s;
    const x = c * (1 - Math.abs(((h / 60) % 2) - 1));
    const m = v - c;
    let r = 0, g = 0, b = 0;
    if (h < 60) { r = c; g = x; }
    else if (h < 120) { r = x; g = c; }
    else if (h < 180) { g = c; b = x; }
    else if (h < 240) { g = x; b = c; }
    else if (h < 300) { r = x; b = c; }
    else { r = c; b = x; }
    return [(r + m) * 255, (g + m) * 255, (b + m) * 255];
  }

  function rgbToHsv(r, g, b) {
    r /= 255; g /= 255; b /= 255;
    const max = Math.max(r, g, b);
    const min = Math.min(r, g, b);
    const d = max - min;
    let h = 0;
    if (d !== 0) {
      if (max === r) h = 60 * (((g - b) / d) % 6);
      else if (max === g) h = 60 * ((b - r) / d + 2);
      else h = 60 * ((r - g) / d + 4);
    }
    if (h < 0) h += 360;
    const s = max === 0 ? 0 : d / max;
    return [h, s, max];
  }

  function paletteToRgbMap(colors) {
    const out = {};
    for (const k of COLOR_KEYS) out[k] = hexToRgb(colors[k]);
    return out;
  }

  function extractDynamicThemeRgb(img) {
    if (!img) return paletteToRgbMap((THEME_PRESETS.find((p) => p.id === 'mono') || THEME_PRESETS[1]).colors);
    try {
      const c = document.createElement('canvas');
      c.width = 48;
      c.height = 48;
      const ctx = c.getContext('2d', { willReadFrequently: true });
      ctx.drawImage(img, 0, 0, 48, 48);
      const data = ctx.getImageData(0, 0, 48, 48).data;

      const binCount = 36;
      const binWeight = new Float32Array(binCount);
      const binSin = new Float32Array(binCount);
      const binCos = new Float32Array(binCount);
      const binSat = new Float32Array(binCount);
      let totalW = 0;

      for (let i = 0; i < data.length; i += 8) {
        const [h, s, v] = rgbToHsv(data[i], data[i + 1], data[i + 2]);
        if (v > 0.14 && s > 0.14) {
          const w = (s * s) * (0.35 + 0.65 * v);
          const bin = ((Math.floor(h / 10) % binCount) + binCount) % binCount;
          const rad = h * Math.PI / 180;
          binWeight[bin] += w;
          binSin[bin] += Math.sin(rad) * w;
          binCos[bin] += Math.cos(rad) * w;
          binSat[bin] += s * w;
          totalW += w;
        }
      }

      if (totalW < 0.6) return paletteToRgbMap(THEME_PRESETS[1].colors);

      let bestBin = 0;
      let bestClusterW = -1;
      for (let i = 0; i < binCount; i++) {
        const prev = (i + binCount - 1) % binCount;
        const next = (i + 1) % binCount;
        const w = binWeight[prev] + binWeight[i] + binWeight[next];
        if (w > bestClusterW) {
          bestClusterW = w;
          bestBin = i;
        }
      }

      const prevBin = (bestBin + binCount - 1) % binCount;
      const nextBin = (bestBin + 1) % binCount;
      const cSin = binSin[prevBin] + binSin[bestBin] + binSin[nextBin];
      const cCos = binCos[prevBin] + binCos[bestBin] + binCos[nextBin];
      const cSat = (binSat[prevBin] + binSat[bestBin] + binSat[nextBin]) / Math.max(bestClusterW, 0.001);

      const bestHue = ((Math.atan2(cSin, cCos) * 180 / Math.PI) + 360) % 360;
      const vividSat = clamp(cSat * 1.18, 0.48, 0.86);

      return {
        accent: hsvToRgb(bestHue, clamp(vividSat, 0.52, 0.78), 0.98),
        soft: hsvToRgb(bestHue, clamp(vividSat * 0.28, 0.14, 0.26), 1.00),
        muted: hsvToRgb(bestHue, clamp(vividSat * 0.48, 0.28, 0.48), 0.80),
        surface: hsvToRgb(bestHue, clamp(vividSat * 0.88, 0.50, 0.78), 0.21),
        playPill: hsvToRgb(bestHue, clamp(vividSat * 0.94, 0.56, 0.84), 0.40),
        trackBg: hsvToRgb(bestHue, clamp(vividSat * 0.82, 0.46, 0.74), 0.26),
        discLight: hsvToRgb(bestHue, clamp(vividSat * 0.86, 0.48, 0.76), 0.30),
        discMid: hsvToRgb(bestHue, clamp(vividSat * 0.86, 0.48, 0.76), 0.20),
        discDark: hsvToRgb(bestHue, clamp(vividSat * 0.86, 0.48, 0.76), 0.09)
      };
    } catch (_) {
      return paletteToRgbMap((THEME_PRESETS.find((p) => p.id === 'mono') || THEME_PRESETS[1]).colors);
    }
  }

  // =========================================================================
  // 2. 六組獨立螢幕排版設定與持久化（1:1 移植自 LayoutSettings.kt）
  // =========================================================================
  const PROFILES = {
    square_classic: { name: '外螢幕經典', tonearmAngleDeg: 318 },
    square_zoomed:  { name: '外螢幕放大', tonearmAngleDeg: 148 },
    tall_classic:   { name: '直向經典', tonearmAngleDeg: 318 },
    tall_zoomed:    { name: '直向放大', tonearmAngleDeg: 212 },
    land_classic:   { name: '橫向經典', tonearmAngleDeg: 320 },
    land_zoomed:    { name: '橫向放大', tonearmAngleDeg: 18 }
  };

  const ZOOM_ANCHORS = [
    { id: 'auto',      label: '自動', tonearmAngle: null },
    { id: 'top_left',  label: '左上', tonearmAngle: 18 },
    { id: 'top_right', label: '右上', tonearmAngle: 148 },
    { id: 'left',      label: '左側', tonearmAngle: 328 },
    { id: 'right',     label: '右側', tonearmAngle: 212 },
    { id: 'bottom',    label: '底部', tonearmAngle: 348 }
  ];

  function defaultTonearmAngleFor(profileKey, anchorId) {
    const a = anchorId || 'auto';
    if (profileKey === 'square_classic') return 318;
    if (profileKey === 'square_zoomed') {
      const found = ZOOM_ANCHORS.find((x) => x.id === a);
      return (found && found.tonearmAngle !== null) ? found.tonearmAngle : 148;
    }
    if (profileKey === 'tall_classic') return 318;
    if (profileKey === 'tall_zoomed') {
      const map = { auto: 212, top_left: 57, top_right: 148, left: 328, right: 212, bottom: 304 };
      return map[a] ?? 212;
    }
    if (profileKey === 'land_classic') return 335;
    if (profileKey === 'land_zoomed') {
      const map = { auto: 18, top_left: 18, top_right: 191, left: 28, right: 212, bottom: 348 };
      return map[a] ?? 18;
    }
    return PROFILES[profileKey]?.tonearmAngleDeg ?? 318;
  }

  function defaultTuningFor(profileKey, anchorId = 'auto') {
    const cleanAnchor = anchorId || 'auto';
    const base = {
      discScale: 1,
      discOffsetX: 0,
      discOffsetY: 0,
      titleOffsetY: 0,
      titleScale: 1,
      marginOffsetX: 0,
      seekOffsetY: 0,
      seekWidthScale: 1,
      controlsOffsetY: 0,
      controlsScale: 1,
      tonearmEnabled: true,
      tonearmAngleDeg: defaultTonearmAngleFor(profileKey, cleanAnchor),
      tonearmScale: 1,
      zoomAnchor: cleanAnchor,
      lyricsEnabled: false,
      lyricsAlpha: 1,
      lyricsScale: 1,
      lyricsLineGap: 10,
      lyricsWeight: 700,
      lyricsOffsetX: 0,
      lyricsOffsetY: 0
    };
    if (profileKey === 'square_classic' || profileKey === 'square_zoomed') {
      return { ...base, lyricsEnabled: false };
    }
    if (profileKey === 'tall_classic') {
      return {
        ...base,
        discOffsetY: 10,
        titleOffsetY: 65,
        titleScale: 1,
        seekOffsetY: 45,
        controlsOffsetY: 40,
        lyricsScale: 1.20,
        lyricsLineGap: 1,
        lyricsOffsetY: 35
      };
    }
    if (profileKey === 'tall_zoomed') {
      if (cleanAnchor === 'top_left') {
        return { ...base, discOffsetX: 30, discOffsetY: -30, titleOffsetY: 0, titleScale: 1.11, seekOffsetY: 5, controlsOffsetY: 0, lyricsScale: 1.25, lyricsLineGap: 8, lyricsOffsetY: 30 };
      }
      if (cleanAnchor === 'top_right') {
        return { ...base, discOffsetX: -30, discOffsetY: -30, titleOffsetY: 0, titleScale: 1.00, seekOffsetY: 0, controlsOffsetY: 0, lyricsScale: 1.25, lyricsLineGap: 8, lyricsOffsetY: 30 };
      }
      if (cleanAnchor === 'left' || cleanAnchor === 'right') {
        return { ...base, discOffsetX: 0, discOffsetY: 20, titleOffsetY: 10, titleScale: 1.20, seekOffsetY: 5, controlsOffsetY: 0, lyricsScale: 1.25, lyricsLineGap: 8, lyricsOffsetY: 0 };
      }
      if (cleanAnchor === 'bottom') {
        return { ...base, discOffsetX: 0, discOffsetY: 100, titleOffsetY: 25, titleScale: 1.00, seekOffsetY: -155, controlsOffsetY: -160, lyricsScale: 1.25, lyricsLineGap: 8, lyricsOffsetY: -230 };
      }
      return { ...base, discOffsetX: -50, discOffsetY: 20, titleOffsetY: 40, titleScale: 1.20, seekOffsetY: 70, controlsOffsetY: 65, lyricsScale: 1.25, lyricsLineGap: 8, lyricsOffsetY: 50 };
    }
    if (profileKey === 'land_classic') {
      return { ...base, titleOffsetY: 35, titleScale: 1.20, seekOffsetY: -75, controlsOffsetY: -65, lyricsScale: 1.00, lyricsLineGap: 1, lyricsOffsetY: -145 };
    }
    if (profileKey === 'land_zoomed') {
      if (cleanAnchor === 'left' || cleanAnchor === 'right') {
        return { ...base, titleOffsetY: 40, titleScale: 1.20, marginOffsetX: 10, seekOffsetY: -90, controlsOffsetY: -80, lyricsScale: 1.00, lyricsLineGap: 4, lyricsOffsetY: -160 };
      }
      if (cleanAnchor === 'bottom') {
        return { ...base, titleOffsetY: -10, titleScale: 1.00, seekOffsetY: -150, controlsOffsetY: -150, lyricsScale: 1.00, lyricsLineGap: 4, lyricsOffsetY: -210 };
      }
      return { ...base, titleOffsetY: 0, titleScale: 1.20, seekOffsetY: 5, controlsOffsetY: 0, lyricsScale: 1.20, lyricsLineGap: 4, lyricsOffsetY: 0 };
    }
    return base;
  }

  function lyricsClosedDeltaFor(profileKey, anchorId = 'auto') {
    const a = anchorId || 'auto';
    if (profileKey === 'tall_classic') {
      return { titleOffsetY: 0, titleScale: 0, seekOffsetY: 75, controlsOffsetY: 75 };
    }
    if (profileKey === 'tall_zoomed') {
      if (a === 'auto') return { titleOffsetY: -40, titleScale: 0, seekOffsetY: 0, controlsOffsetY: 0 };
      if (a === 'top_left') return { titleOffsetY: 0, titleScale: 0.09, seekOffsetY: 0, controlsOffsetY: 0 };
      if (a === 'top_right') return { titleOffsetY: 0, titleScale: 0.20, seekOffsetY: 5, controlsOffsetY: 0 };
      if (a === 'bottom') return { titleOffsetY: -155, titleScale: 0, seekOffsetY: 0, controlsOffsetY: 0 };
      return { titleOffsetY: 0, titleScale: 0, seekOffsetY: 0, controlsOffsetY: 0 };
    }
    if (profileKey === 'land_classic') {
      return { titleOffsetY: -35, titleScale: 0, seekOffsetY: 75, controlsOffsetY: 65 };
    }
    if (profileKey === 'land_zoomed') {
      if (a === 'left' || a === 'right') {
        return { titleOffsetY: -40, titleScale: 0, seekOffsetY: 90, controlsOffsetY: 80 };
      }
      if (a === 'bottom') {
        return { titleOffsetY: 10, titleScale: 0, seekOffsetY: 150, controlsOffsetY: 145 };
      }
    }
    return { titleOffsetY: 0, titleScale: 0, seekOffsetY: 0, controlsOffsetY: 0 };
  }

  function ensureOfficialLayoutDefaults() {
    try {
      if (localStorage.getItem('qv_official_layout_defaults_v') === '2') return;
      const toRemove = [];
      for (let i = 0; i < localStorage.length; i++) {
        const k = localStorage.key(i);
        if (k && k.startsWith('qv_layout_')) toRemove.push(k);
      }
      toRemove.forEach((k) => localStorage.removeItem(k));
      localStorage.setItem('qv_official_layout_defaults_v', '2');
    } catch (_) {}
  }

  function loadJson(key, fallback) {
    try {
      const raw = localStorage.getItem(key);
      return raw ? Object.assign({}, fallback, JSON.parse(raw)) : Object.assign({}, fallback);
    } catch (_) {
      return Object.assign({}, fallback);
    }
  }

  function anchorStorageKey(profileKey, anchorId) {
    return `qv_layout_${profileKey}_anchor_${anchorId || 'auto'}`;
  }

  function loadAnchorTuning(profileKey, anchorId) {
    const cleanAnchor = anchorId || 'auto';
    const loaded = loadJson(anchorStorageKey(profileKey, cleanAnchor), defaultTuningFor(profileKey, cleanAnchor));
    loaded.zoomAnchor = cleanAnchor;
    return loaded;
  }

  function loadAllTunings() {
    ensureOfficialLayoutDefaults();
    const map = {};
    for (const k of Object.keys(PROFILES)) {
      const t = loadJson(`qv_layout_${k}`, defaultTuningFor(k));
      if (k.endsWith('_zoomed')) {
        const aId = t.zoomAnchor || 'auto';
        const aKey = anchorStorageKey(k, aId);
        try {
          if (!localStorage.getItem(aKey)) {
            localStorage.setItem(aKey, JSON.stringify({ ...t, zoomAnchor: aId }));
          }
        } catch (_) {}
      }
      map[k] = t;
    }
    return map;
  }

  function saveTuning(profileKey, tuning) {
    try {
      localStorage.setItem(`qv_layout_${profileKey}`, JSON.stringify(tuning));
      if (profileKey.endsWith('_zoomed')) {
        const aId = tuning.zoomAnchor || 'auto';
        localStorage.setItem(anchorStorageKey(profileKey, aId), JSON.stringify({ ...tuning, zoomAnchor: aId }));
      }
    } catch (_) {}
  }

  // =========================================================================
  // 3. 輕量 3-pass BoxBlur 高斯霧化快取（1:1 移植自 BackgroundSettings.kt）
  // =========================================================================
  const blurCache = new Map();

  function boxBlurH(src, dst, w, h, r) {
    const div = r * 2 + 1;
    for (let y = 0; y < h; y++) {
      const row = y * w;
      let rs = 0, gs = 0, bs = 0;
      for (let i = -r; i <= r; i++) {
        const idx = (row + clamp(i, 0, w - 1)) * 4;
        rs += src[idx]; gs += src[idx + 1]; bs += src[idx + 2];
      }
      for (let x = 0; x < w; x++) {
        const out = (row + x) * 4;
        dst[out] = (rs / div) | 0;
        dst[out + 1] = (gs / div) | 0;
        dst[out + 2] = (bs / div) | 0;
        dst[out + 3] = 255;
        const addIdx = (row + clamp(x + r + 1, 0, w - 1)) * 4;
        const subIdx = (row + clamp(x - r, 0, w - 1)) * 4;
        rs += src[addIdx] - src[subIdx];
        gs += src[addIdx + 1] - src[subIdx + 1];
        bs += src[addIdx + 2] - src[subIdx + 2];
      }
    }
  }

  function boxBlurV(src, dst, w, h, r) {
    const div = r * 2 + 1;
    for (let x = 0; x < w; x++) {
      let rs = 0, gs = 0, bs = 0;
      for (let i = -r; i <= r; i++) {
        const idx = (clamp(i, 0, h - 1) * w + x) * 4;
        rs += src[idx]; gs += src[idx + 1]; bs += src[idx + 2];
      }
      for (let y = 0; y < h; y++) {
        const out = (y * w + x) * 4;
        dst[out] = (rs / div) | 0;
        dst[out + 1] = (gs / div) | 0;
        dst[out + 2] = (bs / div) | 0;
        dst[out + 3] = 255;
        const addIdx = (clamp(y + r + 1, 0, h - 1) * w + x) * 4;
        const subIdx = (clamp(y - r, 0, h - 1) * w + x) * 4;
        rs += src[addIdx] - src[subIdx];
        gs += src[addIdx + 1] - src[subIdx + 1];
        bs += src[addIdx + 2] - src[subIdx + 2];
      }
    }
  }

  function getBlurredArt(img, artId, blurDp) {
    if (!img) return null;
    const blurStep = blurDp < 1 ? 0 : clamp(Math.round(blurDp / 2), 1, 50);
    if (blurStep === 0) return img;

    const key = `${artId}_s${blurStep}`;
    if (blurCache.has(key)) return blurCache.get(key);

    try {
      const iw = img.naturalWidth || img.width || 100;
      const ih = img.naturalHeight || img.height || 100;
      const maxSide = blurStep <= 8 ? 200 : 108;
      const r = blurStep <= 8 ? clamp(blurStep, 1, 8) : clamp(Math.round(((blurStep - 8) / 42) * 20 + 4), 4, 24);
      const scale = Math.min(1, maxSide / Math.max(iw, ih));
      const w = clamp(Math.round(iw * scale), 8, maxSide);
      const h = clamp(Math.round(ih * scale), 8, maxSide);

      const off = document.createElement('canvas');
      off.width = w;
      off.height = h;
      const ctx = off.getContext('2d', { willReadFrequently: true });
      ctx.drawImage(img, 0, 0, w, h);
      const imgData = ctx.getImageData(0, 0, w, h);
      const pixels = new Uint8ClampedArray(imgData.data);
      const scratch = new Uint8ClampedArray(pixels.length);

      for (let pass = 0; pass < 3; pass++) {
        boxBlurH(pixels, scratch, w, h, r);
        boxBlurV(scratch, pixels, w, h, r);
      }

      imgData.data.set(pixels);
      ctx.putImageData(imgData, 0, 0);

      if (blurCache.size > 20) {
        const firstKey = blurCache.keys().next().value;
        blurCache.delete(firstKey);
      }
      blurCache.set(key, off);
      return off;
    } catch (_) {
      return img;
    }
  }

  // =========================================================================
  // 4. 展示模式（免登入也能立刻體驗所有動畫、取色與毛玻璃）
  // =========================================================================
  function createArtCanvas(palette) {
    const c = document.createElement('canvas');
    c.width = 512;
    c.height = 512;
    const g = c.getContext('2d');
    const bg = g.createLinearGradient(0, 0, 512, 512);
    bg.addColorStop(0, palette[0]);
    bg.addColorStop(0.55, palette[1]);
    bg.addColorStop(1, palette[2]);
    g.fillStyle = bg;
    g.fillRect(0, 0, 512, 512);

    const orb1 = g.createRadialGradient(165, 160, 12, 165, 160, 220);
    orb1.addColorStop(0, palette[3]);
    orb1.addColorStop(1, 'rgba(0,0,0,0)');
    g.fillStyle = orb1;
    g.fillRect(0, 0, 512, 512);

    const orb2 = g.createRadialGradient(380, 390, 20, 380, 390, 230);
    orb2.addColorStop(0, palette[4]);
    orb2.addColorStop(1, 'rgba(0,0,0,0)');
    g.fillStyle = orb2;
    g.fillRect(0, 0, 512, 512);

    g.strokeStyle = 'rgba(255,255,255,0.22)';
    g.lineWidth = 2;
    g.beginPath();
    g.arc(256, 256, 154, 0, Math.PI * 2);
    g.stroke();

    g.fillStyle = 'rgba(255,255,255,0.85)';
    g.font = '600 22px -apple-system, sans-serif';
    g.textAlign = 'center';
    g.fillText(palette[5], 256, 456);
    return c;
  }

  const DEMO_TRACKS = [
    {
      key: 'demo_1',
      title: 'Cherry',
      artist: 'Jordan Susanto · 展示模式',
      durationMs: 214000,
      artId: 'demo_art_1',
      art: createArtCanvas(['#8E5B32', '#4D2D18', '#1F120A', 'rgba(255,214,158,0.68)', 'rgba(216,133,66,0.45)', 'QUIET VINYL · SIDE A'])
    },
    {
      key: 'demo_2',
      title: 'Midnight Blue',
      artist: 'Quiet Sessions · 展示模式',
      durationMs: 248000,
      artId: 'demo_art_2',
      art: createArtCanvas(['#1E4378', '#112545', '#060D1A', 'rgba(136,196,255,0.65)', 'rgba(92,130,235,0.45)', 'MIDNIGHT LOUNGE'])
    },
    {
      key: 'demo_3',
      title: 'Velvet Dusk',
      artist: 'Studio 09 · 展示模式',
      durationMs: 196000,
      artId: 'demo_art_3',
      art: createArtCanvas(['#8C3B57', '#4D1D32', '#1B0A12', 'rgba(255,176,204,0.65)', 'rgba(240,145,120,0.42)', 'ANALOG TAPE 09'])
    }
  ];

  // =========================================================================
  // 4.5 LRCLIB 同步歌詞抓取與 LRC 時間軸解析（零金鑰、支援 CORS）
  // =========================================================================
  const APP_VERSION = 'v1.0.0';

  // =========================================================================
  // 0.5. 雙語在地化系統（繁體中文 / English / 跟隨系統）
  // =========================================================================
  const I18N = {
    zh: {
      waitingTitle: '等待播放中',
      waitingSubtitle: '請在 Spotify 開啟音樂播放',
      waitingAnyDevice: '請在 Spotify 任一裝置開始播放音樂',
      unknownTrack: '未知曲目',
      demoSuffix: '展示模式',
      setupDesc: '連接你的 Spotify 帳號，把 iPhone、iPad 或 Windows 變成 OLED 極簡黑膠唱機。',
      clientIdPlaceholder: '貼上 32 碼 Client ID',
      redirectUriHead: 'Redirect URI（貼進 Spotify 後台）',
      copyShort: '複製',
      spotifyLoginBtn: '使用 Spotify 登入',
      demoModeBtn: '先免登入預覽畫面（展示模式）',
      hintDisc: '長按／雙擊唱片：放大模式',
      hintArm: '長按／右鍵唱臂：外觀與設定',
      hintTitle: '長按／右鍵歌名：排版微調',
      catNames: ['唱片', '唱臂', '歌名', '按鍵', '歌詞', '互動'],
      catProgress: '進度',
      catLayoutFallback: '排版',
      resetLabels: ['重置唱片位置', '重置唱臂設定', '重置歌名設定', '重置按鍵與進度條', '重置歌詞設定', '重置互動設定'],
      resetProgress: '重置進度條',
      resetCurrentTab: '重置目前分頁',
      tabNames: ['背景', '配色', '護螢幕', '連線', '盤面', '設定'],
      resetBg: '重置背景',
      resetDisc: '重置盤面',
      albumBackdrop: '專輯背景',
      bgSub: ['質感', '取景比例'],
      bgOledHint: '目前為純黑 OLED 模式，開啟後可將專輯封面設為清晰或毛玻璃背景',
      hdAlbumArt: '清晰專輯封面 (1000×1000)',
      hdArtOnHint: '已開啟外部高畫質封面；若遇單曲封面與 Spotify 不同，關閉即可切回原版',
      hdArtOffHint: '目前使用 Spotify 原版封面；開啟可自動補抓 1000×1000 高畫質封面',
      themePrefix: '主題與玻璃色 · ',
      burnInGuard: '防烙印保護',
      preview3s: '預覽 3 秒',
      restoreBrightness: '恢復亮度',
      pureBlackIdle: '待機退回純黑背景',
      burnInOnSeekOnly: '閒置 12 秒後統一壓低畫面亮度、隱藏進度條並啟動像素微移，防止 OLED 烙印且保留色彩一體感',
      burnInOnFull: '閒置 12 秒後統一壓低畫面亮度、隱藏按鈕並啟動像素微移，防止 OLED 烙印且保留色彩一體感',
      burnInOffSeekOnly: '已關閉防烙印：維持完整亮度與常駐顯示，適合當作桌搭擺設',
      burnInOffFull: '已關閉防烙印：維持完整亮度與常駐按鈕，適合當作桌搭擺設',
      vinylFinish: '黑膠盤面質感',
      deadWaxEtching: '空白蠟區刻字',
      sheenBreath: '對角光效微幅呼吸',
      translucentVinyl: '半透明彩膠質感',
      deadWaxArc: '空白蠟區收尾弧線',
      deadWaxPlaceholder: '輸入刻字內容（如 QUIET VINYL）',
      connPremium: '目前已連線 Spotify Premium（同步播放狀態＋完整遠端控制）',
      connFree: '目前已連線 Spotify（純觀賞同步模式）',
      connDetecting: '目前已連線 Spotify（播歌後自動偵測帳號權限）',
      connDemo: '目前為離線展示模式，可隨時切換成登入 Spotify 帳號',
      pureViewMode: '純觀賞模式（隱藏控制按鍵／鎖定進度條）',
      exitFullscreen: '退出全螢幕（Esc）',
      enterFullscreen: '進入全螢幕模式（桌搭推薦）',
      iosFullscreenTip: 'iPhone 請改用 Safari「加入主畫面」即可全螢幕',
      copyShareLink: '複製朋友免設定分享連結',
      shareLinkCopied: '已複製分享連結！白名單內的朋友點開就能直接登入',
      copyPresetBtn: '複製設定碼',
      importPresetBtn: '匯入設定碼',
      presetCopiedToast: '已複製壓縮設定碼（QV2，雙端互通）',
      manualCopyPrompt: '請手動複製以下設定碼：',
      logoutSpotify: '登出 Spotify / 更換 Client ID',
      gotoSpotifyLogin: '前往登入 Spotify',
      toggleTonearm: '顯示極簡唱臂',
      toggleLyrics: '顯示同步歌詞',
      toggleDiscScrub: '搓唱片調進度（DJ 轉盤手感）',
      toggleTonearmScrub: '拖曳唱臂調進度（真實黑膠落針）',
      toggleHaptics: '落針與搓碟微觸覺回饋',
      gestureHint: '在唱片畫圓滑動可快轉／倒帶，抓著唱臂內外滑動可直接落針跳轉；皆於放手時送出進度，不影響長按放大與唱臂設定',
      sliderTip: '點擊直接輸入數值',
      rangePrefix: '範圍：',
      cancel: '取消',
      apply: '套用',
      unitOff: '無',
      unitSec: '秒',
      importTitle: '匯入設定碼',
      importSubtitle: '支援 QV2 壓縮短碼，Android與網頁互通',
      pasteClipboard: '貼上剪貼簿',
      importPlaceholder: '貼上 QV2:... 或 QV1:... 設定碼',
      clipboardEmpty: '剪貼簿目前沒有文字',
      pasteFallback: '請直接在下方輸入框長按貼上',
      importOk: '已成功匯入全部排版與外觀設定！',
      importFail: '設定碼格式無效，請確認完整複製',
      settingsLangTitle: '介面語言',
      langSystem: '跟隨系統',
      langZh: '繁體中文',
      langEn: 'English',
      settingsLangHint: '跟隨系統時會依瀏覽器預設語言自動切換；手動切換後立即生效，無需重整',
      openGestureGuide: '查看手勢使用教學',
      guideTitle: 'Quiet Vinyl 手勢指南',
      guideSubtitle: '所有設定都藏在極簡手勢裡，隨時可在「唱臂 → 設定」重看',
      guideDiscTitle: '長按／雙擊唱片',
      guideDiscDesc: '切換經典模式與無邊框放大模式',
      guideArmTitle: '長按／右鍵唱臂',
      guideArmDesc: '開啟背景、盤面質感、配色、防烙印、連線與語言設定',
      guideTitleTitle: '長按／右鍵歌名',
      guideTitleDesc: '開啟排版工作台，微調元件位置、大小與同步歌詞',
      guideScrubTitle: '拖曳唱臂／搓轉唱片',
      guideScrubDesc: '直接落針跳轉或像 DJ 轉盤般畫圓調整播放進度',
      guideGotIt: '開始使用',
      toastRedirectCopied: '已複製 Redirect URI',
      toastRedirectManual: '請手動選取複製上方網址',
      toastDemoEntered: '已進入展示模式（長按唱臂可隨時改連 Spotify）',
      toastResetBg: '已重置背景設定',
      toastResetDisc: '已重置盤面質感設定',
      toastResetGesture: '已重置互動設定',
      toastResetPrefix: '已重置',
      resetTargetNames: ['唱片位置', '唱臂設定', '歌名設定', '進度條設定', '按鍵與進度條', '歌詞設定'],
      toastClientIdNeeded: '請先貼上 Spotify Client ID',
      toastHttpsNeeded: 'Spotify 登入需要 HTTPS 安全網址',
      toastLoginCancelled: '已取消 Spotify 登入',
      toastAuthExpired: '授權階段已過期，請重新登入',
      toastLoginSuccess: 'Spotify 連線成功',
      toastLoginFailedPrefix: '登入失敗：',
      toastLoginCheckFallback: '請檢查 Client ID 與 Redirect URI',
      toastNetError: '網路連線失敗，請稍後再試',
      toastTokenExpired: 'Spotify 授權已過期，請重新登入',
      toastNotWhitelisted: '此帳號尚未加入開發者白名單，請確認 Spotify 後台設定',
      toastSwitchedFree: '已切換為純觀賞同步模式',
      toastActionUnsupported: '目前播放狀態不支援此操作',
      toastNoActiveDevice: '找不到活躍播放裝置，請先打開 Spotify 播歌',
      lbl: {
        size: '大小', zoom: '縮放', h: '左右', v: '上下', angle: '角度', margin: '邊距',
        seekY: '進度條上下', seekW: '進度條大小', ctrlY: '按鍵上下', ctrlS: '按鍵大小',
        alpha: '透明', gap: '間距', weight: '粗細', scrub: '圈速', haptic: '震度',
        blur: '模糊', dark: '暗度', bright: '亮度', seekGrp: '進度條', ctrlGrp: '控制按鍵'
      },
      themes: {
        ocean: '深海藍', mono: '純白銀', gold: '香檳金', mint: '鼠尾草綠',
        lavender: '霧薰衣草', rose: '柔霧玫瑰', crimson: '復古緋紅', dynamic: '專輯取色'
      },
      profiles: {
        square_classic: '外螢幕經典', square_zoomed: '外螢幕放大',
        tall_classic: '直向經典', tall_zoomed: '直向放大',
        land_classic: '橫向經典', land_zoomed: '橫向放大'
      },
      anchors: {
        auto: '自動', top_left: '左上', top_right: '右上', left: '左側', right: '右側', bottom: '底部'
      },
      deadWax: { none: '無', spec: '規格', duration: '曲長', custom: '自訂' }
    },
    en: {
      waitingTitle: 'Waiting to Play',
      waitingSubtitle: 'Start playback on Spotify',
      waitingAnyDevice: 'Start playback on any Spotify device',
      unknownTrack: 'Unknown Track',
      demoSuffix: 'Demo',
      setupDesc: 'Connect Spotify to turn your phone, tablet, or desktop into a minimalist OLED turntable.',
      clientIdPlaceholder: 'Paste 32-char Client ID',
      redirectUriHead: 'Redirect URI (Spotify Dashboard)',
      copyShort: 'Copy',
      spotifyLoginBtn: 'Continue with Spotify',
      demoModeBtn: 'Try Demo Mode',
      hintDisc: 'Hold / Double-tap disc: Zoom',
      hintArm: 'Hold / Right-click tonearm: Appearance & Settings',
      hintTitle: 'Hold / Right-click title: Layout',
      catNames: ['Disc', 'Tonearm', 'Title', 'Controls', 'Lyrics', 'Gestures'],
      catProgress: 'Progress',
      catLayoutFallback: 'Layout',
      resetLabels: ['Reset Disc', 'Reset Tonearm', 'Reset Title', 'Reset Controls', 'Reset Lyrics', 'Reset Gestures'],
      resetProgress: 'Reset Progress Bar',
      resetCurrentTab: 'Reset Tab',
      tabNames: ['Backdrop', 'Theme', 'Display', 'Connect', 'Disc', 'Settings'],
      resetBg: 'Reset Backdrop',
      resetDisc: 'Reset Disc Finish',
      albumBackdrop: 'Album Backdrop',
      bgSub: ['Atmosphere', 'Framing'],
      bgOledHint: 'Pure OLED black is active. Enable to use album art as a frosted backdrop.',
      hdAlbumArt: 'HD Album Art (1000×1000)',
      hdArtOnHint: 'External HD artwork enabled. Turn off to revert if cover differs.',
      hdArtOffHint: 'Using Spotify artwork. Enable to fetch 1000×1000 HD covers.',
      themePrefix: 'Theme & Glass · ',
      burnInGuard: 'OLED Burn-in Guard',
      preview3s: 'Preview 3s',
      restoreBrightness: 'Restore',
      pureBlackIdle: 'Pure Black When Idle',
      burnInOnSeekOnly: 'Dims display, hides progress bar, and shifts pixels after 12s idle to protect OLED panels.',
      burnInOnFull: 'Dims display, hides controls, and shifts pixels after 12s idle to protect OLED panels.',
      burnInOffSeekOnly: 'Burn-in guard is off. Maintains full brightness for desk setup display.',
      burnInOffFull: 'Burn-in guard is off. Maintains full brightness and persistent controls.',
      vinylFinish: 'Vinyl Finish',
      deadWaxEtching: 'Dead-Wax Etching',
      sheenBreath: 'Subtle Sheen Breathing',
      translucentVinyl: 'Translucent Colored Vinyl',
      deadWaxArc: 'Run-out Groove Arc',
      deadWaxPlaceholder: 'Custom etching (e.g. QUIET VINYL)',
      connPremium: 'Connected to Spotify Premium (live sync & full remote controls)',
      connFree: 'Connected to Spotify (Display Sync Mode)',
      connDetecting: 'Connected to Spotify (detecting tier on playback)',
      connDemo: 'Offline Demo Mode. Switch to Spotify anytime.',
      pureViewMode: 'Display Mode (Hide Controls)',
      exitFullscreen: 'Exit Fullscreen (Esc)',
      enterFullscreen: 'Enter Fullscreen (Desk Setup)',
      iosFullscreenTip: 'On iPhone, use Safari "Add to Home Screen" for fullscreen',
      copyShareLink: 'Copy Friend Share Link',
      shareLinkCopied: 'Share link copied! Whitelisted friends can sign in directly.',
      copyPresetBtn: 'Copy Code',
      importPresetBtn: 'Import Code',
      presetCopiedToast: 'Compact preset code copied (QV2)',
      manualCopyPrompt: 'Copy preset code manually:',
      logoutSpotify: 'Log Out / Change Client ID',
      gotoSpotifyLogin: 'Sign In to Spotify',
      toggleTonearm: 'Show Tonearm',
      toggleLyrics: 'Synced Lyrics',
      toggleDiscScrub: 'Vinyl Scratch Scrubbing',
      toggleTonearmScrub: 'Tonearm Needle Drop',
      toggleHaptics: 'Tactile Haptics',
      gestureHint: 'Spin the disc to scrub or drag the tonearm to drop the needle. Changes apply on release without affecting long-press gestures.',
      sliderTip: 'Tap to enter value',
      rangePrefix: 'Range: ',
      cancel: 'Cancel',
      apply: 'Apply',
      unitOff: 'Off',
      unitSec: 's',
      importTitle: 'Import Preset Code',
      importSubtitle: 'Supports QV2 compact codes (Android & Web)',
      pasteClipboard: 'Paste from clipboard',
      importPlaceholder: 'Paste QV2:... or QV1:... preset code',
      clipboardEmpty: 'Clipboard is empty',
      pasteFallback: 'Long-press the box below to paste',
      importOk: 'Layout & appearance presets imported!',
      importFail: 'Invalid preset code. Please copy the full code.',
      settingsLangTitle: 'Language',
      langSystem: 'System',
      langZh: '繁體中文',
      langEn: 'English',
      settingsLangHint: 'System mode follows your browser locale automatically. Changes apply instantly.',
      openGestureGuide: 'Gesture Guide',
      guideTitle: 'Quiet Vinyl Gestures',
      guideSubtitle: 'Everything is hidden behind minimalist gestures. Reopen anytime in Tonearm → Settings.',
      guideDiscTitle: 'Hold or Double-tap Disc',
      guideDiscDesc: 'Toggle between Classic and borderless Zoom mode',
      guideArmTitle: 'Hold / Right-click Tonearm',
      guideArmDesc: 'Open backdrop, vinyl finish, themes, OLED guard, connection & language',
      guideTitleTitle: 'Hold / Right-click Title',
      guideTitleDesc: 'Open layout studio to fine-tune positions, sizes & synced lyrics',
      guideScrubTitle: 'Drag Tonearm / Spin Disc',
      guideScrubDesc: 'Drop the needle or scratch the disc to seek smoothly',
      guideGotIt: 'Get Started',
      toastRedirectCopied: 'Redirect URI copied',
      toastRedirectManual: 'Please copy the URL above manually',
      toastDemoEntered: 'Entered Demo Mode (hold tonearm to connect Spotify)',
      toastResetBg: 'Backdrop reset',
      toastResetDisc: 'Vinyl finish reset',
      toastResetGesture: 'Gestures reset',
      toastResetPrefix: 'Reset ',
      resetTargetNames: ['Disc', 'Tonearm', 'Title', 'Progress Bar', 'Controls', 'Lyrics'],
      toastClientIdNeeded: 'Please paste your Spotify Client ID first',
      toastHttpsNeeded: 'Spotify login requires HTTPS',
      toastLoginCancelled: 'Spotify login cancelled',
      toastAuthExpired: 'Session expired. Please sign in again.',
      toastLoginSuccess: 'Connected to Spotify',
      toastLoginFailedPrefix: 'Login failed: ',
      toastLoginCheckFallback: 'Please check Client ID & Redirect URI',
      toastNetError: 'Network error. Please try again.',
      toastTokenExpired: 'Spotify session expired. Please sign in again.',
      toastNotWhitelisted: 'Account not in developer allowlist. Check Spotify Dashboard.',
      toastSwitchedFree: 'Switched to Display Sync Mode',
      toastActionUnsupported: 'Action not supported in current playback state',
      toastNoActiveDevice: 'No active Spotify device found. Start playback first.',
      lbl: {
        size: 'Size', zoom: 'Zoom', h: 'Horizontal', v: 'Vertical', angle: 'Angle', margin: 'Margin',
        seekY: 'Bar Position', seekW: 'Bar Width', ctrlY: 'Controls Position', ctrlS: 'Controls Scale',
        alpha: 'Opacity', gap: 'Line Gap', weight: 'Weight', scrub: 'Scrub Speed', haptic: 'Haptics',
        blur: 'Blur', dark: 'Dimming', bright: 'Idle Brightness', seekGrp: 'Progress Bar', ctrlGrp: 'Controls'
      },
      themes: {
        ocean: 'Deep Ocean', mono: 'Pure Silver', gold: 'Champagne Gold', mint: 'Sage Green',
        lavender: 'Misty Lavender', rose: 'Dusty Rose', crimson: 'Vintage Crimson', dynamic: 'Album Accent'
      },
      profiles: {
        square_classic: 'Cover Classic', square_zoomed: 'Cover Zoom',
        tall_classic: 'Portrait', tall_zoomed: 'Portrait Zoom',
        land_classic: 'Landscape', land_zoomed: 'Landscape Zoom'
      },
      anchors: {
        auto: 'Auto', top_left: 'Top Left', top_right: 'Top Right', left: 'Left', right: 'Right', bottom: 'Bottom'
      },
      deadWax: { none: 'Off', spec: 'Spec', duration: 'Length', custom: 'Custom' }
    }
  };

  function getLangMode() {
    return localStorage.getItem('qv_lang') || 'system';
  }

  function isEnglishActive() {
    const mode = (typeof state !== 'undefined' && state.langMode) ? state.langMode : getLangMode();
    if (mode === 'en') return true;
    if (mode === 'zh') return false;
    return !(navigator.language || '').toLowerCase().startsWith('zh');
  }

  function L() {
    return isEnglishActive() ? I18N.en : I18N.zh;
  }

  function applyStaticLocale() {
    const t = L();
    document.documentElement.lang = isEnglishActive() ? 'en' : 'zh-Hant';
    const desc = document.querySelector('.setup-desc');
    if (desc) desc.textContent = t.setupDesc;
    const cidIn = document.getElementById('clientIdInput');
    if (cidIn) cidIn.placeholder = t.clientIdPlaceholder;
    const uriHeadSpan = document.querySelector('.setup-uri-head > span');
    if (uriHeadSpan) uriHeadSpan.textContent = t.redirectUriHead;
    const copySpan = document.querySelector('#copyRedirectBtn span');
    if (copySpan) copySpan.textContent = t.copyShort;
    const loginBtn = document.getElementById('spotifyLoginBtn');
    if (loginBtn) loginBtn.textContent = t.spotifyLoginBtn;
    const demoBtn = document.getElementById('demoModeBtn');
    if (demoBtn) demoBtn.textContent = t.demoModeBtn;
    const hints = document.querySelectorAll('.gesture-hints span');
    if (hints.length >= 3) {
      hints[0].textContent = t.hintDisc;
      hints[1].textContent = t.hintArm;
      hints[2].textContent = t.hintTitle;
    }
    const setTxt = (id, val) => { const el = document.getElementById(id); if (el) el.textContent = val; };
    setTxt('guideTitle', t.guideTitle);
    setTxt('guideSubtitle', t.guideSubtitle);
    setTxt('guideDiscTitle', t.guideDiscTitle);
    setTxt('guideDiscDesc', t.guideDiscDesc);
    setTxt('guideArmTitle', t.guideArmTitle);
    setTxt('guideArmDesc', t.guideArmDesc);
    setTxt('guideTitleTitle', t.guideTitleTitle);
    setTxt('guideTitleDesc', t.guideTitleDesc);
    setTxt('guideScrubTitle', t.guideScrubTitle);
    setTxt('guideScrubDesc', t.guideScrubDesc);
    setTxt('guideDismissBtn', t.guideGotIt);
    if (typeof state !== 'undefined' && state.track && state.track.key === 'waiting') {
      state.track.title = t.waitingTitle;
      state.track.artist = state.mode === 'spotify' ? t.waitingAnyDevice : t.waitingSubtitle;
      if (typeof trackTitleEl !== 'undefined' && trackTitleEl) trackTitleEl.textContent = state.track.title;
      if (typeof trackArtistEl !== 'undefined' && trackArtistEl) trackArtistEl.textContent = state.track.artist;
    }
  }


  const PREVIEW_LYRICS_ZH = {
    isSynced: true,
    isPreview: true,
    lines: [
      { timeMs: 0, text: '一個學測牲' },
      { timeMs: 3000, text: '心血來潮在學測前48天' },
      { timeMs: 6000, text: '搓了這個app' },
      { timeMs: 9000, text: APP_VERSION }
    ]
  };
  const PREVIEW_LYRICS_EN = {
    isSynced: true,
    isPreview: true,
    lines: [
      { timeMs: 0, text: 'A high school senior,' },
      { timeMs: 3000, text: '48 days before entrance exams,' },
      { timeMs: 6000, text: 'Built this app on a whim.' },
      { timeMs: 9000, text: APP_VERSION }
    ]
  };
  function getPreviewLyrics() {
    return isEnglishActive() ? PREVIEW_LYRICS_EN : PREVIEW_LYRICS_ZH;
  }

  const DEMO_LYRICS_MAP = {
    demo_1: {
      isSynced: true,
      lines: [
        { timeMs: 0, text: 'Warm vinyl crackle under midnight light' },
        { timeMs: 4200, text: 'Slow grooves turning quietly through the night' },
        { timeMs: 8800, text: 'Sweet like cherry wine on a summer breeze' },
        { timeMs: 13600, text: 'Spinning every memory with analog ease' },
        { timeMs: 18400, text: 'Hold the needle steady as the room stays still' },
        { timeMs: 23400, text: 'Soft bass drifting past the windowsill' },
        { timeMs: 28600, text: 'No rush at all, let the record play' },
        { timeMs: 34000, text: 'Fading all the city noise away' },
        { timeMs: 39600, text: 'Shadows stretching gentle on the matte black frame' },
        { timeMs: 45200, text: 'Whispering the chorus like a quiet flame' }
      ]
    },
    demo_2: {
      isSynced: true,
      lines: [
        { timeMs: 0, text: 'Midnight blue across the quiet glass' },
        { timeMs: 4500, text: 'Watching every glowing second pass' },
        { timeMs: 9200, text: 'Rhodes chords floating in the amber air' },
        { timeMs: 14200, text: 'Only soft percussion lingering there' },
        { timeMs: 19400, text: 'Let the stylus trace the outer ring' },
        { timeMs: 24800, text: 'Hear the midnight lounge begin to sing' },
        { timeMs: 30200, text: 'Deep blue silence in a velvet room' },
        { timeMs: 35800, text: 'Turning every shadow into quiet bloom' }
      ]
    },
    demo_3: {
      isSynced: true,
      lines: [
        { timeMs: 0, text: 'Velvet dusk is settling on the floor' },
        { timeMs: 4400, text: 'Analog tape humming softly by the door' },
        { timeMs: 9000, text: 'Golden hour fading into crimson shade' },
        { timeMs: 14000, text: 'Every little note is effortlessly played' },
        { timeMs: 19200, text: 'Stay inside the rhythm while the dusk turns deep' },
        { timeMs: 24600, text: 'Keep the turntable turning while the streetlights sleep' }
      ]
    }
  };

  const lyricsCache = new Map();
  const lyricsFailedKeys = new Set();

  function sanitizeArtistForLyrics(artist) {
    return String(artist || '')
      .split('•')[0]
      .split('·')[0]
      .split(',')[0]
      .split('&')[0]
      .replace(/ - Topic$/i, '')
      .trim();
  }

  function stripTitleSuffixForLyrics(title) {
    return String(title || '')
      .replace(/\s*[(\[].*?[)\]]/g, '')
      .replace(/\s+-\s+.*$/, '')
      .trim();
  }

  function parseLrcText(raw) {
    const out = [];
    const timeRegex = /\[(\d{1,3}):(\d{2})(?:[.:](\d{1,3}))?\]/g;
    const metaRegex = /^\[(ti|ar|al|by|offset|re|ve|length):.*\]$/i;
    for (const rawLine of String(raw || '').split(/\r?\n/)) {
      const trimmed = rawLine.trim();
      if (!trimmed || metaRegex.test(trimmed)) continue;
      const matches = [...trimmed.matchAll(timeRegex)];
      if (!matches.length) continue;
      const text = trimmed.replace(timeRegex, '').trim();
      if (!text) continue;
      for (const m of matches) {
        const min = parseInt(m[1], 10);
        const sec = parseInt(m[2], 10);
        const frac = m[3] || '';
        const ms = frac.length === 0 ? 0
          : frac.length === 1 ? parseInt(frac, 10) * 100
          : frac.length === 2 ? parseInt(frac, 10) * 10
          : parseInt(frac.slice(0, 3), 10);
        if (!Number.isNaN(min) && !Number.isNaN(sec) && !Number.isNaN(ms)) {
          out.push({ timeMs: min * 60000 + sec * 1000 + ms, text });
        }
      }
    }
    out.sort((a, b) => a.timeMs - b.timeMs);
    return out;
  }

  function parseLrclibObject(obj, durationMs) {
    if (!obj || obj.instrumental) return null;
    const synced = typeof obj.syncedLyrics === 'string' ? obj.syncedLyrics.trim() : '';
    if (synced) {
      const parsed = parseLrcText(synced);
      if (parsed.length > 0) return { lines: parsed, isSynced: true };
    }
    const plain = typeof obj.plainLyrics === 'string' ? obj.plainLyrics.trim() : '';
    if (plain) {
      const rawLines = plain.split(/\r?\n/).map((s) => s.trim()).filter(Boolean);
      if (rawLines.length > 0) {
        const dur = Math.max(durationMs || 1, rawLines.length * 3000);
        const step = dur / rawLines.length;
        return {
          isSynced: false,
          lines: rawLines.map((text, idx) => ({ timeMs: Math.round(idx * step), text }))
        };
      }
    }
    return null;
  }

  async function fetchLrclibJson(url) {
    try {
      const res = await fetch(url, { headers: { Accept: 'application/json' } });
      if (!res.ok) return null;
      return await res.json();
    } catch (_) {
      return null;
    }
  }

  async function fetchLyricsForTrack(trackKey, title, artist, durationMs) {
    if (!trackKey || trackKey === 'waiting') return null;
    if (DEMO_LYRICS_MAP[trackKey]) return DEMO_LYRICS_MAP[trackKey];
    if (lyricsCache.has(trackKey)) return lyricsCache.get(trackKey);
    if (lyricsFailedKeys.has(trackKey)) return null;

    const cleanTitle = String(title || '').trim();
    const cleanArtist = sanitizeArtistForLyrics(artist);
    if (!cleanTitle) return null;

    const durationSec = durationMs > 10000 ? Math.round(durationMs / 1000) : null;

    const trySearch = async (tName, aName) => {
      const url = aName
        ? `https://lrclib.net/api/search?track_name=${encodeURIComponent(tName)}&artist_name=${encodeURIComponent(aName)}`
        : `https://lrclib.net/api/search?q=${encodeURIComponent(tName)}`;
      const arr = await fetchLrclibJson(url);
      if (!Array.isArray(arr) || arr.length === 0) return null;
      let bestSynced = null;
      let bestDiff = Infinity;
      let bestPlain = null;
      for (const obj of arr.slice(0, 8)) {
        if (!obj || obj.instrumental) continue;
        const s = typeof obj.syncedLyrics === 'string' ? obj.syncedLyrics.trim() : '';
        const p = typeof obj.plainLyrics === 'string' ? obj.plainLyrics.trim() : '';
        if (s) {
          const objDur = typeof obj.duration === 'number' ? Math.round(obj.duration) : -1;
          const diff = (durationSec !== null && objDur > 0) ? Math.abs(objDur - durationSec) : 0;
          if (!bestSynced || diff < bestDiff) {
            bestSynced = obj;
            bestDiff = diff;
          }
        } else if (!bestPlain && p) {
          bestPlain = obj;
        }
      }
      return parseLrclibObject(bestSynced || bestPlain, durationMs);
    };

    let result = null;
    if (cleanArtist) {
      let exactUrl = `https://lrclib.net/api/get?track_name=${encodeURIComponent(cleanTitle)}&artist_name=${encodeURIComponent(cleanArtist)}`;
      if (durationSec !== null) exactUrl += `&duration=${durationSec}`;
      const exactObj = await fetchLrclibJson(exactUrl);
      result = parseLrclibObject(exactObj, durationMs);
    }
    if (!result) {
      result = await trySearch(cleanTitle, cleanArtist);
    }
    if (!result) {
      const stripped = stripTitleSuffixForLyrics(cleanTitle);
      if (stripped && stripped.toLowerCase() !== cleanTitle.toLowerCase()) {
        result = await trySearch(stripped, cleanArtist);
      }
    }

    if (result && result.lines.length > 0) {
      if (lyricsCache.size > 48) lyricsCache.clear();
      lyricsCache.set(trackKey, result);
      return result;
    }
    lyricsFailedKeys.add(trackKey);
    return null;
  }

  function findActiveLyricIndex(data, positionMs, durationMs) {
    if (!data || !data.lines || data.lines.length === 0) return -1;
    if (data.isPreview) return 1;
    const lines = data.lines;
    if (!data.isSynced) {
      const dur = Math.max(1, durationMs || 1);
      const ratio = clamp(positionMs / dur, 0, 0.9999);
      return clamp(Math.floor(ratio * lines.length), 0, lines.length - 1);
    }
    const targetMs = positionMs + 140;
    let lo = 0;
    let hi = lines.length - 1;
    let ans = -1;
    while (lo <= hi) {
      const mid = (lo + hi) >> 1;
      if (lines[mid].timeMs <= targetMs) {
        ans = mid;
        lo = mid + 1;
      } else {
        hi = mid - 1;
      }
    }
    return ans;
  }

  // =========================================================================
  // 5. Spotify Web API PKCE 授權與播放控制（零後端、純 HTTPS）
  // =========================================================================
  const DEFAULT_CLIENT_ID = '';
  const REDIRECT_URI = window.location.origin + window.location.pathname.replace(/index\.html$/, '');
  const SPOTIFY_SCOPES = 'user-read-private user-read-playback-state user-modify-playback-state user-read-currently-playing';

  function setSafeCookie(name, val, maxAgeSec = 600) {
    try {
      document.cookie = `${name}=${encodeURIComponent(val)}; Max-Age=${maxAgeSec}; Path=/; SameSite=Lax; Secure`;
    } catch (_) {}
  }
  function getSafeCookie(name) {
    try {
      const m = document.cookie.match(new RegExp('(?:^|; )' + name + '=([^;]*)'));
      return m ? decodeURIComponent(m[1]) : '';
    } catch (_) { return ''; }
  }

  let inFlightRefresh = null;

  const spotifyAuth = {
    getClientId() {
      const saved = (localStorage.getItem('qv_spotify_client_id') || getSafeCookie('qv_cid') || '').trim();
      return saved || DEFAULT_CLIENT_ID;
    },
    setClientId(id) {
      const clean = id.trim();
      if (clean) {
        localStorage.setItem('qv_spotify_client_id', clean);
        setSafeCookie('qv_cid', clean, 60 * 60 * 24 * 365);
      }
    },
    getToken() { return localStorage.getItem('qv_spotify_access_token') || ''; },
    getRefreshToken() { return localStorage.getItem('qv_spotify_refresh_token') || ''; },
    getExpiresAt() { return Number(localStorage.getItem('qv_spotify_expires_at') || '0'); },
    isLoggedIn() { return Boolean(this.getToken() && this.getClientId()); },
    saveTokens(data) {
      if (data.access_token) localStorage.setItem('qv_spotify_access_token', data.access_token);
      if (data.refresh_token) localStorage.setItem('qv_spotify_refresh_token', data.refresh_token);
      if (data.expires_in) {
        localStorage.setItem('qv_spotify_expires_at', String(Date.now() + data.expires_in * 1000));
      }
    },
    logout() {
      localStorage.removeItem('qv_spotify_access_token');
      localStorage.removeItem('qv_spotify_refresh_token');
      localStorage.removeItem('qv_spotify_expires_at');
      localStorage.removeItem('qv_spotify_code_verifier');
      localStorage.removeItem('qv_spotify_tier');
    },
    async startLogin(clientId) {
      const cleanId = clientId.trim();
      if (!cleanId) {
        showToast(L().toastClientIdNeeded);
        return;
      }
      if (!window.crypto || !window.crypto.subtle) {
        showToast(L().toastHttpsNeeded);
        return;
      }
      this.setClientId(cleanId);
      const chars = 'ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz0123456789-._~';
      const bytes = new Uint8Array(64);
      window.crypto.getRandomValues(bytes);
      let verifier = '';
      for (const b of bytes) verifier += chars[b % chars.length];
      localStorage.setItem('qv_spotify_code_verifier', verifier);
      try { sessionStorage.setItem('qv_spotify_code_verifier', verifier); } catch (_) {}
      setSafeCookie('qv_pkce', verifier, 900);

      const digest = await window.crypto.subtle.digest('SHA-256', new TextEncoder().encode(verifier));
      const challenge = btoa(String.fromCharCode(...new Uint8Array(digest)))
        .replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, '');

      const params = new URLSearchParams({
        client_id: cleanId,
        response_type: 'code',
        redirect_uri: REDIRECT_URI,
        code_challenge_method: 'S256',
        code_challenge: challenge,
        scope: SPOTIFY_SCOPES
      });
      window.location.href = `https://accounts.spotify.com/authorize?${params.toString()}`;
    },
    async handleCallbackIfPresent() {
      const url = new URL(window.location.href);
      const sharedClientId = url.searchParams.get('client_id');
      if (sharedClientId) {
        this.setClientId(sharedClientId);
        url.searchParams.delete('client_id');
        window.history.replaceState({}, '', url.pathname + (url.search || ''));
      }

      const error = url.searchParams.get('error');
      if (error) {
        url.searchParams.delete('error');
        window.history.replaceState({}, '', url.pathname);
        showToast(L().toastLoginCancelled);
        return false;
      }

      const code = url.searchParams.get('code');
      if (!code) return false;

      url.searchParams.delete('code');
      url.searchParams.delete('state');
      window.history.replaceState({}, '', url.pathname);

      const verifier = localStorage.getItem('qv_spotify_code_verifier') || sessionStorage.getItem('qv_spotify_code_verifier') || getSafeCookie('qv_pkce');
      const clientId = this.getClientId();
      if (!verifier || !clientId) {
        showToast(L().toastAuthExpired);
        return false;
      }

      try {
        const res = await fetch('https://accounts.spotify.com/api/token', {
          method: 'POST',
          headers: { 'Content-Type': 'application/x-www-form-urlencoded' },
          body: new URLSearchParams({
            client_id: clientId,
            grant_type: 'authorization_code',
            code,
            redirect_uri: REDIRECT_URI,
            code_verifier: verifier
          })
        });
        const data = await res.json();
        if (!res.ok || !data.access_token) {
          showToast(`${L().toastLoginFailedPrefix}${data.error_description || data.error || L().toastLoginCheckFallback}`);
          return false;
        }
        this.saveTokens(data);
        localStorage.removeItem('qv_spotify_code_verifier');
        showToast(L().toastLoginSuccess);
        return true;
      } catch (_) {
        showToast(L().toastNetError);
        return false;
      }
    },
    async ensureValidToken() {
      const token = this.getToken();
      if (!token) return null;
      if (Date.now() < this.getExpiresAt() - 90000) return token;
      return this.refreshAccessToken();
    },
    async refreshAccessToken() {
      if (inFlightRefresh) return inFlightRefresh;
      const refreshToken = this.getRefreshToken();
      const clientId = this.getClientId();
      if (!refreshToken || !clientId) return { token: null, revoked: true };
      inFlightRefresh = (async () => {
        try {
          const res = await fetch('https://accounts.spotify.com/api/token', {
            method: 'POST',
            headers: { 'Content-Type': 'application/x-www-form-urlencoded' },
            body: new URLSearchParams({
              client_id: clientId,
              grant_type: 'refresh_token',
              refresh_token: refreshToken
            })
          });
          let data = {};
          try { data = await res.json(); } catch (_) {}
          if (res.ok && data.access_token) {
            this.saveTokens(data);
            return { token: data.access_token, revoked: false };
          }
          const revoked = res.status === 400 && (data.error === 'invalid_grant' || data.error === 'invalid_client');
          return { token: null, revoked };
        } catch (_) {
          return { token: null, revoked: false };
        } finally {
          inFlightRefresh = null;
        }
      })();
      return inFlightRefresh;
    },
    async api(endpoint, method = 'GET') {
      let token = this.getToken();
      if (!token) return { status: 401, revoked: true, data: null };
      if (Date.now() >= this.getExpiresAt() - 90000) {
        const refreshed = await this.refreshAccessToken();
        if (refreshed.token) token = refreshed.token;
        else if (refreshed.revoked) return { status: 401, revoked: true, data: null };
      }

      const doFetch = (tk) => fetch(`https://api.spotify.com/v1${endpoint}`, {
        method,
        headers: { Authorization: `Bearer ${tk}` }
      });

      try {
        let res = await doFetch(token);
        if (res.status === 401) {
          const refreshed = await this.refreshAccessToken();
          if (refreshed.token) {
            res = await doFetch(refreshed.token);
          } else {
            return { status: 401, revoked: refreshed.revoked, data: null };
          }
        }
        if (res.status === 204) return { status: 204, revoked: false, data: null };
        let data = null;
        try { data = await res.json(); } catch (_) {}
        return { status: res.status, revoked: false, data };
      } catch (_) {
        return { status: 0, revoked: false, data: null };
      }
    }
  };

  // =========================================================================
  // 6. 應用程式全域狀態
  // =========================================================================
  const state = {
    mode: 'setup', // 'spotify' | 'demo' | 'setup'
    spotifyTier: localStorage.getItem('qv_spotify_tier') || 'unknown', // 'unknown' | 'premium' | 'free'
    premiumProbeState: 'idle', // 'idle' | 'need_probe' | 'probing' | 'done'
    freeUiOverride: localStorage.getItem('qv_free_ui_preview') === '1',
    demoIndex: 0,
    isZoomed: localStorage.getItem('qv_zoomed') === '1',
    selectedThemeId: localStorage.getItem('qv_theme_id') || 'dynamic',
    langMode: localStorage.getItem('qv_lang') || 'system',
    tunings: loadAllTunings(),
    hdArtEnabled: localStorage.getItem('qv_hd_art') === '1',
    bgConfig: loadJson('qv_bg_config', {
      enabled: false,
      blurDp: 58,
      darkness: 0.65,
      zoom: 1.12,
      panX: 0,
      panY: 0
    }),
    burnInConfig: loadJson('qv_burnin_config', {
      enabled: true,
      idleBrightness: 0.22,
      pureBlackIdle: false
    }),
    gestureConfig: loadJson('qv_gesture_config', {
      discScrubEnabled: true,
      tonearmScrubEnabled: true,
      discScrubSecPerRev: 30,
      hapticsEnabled: true,
      hapticStrength: 40
    }),
    discStyleConfig: loadJson('qv_disc_style', {
      sheenBreath: true,
      translucentVinyl: false,
      deadWaxArc: true,
      deadWaxMode: 'none', // 'none' | 'spec' | 'duration' | 'custom'
      deadWaxCustom: 'QUIET VINYL'
    }),

    // 目前曲目狀態
    track: {
      key: 'waiting',
      title: '等待播放中',
      artist: '請在 Spotify 開啟音樂播放',
      art: null,
      artId: '',
      artUrl: '',
      spotifyArtUrl: '',
      isPlaying: false,
      positionMs: 0,
      durationMs: 1,
      lastUpdatePerf: performance.now()
    },

    // 播放進度與拖動防閃回
    progressRatio: 0,
    isDraggingSeek: false,
    canvasScrubMode: null, // null | 'disc' | 'tonearm'
    dragProgressRatio: 0,
    pendingSeekTargetMs: null,
    pendingSeekStartPerf: 0,
    wasPlayingBeforeSeek: false,
    pendingPlayState: null,
    pendingPlayUntil: 0,
    controlVersion: 0,

    // 切歌動畫狀態
    slideDirection: 1,
    activeSlideDir: 1,
    outgoingTrack: null,
    isSwitchingTrack: false,
    switchPhase: 'idle', // 'idle' | 'shrink' | 'slide'
    switchStartPerf: 0,
    outgoingScale: 1,
    slideProgress: 1,

    // 黑膠旋轉（含物理慣性啟停速度與落針觸覺狀態）與防烙印
    rotationDeg: 0,
    spinSpeed: 0,
    wasTonearmLanded: false,
    hasUserInteracted: false,
    lastTouchMs: Date.now(),
    isIdle: false,
    isPreviewingBrightness: false,
    previewTimer: null,
    shiftTargetX: 0,
    shiftTargetY: 0,
    shiftX: 0,
    shiftY: 0,

    // 面板狀態
    showLayoutPanel: false,
    showAppearancePanel: false,
    layoutCategory: 0,
    appearanceTab: 0,
    bgCategory: 0,
    layoutDockTop: false,
    appearanceDockTop: false,

    // 背景平滑切換狀態
    bgStableArt: null,
    bgStableArtId: '',
    bgPrevBlurred: null,
    bgCurrBlurred: null,
    bgCurrSourceId: '',
    bgCrossfadeStart: 0,
    bgCrossfade: 1,
    bgMasterAlpha: 0,

    // 主題平滑補間
    themeCurr: paletteToRgbMap((THEME_PRESETS.find((p) => p.id === 'mono') || THEME_PRESETS[1]).colors),
    themeTarget: paletteToRgbMap((THEME_PRESETS.find((p) => p.id === 'mono') || THEME_PRESETS[1]).colors),

    // 彈簧平滑狀態（唱片、唱臂與所有文字／進度條／按鍵／歌詞佈局同步補間）
    zoomSpringUntil: 0,
    spring: {
      discSize: { v: 220, vel: 0 },
      centerX: { v: 200, vel: 0 },
      centerY: { v: 300, vel: 0 },
      armAnchor: { v: 318, vel: 0 },
      armScale: { v: 1, vel: 0 },
      armSwing: { v: 106, vel: 0 },
      alignBias: { v: 0, vel: 0 },
      startPad: { v: 20, vel: 0 },
      endPad: { v: 20, vel: 0 },
      titleBottom: { v: 220, vel: 0 },
      titleMaxW: { v: 320, vel: 0 },
      titleSp: { v: 18, vel: 0 },
      artistSp: { v: 12.5, vel: 0 },
      seekBottom: { v: 126, vel: 0 },
      seekWidth: { v: 260, vel: 0 },
      ctrlBottom: { v: 68, vel: 0 },
      controlsScale: { v: 1, vel: 0 },
      lyricsBottom: { v: 182, vel: 0 },
      lyricsOffsetX: { v: 0, vel: 0 },
      lyricsMaxW: { v: 320, vel: 0 },
      lyricsScale: { v: 1, vel: 0 },
      lyricsAlpha: { v: 1, vel: 0 },
      lyricsOpen: { v: 1, vel: 0 },
      deltaCtrl: { v: 0, vel: 0 },
      deltaSeek: { v: 0, vel: 0 },
      deltaTitle: { v: 0, vel: 0 },
      deltaTitleScale: { v: 0, vel: 0 },
      baseTitleSp: { v: 18, vel: 0 },
      baseArtistSp: { v: 12.5, vel: 0 },
      titleScaleBase: { v: 1, vel: 0 },
      bottomShiftX: { v: 0, vel: 0 },
      initialized: false
    },

    // 視口幾何快取
    vw: window.innerWidth,
    vh: window.innerHeight,
    dpr: Math.min(window.devicePixelRatio || 1, 3),
    layoutMeta: null,
    wakeLock: null,

    // 同步歌詞狀態
    currentPositionMs: 0,
    lyricsData: null,
    lyricsTrackKey: '',
    lyricsFetchSeq: 0,
    renderedLyricsRef: null,
    renderedActiveIdx: -999,
    renderedLyricsSig: '',
    lyricSlotMap: new Map()
  };

  // DOM 參照
  const $ = (id) => document.getElementById(id);
  const canvas = $('stageCanvas');
  const ctx = canvas.getContext('2d');
  const playerStage = $('playerStage');
  const titleLayer = $('titleLayer');
  const titleHitbox = $('titleHitbox');
  const titleInner = $('titleInner');
  const trackTitleEl = $('trackTitle');
  const trackArtistEl = $('trackArtist');
  const lyricsLayer = $('lyricsLayer');
  const lyricsStage = $('lyricsStage');
  const seekLayer = $('seekLayer');
  const seekBar = $('seekBar');
  const seekFill = $('seekFill');
  const seekThumb = $('seekThumb');
  const controlsLayer = $('controlsLayer');
  const controlsScaleWrap = $('controlsScaleWrap');
  const controlsCapsule = $('controlsCapsule');
  const prevBtn = $('prevBtn');
  const playPauseBtn = $('playPauseBtn');
  const playIcon = $('playIcon');
  const pauseIcon = $('pauseIcon');
  const nextBtn = $('nextBtn');
  const dimOverlay = $('dimOverlay');
  const layoutPanel = $('layoutPanel');
  const layoutPanelTitle = $('layoutPanelTitle');
  const layoutDockBtn = $('layoutDockBtn');
  const layoutCloseBtn = $('layoutCloseBtn');
  const layoutCategoryTabs = $('layoutCategoryTabs');
  const layoutCtrlTabBtn = $('layoutCtrlTabBtn');
  const layoutGestureTabBtn = $('layoutGestureTabBtn');
  const layoutControlsBody = $('layoutControlsBody');
  const resetLayoutBtn = $('resetLayoutBtn');
  const appearancePanel = $('appearancePanel');
  const appearancePanelTitle = $('appearancePanelTitle');
  const appearanceResetBtn = $('appearanceResetBtn');
  const appearanceDockBtn = $('appearanceDockBtn');
  const appearanceCloseBtn = $('appearanceCloseBtn');
  const appearanceTabs = $('appearanceTabs');
  const appearanceBody = $('appearanceBody');
  const setupOverlay = $('setupOverlay');
  const clientIdInput = $('clientIdInput');
  const redirectUriDisplay = $('redirectUriDisplay');
  const copyRedirectBtn = $('copyRedirectBtn');
  const spotifyLoginBtn = $('spotifyLoginBtn');
  const demoModeBtn = $('demoModeBtn');
  const toastEl = $('toast');

  let toastTimer = null;
  function showToast(msg) {
    toastEl.textContent = msg;
    toastEl.classList.remove('hidden');
    clearTimeout(toastTimer);
    toastTimer = setTimeout(() => toastEl.classList.add('hidden'), 2600);
  }

  const IS_IOS = /iPad|iPhone|iPod/.test(navigator.userAgent || '') ||
    (navigator.platform === 'MacIntel' && navigator.maxTouchPoints > 1);
  if (IS_IOS) {
    document.documentElement.classList.add('is-ios');
  }

  function triggerHaptic(baseMs) {
    if (state.gestureConfig.hapticsEnabled === false) return;
    if (typeof navigator !== 'undefined' && typeof navigator.vibrate === 'function') {
      const strength = clamp(
        typeof state.gestureConfig.hapticStrength === 'number' ? state.gestureConfig.hapticStrength : 40,
        10,
        100
      );
      const scaled = Math.max(2, Math.round(baseMs * (strength / 100)));
      try { navigator.vibrate(scaled); } catch (_) {}
    }
  }

  function registerTouch() {
    state.hasUserInteracted = true;
    state.lastTouchMs = Date.now();
    if (state.isIdle) {
      state.isIdle = false;
      syncIdleVisuals();
    }
  }

  // =========================================================================
  // 7. 螢幕模式判斷與佈局計算（1:1 對齊 Android 版三態六組排版）
  // =========================================================================
  function computeLayoutTargets() {
    const realW = state.vw;
    const realH = state.vh;
    const minSide = Math.min(realW, realH);
    const maxSide = Math.max(realW, realH);
    const aspect = maxSide / Math.max(minSide, 1);

    const isSquare = aspect < 1.22 && minSide < 520;
    const isLandscape = !isSquare && realW > realH;
    const isLargeTablet = minSide >= 550;
    const compact = isSquare || isLandscape;
    const zoomed = state.isZoomed;

    // 全局單一等比畫布縮放（Canvas Scaler，與Android 0.17.03 LocalDensity 完全一致）
    const refW = isSquare ? 380 : (isLandscape ? 900 : 412);
    const refH = isSquare ? 380 : (isLandscape ? 412 : 900);
    const rw = realW / refW;
    const rh = realH / refH;
    const stageScale = clamp(
      isSquare ? Math.min(rw, rh) : (isLandscape ? (rh > rw ? Math.min(rh, rw * 1.10) : Math.min(rw, rh)) : Math.min(rw, rh)),
      0.72,
      2.40
    );
    const w = realW / stageScale;
    const h = realH / stageScale;

    const profileKey = isSquare
      ? (zoomed ? 'square_zoomed' : 'square_classic')
      : isLandscape
        ? (zoomed ? 'land_zoomed' : 'land_classic')
        : (zoomed ? 'tall_zoomed' : 'tall_classic');

    const t = state.tunings[profileKey] || defaultTuningFor(profileKey);
    const rawAnchor = t.zoomAnchor || 'auto';
    const effectiveAnchor = !zoomed
      ? 'none'
      : rawAnchor !== 'auto'
        ? rawAnchor
        : isLandscape
          ? 'top_left'
          : isSquare
            ? 'top_right'
            : 'right';

    // --- A. 唱片尺寸與圓心（在虛擬畫布內原生計算） ---
    let baseDiscSize;
    if (zoomed) {
      if (isLandscape) {
        if (effectiveAnchor === 'bottom') baseDiscSize = Math.min(w * 0.88, h * 1.48);
        else if (effectiveAnchor === 'left' || effectiveAnchor === 'right') baseDiscSize = Math.min(h * 1.38, w * 0.90);
        else baseDiscSize = Math.min(h * 1.42, w * 0.92);
      } else if (isSquare) {
        baseDiscSize = Math.min(w, h) * 1.66;
      } else {
        baseDiscSize = Math.min(w * 1.64, h * 0.68);
      }
    } else {
      if (isLandscape) baseDiscSize = Math.min(h * 0.80, w * 0.43);
      else if (isSquare) baseDiscSize = Math.min(w, h) * 0.37;
      else baseDiscSize = Math.min(w * 0.66, h * 0.34, 250);
    }

    let baseCenterX, baseCenterY;
    if (zoomed) {
      switch (effectiveAnchor) {
        case 'top_left':
          baseCenterX = isLandscape ? w * 0.34 : 0;
          baseCenterY = isLandscape ? h * 0.24 : 0;
          break;
        case 'top_right':
          baseCenterX = isLandscape ? w * 0.66 : w;
          baseCenterY = isLandscape ? h * 0.24 : 0;
          break;
        case 'left':
          baseCenterX = 0;
          baseCenterY = isLandscape ? h * 0.50 : h * 0.52;
          break;
        case 'bottom':
          baseCenterX = w * 0.50;
          baseCenterY = h * 1.02;
          break;
        case 'right':
        default:
          baseCenterX = w;
          baseCenterY = isLandscape ? h * 0.50 : h * 0.52;
          break;
      }
    } else {
      baseCenterX = isLandscape ? w * 0.305 : w / 2;
      baseCenterY = isLandscape ? h * 0.50 : (isSquare ? h * 0.295 : h * 0.36);
    }

    const discSize = Math.max(48, baseDiscSize * t.discScale);
    const centerX = baseCenterX + t.discOffsetX;
    const centerY = baseCenterY - t.discOffsetY;

    // --- B. 對齊與左右邊距（底部模式 +0 居中、左右平移不擠壓文字寬度） ---
    let alignBias = 0;
    if (zoomed) {
      if (effectiveAnchor === 'top_left' || effectiveAnchor === 'left') alignBias = 1;
      else if (effectiveAnchor === 'top_right' || effectiveAnchor === 'right') alignBias = -1;
      else alignBias = 0;
    }

    const cornerMargin = isSquare ? 16 : (isLandscape ? 32 : 24);
    const baseMargin = (zoomed && isSquare) ? 16 : (zoomed ? 24 : 20);
    let startPad, endPad;
    if (!zoomed) {
      if (isLandscape) {
        startPad = clamp(w * 0.56 + t.marginOffsetX, 0, Math.max(0, w * 0.80));
        endPad = clamp(28 - t.marginOffsetX * 0.5, 8, Math.max(8, w * 0.35));
      } else {
        const m = clamp(baseMargin + t.marginOffsetX, 0, Math.max(8, w * 0.42));
        startPad = m;
        endPad = m;
      }
    } else if (effectiveAnchor === 'bottom') {
      startPad = 20;
      endPad = 20;
    } else if (alignBias > 0.5) {
      startPad = 16;
      endPad = clamp((effectiveAnchor === 'top_left' ? cornerMargin : (isLandscape ? 32 : baseMargin)) + t.marginOffsetX, 0, Math.max(8, w * 0.55));
    } else if (alignBias < -0.5) {
      startPad = clamp((effectiveAnchor === 'top_right' ? cornerMargin : (isLandscape ? 32 : baseMargin)) + t.marginOffsetX, 0, Math.max(8, w * 0.55));
      endPad = 16;
    } else {
      const m = clamp(20 + t.marginOffsetX, 0, Math.max(8, w * 0.42));
      startPad = m;
      endPad = m;
    }
    const bottomShiftX = (zoomed && effectiveAnchor === 'bottom')
      ? clamp(t.marginOffsetX, -w * 0.42, w * 0.42)
      : 0;

    // --- C. 控制膠囊、進度條與歌名垂直位置 ---
    const landClassicSeek = Math.max(76, h * 0.50 - 13);
    const isCornerAnchor = effectiveAnchor === 'top_left' || effectiveAnchor === 'top_right';

    let baseCtrlB, baseSeekB, baseTitleB, baseSeekW;
    if (!zoomed) {
      if (isLandscape) {
        baseCtrlB = Math.max(12, landClassicSeek - 64);
        baseSeekB = landClassicSeek;
        baseTitleB = landClassicSeek + 40;
        baseSeekW = w * 0.34;
      } else if (isSquare) {
        baseCtrlB = h * 0.205;
        baseSeekB = h * 0.205 + 44;
        baseTitleB = h * 0.205 + 72;
        baseSeekW = w * 0.68;
      } else {
        baseCtrlB = 68;
        baseSeekB = 126;
        baseTitleB = h * 0.34;
        baseSeekW = w * 0.72;
      }
    } else if (effectiveAnchor === 'bottom') {
      const topCtrlBase = clamp(h * (isLandscape ? 0.58 : 0.60), 110, Math.max(110, h - 180));
      baseCtrlB = topCtrlBase;
      baseSeekB = topCtrlBase + (compact ? 48 : 58);
      baseTitleB = topCtrlBase + (compact ? 80 : 96);
      baseSeekW = isLandscape ? w * 0.40 : w * 0.70;
    } else if (isCornerAnchor) {
      baseCtrlB = cornerMargin;
      baseSeekB = cornerMargin + (compact ? 44 : 56);
      baseTitleB = cornerMargin + (compact ? 74 : 92);
      baseSeekW = isLandscape ? w * 0.30 : (isSquare ? w * 0.45 : w * 0.54);
    } else if (isLandscape) {
      baseCtrlB = Math.max(12, landClassicSeek - 64);
      baseSeekB = landClassicSeek;
      baseTitleB = landClassicSeek + 40;
      baseSeekW = w * 0.34;
    } else if (isSquare) {
      baseCtrlB = 14;
      baseSeekB = 58;
      baseTitleB = 86;
      baseSeekW = w * 0.45;
    } else {
      baseCtrlB = 56;
      baseSeekB = 114;
      baseTitleB = h * 0.68;
      baseSeekW = w * 0.54;
    }

    const lyricsEnabledNow = t.lyricsEnabled !== false;
    const hasActiveLyricsNow = !!(state.lyricsData || (state.showLayoutPanel ? getPreviewLyrics() : null));
    const isLyricsLayoutOpen = lyricsEnabledNow && hasActiveLyricsNow;
    const profileClosedDelta = lyricsClosedDeltaFor(profileKey, rawAnchor);

    const ctrlBottom = baseCtrlB + t.controlsOffsetY;
    const seekBottom = baseSeekB + t.seekOffsetY;
    const titleBottom = baseTitleB + t.titleOffsetY;
    const seekWidth = clamp(baseSeekW * t.seekWidthScale, 48, Math.max(48, w - 16));

    const titleMaxW = (zoomed && effectiveAnchor === 'bottom') ? (isLandscape ? w * 0.60 : w * 0.88)
      : (isLandscape && !zoomed) ? w * 0.38
      : (isLandscape && zoomed) ? w * 0.36
      : (zoomed && isSquare) ? w * 0.56
      : zoomed ? w * 0.72
      : w * 0.90;

    const baseTitleSp = (isLandscape && !zoomed) ? 21
      : (isLandscape && zoomed) ? 19
      : (zoomed && isSquare) ? 20
      : isSquare ? 17
      : zoomed ? 22
      : 18;

    const baseArtistSp = isLandscape ? 13
      : zoomed ? 13.5 : 12.5;

    let baseLyricsB;
    if (!zoomed) {
      if (isLandscape) baseLyricsB = landClassicSeek + 108;
      else if (isSquare) baseLyricsB = h * 0.205 + 124;
      else baseLyricsB = baseSeekB + 56;
    } else if (effectiveAnchor === 'bottom') {
      baseLyricsB = baseTitleB + 78;
    } else if (isCornerAnchor) {
      baseLyricsB = baseTitleB + 72;
    } else if (isLandscape) {
      baseLyricsB = landClassicSeek + 108;
    } else if (isSquare) {
      baseLyricsB = 136;
    } else {
      baseLyricsB = baseSeekB + 64;
    }

    const lyricsEnabled = t.lyricsEnabled !== false;
    const lyricsAlpha = clamp(typeof t.lyricsAlpha === 'number' ? t.lyricsAlpha : 1, 0.05, 1);
    const lyricsScale = clamp(typeof t.lyricsScale === 'number' ? t.lyricsScale : 1, 0.6, 1.6);
    const lyricsLineGap = clamp(typeof t.lyricsLineGap === 'number' ? t.lyricsLineGap : 10, 0, 36);
    const lyricsWeight = clamp(typeof t.lyricsWeight === 'number' ? Math.round(t.lyricsWeight) : 700, 300, 900);
    const lyricsOffsetX = typeof t.lyricsOffsetX === 'number' ? t.lyricsOffsetX : 0;
    const lyricsOffsetY = typeof t.lyricsOffsetY === 'number' ? t.lyricsOffsetY : 0;
    const lyricsBottom = clamp(baseLyricsB + lyricsOffsetY, 0, Math.max(0, h - 80));
    const lyricsMaxW = isLandscape ? w * 0.42
      : (zoomed && !isSquare) ? w * 0.84
      : isSquare ? w * 0.78
      : w * 0.86;

    return {
      isSquare, isLandscape, isLargeTablet, compact, zoomed, profileKey, effectiveAnchor, tuning: t,
      stageScale, stageW: w, stageH: h,
      baseCtrlB, baseSeekB, baseTitleB, baseLyricsB, bottomShiftX,
      discSize, centerX, centerY, alignBias, startPad, endPad,
      ctrlBottom, seekBottom, titleBottom, seekWidth, titleMaxW,
      baseTitleSp, baseArtistSp, titleScaleBase: t.titleScale,
      deltaCtrl: profileClosedDelta.controlsOffsetY,
      deltaSeek: profileClosedDelta.seekOffsetY,
      deltaTitle: profileClosedDelta.titleOffsetY,
      deltaTitleScale: profileClosedDelta.titleScale,
      isLyricsLayoutOpen,
      controlsScale: t.controlsScale,
      lyricsEnabled, lyricsAlpha, lyricsScale, lyricsLineGap, lyricsWeight,
      lyricsOffsetX, lyricsBottom, lyricsMaxW
    };
  }

  function applyDomLayout(meta) {
    if (playerStage) {
      playerStage.style.width = `${meta.stageW.toFixed(2)}px`;
      playerStage.style.height = `${meta.stageH.toFixed(2)}px`;
      playerStage.style.transform = `scale(${meta.stageScale.toFixed(4)})`;
    }
    const sp = state.spring;
    const openP = clamp(sp.initialized ? sp.lyricsOpen.v : (meta.isLyricsLayoutOpen ? 1 : 0), 0, 1);
    const closedFactor = 1 - openP;
    const baseCur = sp.initialized ? {
      alignBias: sp.alignBias.v,
      startPad: sp.startPad.v,
      endPad: sp.endPad.v,
      bottomShiftX: sp.bottomShiftX.v,
      titleBottom: sp.titleBottom.v,
      titleMaxW: sp.titleMaxW.v,
      baseTitleSp: sp.baseTitleSp.v,
      baseArtistSp: sp.baseArtistSp.v,
      titleScaleBase: sp.titleScaleBase.v,
      seekBottom: sp.seekBottom.v,
      seekWidth: sp.seekWidth.v,
      ctrlBottom: sp.ctrlBottom.v,
      deltaCtrl: sp.deltaCtrl.v,
      deltaSeek: sp.deltaSeek.v,
      deltaTitle: sp.deltaTitle.v,
      deltaTitleScale: sp.deltaTitleScale.v,
      controlsScale: sp.controlsScale.v,
      lyricsBottom: sp.lyricsBottom.v,
      lyricsOffsetX: sp.lyricsOffsetX.v,
      lyricsMaxW: sp.lyricsMaxW.v,
      lyricsScale: sp.lyricsScale.v,
      lyricsAlpha: sp.lyricsAlpha.v
    } : meta;
    const effScale = clamp(baseCur.titleScaleBase + baseCur.deltaTitleScale * closedFactor, 0.55, 1.80);
    const cur = {
      ...baseCur,
      lyricsOpenP: openP,
      titleBottom: clamp(baseCur.titleBottom + baseCur.deltaTitle * closedFactor, 4, Math.max(4, meta.stageH - 54)),
      seekBottom: clamp(baseCur.seekBottom + baseCur.deltaSeek * closedFactor, 0, Math.max(0, meta.stageH - 26)),
      ctrlBottom: clamp(baseCur.ctrlBottom + baseCur.deltaCtrl * closedFactor, 0, Math.max(0, meta.stageH - 52)),
      titleSp: baseCur.baseTitleSp * effScale,
      artistSp: baseCur.baseArtistSp * effScale
    };

    const normBias = clamp((cur.alignBias + 1) / 2, 0, 1);
    const availW = Math.max(0, meta.stageW - cur.startPad - cur.endPad);
    const justify = cur.alignBias < -0.35 ? 'flex-start' : cur.alignBias > 0.35 ? 'flex-end' : 'center';
    const textAlign = cur.alignBias < -0.35 ? 'left' : cur.alignBias > 0.35 ? 'right' : 'center';
    const alignItems = cur.alignBias < -0.35 ? 'flex-start' : cur.alignBias > 0.35 ? 'flex-end' : 'center';

    // 1. 歌名與歌手（連續水平＋垂直彈簧位移）
    titleHitbox.style.maxWidth = `${cur.titleMaxW.toFixed(1)}px`;
    titleHitbox.style.justifyContent = justify;
    titleInner.style.alignItems = alignItems;
    titleInner.style.textAlign = textAlign;
    trackTitleEl.style.fontSize = `${cur.titleSp.toFixed(2)}px`;
    trackTitleEl.style.fontWeight = (meta.zoomed || meta.isLandscape) ? '600' : '500';
    trackTitleEl.style.webkitLineClamp = (meta.zoomed || meta.isLandscape) ? '2' : '1';
    trackArtistEl.style.fontSize = `${cur.artistSp.toFixed(2)}px`;
    titleLayer.classList.toggle('text-shadow-on', state.bgConfig.enabled);

    const titleW = titleHitbox.offsetWidth || Math.min(cur.titleMaxW, availW);
    const titleX = cur.startPad + (availW - titleW) * normBias + state.shiftX + (cur.bottomShiftX || 0);
    const titleY = -cur.titleBottom + state.shiftY;
    titleLayer.style.transform = `translate3d(${titleX.toFixed(2)}px, ${titleY.toFixed(2)}px, 0)`;

    // 2. 進度條（連續寬度＋粗細比例＋水平／垂直彈簧位移）
    const seekW = cur.seekWidth;
    seekBar.style.width = `${seekW.toFixed(2)}px`;
    const seekX = cur.startPad + (availW - seekW) * normBias + state.shiftX + (cur.bottomShiftX || 0);
    const seekY = -cur.seekBottom + state.shiftY;
    seekLayer.style.transform = `translate3d(${seekX.toFixed(2)}px, ${seekY.toFixed(2)}px, 0)`;

    // 3. 控制膠囊（連續縮放＋水平／垂直彈簧位移）
    controlsCapsule.classList.toggle('compact', meta.compact);
    controlsCapsule.classList.toggle('soft-shadow', state.bgConfig.enabled);
    controlsScaleWrap.style.transformOrigin = '0% 50%';
    controlsScaleWrap.style.transform = `scale(${cur.controlsScale.toFixed(4)})`;
    const ctrlVisualW = (controlsCapsule.offsetWidth || 156) * cur.controlsScale;
    const ctrlX = cur.startPad + (availW - ctrlVisualW) * normBias + state.shiftX + (cur.bottomShiftX || 0);
    const ctrlY = -cur.ctrlBottom + state.shiftY;
    controlsLayer.style.transform = `translate3d(${ctrlX.toFixed(2)}px, ${ctrlY.toFixed(2)}px, 0)`;

    // 4. 同步歌詞（與上方元件同步彈簧過渡）
    updateLyricsView(meta, cur, normBias, availW, justify, textAlign);
  }

  function clearLyricsDom() {
    lyricsStage.innerHTML = '';
    state.lyricSlotMap.clear();
    state.renderedLyricsRef = null;
    state.renderedActiveIdx = -999;
    state.renderedLyricsSig = '';
  }

  function updateLyricsView(meta, cur, normBias, availW, justify, textAlign) {
    const activeData = state.lyricsData || (state.showLayoutPanel ? getPreviewLyrics() : null);
    const openP = clamp(typeof cur.lyricsOpenP === 'number' ? cur.lyricsOpenP : (meta.isLyricsLayoutOpen ? 1 : 0), 0, 1);
    const visibleAlpha = state.isSwitchingTrack ? 0 : openP;

    lyricsLayer.classList.remove('hidden');
    if (visibleAlpha <= 0.004) {
      lyricsLayer.style.opacity = '0';
      lyricsLayer.style.visibility = 'hidden';
      return;
    }

    const stageW = cur.lyricsMaxW;
    lyricsStage.style.width = `${stageW.toFixed(1)}px`;
    lyricsStage.style.maxWidth = `${stageW.toFixed(1)}px`;

    const glideOffset = (1 - openP) * 20;
    const lyricsX = cur.startPad + (availW - stageW) * normBias + state.shiftX + (cur.bottomShiftX || 0) + cur.lyricsOffsetX;
    const lyricsY = -cur.lyricsBottom + state.shiftY + glideOffset;
    lyricsLayer.style.visibility = 'visible';
    lyricsLayer.style.opacity = visibleAlpha.toFixed(3);
    lyricsLayer.style.transform = `translate3d(${lyricsX.toFixed(2)}px, ${lyricsY.toFixed(2)}px, 0)`;

    if (!activeData) return;
    lyricsLayer.classList.toggle('text-shadow-on', state.bgConfig.enabled);

    const s = cur.lyricsScale;
    const gap = meta.lyricsLineGap;
    const mainWeight = meta.lyricsWeight;
    const subWeight = clamp(mainWeight - 200, 200, 700);
    const baseFontPx = 20 * s;
    const originX = normBias * 100;

    const displayPosMs = state.isDraggingSeek
      ? state.dragProgressRatio * Math.max(1, state.track.durationMs)
      : state.currentPositionMs;
    const activeIdx = findActiveLyricIndex(activeData, displayPosMs, state.track.durationMs);

    const sig = `${activeIdx}|${s.toFixed(3)}|${gap.toFixed(1)}|${mainWeight}|${cur.lyricsAlpha.toFixed(3)}|${textAlign}|${originX.toFixed(1)}|${stageW.toFixed(1)}`;
    if (state.renderedLyricsRef === activeData && state.renderedLyricsSig === sig) {
      return;
    }

    if (state.renderedLyricsRef !== activeData) {
      clearLyricsDom();
      state.renderedLyricsRef = activeData;
    }

    const prevIdx = state.renderedActiveIdx;
    const isLineChange = prevIdx !== -999 && prevIdx !== activeIdx;
    state.renderedActiveIdx = activeIdx;
    state.renderedLyricsSig = sig;

    const startIdx = Math.max(0, activeIdx - 2);
    const endIdx = Math.min(activeData.lines.length - 1, activeIdx + 3);
    const keepIndices = new Set();
    for (let i = startIdx; i <= endIdx; i++) keepIndices.add(i);

    for (const [idx, el] of state.lyricSlotMap.entries()) {
      if (!keepIndices.has(idx)) {
        el.remove();
        state.lyricSlotMap.delete(idx);
      }
    }

    // 從上到下四層大小：中 (0.76) -> 大 (1.00) -> 中 (0.76) -> 小 (0.56)
    const slotScale = (rel) => {
      if (rel === 0) return 1.00;
      if (rel === -1 || rel === 1) return 0.76;
      if (rel === 2) return 0.56;
      return 0.48;
    };
    const slotAlpha = (rel) => {
      if (rel === 0) return 0.98 * cur.lyricsAlpha;
      if (rel === -1) return 0.46 * cur.lyricsAlpha;
      if (rel === 1) return 0.48 * cur.lyricsAlpha;
      if (rel === 2) return 0.28 * cur.lyricsAlpha;
      return 0;
    };

    // 先建立／更新每個 slot 的文字內容與字級，以便量測當前主句是否折成兩行
    const newlyCreated = [];
    for (let idx = startIdx; idx <= endIdx; idx++) {
      const rel = idx - activeIdx;
      let slot = state.lyricSlotMap.get(idx);
      if (!slot) {
        slot = document.createElement('div');
        slot.className = 'lyric-slot';
        const txt = document.createElement('div');
        txt.className = 'lyric-text';
        txt.textContent = activeData.lines[idx].text;
        slot.appendChild(txt);
        slot.style.transition = 'none';
        slot.style.opacity = '0';
        lyricsStage.appendChild(slot);
        state.lyricSlotMap.set(idx, slot);
        newlyCreated.push({ slot, rel });
      }

      const txt = slot.firstChild;
      const isActive = rel === 0;
      txt.className = isActive ? 'lyric-text active-line' : 'lyric-text single-line';
      txt.style.fontSize = `${baseFontPx.toFixed(2)}px`;
      txt.style.fontWeight = String(isActive ? mainWeight : subWeight);
      txt.style.textAlign = textAlign;
      txt.style.opacity = isActive ? '1' : '0.94';

      slot.style.justifyContent = justify;
      slot.style.transformOrigin = `${originX}% 50%`;
    }

    // 外框固定預留主句兩行高度（絕不往上擠壓），內部依實際 1/2 行高靠上緊湊排列
    const activeSlot = state.lyricSlotMap.get(activeIdx);
    const activeMeasuredH = activeSlot ? activeSlot.offsetHeight : (baseFontPx * 1.34);
    const isActiveTwoLine = activeMeasuredH > baseFontPx * 1.9;

    const hPrev = baseFontPx * 1.24 * 0.76;
    const hCurr = baseFontPx * (isActiveTwoLine ? 2.58 : 1.28);
    const hCurrReserved = baseFontPx * 2.58;
    const hNext = baseFontPx * 1.24 * 0.76;
    const hNext2 = baseFontPx * 1.24 * 0.56;
    const gapBottom = gap * 0.85;

    const yPrev = hPrev / 2;
    const yCurr = hPrev + gap + hCurr / 2;
    const yNext = hPrev + gap + hCurr + gap + hNext / 2;
    const yNext2 = hPrev + gap + hCurr + gap + hNext + gapBottom + hNext2 / 2;
    const totalStageH = hPrev + gap + hCurrReserved + gap + hNext + gapBottom + hNext2;

    lyricsStage.style.height = `${totalStageH.toFixed(1)}px`;

    const slotCenterY = (rel) => {
      if (rel <= -2) return -hPrev / 2 - gap;
      if (rel === -1) return yPrev;
      if (rel === 0) return yCurr;
      if (rel === 1) return yNext;
      if (rel === 2) return yNext2;
      return totalStageH + hNext2 / 2 + gapBottom;
    };

    const slotOffsetX = (slot) => {
      const sw = Math.min(stageW, slot.offsetWidth || stageW);
      return (stageW - sw) * normBias;
    };
    const makeTransform = (slot, yCenter, sc) =>
      `translate3d(${slotOffsetX(slot).toFixed(2)}px, ${yCenter.toFixed(2)}px, 0) translateY(-50%) scale(${sc})`;

    // 設定新進場句子的起始停靠點（由下往上滑入），或初次直接就位
    for (const { slot, rel } of newlyCreated) {
      const initRel = prevIdx === -999 ? rel : (rel >= 0 ? rel + 1 : rel - 1);
      slot.style.transition = 'none';
      slot.style.transform = makeTransform(slot, slotCenterY(initRel), slotScale(initRel));
      slot.style.opacity = prevIdx === -999 ? slotAlpha(rel).toFixed(3) : '0';
    }

    // 更新既有的句子：切句時走平滑滾動動畫，縮放彈簧／拖動滑桿時逐幀跟隨無閃現
    const newSet = new Set(newlyCreated.map((n) => n.slot));
    for (let idx = startIdx; idx <= endIdx; idx++) {
      const rel = idx - activeIdx;
      const slot = state.lyricSlotMap.get(idx);
      if (!slot || newSet.has(slot)) continue;
      slot.style.transition = isLineChange ? '' : 'none';
      slot.style.transform = makeTransform(slot, slotCenterY(rel), slotScale(rel));
      slot.style.opacity = slotAlpha(rel).toFixed(3);
    }

    if (newlyCreated.length > 0) {
      void lyricsStage.offsetHeight;
      for (const { slot, rel } of newlyCreated) {
        slot.style.transition = isLineChange ? '' : 'none';
        slot.style.transform = makeTransform(slot, slotCenterY(rel), slotScale(rel));
        slot.style.opacity = slotAlpha(rel).toFixed(3);
      }
    }
  }

  function applyThemeCss(rgbMap) {
    const r = document.documentElement.style;
    r.setProperty('--accent', rgbToCss(rgbMap.accent));
    r.setProperty('--soft', rgbToCss(rgbMap.soft));
    r.setProperty('--muted', rgbToCss(rgbMap.muted));
    r.setProperty('--surface', rgbToCss(rgbMap.surface));
    r.setProperty('--play-pill', rgbToCss(rgbMap.playPill));
    r.setProperty('--track-bg', rgbToCss(rgbMap.trackBg));
    r.setProperty('--disc-light', rgbToCss(rgbMap.discLight));
    r.setProperty('--disc-mid', rgbToCss(rgbMap.discMid));
    r.setProperty('--disc-dark', rgbToCss(rgbMap.discDark));
  }

  function updateThemeTarget() {
    const preset = THEME_PRESETS.find((p) => p.id === state.selectedThemeId) || THEME_PRESETS[0];
    if (preset.isDynamic) {
      state.themeTarget = extractDynamicThemeRgb(state.track.art);
    } else {
      state.themeTarget = paletteToRgbMap(preset.colors);
    }
  }

  function isFreeTierRestricted() {
    return state.freeUiOverride || (state.mode === 'spotify' && state.spotifyTier === 'free');
  }

  let lastAppliedRestricted = null;

  function syncTierUi() {
    const restricted = isFreeTierRestricted();
    const changed = lastAppliedRestricted !== restricted;
    lastAppliedRestricted = restricted;
    controlsLayer.classList.toggle('hidden', restricted);
    seekBar.classList.toggle('readonly', restricted);
    seekBar.setAttribute('aria-disabled', restricted ? 'true' : 'false');
    seekBar.tabIndex = restricted ? -1 : 0;
    if (restricted) {
      if (state.isDraggingSeek || state.canvasScrubMode) {
        state.isDraggingSeek = false;
        state.canvasScrubMode = null;
        seekBar.classList.remove('dragging');
      }
      if (state.layoutCategory === 5) {
        state.layoutCategory = 0;
      }
    }
    if (changed && state.showLayoutPanel) {
      renderLayoutPanel();
    }
  }

  function setSpotifyTier(tier) {
    if (tier !== 'premium' && tier !== 'free' && tier !== 'unknown') return;
    const changed = state.spotifyTier !== tier;
    state.spotifyTier = tier;
    try {
      if (tier === 'unknown') localStorage.removeItem('qv_spotify_tier');
      else localStorage.setItem('qv_spotify_tier', tier);
    } catch (_) {}
    syncTierUi();
    if (changed && state.showAppearancePanel && (state.appearanceTab === 2 || state.appearanceTab === 3)) {
      renderAppearancePanel();
    }
  }

  function isPremiumRequiredError(status, data) {
    if (status !== 403) return false;
    const reason = String(data?.error?.reason || '').toUpperCase();
    const message = String(data?.error?.message || '');
    return reason === 'PREMIUM_REQUIRED' || /premium/i.test(message);
  }

  async function detectSpotifyTierFromProfile() {
    if (state.mode !== 'spotify') return;
    state.premiumProbeState = 'probing';
    const { status, data } = await spotifyAuth.api('/me');
    if (state.mode !== 'spotify') return;
    if (status === 200 && data && typeof data.product === 'string' && data.product.trim()) {
      const isPrem = data.product.trim().toLowerCase() === 'premium';
      setSpotifyTier(isPrem ? 'premium' : 'free');
      state.premiumProbeState = 'done';
      return;
    }
    // 2026 年 2 月起 Spotify 開發者模式已移除 /v1/me 的 product 欄位，改於播歌時做零干擾偵測
    state.premiumProbeState = 'need_probe';
  }

  async function probeSpotifyPremiumSilently(playerData) {
    if (state.mode !== 'spotify' || state.premiumProbeState !== 'need_probe') return;
    state.premiumProbeState = 'probing';

    const curRepeat = ['off', 'track', 'context'].includes(playerData?.repeat_state)
      ? playerData.repeat_state
      : 'off';
    const res1 = await spotifyAuth.api(`/me/player/repeat?state=${curRepeat}`, 'PUT');
    if (state.mode !== 'spotify') return;

    if (res1.status === 204 || res1.status === 200) {
      setSpotifyTier('premium');
      state.premiumProbeState = 'done';
      return;
    }
    if (isPremiumRequiredError(res1.status, res1.data)) {
      setSpotifyTier('free');
      state.premiumProbeState = 'done';
      return;
    }
    if (res1.status === 404) {
      state.premiumProbeState = 'need_probe';
      return;
    }

    // 若因播放清單限制回傳其他 403，改以目前相同的 shuffle 狀態補測一次
    if (res1.status === 403) {
      const curShuffle = Boolean(playerData?.shuffle_state);
      const res2 = await spotifyAuth.api(`/me/player/shuffle?state=${curShuffle}`, 'PUT');
      if (state.mode !== 'spotify') return;
      if (res2.status === 204 || res2.status === 200) {
        setSpotifyTier('premium');
      } else if (isPremiumRequiredError(res2.status, res2.data)) {
        setSpotifyTier('free');
      }
    }
    state.premiumProbeState = 'done';
  }

  function syncPlayPauseUi() {
    const playing = state.track.isPlaying;
    playPauseBtn.classList.toggle('playing', playing);
    playIcon.classList.toggle('hidden', playing);
    pauseIcon.classList.toggle('hidden', !playing);
  }

  function syncIdleVisuals() {
    const hideControls = state.isIdle && state.burnInConfig.enabled;
    seekLayer.style.opacity = hideControls ? '0' : '1';
    controlsLayer.style.opacity = hideControls ? '0' : '1';
    seekLayer.style.pointerEvents = hideControls ? 'none' : '';
    controlsLayer.style.pointerEvents = hideControls ? 'none' : '';

    let dimOpacity = 0;
    if (state.isPreviewingBrightness) {
      dimOpacity = clamp(1 - state.burnInConfig.idleBrightness, 0, 0.9);
    } else if (state.isIdle && state.burnInConfig.enabled) {
      dimOpacity = clamp(1 - state.burnInConfig.idleBrightness, 0, 0.9);
    }
    dimOverlay.style.opacity = dimOpacity.toFixed(3);
  }

  function syncBlurredBackground(forceImmediate = false) {
    if (!state.bgConfig.enabled || !state.bgStableArt) return;
    const generated = getBlurredArt(state.bgStableArt, state.bgStableArtId, state.bgConfig.blurDp);
    if (!generated) return;

    if (forceImmediate || !state.bgCurrBlurred || state.bgCurrSourceId === state.bgStableArtId) {
      state.bgCurrBlurred = generated;
      state.bgCurrSourceId = state.bgStableArtId;
      state.bgPrevBlurred = null;
      state.bgCrossfade = 1;
    } else {
      state.bgPrevBlurred = state.bgCurrBlurred;
      state.bgCurrBlurred = generated;
      state.bgCurrSourceId = state.bgStableArtId;
      state.bgCrossfade = 0;
      state.bgCrossfadeStart = performance.now();
    }
  }

  // =========================================================================
  // 8. 曲目更新與切歌滑動動畫
  // =========================================================================
  function commitTrackChange(newTrack) {
    const prev = state.track;
    const isRealSwitch = prev.key !== 'waiting' && newTrack.key !== 'waiting' && prev.key !== newTrack.key;

    if (isRealSwitch) {
      state.outgoingTrack = { ...prev };
      state.activeSlideDir = state.slideDirection;
      state.slideDirection = 1;
      state.isSwitchingTrack = true;
      state.switchPhase = 'shrink';
      state.switchStartPerf = performance.now();
      state.outgoingScale = 1;
      state.slideProgress = 0;
      state.pendingSeekTargetMs = null;

      titleInner.classList.add('fading');
      setTimeout(() => {
        trackTitleEl.textContent = newTrack.title;
        trackArtistEl.textContent = newTrack.artist;
        titleInner.classList.remove('fading');
      }, 160);
    } else {
      trackTitleEl.textContent = newTrack.title;
      trackArtistEl.textContent = newTrack.artist;
    }

    state.track = newTrack;
    syncPlayPauseUi();

    if (newTrack.art) {
      state.bgStableArt = newTrack.art;
      state.bgStableArtId = newTrack.artId;
      updateThemeTarget();
      syncBlurredBackground(false);
    } else {
      updateThemeTarget();
    }

    if (state.lyricsTrackKey !== newTrack.key) {
      state.lyricsTrackKey = newTrack.key;
      state.currentPositionMs = newTrack.positionMs || 0;
      const reqSeq = ++state.lyricsFetchSeq;
      if (newTrack.key === 'waiting') {
        state.lyricsData = null;
      } else if (DEMO_LYRICS_MAP[newTrack.key]) {
        state.lyricsData = DEMO_LYRICS_MAP[newTrack.key];
      } else if (lyricsCache.has(newTrack.key)) {
        state.lyricsData = lyricsCache.get(newTrack.key);
      } else {
        state.lyricsData = null;
        fetchLyricsForTrack(newTrack.key, newTrack.title, newTrack.artist, newTrack.durationMs)
          .then((data) => {
            if (state.lyricsFetchSeq === reqSeq && state.track.key === newTrack.key) {
              state.lyricsData = data;
            }
          });
      }
    }

    manageWakeLock();
  }

  const artImageCache = new Map();
  const hdArtUrlCache = new Map();

  function loadAlbumArtUrl(url, trackKey, isHd = false) {
    if (!url) return;
    const applyImg = (img) => {
      if (state.track.key !== trackKey) return;
      if (isHd && !state.hdArtEnabled) return;
      if (!isHd && state.hdArtEnabled) {
        const cachedHd = hdArtUrlCache.get(trackKey);
        if (cachedHd && state.track.artId === cachedHd) return;
      }
      state.track.art = img;
      state.track.artId = url;
      state.track.artUrl = url;
      state.bgStableArt = img;
      state.bgStableArtId = url;
      updateThemeTarget();
      syncBlurredBackground(false);
    };
    if (artImageCache.has(url)) {
      applyImg(artImageCache.get(url));
      return;
    }
    const img = new Image();
    img.crossOrigin = 'anonymous';
    img.onerror = () => {
      if (img.crossOrigin) {
        img.crossOrigin = '';
        img.src = url;
      }
    };
    img.onload = () => {
      if (artImageCache.size > 24) {
        artImageCache.delete(artImageCache.keys().next().value);
      }
      artImageCache.set(url, img);
      applyImg(img);
    };
    img.src = url;
  }

  function fetchHdArtUrl(trackKey, title, artist) {
    if (!title || title === '等待播放中') return Promise.resolve('');
    if (hdArtUrlCache.has(trackKey)) return Promise.resolve(hdArtUrlCache.get(trackKey));
    const cleanArtist = (artist || '').split(/[•·]/)[0].replace(/ - Topic$/i, '').trim();
    const query = `${title.trim()} ${cleanArtist}`.trim();
    if (!query) return Promise.resolve('');
    return new Promise((resolve) => {
      const cbName = `__qvHd_${Date.now()}_${Math.floor(Math.random() * 1e6)}`;
      const script = document.createElement('script');
      let settled = false;
      const finish = (url) => {
        if (settled) return;
        settled = true;
        try { delete window[cbName]; } catch (_) { window[cbName] = undefined; }
        if (script.parentNode) script.parentNode.removeChild(script);
        if (hdArtUrlCache.size > 40) hdArtUrlCache.delete(hdArtUrlCache.keys().next().value);
        hdArtUrlCache.set(trackKey, url || '');
        resolve(url || '');
      };
      const timer = setTimeout(() => finish(''), 5500);
      window[cbName] = (json) => {
        clearTimeout(timer);
        try {
          const raw = json && json.results && json.results[0] && json.results[0].artworkUrl100;
          finish(raw ? raw.replace('100x100bb', '1000x1000bb') : '');
        } catch (_) {
          finish('');
        }
      };
      script.onerror = () => { clearTimeout(timer); finish(''); };
      script.src = `https://itunes.apple.com/search?term=${encodeURIComponent(query)}&media=music&entity=song&limit=3&callback=${cbName}`;
      document.head.appendChild(script);
    });
  }

  async function maybeUpgradeTrackArt(trackKey, title, artist) {
    if (!state.hdArtEnabled || state.track.key !== trackKey) return;
    const hdUrl = await fetchHdArtUrl(trackKey, title, artist);
    if (hdUrl && state.hdArtEnabled && state.track.key === trackKey) {
      loadAlbumArtUrl(hdUrl, trackKey, true);
    }
  }

  function loadDemoTrack(index, direction = 1) {
    state.demoIndex = ((index % DEMO_TRACKS.length) + DEMO_TRACKS.length) % DEMO_TRACKS.length;
    const item = DEMO_TRACKS[state.demoIndex];
    state.slideDirection = direction;
    commitTrackChange({
      key: item.key,
      title: item.title,
      artist: item.artist.replace('展示模式', L().demoSuffix),
      art: item.art,
      artId: item.artId,
      artUrl: '',
      isPlaying: true,
      positionMs: 0,
      durationMs: item.durationMs,
      lastUpdatePerf: performance.now()
    });
  }

  // =========================================================================
  // 9. Spotify 輪詢與控制動作
  // =========================================================================
  let pollTimer = null;

  async function pollSpotifyPlayer() {
    if (state.mode !== 'spotify' || document.hidden) return;
    const reqVersion = state.controlVersion;
    const { status, revoked, data } = await spotifyAuth.api('/me/player');
    if (reqVersion !== state.controlVersion) return;
    if (status === 0) return;
    if (status === 401) {
      if (revoked) {
        spotifyAuth.logout();
        enterSetupMode();
        showToast(L().toastTokenExpired);
      }
      return;
    }
    if (status === 204 || !data || !data.item) {
      if (state.track.key !== 'waiting') {
        commitTrackChange({
          key: 'waiting',
          title: L().waitingTitle,
          artist: L().waitingAnyDevice,
          art: null,
          artId: '',
          artUrl: '',
          isPlaying: false,
          positionMs: 0,
          durationMs: 1,
          lastUpdatePerf: performance.now()
        });
      }
      return;
    }
    if (status === 403) {
      showToast(L().toastNotWhitelisted);
      return;
    }

    if (state.premiumProbeState === 'need_probe') {
      probeSpotifyPremiumSilently(data);
    }

    const item = data.item;
    const title = item.name || L().unknownTrack;
    const artist = (item.artists || []).map((a) => a.name).join(' · ') || item.show?.name || 'Spotify';
    const key = `${item.id || title}|${artist}`;
    const artUrl = (item.album?.images?.[0]?.url) || (item.images?.[0]?.url) || '';
    let isPlaying = Boolean(data.is_playing);
    if (state.pendingPlayState !== null) {
      if (isPlaying === state.pendingPlayState || performance.now() >= state.pendingPlayUntil) {
        state.pendingPlayState = null;
      } else {
        isPlaying = state.pendingPlayState;
      }
    }
    const posMs = Number(data.progress_ms || 0);
    const durMs = Math.max(1, Number(item.duration_ms || 1));

    const cachedHdUrl = state.hdArtEnabled ? (hdArtUrlCache.get(key) || '') : '';
    const preferredUrl = cachedHdUrl || artUrl;
    const cachedArt = preferredUrl ? (artImageCache.get(preferredUrl) || (state.track.key === key ? state.track.art : null)) : null;

    if (state.track.key !== key) {
      commitTrackChange({
        key,
        title,
        artist,
        art: cachedArt,
        artId: cachedArt ? preferredUrl : '',
        artUrl: preferredUrl,
        spotifyArtUrl: artUrl,
        isPlaying,
        positionMs: posMs,
        durationMs: durMs,
        lastUpdatePerf: performance.now()
      });
      if (preferredUrl && !cachedArt) loadAlbumArtUrl(preferredUrl, key, Boolean(cachedHdUrl));
      if (state.hdArtEnabled && !cachedHdUrl) maybeUpgradeTrackArt(key, title, artist);
    } else {
      state.track.isPlaying = isPlaying;
      state.track.positionMs = posMs;
      state.track.durationMs = durMs;
      state.track.spotifyArtUrl = artUrl;
      state.track.lastUpdatePerf = performance.now();
      syncPlayPauseUi();
      manageWakeLock();
      if (preferredUrl && !state.track.art) loadAlbumArtUrl(preferredUrl, key, Boolean(cachedHdUrl));
      if (state.hdArtEnabled && !hdArtUrlCache.has(key)) maybeUpgradeTrackArt(key, title, artist);
    }
  }

  function startSpotifyPolling() {
    clearInterval(pollTimer);
    syncTierUi();
    detectSpotifyTierFromProfile();
    pollSpotifyPlayer();
    pollTimer = setInterval(pollSpotifyPlayer, 1500);
  }

  async function runSpotifyControl(endpoint, method) {
    const { status, data } = await spotifyAuth.api(endpoint, method);
    if (status === 204 || status === 200) {
      if (state.spotifyTier !== 'premium') setSpotifyTier('premium');
      setTimeout(pollSpotifyPlayer, 650);
    } else if (isPremiumRequiredError(status, data)) {
      state.pendingPlayState = null;
      state.pendingSeekTargetMs = null;
      setSpotifyTier('free');
      showToast(L().toastSwitchedFree);
      setTimeout(pollSpotifyPlayer, 250);
    } else if (status === 403) {
      state.pendingPlayState = null;
      state.pendingSeekTargetMs = null;
      showToast(L().toastActionUnsupported);
      setTimeout(pollSpotifyPlayer, 350);
    } else if (status === 404) {
      state.pendingPlayState = null;
      state.pendingSeekTargetMs = null;
      showToast(L().toastNoActiveDevice);
    } else {
      setTimeout(pollSpotifyPlayer, 650);
    }
  }

  function actionTogglePlay() {
    if (isFreeTierRestricted()) return;
    registerTouch();
    state.pendingSeekTargetMs = null;
    if (state.mode === 'demo') {
      const now = performance.now();
      if (state.track.isPlaying) {
        state.track.positionMs += now - state.track.lastUpdatePerf;
        state.track.isPlaying = false;
      } else {
        state.track.isPlaying = true;
      }
      state.track.lastUpdatePerf = now;
      syncPlayPauseUi();
      manageWakeLock();
      return;
    }
    if (state.mode === 'spotify') {
      const nextPlaying = !state.track.isPlaying;
      state.controlVersion += 1;
      state.pendingPlayState = nextPlaying;
      state.pendingPlayUntil = performance.now() + 2600;
      state.wasPlayingBeforeSeek = false;
      state.track.isPlaying = nextPlaying;
      state.track.lastUpdatePerf = performance.now();
      syncPlayPauseUi();
      runSpotifyControl(nextPlaying ? '/me/player/play' : '/me/player/pause', 'PUT');
    }
  }

  function actionSkip(dir) {
    if (isFreeTierRestricted()) return;
    registerTouch();
    state.slideDirection = dir;
    if (state.mode === 'demo') {
      loadDemoTrack(state.demoIndex + dir, dir);
      return;
    }
    if (state.mode === 'spotify') {
      state.controlVersion += 1;
      state.pendingPlayState = null;
      runSpotifyControl(dir >= 0 ? '/me/player/next' : '/me/player/previous', 'POST');
    }
  }

  function actionSeek(ratio) {
    if (isFreeTierRestricted()) return;
    registerTouch();
    const targetMs = Math.round(clamp(ratio, 0, 1) * state.track.durationMs);
    if (state.mode === 'demo') {
      state.track.positionMs = targetMs;
      state.track.lastUpdatePerf = performance.now();
      state.progressRatio = ratio;
      return;
    }
    if (state.mode === 'spotify') {
      state.controlVersion += 1;
      state.pendingSeekTargetMs = targetMs;
      state.pendingSeekStartPerf = performance.now();
      state.progressRatio = ratio;
      runSpotifyControl(`/me/player/seek?position_ms=${targetMs}`, 'PUT');
    }
  }

  // =========================================================================
  // 10. 防止螢幕休眠（Screen Wake Lock API）
  // =========================================================================
  async function manageWakeLock() {
    if (!('wakeLock' in navigator)) return;
    const shouldLock = state.track.isPlaying && !document.hidden;
    try {
      if (shouldLock && !state.wakeLock) {
        state.wakeLock = await navigator.wakeLock.request('screen');
        state.wakeLock.addEventListener('release', () => { state.wakeLock = null; });
      } else if (!shouldLock && state.wakeLock) {
        await state.wakeLock.release();
        state.wakeLock = null;
      }
    } catch (_) {}
  }

  // =========================================================================
  // 11. 唱臂命中判定與繪製（1:1 移植自 VinylTonearm.kt）
  // =========================================================================
  function isPointOnTonearm(tx, ty, cx, cy, discSizePx, anchorDeg, tonearmScale, progress, isEngaged, hitRadius, actualSwingOverride = null) {
    const radius = Math.max(1, discSizePx / 2);
    const s = clamp(tonearmScale, 0.5, 1.6);
    const anchorRad = anchorDeg * Math.PI / 180;
    const orbitRadius = radius * 1.02;
    const pivotX = cx + orbitRadius * Math.cos(anchorRad);
    const pivotY = cy + orbitRadius * Math.sin(anchorRad);

    const swingOffset = actualSwingOverride !== null
      ? actualSwingOverride
      : (isEngaged ? (60 - 30 * clamp(progress, 0, 1)) : 106);
    const armAngleDeg = anchorDeg + 180 + swingOffset;
    const armRad = armAngleDeg * Math.PI / 180;
    const armLength = radius * 0.62 * s;
    const tipX = pivotX + armLength * Math.cos(armRad);
    const tipY = pivotY + armLength * Math.sin(armRad);

    // 延伸涵蓋唱頭針尖，讓手指抓住唱頭也能流暢拖曳
    const headRad = (armAngleDeg - 22) * Math.PI / 180;
    const headLen = clamp(radius * 0.11 * s, 10, 26);
    const endX = tipX + headLen * 0.65 * Math.cos(headRad);
    const endY = tipY + headLen * 0.65 * Math.sin(headRad);

    const dx = endX - pivotX;
    const dy = endY - pivotY;
    const lenSq = dx * dx + dy * dy;
    const t = lenSq > 0 ? clamp(((tx - pivotX) * dx + (ty - pivotY) * dy) / lenSq, 0, 1) : 0;
    const projX = pivotX + t * dx;
    const projY = pivotY + t * dy;
    const distSq = (tx - projX) * (tx - projX) + (ty - projY) * (ty - projY);
    return distSq <= hitRadius * hitRadius;
  }

  function computeTonearmProgressFromPoint(tx, ty, cx, cy, discSizePx, anchorDeg) {
    const radius = Math.max(1, discSizePx / 2);
    const anchorRad = anchorDeg * Math.PI / 180;
    const orbitRadius = radius * 1.02;
    const pivotX = cx + orbitRadius * Math.cos(anchorRad);
    const pivotY = cy + orbitRadius * Math.sin(anchorRad);

    const dist = Math.hypot(tx - pivotX, ty - pivotY);
    if (dist < 14) return null;

    const pointerDeg = Math.atan2(ty - pivotY, tx - pivotX) * 180 / Math.PI;
    let diff = ((pointerDeg - (anchorDeg + 180)) % 360 + 360) % 360;
    if (diff > 270) diff -= 360;
    return clamp((60 - diff) / 30, 0, 1);
  }

  function drawTonearm(cx, cy, discSizePx, anchorDeg, scale, swingOffset, isEngaged, theme) {
    const radius = Math.max(1, discSizePx / 2);
    const s = clamp(scale, 0.5, 1.6);
    const anchorRad = anchorDeg * Math.PI / 180;
    const orbitRadius = radius * 1.02;
    const pivotX = cx + orbitRadius * Math.cos(anchorRad);
    const pivotY = cy + orbitRadius * Math.sin(anchorRad);

    const armAngleDeg = anchorDeg + 180 + swingOffset;
    const armRad = armAngleDeg * Math.PI / 180;
    const armLength = radius * 0.62 * s;
    const tipX = pivotX + armLength * Math.cos(armRad);
    const tipY = pivotY + armLength * Math.sin(armRad);

    const matteBase = lerpRgb([20, 22, 26], theme.surface, 0.40);
    const matteShaft = lerpRgb([43, 48, 56], theme.accent, 0.16);
    const matteCounterweight = lerpRgb([29, 33, 40], theme.discLight, 0.35);
    const matteHeadshell = lerpRgb([52, 58, 68], theme.accent, 0.22);

    const headRad = (armAngleDeg - 22) * Math.PI / 180;
    const headLen = clamp(radius * 0.11 * s, 10, 26);
    const headStartX = tipX - headLen * 0.35 * Math.cos(headRad);
    const headStartY = tipY - headLen * 0.35 * Math.sin(headRad);
    const headEndX = tipX + headLen * 0.65 * Math.cos(headRad);
    const headEndY = tipY + headLen * 0.65 * Math.sin(headRad);

    ctx.save();
    ctx.lineCap = 'round';

    // 1. 柔和投影
    ctx.beginPath();
    ctx.moveTo(pivotX + 1.5, pivotY + 2.5);
    ctx.lineTo(tipX + 1.5, tipY + 2.5);
    ctx.strokeStyle = 'rgba(0,0,0,0.72)';
    ctx.lineWidth = 2.8 * s;
    ctx.stroke();

    // 2. 深消光唱臂桿身
    ctx.beginPath();
    ctx.moveTo(pivotX, pivotY);
    ctx.lineTo(tipX, tipY);
    ctx.strokeStyle = rgbToCss(matteShaft, 0.92);
    ctx.lineWidth = 2.2 * s;
    ctx.stroke();

    // 3. 尾端霧黑配重塊
    const tailLen = clamp(radius * 0.11 * s, 7, 18);
    ctx.beginPath();
    ctx.moveTo(pivotX, pivotY);
    ctx.lineTo(pivotX - tailLen * Math.cos(armRad), pivotY - tailLen * Math.sin(armRad));
    ctx.strokeStyle = rgbToCss(matteCounterweight, 0.95);
    ctx.lineWidth = 3.8 * s;
    ctx.stroke();

    // 4. 軸心底座
    const baseRadius = clamp(radius * 0.085 * s, 7, 18);
    ctx.beginPath();
    ctx.arc(pivotX, pivotY, baseRadius, 0, Math.PI * 2);
    ctx.fillStyle = rgbToCss(matteBase, 0.96);
    ctx.fill();
    ctx.strokeStyle = rgbToCss(theme.accent, 0.26);
    ctx.lineWidth = 1.1;
    ctx.stroke();

    ctx.beginPath();
    ctx.arc(pivotX, pivotY, baseRadius * 0.34, 0, Math.PI * 2);
    ctx.fillStyle = rgbToCss(matteShaft, 0.85);
    ctx.fill();

    // 5. 深金屬唱頭＋低調唱針點
    ctx.beginPath();
    ctx.moveTo(headStartX, headStartY);
    ctx.lineTo(headEndX, headEndY);
    ctx.strokeStyle = rgbToCss(matteHeadshell, 0.95);
    ctx.lineWidth = 3.8 * s;
    ctx.stroke();

    if (isEngaged) {
      ctx.beginPath();
      ctx.arc(headEndX, headEndY, 1.8 * s, 0, Math.PI * 2);
      ctx.fillStyle = rgbToCss(theme.accent, 0.42);
      ctx.fill();
    }

    ctx.restore();
  }

  // =========================================================================
  // 12. 繪製背景與黑膠唱片（完整 1:1 視覺）
  // =========================================================================
  function drawAspectFillPanned(img, cfg, alpha) {
    const iw = img.naturalWidth || img.width;
    const ih = img.naturalHeight || img.height;
    if (!iw || !ih || alpha <= 0.004) return;

    const baseScale = Math.max(state.vw / iw, state.vh / ih);
    const zoom = clamp(cfg.zoom, 1, 2.6);
    const finalW = iw * baseScale * zoom;
    const finalH = ih * baseScale * zoom;

    const overflowX = Math.max(0, finalW - state.vw);
    const overflowY = Math.max(0, finalH - state.vh);
    const normX = (clamp(cfg.panX, -1, 1) + 1) / 2;
    const normY = (clamp(cfg.panY, -1, 1) + 1) / 2;

    const left = -(overflowX * normX);
    const top = -(overflowY * normY);

    ctx.save();
    ctx.globalAlpha = clamp(alpha, 0, 1);
    ctx.drawImage(img, left, top, finalW, finalH);
    ctx.restore();
  }

  function drawBackground(theme, dt) {
    ctx.fillStyle = '#000000';
    ctx.fillRect(0, 0, state.vw, state.vh);

    const idleDimTarget = (state.isIdle && state.burnInConfig.enabled && state.burnInConfig.pureBlackIdle) ? 0 : 1;
    const targetMaster = (state.bgConfig.enabled && state.bgCurrBlurred) ? idleDimTarget : 0;
    state.bgMasterAlpha += (targetMaster - state.bgMasterAlpha) * Math.min(1, dt * 6);

    if (state.bgMasterAlpha <= 0.005) return;

    if (state.bgPrevBlurred && state.bgCrossfade < 1) {
      state.bgCrossfade = clamp((performance.now() - state.bgCrossfadeStart) / 680, 0, 1);
      if (state.bgCrossfade >= 1) state.bgPrevBlurred = null;
    }

    const ma = state.bgMasterAlpha;
    if (state.bgPrevBlurred && state.bgCrossfade < 0.999) {
      drawAspectFillPanned(state.bgPrevBlurred, state.bgConfig, ma);
    }
    if (state.bgCurrBlurred) {
      const ca = state.bgPrevBlurred ? ma * state.bgCrossfade : ma;
      drawAspectFillPanned(state.bgCurrBlurred, state.bgConfig, ca);
    }

    const d = clamp(state.bgConfig.darkness, 0, 0.95);
    if (d > 0.004) {
      const grad = ctx.createLinearGradient(0, 0, 0, state.vh);
      grad.addColorStop(0.0, rgbToCss(theme.discDark, clamp(d * 1.06, 0, 0.96) * ma));
      grad.addColorStop(0.46, rgbToCss(theme.surface, clamp(d * 0.85, 0, 0.92) * ma));
      grad.addColorStop(1.0, `rgba(0,0,0,${(clamp(d * 1.12, 0, 0.98) * ma).toFixed(3)})`);
      ctx.fillStyle = grad;
      ctx.fillRect(0, 0, state.vw, state.vh);
    }
  }

  function formatTrackDurationForWax(ms) {
    const totalSec = Math.max(0, Math.round((ms || 0) / 1000));
    if (totalSec <= 0) return '00:00';
    const m = Math.floor(totalSec / 60);
    const s = totalSec % 60;
    return `${String(m).padStart(2, '0')}:${String(s).padStart(2, '0')}`;
  }

  function resolveDeadWaxText(dStyle) {
    const mode = dStyle.deadWaxMode || 'none';
    if (mode === 'spec') return '33⅓ RPM · STEREO';
    if (mode === 'duration') return `${formatTrackDurationForWax(state.track.durationMs)} · LP`;
    if (mode === 'custom') return String(dStyle.deadWaxCustom || '').trim().slice(0, 28);
    return '';
  }

  function drawCircularDeadWaxText(g, text, arcRadius, discRadius, theme) {
    if (!text) return;
    const fontPx = clamp(discRadius * 0.044, 6.5, 11.5);
    const letterSpace = fontPx * 0.24;
    g.save();
    g.font = `600 ${fontPx.toFixed(1)}px ui-monospace, SFMono-Regular, Menlo, Consolas, monospace`;
    g.fillStyle = rgbToCss(theme.accent, 0.22);
    g.textAlign = 'center';
    g.textBaseline = 'middle';

    const chars = Array.from(text);
    const widths = chars.map((c) => g.measureText(c).width);
    const totalLen = widths.reduce((a, b) => a + b, 0) + letterSpace * Math.max(0, chars.length - 1);
    const maxArcAngle = Math.PI * 0.78;
    const totalAngle = Math.min(maxArcAngle, totalLen / Math.max(1, arcRadius));
    const scaleFactor = totalLen > 0 ? (totalAngle * arcRadius) / totalLen : 1;

    let theta = -Math.PI / 2 - totalAngle / 2;
    for (let i = 0; i < chars.length; i++) {
      const w = widths[i] * scaleFactor;
      const cTheta = theta + (w / 2) / arcRadius;
      g.save();
      g.translate(Math.cos(cTheta) * arcRadius, Math.sin(cTheta) * arcRadius);
      g.rotate(cTheta + Math.PI / 2);
      g.fillText(chars[i], 0, 0);
      g.restore();
      theta += (w + letterSpace * scaleFactor) / arcRadius;
    }
    g.restore();
  }

  function drawVinylDisc(cx, cy, diameter, scale, rotationDeg, art, theme, showShadow) {
    const r = (diameter / 2) * scale;
    if (r <= 1) return;

    ctx.save();
    ctx.translate(cx, cy);

    const dStyle = state.discStyleConfig || {};
    const isTranslucent = dStyle.translucentVinyl === true;

    // 1. 平滑高斯擴散柔影（半透明彩膠時改用較通透的陰影，避免後方透光發灰）
    if (showShadow) {
      const offsetY = clamp(diameter * 0.025, 4, 11);
      const blur = clamp(diameter * 0.085, 14, 42);
      ctx.save();
      ctx.shadowColor = isTranslucent ? 'rgba(0,0,0,0.34)' : 'rgba(0,0,0,0.46)';
      ctx.shadowBlur = blur;
      ctx.shadowOffsetX = 0;
      ctx.shadowOffsetY = offsetY;
      ctx.beginPath();
      ctx.arc(0, 0, r * 0.985, 0, Math.PI * 2);
      ctx.fillStyle = isTranslucent ? rgbToCss(theme.discDark, 0.24) : rgbToCss(theme.discDark);
      ctx.fill();
      ctx.restore();
    }

    // 2. 黑膠底盤漸層（支援半透明彩膠質感，讓後方毛玻璃色光微透溝槽）
    const discGrad = ctx.createRadialGradient(0, 0, 0, 0, 0, r);
    if (isTranslucent) {
      const tintCore = lerpRgb(theme.discLight, theme.accent, 0.28);
      const tintMid = lerpRgb(theme.discMid, theme.accent, 0.18);
      discGrad.addColorStop(0.00, rgbToCss(theme.discDark, 0.82));
      discGrad.addColorStop(0.54, rgbToCss(tintMid, 0.68));
      discGrad.addColorStop(0.74, rgbToCss(tintCore, 0.56));
      discGrad.addColorStop(0.90, rgbToCss(tintMid, 0.68));
      discGrad.addColorStop(1.00, rgbToCss(theme.discDark, 0.80));
    } else {
      discGrad.addColorStop(0.00, rgbToCss(theme.discDark));
      discGrad.addColorStop(0.56, rgbToCss(theme.discMid));
      discGrad.addColorStop(0.74, rgbToCss(theme.discLight));
      discGrad.addColorStop(0.88, rgbToCss(theme.discMid));
      discGrad.addColorStop(1.00, rgbToCss(theme.discDark));
    }
    ctx.beginPath();
    ctx.arc(0, 0, r, 0, Math.PI * 2);
    ctx.fillStyle = discGrad;
    ctx.fill();

    // 3. 對角反光（支援微幅呼吸或靜態固定角度）
    const rotRad = rotationDeg * Math.PI / 180;
    const useBreath = dStyle.sheenBreath !== false;
    const breathAngle = useBreath
      ? (Math.sin(rotRad) * 0.068 + Math.sin(rotRad * 2 + 0.7) * 0.024)
      : 0;
    const breathGain = (useBreath ? (1 + 0.14 * Math.cos(rotRad)) : 1) * (isTranslucent ? 1.28 : 1);
    if (typeof ctx.createConicGradient === 'function') {
      const sweep = ctx.createConicGradient(breathAngle, 0, 0);
      sweep.addColorStop(0.00, 'rgba(0,0,0,0)');
      sweep.addColorStop(0.10, rgbToCss(theme.accent, 0.16 * breathGain));
      sweep.addColorStop(0.20, 'rgba(0,0,0,0)');
      sweep.addColorStop(0.50, 'rgba(0,0,0,0)');
      sweep.addColorStop(0.60, rgbToCss(theme.accent, 0.14 * breathGain));
      sweep.addColorStop(0.70, 'rgba(0,0,0,0)');
      sweep.addColorStop(1.00, 'rgba(0,0,0,0)');
      ctx.beginPath();
      ctx.arc(0, 0, r, 0, Math.PI * 2);
      ctx.fillStyle = sweep;
      ctx.fill();
    }

    // 4. 外框高光與 6 道溝槽紋理（彩膠模式強化邊緣折射環）
    ctx.beginPath();
    ctx.arc(0, 0, Math.max(1, r - 0.6), 0, Math.PI * 2);
    ctx.strokeStyle = rgbToCss(theme.accent, isTranslucent ? 0.44 : 0.30);
    ctx.lineWidth = isTranslucent ? 1.5 : 1.2;
    ctx.stroke();

    if (isTranslucent) {
      ctx.beginPath();
      ctx.arc(0, 0, Math.max(1, r - 2.4), 0, Math.PI * 2);
      ctx.strokeStyle = rgbToCss(theme.soft, 0.16);
      ctx.lineWidth = 0.8;
      ctx.stroke();
    }

    ctx.strokeStyle = rgbToCss(theme.accent, isTranslucent ? 0.16 : 0.11);
    ctx.lineWidth = 0.9;
    for (const f of [0.93, 0.87, 0.81, 0.75, 0.69, 0.63]) {
      ctx.beginPath();
      ctx.arc(0, 0, r * f, 0, Math.PI * 2);
      ctx.stroke();
    }

    // 5. 紙標外緣過渡光環
    const artR = r * 0.53;
    const halo = ctx.createRadialGradient(0, 0, artR * 0.84, 0, 0, artR * 1.18);
    halo.addColorStop(0.0, rgbToCss(theme.discLight, 0.52));
    halo.addColorStop(0.5, rgbToCss(theme.accent, 0.16));
    halo.addColorStop(1.0, 'rgba(0,0,0,0)');
    ctx.beginPath();
    ctx.arc(0, 0, artR * 1.18, 0, Math.PI * 2);
    ctx.fillStyle = halo;
    ctx.fill();

    // 6. 隨唱盤旋轉的空白蠟區細節（偏心收尾弧線／刻字）與中央專輯封面
    ctx.save();
    ctx.rotate(rotRad);

    if (dStyle.deadWaxArc !== false) {
      ctx.beginPath();
      ctx.arc(r * 0.008, 0, r * 0.576, -0.42, 1.72);
      ctx.strokeStyle = rgbToCss(theme.accent, 0.145);
      ctx.lineWidth = 0.9;
      ctx.stroke();
    }

    const deadWaxText = resolveDeadWaxText(dStyle);
    if (deadWaxText && r >= 54) {
      drawCircularDeadWaxText(ctx, deadWaxText, r * 0.582, r, theme);
    }
    if (art) {
      const iw = art.naturalWidth || art.width;
      const ih = art.naturalHeight || art.height;
      if (iw > 0 && ih > 0) {
        const srcSide = Math.min(iw, ih);
        const sx = (iw - srcSide) / 2;
        const sy = (ih - srcSide) / 2;
        ctx.save();
        ctx.beginPath();
        ctx.arc(0, 0, artR, 0, Math.PI * 2);
        ctx.clip();
        ctx.drawImage(art, sx, sy, srcSide, srcSide, -artR, -artR, artR * 2, artR * 2);
        ctx.restore();

        const vig = ctx.createRadialGradient(0, 0, artR * 0.82, 0, 0, artR);
        vig.addColorStop(0, 'rgba(0,0,0,0)');
        vig.addColorStop(1, rgbToCss(theme.discDark, 0.24));
        ctx.beginPath();
        ctx.arc(0, 0, artR, 0, Math.PI * 2);
        ctx.fillStyle = vig;
        ctx.fill();

        ctx.beginPath();
        ctx.arc(0, 0, artR, 0, Math.PI * 2);
        ctx.strokeStyle = rgbToCss(theme.discDark);
        ctx.lineWidth = 1.4;
        ctx.stroke();

        ctx.beginPath();
        ctx.arc(0, 0, artR + 0.9, 0, Math.PI * 2);
        ctx.strokeStyle = rgbToCss(theme.accent, 0.22);
        ctx.lineWidth = 0.8;
        ctx.stroke();
      }
    } else {
      ctx.beginPath();
      ctx.arc(0, 0, r * 0.51, 0, Math.PI * 2);
      ctx.fillStyle = rgbToCss(theme.surface);
      ctx.fill();
    }
    ctx.restore();

    // 7. 中心軸孔
    const spindleR = clamp(diameter * 0.028, 5.5, 13) * scale;
    ctx.beginPath();
    ctx.arc(0, 0, spindleR, 0, Math.PI * 2);
    ctx.fillStyle = '#000000';
    ctx.fill();
    ctx.strokeStyle = rgbToCss(theme.accent, 0.38);
    ctx.lineWidth = 1;
    ctx.stroke();

    ctx.restore();
  }

  // =========================================================================
  // 13. 彈簧物理與 60/120fps 主渲染迴圈
  // =========================================================================
  function stepSpring(s, target, stiffness, dampingRatio, dt, eps = 0.02) {
    const c = 2 * dampingRatio * Math.sqrt(stiffness);
    const force = -stiffness * (s.v - target) - c * s.vel;
    s.vel += force * dt;
    s.v += s.vel * dt;
    if (Math.abs(target - s.v) < eps && Math.abs(s.vel) < eps) {
      s.v = target;
      s.vel = 0;
    }
  }

  let lastFramePerf = performance.now();

  function tick(now) {
    const dt = Math.min(0.05, Math.max(0.001, (now - lastFramePerf) / 1000));
    lastFramePerf = now;

    // 1. 檢查 12 秒閒置防烙印
    const anyPanel = state.showLayoutPanel || state.showAppearancePanel || state.mode === 'setup';
    if (state.burnInConfig.enabled && state.track.isPlaying && !state.isDraggingSeek && !anyPanel) {
      if (!state.isIdle && (Date.now() - state.lastTouchMs) >= 12000) {
        state.isIdle = true;
        syncIdleVisuals();
      }
    } else if (state.isIdle) {
      state.isIdle = false;
      syncIdleVisuals();
    }

    // 2. 更新播放進度
    if (!state.isDraggingSeek) {
      const dur = Math.max(1, state.track.durationMs);
      const elapsed = now - state.track.lastUpdatePerf;
      let reportedPos = state.track.isPlaying ? state.track.positionMs + elapsed : state.track.positionMs;
      if (state.mode === 'demo' && reportedPos >= dur) {
        loadDemoTrack(state.demoIndex + 1, 1);
        reportedPos = 0;
      }

      if (state.pendingSeekTargetMs !== null) {
        const sinceSeek = Math.max(0, now - state.pendingSeekStartPerf);
        const optimisticPos = (state.track.isPlaying || state.wasPlayingBeforeSeek)
          ? state.pendingSeekTargetMs + sinceSeek
          : state.pendingSeekTargetMs;
        if (Math.abs(reportedPos - optimisticPos) <= 2500 || sinceSeek >= 2200) {
          state.pendingSeekTargetMs = null;
          state.wasPlayingBeforeSeek = false;
          state.currentPositionMs = clamp(reportedPos, 0, dur);
          state.progressRatio = clamp(reportedPos / dur, 0, 1);
        } else {
          state.currentPositionMs = clamp(optimisticPos, 0, dur);
          state.progressRatio = clamp(optimisticPos / dur, 0, 1);
        }
      } else {
        state.currentPositionMs = clamp(reportedPos, 0, dur);
        state.progressRatio = clamp(reportedPos / dur, 0, 1);
      }
    }

    const displayRatio = state.isDraggingSeek ? state.dragProgressRatio : state.progressRatio;
    const pct = `${(displayRatio * 100).toFixed(3)}%`;
    seekFill.style.width = pct;
    seekThumb.style.left = pct;

    // 3. 黑膠旋轉（含物理慣性啟停：加速啟動 ~0.5s、煞停滑行 ~0.7s；手搓時 1:1 跟著手指）
    const fullSpinDegPerSec = 360 / 26;
    if (state.canvasScrubMode === 'disc') {
      state.spinSpeed = 0;
    } else {
      const targetSpin = state.track.isPlaying ? fullSpinDegPerSec : 0;
      const inertiaRate = targetSpin > state.spinSpeed ? 5.6 : 3.8;
      state.spinSpeed += (targetSpin - state.spinSpeed) * Math.min(1, dt * inertiaRate);
      if (targetSpin === 0 && state.spinSpeed < 0.08) {
        state.spinSpeed = 0;
      }
      if (state.spinSpeed > 0.001) {
        state.rotationDeg = (state.rotationDeg + state.spinSpeed * dt) % 360;
      }
    }

    // 4. 切歌動畫進度
    if (state.switchPhase === 'shrink') {
      const t = clamp((now - state.switchStartPerf) / 150, 0, 1);
      state.outgoingScale = 1 - 0.09 * t;
      if (t >= 1) {
        state.switchPhase = 'slide';
        state.switchStartPerf = now;
      }
    } else if (state.switchPhase === 'slide') {
      const t = clamp((now - state.switchStartPerf) / 560, 0, 1);
      // 平滑彈簧近似緩動
      const eased = 1 - Math.pow(1 - t, 3);
      state.slideProgress = eased;
      if (t >= 1) {
        state.switchPhase = 'idle';
        state.outgoingTrack = null;
        state.outgoingScale = 1;
        state.slideProgress = 1;
        state.isSwitchingTrack = false;
      }
    }

    // 5. 平滑主題色
    let themeChanged = false;
    const themeRate = Math.min(1, dt * 7);
    for (const k of COLOR_KEYS) {
      const c = state.themeCurr[k];
      const tgt = state.themeTarget[k];
      if (Math.abs(c[0] - tgt[0]) + Math.abs(c[1] - tgt[1]) + Math.abs(c[2] - tgt[2]) > 0.3) {
        state.themeCurr[k] = lerpRgb(c, tgt, themeRate);
        themeChanged = true;
      }
    }
    if (themeChanged) applyThemeCss(state.themeCurr);

    // 6. 防烙印像素微移平滑
    const shiftRate = Math.min(1, dt * 2.5);
    state.shiftX += (state.shiftTargetX - state.shiftX) * shiftRate;
    state.shiftY += (state.shiftTargetY - state.shiftY) * shiftRate;

    // 7. 計算佈局與彈簧插值（唱片、唱臂與所有文字／進度條／按鍵／歌詞同步飛行）
    const meta = computeLayoutTargets();
    state.layoutMeta = meta;

    const isSeekActive = state.isDraggingSeek || state.pendingSeekTargetMs !== null;
    const isEngaged = (
      state.canvasScrubMode === 'tonearm' ||
      state.track.isPlaying ||
      (isSeekActive && state.wasPlayingBeforeSeek)
    ) && !state.isSwitchingTrack;
    const targetSwing = isEngaged ? (60 - 30 * displayRatio) : 106;

    const sp = state.spring;
    if (!sp.initialized) {
      sp.discSize.v = meta.discSize;
      sp.centerX.v = meta.centerX;
      sp.centerY.v = meta.centerY;
      sp.armAnchor.v = meta.tuning.tonearmAngleDeg;
      sp.armScale.v = meta.tuning.tonearmScale;
      sp.armSwing.v = targetSwing;
      sp.alignBias.v = meta.alignBias;
      sp.startPad.v = meta.startPad;
      sp.endPad.v = meta.endPad;
      sp.bottomShiftX.v = meta.bottomShiftX;
      sp.titleBottom.v = meta.titleBottom;
      sp.titleMaxW.v = meta.titleMaxW;
      sp.baseTitleSp.v = meta.baseTitleSp;
      sp.baseArtistSp.v = meta.baseArtistSp;
      sp.titleScaleBase.v = meta.titleScaleBase;
      sp.seekBottom.v = meta.seekBottom;
      sp.seekWidth.v = meta.seekWidth;
      sp.ctrlBottom.v = meta.ctrlBottom;
      sp.deltaCtrl.v = meta.deltaCtrl;
      sp.deltaSeek.v = meta.deltaSeek;
      sp.deltaTitle.v = meta.deltaTitle;
      sp.deltaTitleScale.v = meta.deltaTitleScale;
      sp.lyricsOpen.v = meta.isLyricsLayoutOpen ? 1 : 0;
      sp.controlsScale.v = meta.controlsScale;
      sp.lyricsBottom.v = meta.lyricsBottom;
      sp.lyricsOffsetX.v = meta.lyricsOffsetX;
      sp.lyricsMaxW.v = meta.lyricsMaxW;
      sp.lyricsScale.v = meta.lyricsScale;
      sp.lyricsAlpha.v = meta.lyricsAlpha;
      sp.initialized = true;
    } else {
      const isZoomTransition = now < state.zoomSpringUntil;
      const stiff = (state.showLayoutPanel && !isZoomTransition) ? 320 : 140;
      const damp = (state.showLayoutPanel && !isZoomTransition) ? 1.0 : 0.78;
      stepSpring(sp.discSize, meta.discSize, stiff, damp, dt);
      stepSpring(sp.centerX, meta.centerX, stiff, damp, dt);
      stepSpring(sp.centerY, meta.centerY, stiff, damp, dt);
      stepSpring(sp.armAnchor, meta.tuning.tonearmAngleDeg, stiff, damp, dt);
      stepSpring(sp.armScale, meta.tuning.tonearmScale, stiff, damp, dt);
      stepSpring(sp.alignBias, meta.alignBias, stiff, damp, dt, 0.0005);
      stepSpring(sp.startPad, meta.startPad, stiff, damp, dt);
      stepSpring(sp.endPad, meta.endPad, stiff, damp, dt);
      stepSpring(sp.bottomShiftX, meta.bottomShiftX, stiff, damp, dt);
      stepSpring(sp.titleBottom, meta.titleBottom, stiff, damp, dt);
      stepSpring(sp.titleMaxW, meta.titleMaxW, stiff, damp, dt);
      stepSpring(sp.baseTitleSp, meta.baseTitleSp, stiff, damp, dt);
      stepSpring(sp.baseArtistSp, meta.baseArtistSp, stiff, damp, dt);
      stepSpring(sp.titleScaleBase, meta.titleScaleBase, stiff, damp, dt, 0.0005);
      stepSpring(sp.seekBottom, meta.seekBottom, stiff, damp, dt);
      stepSpring(sp.seekWidth, meta.seekWidth, stiff, damp, dt);
      stepSpring(sp.ctrlBottom, meta.ctrlBottom, stiff, damp, dt);
      stepSpring(sp.deltaCtrl, meta.deltaCtrl, stiff, damp, dt);
      stepSpring(sp.deltaSeek, meta.deltaSeek, stiff, damp, dt);
      stepSpring(sp.deltaTitle, meta.deltaTitle, stiff, damp, dt);
      stepSpring(sp.deltaTitleScale, meta.deltaTitleScale, stiff, damp, dt, 0.0005);
      // 獨立固定節奏的歌詞展開／收起彈簧（與Android端 1:1 相同物理曲線）
      stepSpring(sp.lyricsOpen, meta.isLyricsLayoutOpen ? 1 : 0, 52, 0.95, dt, 0.0005);
      stepSpring(sp.controlsScale, meta.controlsScale, stiff, damp, dt, 0.0005);
      stepSpring(sp.lyricsBottom, meta.lyricsBottom, stiff, damp, dt);
      stepSpring(sp.lyricsOffsetX, meta.lyricsOffsetX, stiff, damp, dt);
      stepSpring(sp.lyricsMaxW, meta.lyricsMaxW, stiff, damp, dt);
      stepSpring(sp.lyricsScale, meta.lyricsScale, stiff, damp, dt, 0.0005);
      stepSpring(sp.lyricsAlpha, meta.lyricsAlpha, stiff, damp, dt, 0.0005);
      const armStiff = state.canvasScrubMode === 'tonearm' ? 380 : 125;
      const armDamp = state.canvasScrubMode === 'tonearm' ? 0.94 : 0.88;
      stepSpring(sp.armSwing, targetSwing, armStiff, armDamp, dt);

      // 唱臂落針微觸覺回饋：從抬起狀態擺動至接觸唱片溝槽的瞬間輕震一聲「噠」
      if (isEngaged && !state.canvasScrubMode) {
        if (!state.wasTonearmLanded && Math.abs(sp.armSwing.v - targetSwing) < 3.5) {
          state.wasTonearmLanded = true;
          if (state.hasUserInteracted && meta.tuning.tonearmEnabled) {
            triggerHaptic(22);
          }
        }
      } else if (!isEngaged && sp.armSwing.v > 78) {
        state.wasTonearmLanded = false;
      }
    }
    applyDomLayout(meta);

    // 8. 繪製主畫布
    ctx.setTransform(state.dpr, 0, 0, state.dpr, 0, 0);
    drawBackground(state.themeCurr, dt);

    ctx.save();
    ctx.scale(meta.stageScale, meta.stageScale);
    const baseCX = sp.centerX.v + state.shiftX;
    const baseCY = sp.centerY.v + state.shiftY;
    const discSize = sp.discSize.v;
    const halfDisc = discSize * 0.54;
    const p = state.slideProgress;
    const outT = clamp(p * 1.22, 0, 1);
    const inT = Math.max(0, (p - 0.08) / 0.92);
    const incomingScale = state.outgoingTrack ? clamp(0.91 + 0.09 * inT, 0.91, 1.02) : 1;

    let outX = baseCX, outY = baseCY, inX = baseCX, inY = baseCY;
    if (state.outgoingTrack) {
      if (meta.zoomed && meta.effectiveAnchor === 'bottom') {
        const travelX = meta.stageW * 0.5 + halfDisc + 24;
        outX = baseCX - state.activeSlideDir * travelX * outT;
        inX = baseCX + state.activeSlideDir * travelX * (1 - inT);
      } else if (meta.isLandscape || (meta.zoomed && (meta.effectiveAnchor === 'top_left' || meta.effectiveAnchor === 'left'))) {
        const offBottomY = meta.stageH + halfDisc;
        const offTopY = -halfDisc;
        if (state.activeSlideDir >= 0) {
          outY = baseCY + (offBottomY - baseCY) * outT;
          inY = offTopY + (baseCY - offTopY) * inT;
        } else {
          outY = baseCY + (offTopY - baseCY) * outT;
          inY = offBottomY + (baseCY - offBottomY) * inT;
        }
      } else if (meta.zoomed && meta.effectiveAnchor === 'top_right') {
        const offBLX = -halfDisc, offBLY = meta.stageH + halfDisc;
        const offTRX = baseCX + halfDisc * 1.05, offTRY = baseCY - halfDisc * 1.05;
        if (state.activeSlideDir >= 0) {
          outX = baseCX + (offBLX - baseCX) * outT;
          outY = baseCY + (offBLY - baseCY) * outT;
          inX = offTRX + (baseCX - offTRX) * inT;
          inY = offTRY + (baseCY - offTRY) * inT;
        } else {
          outX = baseCX + (offTRX - baseCX) * outT;
          outY = baseCY + (offTRY - baseCY) * outT;
          inX = offBLX + (baseCX - offBLX) * inT;
          inY = offBLY + (baseCY - offBLY) * inT;
        }
      } else if (meta.zoomed && meta.effectiveAnchor === 'right') {
        const offLX = -halfDisc, offRX = baseCX + halfDisc * 1.05;
        if (state.activeSlideDir >= 0) {
          outX = baseCX + (offLX - baseCX) * outT;
          inX = offRX + (baseCX - offRX) * inT;
        } else {
          outX = baseCX + (offRX - baseCX) * outT;
          inX = offLX + (baseCX - offLX) * inT;
        }
      } else {
        const travelX = meta.stageW * 0.5 + halfDisc + 24;
        outX = baseCX - state.activeSlideDir * travelX * outT;
        inX = baseCX + state.activeSlideDir * travelX * (1 - inT);
      }
    }

    const showShadow = state.bgConfig.enabled && state.bgMasterAlpha > 0.05;

    if (state.outgoingTrack && outT < 0.999) {
      drawVinylDisc(outX, outY, discSize, state.outgoingScale, state.rotationDeg, state.outgoingTrack.art, state.themeCurr, showShadow);
    }
    if (!state.outgoingTrack || p > 0.01) {
      drawVinylDisc(inX, inY, discSize, incomingScale, state.rotationDeg, state.track.art, state.themeCurr, showShadow);
    }

    if (meta.tuning.tonearmEnabled) {
      drawTonearm(baseCX, baseCY, discSize, sp.armAnchor.v, sp.armScale.v, sp.armSwing.v, isEngaged, state.themeCurr);
    }
    ctx.restore();

    requestAnimationFrame(tick);
  }

  // =========================================================================
  // 14. 自訂 Expressive 滑桿與面板渲染
  // =========================================================================
  function getSliderIconSvg(label) {
    switch (label) {
      case '大小':
      case '縮放':
      case '鍵縮放':
      case '進度條大小':
      case '按鍵大小':
      case '寬度':
      case '條寬度':
      case 'Size':
      case 'Zoom':
      case 'Bar Width':
      case 'Controls Scale':
        return '<svg viewBox="0 0 24 24" aria-hidden="true"><line x1="5.2" y1="18.8" x2="18.8" y2="5.2" stroke="currentColor" stroke-width="2.1" stroke-linecap="round"/><polyline points="12.8,5.2 18.8,5.2 18.8,11.2" fill="none" stroke="currentColor" stroke-width="2.1" stroke-linecap="round" stroke-linejoin="round"/><polyline points="11.2,18.8 5.2,18.8 5.2,12.8" fill="none" stroke="currentColor" stroke-width="2.1" stroke-linecap="round" stroke-linejoin="round"/></svg>';
      case '左右':
      case 'Horizontal':
        return '<svg viewBox="0 0 24 24" aria-hidden="true"><line x1="4" y1="12" x2="20" y2="12" stroke="currentColor" stroke-width="2.1" stroke-linecap="round"/><polyline points="8.2,7.4 4,12 8.2,16.6" fill="none" stroke="currentColor" stroke-width="2.1" stroke-linecap="round" stroke-linejoin="round"/><polyline points="15.8,7.4 20,12 15.8,16.6" fill="none" stroke="currentColor" stroke-width="2.1" stroke-linecap="round" stroke-linejoin="round"/></svg>';
      case '上下':
      case '鍵上下':
      case '進度條上下':
      case '按鍵上下':
      case '條上下':
      case 'Vertical':
      case 'Bar Position':
      case 'Controls Position':
        return '<svg viewBox="0 0 24 24" aria-hidden="true"><line x1="12" y1="4" x2="12" y2="20" stroke="currentColor" stroke-width="2.1" stroke-linecap="round"/><polyline points="7.4,8.2 12,4 16.6,8.2" fill="none" stroke="currentColor" stroke-width="2.1" stroke-linecap="round" stroke-linejoin="round"/><polyline points="7.4,15.8 12,20 16.6,15.8" fill="none" stroke="currentColor" stroke-width="2.1" stroke-linecap="round" stroke-linejoin="round"/></svg>';
      case '角度':
      case 'Angle':
        return '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M18.2 6.8A8.4 8.4 0 1 1 6.4 6.2" fill="none" stroke="currentColor" stroke-width="2.1" stroke-linecap="round"/><circle cx="12" cy="12" r="2.3" fill="currentColor"/></svg>';
      case '邊距':
      case 'Margin':
        return '<svg viewBox="0 0 24 24" aria-hidden="true"><line x1="4.5" y1="5" x2="4.5" y2="19" stroke="currentColor" stroke-width="2.1" stroke-linecap="round"/><line x1="9" y1="12" x2="20" y2="12" stroke="currentColor" stroke-width="2.1" stroke-linecap="round"/><polyline points="15.6,7.8 20,12 15.6,16.2" fill="none" stroke="currentColor" stroke-width="2.1" stroke-linecap="round" stroke-linejoin="round"/></svg>';
      case '透明':
      case 'Opacity':
        return '<svg viewBox="0 0 24 24" aria-hidden="true"><circle cx="9.8" cy="12" r="6.8" fill="currentColor" opacity="0.32"/><circle cx="14.2" cy="12" r="6.8" fill="none" stroke="currentColor" stroke-width="2"/></svg>';
      case '間距':
      case 'Line Gap':
        return '<svg viewBox="0 0 24 24" aria-hidden="true"><line x1="4.5" y1="6" x2="19.5" y2="6" stroke="currentColor" stroke-width="2.1" stroke-linecap="round"/><line x1="4.5" y1="18" x2="19.5" y2="18" stroke="currentColor" stroke-width="2.1" stroke-linecap="round"/><line x1="12" y1="9.2" x2="12" y2="14.8" stroke="currentColor" stroke-width="2" stroke-linecap="round" opacity="0.7"/></svg>';
      case '粗細':
      case 'Weight':
        return '<svg viewBox="0 0 24 24" aria-hidden="true"><line x1="4.8" y1="8" x2="19.2" y2="8" stroke="currentColor" stroke-width="1.5" stroke-linecap="round" opacity="0.55"/><line x1="4.8" y1="16" x2="19.2" y2="16" stroke="currentColor" stroke-width="3.6" stroke-linecap="round"/></svg>';
      case '圈速':
      case 'Scrub Speed':
        return '<svg viewBox="0 0 24 24" aria-hidden="true"><circle cx="12" cy="12" r="8.2" fill="none" stroke="currentColor" stroke-width="2" opacity="0.58"/><line x1="12" y1="12" x2="16.8" y2="8.2" stroke="currentColor" stroke-width="2.2" stroke-linecap="round"/><circle cx="12" cy="12" r="2" fill="currentColor"/></svg>';
      case '震度':
      case 'Haptics':
        return '<svg viewBox="0 0 24 24" aria-hidden="true"><polyline points="3.5,12 7.6,6 12,18 16.4,6 20.5,12" fill="none" stroke="currentColor" stroke-width="2.1" stroke-linecap="round" stroke-linejoin="round"/></svg>';
      case '模糊':
      case 'Blur':
        return '<svg viewBox="0 0 24 24" aria-hidden="true"><circle cx="12" cy="12" r="9" fill="currentColor" opacity="0.22"/><circle cx="12" cy="12" r="5.6" fill="currentColor" opacity="0.52"/><circle cx="12" cy="12" r="2.6" fill="currentColor"/></svg>';
      case '暗度':
      case 'Dimming':
        return '<svg viewBox="0 0 24 24" aria-hidden="true"><circle cx="12" cy="12" r="7.8" fill="none" stroke="currentColor" stroke-width="2"/><path d="M12 4.2A7.8 7.8 0 0 1 12 19.8Z" fill="currentColor"/></svg>';
      case '亮度':
      case 'Idle Brightness':
        return '<svg viewBox="0 0 24 24" aria-hidden="true"><circle cx="12" cy="12" r="4.3" fill="none" stroke="currentColor" stroke-width="2"/><path d="M12 2.6V5.2M12 18.8V21.4M2.6 12H5.2M18.8 12H21.4M5.4 5.4L7.2 7.2M16.8 16.8L18.6 18.6M18.6 5.4L16.8 7.2M7.2 16.8L5.4 18.6" stroke="currentColor" stroke-width="1.9" stroke-linecap="round"/></svg>';
      default:
        return '<svg viewBox="0 0 24 24" aria-hidden="true"><line x1="4" y1="12" x2="20" y2="12" stroke="currentColor" stroke-width="2.1" stroke-linecap="round"/><circle cx="14.5" cy="12" r="3" fill="currentColor"/></svg>';
    }
  }

  function getDeadWaxIconSvg(modeId) {
    switch (modeId) {
      case 'none':
        return '<svg viewBox="0 0 24 24" class="tab-glyph" aria-hidden="true"><circle cx="12" cy="12" r="7.8" fill="none" stroke="currentColor" stroke-width="2.1"/><line x1="6.7" y1="6.7" x2="17.3" y2="17.3" stroke="currentColor" stroke-width="2.1" stroke-linecap="round"/></svg>';
      case 'spec':
        return '<svg viewBox="0 0 24 24" class="tab-glyph" aria-hidden="true"><path d="M5.4 8.2A8.4 8.4 0 0 1 18.6 8.2" fill="none" stroke="currentColor" stroke-width="2.1" stroke-linecap="round"/><path d="M18.6 15.8A8.4 8.4 0 0 1 5.4 15.8" fill="none" stroke="currentColor" stroke-width="2.1" stroke-linecap="round"/><path d="M7.9 9.7A5.2 5.2 0 0 1 16.1 9.7" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" opacity="0.65"/><path d="M16.1 14.3A5.2 5.2 0 0 1 7.9 14.3" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" opacity="0.65"/><circle cx="12" cy="12" r="2.1" fill="currentColor"/></svg>';
      case 'duration':
        return '<svg viewBox="0 0 24 24" class="tab-glyph" aria-hidden="true"><circle cx="12" cy="12" r="8" fill="none" stroke="currentColor" stroke-width="2.1"/><line x1="12" y1="12" x2="12" y2="7.5" stroke="currentColor" stroke-width="2.1" stroke-linecap="round"/><line x1="12" y1="12" x2="15.6" y2="14" stroke="currentColor" stroke-width="2.1" stroke-linecap="round"/></svg>';
      case 'custom':
      default:
        return '<svg viewBox="0 0 24 24" class="tab-glyph" aria-hidden="true"><path d="M5.2 18.8L7.2 13.0L16.2 4.0L20.0 7.8L11.0 16.8Z" fill="currentColor" fill-opacity="0.18" stroke="currentColor" stroke-width="1.9" stroke-linejoin="round"/><line x1="13.8" y1="20.0" x2="20.0" y2="20.0" stroke="currentColor" stroke-width="2.1" stroke-linecap="round"/></svg>';
    }
  }

  function getZoomAnchorIconSvg(anchorId) {
    if (anchorId === 'auto') {
      return '<svg viewBox="0 0 24 24" class="tab-glyph" aria-hidden="true"><path d="M12 3.2Q12 12 20.8 12Q12 12 12 20.8Q12 12 3.2 12Q12 12 12 3.2Z" fill="currentColor" opacity="0.24"/><path d="M12 3.2Q12 12 20.8 12Q12 12 12 20.8Q12 12 3.2 12Q12 12 12 3.2Z" fill="none" stroke="currentColor" stroke-width="2" stroke-linejoin="round"/><circle cx="12" cy="12" r="1.7" fill="currentColor"/></svg>';
    }
    const pos = {
      top_left: [8.2, 8.2],
      top_right: [15.8, 8.2],
      left: [7.6, 12],
      right: [16.4, 12],
      bottom: [12, 16.2]
    }[anchorId] || [12, 12];
    return `<svg viewBox="0 0 24 24" class="tab-glyph" aria-hidden="true"><rect x="3.4" y="3.4" width="17.2" height="17.2" rx="4" fill="none" stroke="currentColor" stroke-width="1.7" opacity="0.48"/><circle cx="${pos[0]}" cy="${pos[1]}" r="3.1" fill="currentColor"/></svg>`;
  }

  const CANCEL_ICON_SVG = '<svg viewBox="0 0 24 24" aria-hidden="true"><line x1="6.4" y1="6.4" x2="17.6" y2="17.6" stroke="currentColor" stroke-width="2.4" stroke-linecap="round"/><line x1="17.6" y1="6.4" x2="6.4" y2="17.6" stroke="currentColor" stroke-width="2.4" stroke-linecap="round"/></svg>';
  const APPLY_ICON_SVG = '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M5.2 12.6L10.0 17.4L19.0 7.2" fill="none" stroke="currentColor" stroke-width="2.6" stroke-linecap="round" stroke-linejoin="round"/></svg>';
  const SEEK_GROUP_ICON_SVG = '<svg viewBox="0 0 24 24" aria-hidden="true"><rect x="3.5" y="10.6" width="17" height="2.8" rx="1.4" fill="currentColor" opacity="0.34"/><rect x="3.5" y="10.6" width="10.2" height="2.8" rx="1.4" fill="currentColor"/><circle cx="13.7" cy="12" r="2.7" fill="currentColor"/></svg>';
  const PLAY_GROUP_ICON_SVG = '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M8.2 6.1L18.2 12L8.2 17.9Z" fill="currentColor" stroke="currentColor" stroke-width="1.8" stroke-linejoin="round"/></svg>';
  const COPY_ICON_SVG = '<svg viewBox="0 0 24 24" aria-hidden="true"><rect x="3.6" y="3.6" width="12.2" height="13.2" rx="2.6" fill="none" stroke="currentColor" stroke-width="2" opacity="0.55"/><rect x="8.2" y="7.2" width="12.2" height="13.2" rx="2.6" fill="none" stroke="currentColor" stroke-width="2"/></svg>';
  const IMPORT_ICON_SVG = '<svg viewBox="0 0 24 24" aria-hidden="true"><line x1="12" y1="3.6" x2="12" y2="15.4" stroke="currentColor" stroke-width="2.2" stroke-linecap="round"/><polyline points="7.2,11.2 12,16.0 16.8,11.2" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round"/><line x1="4.8" y1="20.2" x2="19.2" y2="20.2" stroke="currentColor" stroke-width="2.2" stroke-linecap="round"/></svg>';
  const PASTE_ICON_SVG = '<svg viewBox="0 0 24 24" aria-hidden="true"><rect x="5" y="5.4" width="14" height="15.4" rx="3" fill="none" stroke="currentColor" stroke-width="2"/><rect x="8.6" y="2.8" width="6.8" height="3.8" rx="1.6" fill="currentColor"/></svg>';

  function createExpressiveSlider({ label, value, min, max, format, onChange }) {
    const row = document.createElement('div');
    row.className = 'slider-row';

    const lbl = document.createElement('span');
    lbl.className = 'slider-label';
    lbl.title = label;
    lbl.setAttribute('aria-label', label);
    lbl.innerHTML = getSliderIconSvg(label);

    const area = document.createElement('div');
    area.className = 'slider-track-area';
    const cv = document.createElement('canvas');
    cv.className = 'slider-canvas';
    area.appendChild(cv);

    const valEl = document.createElement('button');
    valEl.type = 'button';
    valEl.className = 'slider-value';
    valEl.title = L().sliderTip;
    valEl.textContent = format(value);

    row.append(lbl, area, valEl);

    let currVal = value;
    let dragging = false;

    function drawSlider() {
      const rect = area.getBoundingClientRect();
      const w = rect.width || 180;
      const h = rect.height || 32;
      const dpr = state.dpr;
      cv.width = Math.round(w * dpr);
      cv.height = Math.round(h * dpr);
      const g = cv.getContext('2d');
      g.setTransform(dpr, 0, 0, dpr, 0, 0);

      const ratio = clamp((currVal - min) / Math.max(0.0001, max - min), 0, 1);
      const trackH = 8;
      const y = (h - trackH) / 2;
      const gap = 5;
      const hW = dragging ? 3 : 4.5;
      const hH = dragging ? 22 : 18;
      const thumbX = clamp(w * ratio, hW / 2, w - hW / 2);

      const drawPill = (x, py, pw, ph, color) => {
        if (pw <= 1) return;
        const rad = Math.min(ph / 2, pw / 2);
        g.fillStyle = color;
        g.beginPath();
        g.roundRect(x, py, pw, ph, rad);
        g.fill();
      };

      const activeEnd = Math.max(0, thumbX - hW / 2 - gap);
      drawPill(0, y, activeEnd, trackH, rgbToCss(state.themeCurr.accent));

      const inactiveStart = Math.min(w, thumbX + hW / 2 + gap);
      drawPill(inactiveStart, y, Math.max(0, w - inactiveStart), trackH, rgbToCss(state.themeCurr.trackBg));

      drawPill(thumbX - hW / 2, (h - hH) / 2, hW, hH, rgbToCss(state.themeCurr.soft));
    }

    function updateFromClientX(clientX) {
      const rect = area.getBoundingClientRect();
      const r = clamp((clientX - rect.left) / Math.max(1, rect.width), 0, 1);
      currVal = min + (max - min) * r;
      valEl.textContent = format(currVal);
      onChange(currVal);
      drawSlider();
    }

    const setScrubbingVisual = (active) => {
      row.classList.toggle('is-scrubbing', active);
      const panel = row.closest('.m3-panel');
      if (panel) panel.classList.toggle('slider-scrubbing', active);
    };

    area.addEventListener('pointerdown', (e) => {
      e.preventDefault();
      registerTouch();
      dragging = true;
      setScrubbingVisual(true);
      try { area.setPointerCapture(e.pointerId); } catch (_) {}
      updateFromClientX(e.clientX);
    });
    area.addEventListener('pointermove', (e) => {
      if (!dragging) return;
      updateFromClientX(e.clientX);
    });
    const endDrag = () => {
      if (!dragging) return;
      dragging = false;
      setScrubbingVisual(false);
      drawSlider();
    };
    area.addEventListener('pointerup', endDrag);
    area.addEventListener('pointercancel', endDrag);
    area.addEventListener('lostpointercapture', endDrag);

    valEl.addEventListener('click', (e) => {
      e.stopPropagation();
      registerTouch();
      const displayedText = format(currVal);
      const isNormPct = displayedText.endsWith('%') && Math.abs(max) <= 1.05 && Math.abs(min) <= 1.05;
      const displayScale = isNormPct ? 100 : 1;
      const isDecimal = displayedText.endsWith('x') || (!isNormPct && (max - min) <= 5);
      const unitSuffix = displayedText.endsWith('%')
        ? '%'
        : displayedText.endsWith('x')
          ? 'x'
          : displayedText.endsWith('°')
            ? '°'
            : displayedText.endsWith('px')
              ? 'px'
              : displayedText.endsWith('秒')
                ? '秒'
                : displayedText.endsWith('s')
                  ? 's'
                  : '';
      const dMin = min * displayScale;
      const dMax = max * displayScale;
      const fineStep = isDecimal ? 0.01 : 1;
      const fmtNum = (n) => (isDecimal ? Number(n).toFixed(2) : String(Math.round(n)));

      const overlay = document.createElement('div');
      overlay.className = 'num-modal-overlay';

      const card = document.createElement('div');
      card.className = 'num-modal-card';

      const head = document.createElement('div');
      head.className = 'num-modal-head';
      const headLeft = document.createElement('div');
      headLeft.className = 'num-modal-head-left';

      const badge = document.createElement('div');
      badge.className = 'num-modal-badge';
      badge.innerHTML = getSliderIconSvg(label);

      const headText = document.createElement('div');
      headText.className = 'num-modal-head-text';

      const title = document.createElement('div');
      title.className = 'num-modal-title';
      title.textContent = label;

      const hint = document.createElement('div');
      hint.className = 'num-modal-hint';
      hint.textContent = `${L().rangePrefix}${fmtNum(dMin)} ~ ${fmtNum(dMax)}${unitSuffix}`;

      headText.append(title, hint);
      headLeft.append(badge, headText);
      head.appendChild(headLeft);

      const inputRow = document.createElement('div');
      inputRow.className = 'num-modal-input-row';

      const inputWrap = document.createElement('div');
      inputWrap.className = 'num-modal-input-wrap';

      const input = document.createElement('input');
      input.type = 'text';
      input.className = 'num-modal-input';
      input.setAttribute('inputmode', isDecimal ? 'decimal' : 'numeric');
      input.value = fmtNum(currVal * displayScale);

      inputWrap.appendChild(input);
      if (unitSuffix) {
        const u = document.createElement('span');
        u.className = 'num-modal-unit';
        u.textContent = unitSuffix;
        inputWrap.appendChild(u);
      }
      inputRow.appendChild(inputWrap);

      if (min < 0) {
        const signBtn = document.createElement('button');
        signBtn.type = 'button';
        signBtn.className = 'num-modal-sign-btn';
        signBtn.textContent = '±';
        signBtn.addEventListener('click', () => {
          const t = input.value.trim();
          if (t.startsWith('-')) input.value = t.slice(1);
          else if (t.startsWith('+')) input.value = '-' + t.slice(1);
          else input.value = '-' + t;
          input.focus();
        });
        inputRow.appendChild(signBtn);
      }

      const stepRow = document.createElement('div');
      stepRow.className = 'num-modal-steps';
      const stepLabel = isDecimal ? '0.01' : '1';
      const nudge = (delta) => {
        const parsed = parseFloat(input.value.trim());
        const base = Number.isFinite(parsed) ? parsed : currVal * displayScale;
        const next = clamp(base + delta, dMin, dMax);
        input.value = fmtNum(next);
      };
      const minusBtn = document.createElement('button');
      minusBtn.type = 'button';
      minusBtn.className = 'num-modal-step-btn';
      minusBtn.textContent = `-${stepLabel}`;
      minusBtn.addEventListener('click', () => nudge(-fineStep));

      const plusBtn = document.createElement('button');
      plusBtn.type = 'button';
      plusBtn.className = 'num-modal-step-btn';
      plusBtn.textContent = `+${stepLabel}`;
      plusBtn.addEventListener('click', () => nudge(fineStep));
      stepRow.append(minusBtn, plusBtn);

      const actions = document.createElement('div');
      actions.className = 'num-modal-icon-actions';
      const cancelBtn = document.createElement('button');
      cancelBtn.type = 'button';
      cancelBtn.className = 'num-modal-icon-btn';
      cancelBtn.setAttribute('aria-label', L().cancel);
      cancelBtn.innerHTML = CANCEL_ICON_SVG;

      const okBtn = document.createElement('button');
      okBtn.type = 'button';
      okBtn.className = 'num-modal-icon-btn primary';
      okBtn.setAttribute('aria-label', L().apply);
      okBtn.innerHTML = APPLY_ICON_SVG;
      actions.append(cancelBtn, okBtn);

      const close = () => overlay.remove();
      const commit = () => {
        const cleaned = input.value
          .trim()
          .replace(/[＋]/g, '+')
          .replace(/[－−]/g, '-')
          .replace(/(%|x|°|px|dp|秒|s)/gi, '')
          .trim();
        const num = parseFloat(cleaned);
        if (Number.isFinite(num)) {
          currVal = clamp(num / displayScale, min, max);
          valEl.textContent = format(currVal);
          onChange(currVal);
          drawSlider();
        }
        close();
      };

      cancelBtn.addEventListener('click', close);
      okBtn.addEventListener('click', commit);
      overlay.addEventListener('click', (ev) => {
        if (ev.target === overlay) close();
      });
      input.addEventListener('keydown', (ev) => {
        if (ev.key === 'Enter') {
          ev.preventDefault();
          commit();
        } else if (ev.key === 'Escape') {
          ev.preventDefault();
          close();
        }
      });

      card.append(head, inputRow, stepRow, actions);
      overlay.appendChild(card);
      document.body.appendChild(overlay);
      requestAnimationFrame(() => {
        input.focus();
        input.select();
      });
    });

    requestAnimationFrame(drawSlider);
    return row;
  }

  function createToggleRow(labelText, checked, onToggle) {
    const row = document.createElement('div');
    row.className = 'row-between';
    const lbl = document.createElement('span');
    lbl.className = 'row-sub-label';
    lbl.textContent = labelText;

    const btn = document.createElement('button');
    btn.type = 'button';
    btn.className = `m3-toggle ${checked ? 'checked' : ''}`;
    btn.innerHTML = '<span class="m3-toggle-thumb"></span>';
    btn.addEventListener('click', () => {
      registerTouch();
      onToggle(!checked);
    });
    row.append(lbl, btn);
    return row;
  }

  // 渲染「排版工作台」
  const LAYOUT_CAT_NAMES = ['唱片', '唱臂', '歌名', '按鍵', '歌詞', '互動'];
  const LAYOUT_RESET_LABELS = [
    '重置唱片位置',
    '重置唱臂設定',
    '重置歌名設定',
    '重置按鍵與進度條',
    '重置歌詞設定',
    '重置互動設定'
  ];

  function saveGesture(patch) {
    state.gestureConfig = { ...state.gestureConfig, ...patch };
    try { localStorage.setItem('qv_gesture_config', JSON.stringify(state.gestureConfig)); } catch (_) {}
  }

  function saveDiscStyle(patch) {
    state.discStyleConfig = { ...state.discStyleConfig, ...patch };
    try { localStorage.setItem('qv_disc_style', JSON.stringify(state.discStyleConfig)); } catch (_) {}
  }

  function renderLayoutPanel() {
    const meta = state.layoutMeta || computeLayoutTargets();
    const pk = meta.profileKey;
    const t = state.tunings[pk];
    const restricted = isFreeTierRestricted();
    if (restricted && state.layoutCategory === 5) {
      state.layoutCategory = 0;
    }

    const loc = L();
    const catName = (state.layoutCategory === 3 && restricted)
      ? loc.catProgress
      : (loc.catNames[state.layoutCategory] || loc.catLayoutFallback);
    const anchorId = t.zoomAnchor || 'auto';
    const anchorLbl = loc.anchors[anchorId] || anchorId;
    const profName = loc.profiles[pk] || PROFILES[pk].name;
    layoutPanelTitle.textContent = pk.endsWith('_zoomed')
      ? (isEnglishActive() ? `${catName} · ${profName} (${anchorLbl})` : `${catName} · ${profName}（${anchorLbl}）`)
      : `${catName} · ${profName}`;
    const resetTitle = (state.layoutCategory === 3 && restricted)
      ? loc.resetProgress
      : (loc.resetLabels[state.layoutCategory] || loc.resetCurrentTab);
    resetLayoutBtn.title = resetTitle;
    resetLayoutBtn.setAttribute('aria-label', resetTitle);

    if (layoutCtrlTabBtn) {
      const playGlyph = layoutCtrlTabBtn.querySelector('.ctrl-tab-play-glyph');
      const seekGlyph = layoutCtrlTabBtn.querySelector('.ctrl-tab-seek-glyph');
      if (playGlyph) playGlyph.classList.toggle('hidden', restricted);
      if (seekGlyph) seekGlyph.classList.toggle('hidden', !restricted);
      const ctrlTabLabel = restricted ? loc.catProgress : loc.catNames[3];
      layoutCtrlTabBtn.setAttribute('aria-label', ctrlTabLabel);
      layoutCtrlTabBtn.title = ctrlTabLabel;
    }
    if (layoutGestureTabBtn) {
      layoutGestureTabBtn.classList.toggle('hidden', restricted);
    }

    layoutCategoryTabs.querySelectorAll('.expressive-tab').forEach((btn) => {
      const cat = Number(btn.dataset.cat);
      const isSelected = cat === state.layoutCategory;
      btn.classList.toggle('selected', isSelected);
      btn.setAttribute('aria-selected', isSelected ? 'true' : 'false');
    });

    const update = (patch) => {
      state.tunings[pk] = { ...state.tunings[pk], ...patch };
      saveTuning(pk, state.tunings[pk]);
    };

    const sw = Math.max(240, meta.stageW || state.vw);
    const sh = Math.max(240, meta.stageH || state.vh);
    const isBottomAnchor = meta.zoomed && meta.effectiveAnchor === 'bottom';
    const rawAnchorId = t.zoomAnchor || 'auto';
    const activeClosedDelta = (t.lyricsEnabled !== false)
      ? { titleOffsetY: 0, seekOffsetY: 0, controlsOffsetY: 0 }
      : lyricsClosedDeltaFor(pk, rawAnchorId);
    const effCtrlB = meta.baseCtrlB + activeClosedDelta.controlsOffsetY;
    const effSeekB = meta.baseSeekB + activeClosedDelta.seekOffsetY;
    const effTitleB = meta.baseTitleB + activeClosedDelta.titleOffsetY;

    const discMaxX = Math.max(160, sw * 0.60);
    const discMaxY = Math.max(180, sh * 0.65);
    const titleMinY = Math.min(4 - effTitleB, t.titleOffsetY);
    const titleMaxY = Math.max(Math.max(4, sh - 54) - effTitleB, t.titleOffsetY, titleMinY + 20);
    const seekMinY = Math.min(0 - effSeekB, t.seekOffsetY);
    const seekMaxY = Math.max(Math.max(0, sh - 26) - effSeekB, t.seekOffsetY, seekMinY + 20);
    const ctrlMinY = Math.min(0 - effCtrlB, t.controlsOffsetY);
    const ctrlMaxY = Math.max(Math.max(0, sh - 52) - effCtrlB, t.controlsOffsetY, ctrlMinY + 20);
    const marginMinX = isBottomAnchor ? -Math.max(120, sw * 0.42) : -20;
    const marginMaxX = Math.max(isBottomAnchor ? 120 : 60, sw * 0.42);

    layoutControlsBody.innerHTML = '';
    if (state.layoutCategory === 0) {
      const zoomedPk = meta.isSquare ? 'square_zoomed' : (meta.isLandscape ? 'land_zoomed' : 'tall_zoomed');
      const currentAnchor = (state.tunings[zoomedPk] && state.tunings[zoomedPk].zoomAnchor) || 'auto';

      const anchorSec = document.createElement('div');
      anchorSec.className = 'anchor-section';
      const anchorRows = document.createElement('div');
      anchorRows.className = 'anchor-rows';

      [ZOOM_ANCHORS.slice(0, 3), ZOOM_ANCHORS.slice(3, 6)].forEach((rowItems) => {
        const rowEl = document.createElement('div');
        rowEl.className = 'anchor-expressive-row';
        rowItems.forEach((opt) => {
          const btn = document.createElement('button');
          btn.type = 'button';
          btn.className = `expressive-tab ${currentAnchor === opt.id ? 'selected' : ''}`;
          const aName = loc.anchors[opt.id] || opt.label;
          btn.title = aName;
          btn.setAttribute('aria-label', aName);
          btn.innerHTML = getZoomAnchorIconSvg(opt.id);
          btn.addEventListener('click', () => {
            registerTouch();
            if (navigator.vibrate) navigator.vibrate(10);
            const prevTuning = state.tunings[zoomedPk] || defaultTuningFor(zoomedPk);
            const prevAnchor = prevTuning.zoomAnchor || 'auto';
            saveTuning(zoomedPk, { ...prevTuning, zoomAnchor: prevAnchor });

            const restored = loadAnchorTuning(zoomedPk, opt.id);
            state.tunings[zoomedPk] = restored;
            saveTuning(zoomedPk, restored);

            state.zoomSpringUntil = performance.now() + 750;
            if (!state.isZoomed) {
              state.isZoomed = true;
              localStorage.setItem('qv_zoomed', '1');
            }
            state.layoutMeta = computeLayoutTargets();
            renderLayoutPanel();
          });
          rowEl.appendChild(btn);
        });
        anchorRows.appendChild(rowEl);
      });
      anchorSec.appendChild(anchorRows);

      layoutControlsBody.append(
        anchorSec,
        createExpressiveSlider({ label: loc.lbl.size, value: t.discScale, min: 0.4, max: 1.8, format: (v) => `${v.toFixed(2)}x`, onChange: (v) => update({ discScale: v }) }),
        createExpressiveSlider({ label: loc.lbl.h, value: t.discOffsetX, min: -discMaxX, max: discMaxX, format: (v) => `${v >= 0 ? '+' : ''}${Math.round(v)}`, onChange: (v) => update({ discOffsetX: v }) }),
        createExpressiveSlider({ label: loc.lbl.v, value: t.discOffsetY, min: -discMaxY, max: discMaxY, format: (v) => `${v >= 0 ? '+' : ''}${Math.round(v)}`, onChange: (v) => update({ discOffsetY: v }) })
      );
    } else if (state.layoutCategory === 1) {
      layoutControlsBody.append(
        createToggleRow(loc.toggleTonearm, t.tonearmEnabled, (val) => { update({ tonearmEnabled: val }); renderLayoutPanel(); }),
        createExpressiveSlider({ label: loc.lbl.angle, value: t.tonearmAngleDeg, min: 0, max: 360, format: (v) => `${Math.round(v)}°`, onChange: (v) => update({ tonearmAngleDeg: v }) }),
        createExpressiveSlider({ label: loc.lbl.size, value: t.tonearmScale, min: 0.5, max: 1.6, format: (v) => `${v.toFixed(2)}x`, onChange: (v) => update({ tonearmScale: v }) })
      );
    } else if (state.layoutCategory === 2) {
      layoutControlsBody.append(
        createExpressiveSlider({ label: loc.lbl.v, value: t.titleOffsetY, min: titleMinY, max: titleMaxY, format: (v) => `${v >= 0 ? '+' : ''}${Math.round(v)}`, onChange: (v) => update({ titleOffsetY: v }) }),
        createExpressiveSlider({ label: loc.lbl.size, value: t.titleScale, min: 0.55, max: 1.8, format: (v) => `${v.toFixed(2)}x`, onChange: (v) => update({ titleScale: v }) }),
        createExpressiveSlider({ label: loc.lbl.margin, value: t.marginOffsetX, min: marginMinX, max: marginMaxX, format: (v) => `${v >= 0 ? '+' : ''}${Math.round(v)}`, onChange: (v) => update({ marginOffsetX: v }) })
      );
    } else if (state.layoutCategory === 3) {
      const seekHdr = document.createElement('div');
      seekHdr.className = 'controls-group-header';
      seekHdr.title = loc.lbl.seekGrp;
      seekHdr.innerHTML = SEEK_GROUP_ICON_SVG;

      layoutControlsBody.append(
        seekHdr,
        createExpressiveSlider({ label: loc.lbl.seekY, value: t.seekOffsetY, min: seekMinY, max: seekMaxY, format: (v) => `${v >= 0 ? '+' : ''}${Math.round(v)}`, onChange: (v) => update({ seekOffsetY: v }) }),
        createExpressiveSlider({ label: loc.lbl.seekW, value: t.seekWidthScale, min: 0.3, max: 1.6, format: (v) => `${v.toFixed(2)}x`, onChange: (v) => update({ seekWidthScale: v }) })
      );
      if (!restricted) {
        const ctrlHdr = document.createElement('div');
        ctrlHdr.className = 'controls-group-header second-group';
        ctrlHdr.title = loc.lbl.ctrlGrp;
        ctrlHdr.innerHTML = PLAY_GROUP_ICON_SVG;

        layoutControlsBody.append(
          ctrlHdr,
          createExpressiveSlider({ label: loc.lbl.ctrlY, value: t.controlsOffsetY, min: ctrlMinY, max: ctrlMaxY, format: (v) => `${v >= 0 ? '+' : ''}${Math.round(v)}`, onChange: (v) => update({ controlsOffsetY: v }) }),
          createExpressiveSlider({ label: loc.lbl.ctrlS, value: t.controlsScale, min: 0.65, max: 1.5, format: (v) => `${v.toFixed(2)}x`, onChange: (v) => update({ controlsScale: v }) })
        );
      }
    } else if (state.layoutCategory === 4) {
      const lyricsEnabled = t.lyricsEnabled !== false;
      const lyricsAlpha = typeof t.lyricsAlpha === 'number' ? t.lyricsAlpha : 1;
      const lyricsScale = typeof t.lyricsScale === 'number' ? t.lyricsScale : 1;
      const lyricsLineGap = typeof t.lyricsLineGap === 'number' ? t.lyricsLineGap : 10;
      const lyricsWeight = typeof t.lyricsWeight === 'number' ? t.lyricsWeight : 700;
      const lyricsOffsetX = typeof t.lyricsOffsetX === 'number' ? t.lyricsOffsetX : 0;
      const lyricsOffsetY = typeof t.lyricsOffsetY === 'number' ? t.lyricsOffsetY : 0;
      const lyricsMaxX = Math.max(90, sw * 0.48);
      const lyricsMinY = Math.min(0 - meta.baseLyricsB, lyricsOffsetY);
      const lyricsMaxY = Math.max(Math.max(0, sh - 80) - meta.baseLyricsB, lyricsOffsetY, lyricsMinY + 20);

      layoutControlsBody.append(
        createToggleRow(loc.toggleLyrics, lyricsEnabled, (val) => { update({ lyricsEnabled: val }); renderLayoutPanel(); })
      );
      if (lyricsEnabled) {
        layoutControlsBody.append(
          createExpressiveSlider({ label: loc.lbl.alpha, value: lyricsAlpha, min: 0.05, max: 1.0, format: (v) => `${Math.round(v * 100)}%`, onChange: (v) => update({ lyricsAlpha: v }) }),
          createExpressiveSlider({ label: loc.lbl.size, value: lyricsScale, min: 0.6, max: 1.6, format: (v) => `${v.toFixed(2)}x`, onChange: (v) => update({ lyricsScale: v }) }),
          createExpressiveSlider({ label: loc.lbl.gap, value: lyricsLineGap, min: 0, max: 36, format: (v) => `${Math.round(v)}px`, onChange: (v) => update({ lyricsLineGap: Math.round(v) }) }),
          createExpressiveSlider({ label: loc.lbl.weight, value: lyricsWeight, min: 300, max: 900, format: (v) => `${Math.round(v)}`, onChange: (v) => update({ lyricsWeight: Math.round(v) }) }),
          createExpressiveSlider({ label: loc.lbl.h, value: lyricsOffsetX, min: -lyricsMaxX, max: lyricsMaxX, format: (v) => `${v >= 0 ? '+' : ''}${Math.round(v)}`, onChange: (v) => update({ lyricsOffsetX: v }) }),
          createExpressiveSlider({ label: loc.lbl.v, value: lyricsOffsetY, min: lyricsMinY, max: lyricsMaxY, format: (v) => `${v >= 0 ? '+' : ''}${Math.round(v)}`, onChange: (v) => update({ lyricsOffsetY: v }) })
        );
      }
    } else {
      const g = state.gestureConfig;
      const secPerRev = clamp(typeof g.discScrubSecPerRev === 'number' ? g.discScrubSecPerRev : 30, 10, 60);

      layoutControlsBody.append(
        createToggleRow(loc.toggleDiscScrub, g.discScrubEnabled !== false, (val) => {
          saveGesture({ discScrubEnabled: val });
          renderLayoutPanel();
        })
      );
      if (g.discScrubEnabled !== false) {
        layoutControlsBody.append(
          createExpressiveSlider({
            label: loc.lbl.scrub,
            value: secPerRev,
            min: 10,
            max: 60,
            format: (v) => `${Math.round(v)}${loc.unitSec}`,
            onChange: (v) => saveGesture({ discScrubSecPerRev: Math.round(v) })
          })
        );
      }
      layoutControlsBody.append(
        createToggleRow(loc.toggleTonearmScrub, g.tonearmScrubEnabled !== false, (val) => {
          saveGesture({ tonearmScrubEnabled: val });
          renderLayoutPanel();
        }),
        createToggleRow(loc.toggleHaptics, g.hapticsEnabled !== false, (val) => {
          saveGesture({ hapticsEnabled: val });
          if (val) triggerHaptic(22);
          renderLayoutPanel();
        })
      );
      if (g.hapticsEnabled !== false) {
        const hapticStrength = clamp(typeof g.hapticStrength === 'number' ? g.hapticStrength : 40, 10, 100);
        let lastPreviewVib = 0;
        layoutControlsBody.append(
          createExpressiveSlider({
            label: loc.lbl.haptic,
            value: hapticStrength,
            min: 10,
            max: 100,
            format: (v) => `${Math.round(v)}%`,
            onChange: (v) => {
              const rounded = Math.round(v);
              saveGesture({ hapticStrength: rounded });
              const nowP = performance.now();
              if (nowP - lastPreviewVib >= 180) {
                lastPreviewVib = nowP;
                triggerHaptic(20);
              }
            }
          })
        );
      }
      const hint = document.createElement('p');
      hint.className = 'hint-text';
      hint.textContent = loc.gestureHint;
      layoutControlsBody.appendChild(hint);
    }
  }

  function round3(v) {
    return Math.round(Number(v || 0) * 1000) / 1000;
  }

  function bytesToBase64Url(bytes) {
    let bin = '';
    for (let i = 0; i < bytes.length; i++) bin += String.fromCharCode(bytes[i]);
    return btoa(bin).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/g, '');
  }

  function base64ToBytes(rawPart) {
    let b64 = String(rawPart || '')
      .replace(/\s+/g, '')
      .replace(/-/g, '+')
      .replace(/_/g, '/')
      .replace(/[^A-Za-z0-9+/=]/g, '');
    if (b64.length < 8) return null;
    const mod = b64.length % 4;
    if (mod !== 0) b64 += '='.repeat(4 - mod);
    const bin = atob(b64);
    const bytes = new Uint8Array(bin.length);
    for (let i = 0; i < bin.length; i++) bytes[i] = bin.charCodeAt(i);
    return bytes;
  }

  async function gzipBytes(text) {
    const raw = new TextEncoder().encode(text);
    const cs = new CompressionStream('gzip');
    const writer = cs.writable.getWriter();
    writer.write(raw);
    writer.close();
    const ab = await new Response(cs.readable).arrayBuffer();
    return new Uint8Array(ab);
  }

  const MAX_DECOMPRESSED_BYTES = 65536;

  async function gunzipBytes(bytes) {
    const ds = new DecompressionStream('gzip');
    const writer = ds.writable.getWriter();
    writer.write(bytes);
    writer.close();
    const reader = ds.readable.getReader();
    const chunks = [];
    let total = 0;
    while (true) {
      const { value, done } = await reader.read();
      if (done) break;
      total += value.byteLength;
      if (total > MAX_DECOMPRESSED_BYTES) {
        try { await reader.cancel(); } catch (_) {}
        throw new Error('Preset code exceeds maximum safe size');
      }
      chunks.push(value);
    }
    const merged = new Uint8Array(total);
    let offset = 0;
    for (const c of chunks) {
      merged.set(c, offset);
      offset += c.byteLength;
    }
    return new TextDecoder().decode(merged);
  }

  function compactTuningObj(t) {
    return {
      discScale: round3(t.discScale ?? 1),
      discOffsetX: round3(t.discOffsetX ?? 0),
      discOffsetY: round3(t.discOffsetY ?? 0),
      titleOffsetY: round3(t.titleOffsetY ?? 0),
      titleScale: round3(t.titleScale ?? 1),
      marginOffsetX: round3(t.marginOffsetX ?? 0),
      seekOffsetY: round3(t.seekOffsetY ?? 0),
      seekWidthScale: round3(t.seekWidthScale ?? 1),
      controlsOffsetY: round3(t.controlsOffsetY ?? 0),
      controlsScale: round3(t.controlsScale ?? 1),
      tonearmEnabled: t.tonearmEnabled !== false,
      tonearmAngleDeg: round3(t.tonearmAngleDeg ?? 318),
      tonearmScale: round3(t.tonearmScale ?? 1),
      zoomAnchor: String(t.zoomAnchor || 'auto'),
      lyricsEnabled: t.lyricsEnabled !== false,
      lyricsAlpha: round3(t.lyricsAlpha ?? 1),
      lyricsScale: round3(t.lyricsScale ?? 1),
      lyricsLineGap: round3(t.lyricsLineGap ?? 10),
      lyricsWeight: Math.round(Number(t.lyricsWeight ?? 700)),
      lyricsOffsetX: round3(t.lyricsOffsetX ?? 0),
      lyricsOffsetY: round3(t.lyricsOffsetY ?? 0)
    };
  }

  async function exportPresetCode() {
    const tunings = {};
    for (const pk of Object.keys(PROFILES)) {
      if (state.tunings[pk]) tunings[pk] = compactTuningObj(state.tunings[pk]);
    }
    const anchors = {};
    try {
      for (let i = 0; i < localStorage.length; i++) {
        const k = localStorage.key(i);
        if (k && k.startsWith('qv_layout_') && k.includes('_anchor_')) {
          const val = localStorage.getItem(k);
          if (!val) continue;
          const body = k.replace(/^qv_layout_/, '');
          const parts = body.split('_anchor_');
          if (parts.length === 2 && PROFILES[parts[0]]) {
            anchors[`${parts[0]}:${parts[1]}`] = compactTuningObj(JSON.parse(val));
          }
        }
      }
    } catch (_) {}

    const payload = {
      v: 2,
      t: tunings,
      bg: {
        enabled: Boolean(state.bgConfig.enabled),
        blurDp: round3(state.bgConfig.blurDp ?? 58),
        darkness: round3(state.bgConfig.darkness ?? 0.65),
        zoom: round3(state.bgConfig.zoom ?? 1.12),
        panX: round3(state.bgConfig.panX ?? 0),
        panY: round3(state.bgConfig.panY ?? 0)
      },
      bi: {
        enabled: state.burnInConfig.enabled !== false,
        idleBrightness: round3(state.burnInConfig.idleBrightness ?? 0.22),
        pureBlackIdle: Boolean(state.burnInConfig.pureBlackIdle)
      },
      ds: {
        sheenBreath: state.discStyleConfig.sheenBreath !== false,
        translucentVinyl: Boolean(state.discStyleConfig.translucentVinyl),
        deadWaxArc: state.discStyleConfig.deadWaxArc !== false,
        deadWaxMode: String(state.discStyleConfig.deadWaxMode || 'none'),
        deadWaxCustom: String(state.discStyleConfig.deadWaxCustom ?? 'QUIET VINYL')
      },
      g: {
        discScrubEnabled: state.gestureConfig.discScrubEnabled !== false,
        tonearmScrubEnabled: state.gestureConfig.tonearmScrubEnabled !== false,
        discScrubSecPerRev: Math.round(Number(state.gestureConfig.discScrubSecPerRev ?? 30)),
        hapticsEnabled: state.gestureConfig.hapticsEnabled !== false,
        hapticStrength: Math.round(Number(state.gestureConfig.hapticStrength ?? 40))
      },
      th: state.selectedThemeId,
      pv: Boolean(state.freeUiOverride),
      hd: Boolean(state.hdArtEnabled)
    };
    if (Object.keys(anchors).length > 0) payload.a = anchors;

    const jsonStr = JSON.stringify(payload);
    if (typeof CompressionStream === 'function') {
      try {
        const gz = await gzipBytes(jsonStr);
        return 'QV2:' + bytesToBase64Url(gz);
      } catch (_) {}
    }
    const rawBytes = new TextEncoder().encode(jsonStr);
    return 'QV1:' + bytesToBase64Url(rawBytes);
  }

  async function decodePresetJson(raw) {
    const trimmed = String(raw || '').trim();
    if (!trimmed) return null;
    if (trimmed.startsWith('{') && trimmed.endsWith('}')) {
      return JSON.parse(trimmed);
    }
    const upper = trimmed.toUpperCase();
    const qv2Idx = upper.indexOf('QV2:');
    if (qv2Idx >= 0) {
      const bytes = base64ToBytes(trimmed.slice(qv2Idx + 4));
      if (!bytes) return null;
      const jsonStr = await gunzipBytes(bytes);
      return JSON.parse(jsonStr);
    }
    const qv1Idx = upper.indexOf('QV1:');
    const bytes = base64ToBytes(qv1Idx >= 0 ? trimmed.slice(qv1Idx + 4) : trimmed);
    if (!bytes) return null;
    if (bytes.length >= 2 && bytes[0] === 0x1F && bytes[1] === 0x8B) {
      const jsonStr = await gunzipBytes(bytes);
      return JSON.parse(jsonStr);
    }
    return JSON.parse(new TextDecoder().decode(bytes));
  }

  async function importPresetCode(raw) {
    try {
      const data = await decodePresetJson(raw);
      if (!data || typeof data !== 'object') return false;
      let applied = 0;

      const tunings = data.t || data.tunings;
      if (tunings && typeof tunings === 'object') {
        for (const [pk, t] of Object.entries(tunings)) {
          if (PROFILES[pk] && t && typeof t === 'object') {
            const merged = { ...defaultTuningFor(pk, t.zoomAnchor || 'auto'), ...t };
            state.tunings[pk] = merged;
            saveTuning(pk, merged);
            applied++;
          }
        }
      }
      const anchors = data.a || data.anchorLayouts;
      if (anchors && typeof anchors === 'object') {
        for (const [rawKey, val] of Object.entries(anchors)) {
          if (!val || typeof val !== 'object') continue;
          let storageKey = null;
          if (rawKey.includes(':')) {
            const parts = rawKey.split(':');
            if (parts.length === 2 && PROFILES[parts[0]]) {
              storageKey = anchorStorageKey(parts[0], parts[1]);
            }
          } else if (rawKey.startsWith('qv_layout_')) {
            storageKey = rawKey;
          }
          if (storageKey) {
            try { localStorage.setItem(storageKey, JSON.stringify(val)); } catch (_) {}
            applied++;
          }
        }
      }
      const bg = data.bg || data.bgConfig;
      if (bg && typeof bg === 'object') { saveBg(bg); applied++; }
      const bi = data.bi || data.burnInConfig;
      if (bi && typeof bi === 'object') { saveBurnIn(bi); applied++; }
      const ds = data.ds || data.discStyleConfig;
      if (ds && typeof ds === 'object') { saveDiscStyle(ds); applied++; }
      const g = data.g || data.gestureConfig;
      if (g && typeof g === 'object') { saveGesture(g); applied++; }
      const tid = typeof data.th === 'string' ? data.th : data.selectedThemeId;
      if (typeof tid === 'string' && THEME_PRESETS.some((p) => p.id === tid)) {
        state.selectedThemeId = tid;
        try { localStorage.setItem('qv_theme_id', tid); } catch (_) {}
        updateThemeTarget();
        applied++;
      }
      if (typeof data.pv === 'boolean') {
        state.freeUiOverride = data.pv;
        try { localStorage.setItem('qv_free_ui_preview', data.pv ? '1' : '0'); } catch (_) {}
        syncTierUi();
        applied++;
      }
      if (typeof data.hd === 'boolean') {
        state.hdArtEnabled = data.hd;
        try { localStorage.setItem('qv_hd_art', data.hd ? '1' : '0'); } catch (_) {}
        applied++;
      }
      if (typeof data.isZoomed === 'boolean') {
        state.isZoomed = data.isZoomed;
        state.zoomSpringUntil = performance.now() + 750;
        try { localStorage.setItem('qv_zoomed', data.isZoomed ? '1' : '0'); } catch (_) {}
        applied++;
      }

      if (applied === 0 && data.entries && typeof data.entries === 'object') {
        const mapVal = (k) => {
          const item = data.entries[k];
          return item && typeof item === 'object' ? item.v : undefined;
        };
        const fields = [
          'discScale', 'discOffsetX', 'discOffsetY', 'titleOffsetY', 'titleScale',
          'marginOffsetX', 'seekOffsetY', 'seekWidthScale', 'controlsOffsetY', 'controlsScale',
          'tonearmEnabled', 'tonearmAngleDeg', 'tonearmScale', 'zoomAnchor',
          'lyricsEnabled', 'lyricsAlpha', 'lyricsScale', 'lyricsLineGap',
          'lyricsWeight', 'lyricsOffsetX', 'lyricsOffsetY'
        ];
        for (const pk of Object.keys(PROFILES)) {
          const patch = {};
          let hasAny = false;
          for (const f of fields) {
            const v = mapVal(`layout_${pk}_${f}`);
            if (v !== undefined) { patch[f] = v; hasAny = true; }
          }
          if (hasAny) {
            const merged = { ...defaultTuningFor(pk, patch.zoomAnchor || 'auto'), ...patch };
            state.tunings[pk] = merged;
            saveTuning(pk, merged);
            applied++;
          }
          if (pk.endsWith('_zoomed')) {
            for (const a of ZOOM_ANCHORS) {
              const ap = {};
              let hasA = false;
              for (const f of fields) {
                const v = mapVal(`layout_${pk}_anchor_${a.id}_${f}`);
                if (v !== undefined) { ap[f] = v; hasA = true; }
              }
              if (hasA) {
                const mergedA = { ...defaultTuningFor(pk, a.id), ...ap, zoomAnchor: a.id };
                try { localStorage.setItem(anchorStorageKey(pk, a.id), JSON.stringify(mergedA)); } catch (_) {}
                applied++;
              }
            }
          }
        }
      }

      if (applied === 0) return false;
      state.layoutMeta = computeLayoutTargets();
      return true;
    } catch (_) {
      return false;
    }
  }

  function openPresetImportModal() {
    const overlay = document.createElement('div');
    overlay.className = 'num-modal-overlay';

    const card = document.createElement('div');
    card.className = 'num-modal-card';

    const head = document.createElement('div');
    head.className = 'num-modal-head';

    const headLeft = document.createElement('div');
    headLeft.className = 'num-modal-head-left';

    const badge = document.createElement('div');
    badge.className = 'num-modal-badge';
    badge.innerHTML = IMPORT_ICON_SVG;

    const headText = document.createElement('div');
    headText.className = 'num-modal-head-text';

    const title = document.createElement('div');
    title.className = 'num-modal-title';
    title.textContent = L().importTitle;

    const hint = document.createElement('div');
    hint.className = 'num-modal-hint';
    hint.textContent = L().importSubtitle;

    headText.append(title, hint);
    headLeft.append(badge, headText);

    const pasteBtn = document.createElement('button');
    pasteBtn.type = 'button';
    pasteBtn.className = 'num-modal-paste-btn';
    pasteBtn.title = L().pasteClipboard;
    pasteBtn.setAttribute('aria-label', L().pasteClipboard);
    pasteBtn.innerHTML = PASTE_ICON_SVG;

    head.append(headLeft, pasteBtn);

    const textarea = document.createElement('textarea');
    textarea.className = 'num-modal-textarea';
    textarea.placeholder = L().importPlaceholder;
    textarea.spellcheck = false;

    pasteBtn.addEventListener('click', async () => {
      registerTouch();
      try {
        const clip = await navigator.clipboard.readText();
        if (clip && clip.trim()) {
          textarea.value = clip.trim();
        } else {
          showToast(L().clipboardEmpty);
        }
      } catch (_) {
        showToast(L().pasteFallback);
        textarea.focus();
      }
    });

    const actions = document.createElement('div');
    actions.className = 'num-modal-icon-actions';

    const cancelBtn = document.createElement('button');
    cancelBtn.type = 'button';
    cancelBtn.className = 'num-modal-icon-btn';
    cancelBtn.setAttribute('aria-label', L().cancel);
    cancelBtn.innerHTML = CANCEL_ICON_SVG;

    const okBtn = document.createElement('button');
    okBtn.type = 'button';
    okBtn.className = 'num-modal-icon-btn primary';
    okBtn.setAttribute('aria-label', L().apply);
    okBtn.innerHTML = APPLY_ICON_SVG;

    actions.append(cancelBtn, okBtn);

    const close = () => overlay.remove();
    const commit = async () => {
      const ok = await importPresetCode(textarea.value);
      close();
      if (ok) {
        showToast(L().importOk);
        renderAppearancePanel();
      } else {
        showToast(L().importFail);
      }
    };

    cancelBtn.addEventListener('click', close);
    okBtn.addEventListener('click', commit);
    overlay.addEventListener('click', (ev) => {
      if (ev.target === overlay) close();
    });
    textarea.addEventListener('keydown', (ev) => {
      if (ev.key === 'Escape') {
        ev.preventDefault();
        close();
      }
    });

    card.append(head, textarea, actions);
    overlay.appendChild(card);
    document.body.appendChild(overlay);
    requestAnimationFrame(() => textarea.focus());
  }

  // 渲染「外觀與護螢幕面板」
  function saveBg(patch) {
    state.bgConfig = { ...state.bgConfig, ...patch };
    try { localStorage.setItem('qv_bg_config', JSON.stringify(state.bgConfig)); } catch (_) {}
    syncBlurredBackground(true);
  }

  function saveBurnIn(patch) {
    state.burnInConfig = { ...state.burnInConfig, ...patch };
    try { localStorage.setItem('qv_burnin_config', JSON.stringify(state.burnInConfig)); } catch (_) {}
    if (!state.burnInConfig.enabled) stopBrightnessPreview();
    syncIdleVisuals();
  }

  function stopBrightnessPreview() {
    clearTimeout(state.previewTimer);
    state.isPreviewingBrightness = false;
    syncIdleVisuals();
  }

  const APPEARANCE_TAB_NAMES = ['背景', '配色', '護螢幕', '連線', '盤面'];

  function renderAppearancePanel() {
    const loc = L();
    if (appearancePanelTitle) {
      appearancePanelTitle.textContent = loc.tabNames[state.appearanceTab] || loc.tabNames[0];
    }
    if (appearanceResetBtn) {
      const canResetAppTab = state.appearanceTab === 0 || state.appearanceTab === 4;
      appearanceResetBtn.classList.toggle('hidden', !canResetAppTab);
      const rLbl = state.appearanceTab === 0 ? loc.resetBg : loc.resetDisc;
      appearanceResetBtn.title = rLbl;
      appearanceResetBtn.setAttribute('aria-label', rLbl);
    }
    appearanceTabs.querySelectorAll('.expressive-tab').forEach((btn) => {
      const isSelected = Number(btn.dataset.tab) === state.appearanceTab;
      btn.classList.toggle('selected', isSelected);
      btn.setAttribute('aria-selected', isSelected ? 'true' : 'false');
    });
    appearanceBody.innerHTML = '';

    if (state.appearanceTab === 0) {
      // 背景分頁
      const topRow = document.createElement('div');
      topRow.className = 'row-between';

      const left = document.createElement('div');
      left.className = 'row-left';
      left.innerHTML = `<span class="row-label">${loc.albumBackdrop}</span>`;
      const toggle = document.createElement('button');
      toggle.type = 'button';
      toggle.className = `m3-toggle ${state.bgConfig.enabled ? 'checked' : ''}`;
      toggle.innerHTML = '<span class="m3-toggle-thumb"></span>';
      toggle.addEventListener('click', () => {
        saveBg({ enabled: !state.bgConfig.enabled });
        renderAppearancePanel();
      });
      left.appendChild(toggle);

      topRow.append(left);
      appearanceBody.appendChild(topRow);

      if (state.bgConfig.enabled) {
        const subRow = document.createElement('div');
        subRow.className = 'chip-row two-col';
        subRow.style.marginTop = '4px';
        loc.bgSub.forEach((txt, idx) => {
          const b = document.createElement('button');
          b.type = 'button';
          b.className = `m3-chip ${state.bgCategory === idx ? 'selected' : ''}`;
          b.textContent = txt;
          b.addEventListener('click', () => { state.bgCategory = idx; renderAppearancePanel(); });
          subRow.appendChild(b);
        });
        appearanceBody.appendChild(subRow);

        if (state.bgCategory === 0) {
          appearanceBody.append(
            createExpressiveSlider({ label: loc.lbl.blur, value: state.bgConfig.blurDp, min: 0, max: 100, format: (v) => v < 1 ? loc.unitOff : `${Math.round(v)}`, onChange: (v) => saveBg({ blurDp: v }) }),
            createExpressiveSlider({ label: loc.lbl.dark, value: state.bgConfig.darkness, min: 0, max: 0.95, format: (v) => `${Math.round(v * 100)}%`, onChange: (v) => saveBg({ darkness: v }) })
          );
        } else {
          appearanceBody.append(
            createExpressiveSlider({ label: loc.lbl.zoom, value: state.bgConfig.zoom, min: 1.0, max: 2.6, format: (v) => `${v.toFixed(2)}x`, onChange: (v) => saveBg({ zoom: v }) }),
            createExpressiveSlider({ label: loc.lbl.h, value: state.bgConfig.panX, min: -1, max: 1, format: (v) => `${v >= 0 ? '+' : ''}${Math.round(v * 100)}%`, onChange: (v) => saveBg({ panX: v }) }),
            createExpressiveSlider({ label: loc.lbl.v, value: state.bgConfig.panY, min: -1, max: 1, format: (v) => `${v >= 0 ? '+' : ''}${Math.round(v * 100)}%`, onChange: (v) => saveBg({ panY: v }) })
          );
        }
      } else {
        const p = document.createElement('p');
        p.className = 'hint-text';
        p.textContent = loc.bgOledHint;
        appearanceBody.appendChild(p);
      }

      const hdRow = createToggleRow(loc.hdAlbumArt, state.hdArtEnabled, (val) => {
        state.hdArtEnabled = val;
        try { localStorage.setItem('qv_hd_art', val ? '1' : '0'); } catch (_) {}
        if (state.mode === 'spotify' && state.track.key !== 'waiting') {
          if (val) {
            maybeUpgradeTrackArt(state.track.key, state.track.title, state.track.artist);
          } else {
            const origUrl = state.track.spotifyArtUrl || state.track.artUrl;
            if (origUrl) loadAlbumArtUrl(origUrl, state.track.key, false);
          }
        }
        renderAppearancePanel();
      });
      hdRow.style.marginTop = '6px';
      const hdHint = document.createElement('p');
      hdHint.className = 'hint-text';
      hdHint.textContent = state.hdArtEnabled
        ? loc.hdArtOnHint
        : loc.hdArtOffHint;
      appearanceBody.append(hdRow, hdHint);
    } else if (state.appearanceTab === 1) {
      // 配色分頁
      const preset = THEME_PRESETS.find((p) => p.id === state.selectedThemeId) || THEME_PRESETS[0];
      const title = document.createElement('div');
      title.className = 'swatch-title';
      title.textContent = `${loc.themePrefix}${loc.themes[preset.id] || preset.label}`;

      const grid = document.createElement('div');
      grid.className = 'swatch-grid';
      THEME_PRESETS.forEach((item) => {
        const btn = document.createElement('button');
        btn.type = 'button';
        btn.className = `swatch-btn ${item.isDynamic ? 'dynamic-swatch' : ''} ${item.id === state.selectedThemeId ? 'selected' : ''}`;
        if (!item.isDynamic) btn.style.background = item.swatch;
        if (item.isDynamic) btn.innerHTML = '<span class="swatch-dot"></span>';
        btn.title = loc.themes[item.id] || item.label;
        btn.addEventListener('click', () => {
          state.selectedThemeId = item.id;
          localStorage.setItem('qv_theme_id', item.id);
          updateThemeTarget();
          renderAppearancePanel();
        });
        grid.appendChild(btn);
      });
      appearanceBody.append(title, grid);
    } else if (state.appearanceTab === 2) {
      // 護螢幕分頁
      const topRow = document.createElement('div');
      topRow.className = 'row-between';

      const left = document.createElement('div');
      left.className = 'row-left';
      left.innerHTML = `<span class="row-label">${loc.burnInGuard}</span>`;
      const toggle = document.createElement('button');
      toggle.type = 'button';
      toggle.className = `m3-toggle ${state.burnInConfig.enabled ? 'checked' : ''}`;
      toggle.innerHTML = '<span class="m3-toggle-thumb"></span>';
      toggle.addEventListener('click', () => {
        saveBurnIn({ enabled: !state.burnInConfig.enabled });
        renderAppearancePanel();
      });
      left.appendChild(toggle);
      topRow.appendChild(left);

      if (state.burnInConfig.enabled) {
        const prevBtnEl = document.createElement('button');
        prevBtnEl.type = 'button';
        prevBtnEl.className = `reset-pill ${state.isPreviewingBrightness ? 'active-pill' : ''}`;
        prevBtnEl.textContent = state.isPreviewingBrightness ? loc.restoreBrightness : loc.preview3s;
        prevBtnEl.addEventListener('click', () => {
          if (state.isPreviewingBrightness) {
            stopBrightnessPreview();
          } else {
            state.isPreviewingBrightness = true;
            syncIdleVisuals();
            clearTimeout(state.previewTimer);
            state.previewTimer = setTimeout(() => {
              state.isPreviewingBrightness = false;
              syncIdleVisuals();
              if (state.showAppearancePanel && state.appearanceTab === 2) renderAppearancePanel();
            }, 3000);
          }
          renderAppearancePanel();
        });
        topRow.appendChild(prevBtnEl);
      }
      appearanceBody.appendChild(topRow);

      if (state.burnInConfig.enabled) {
        appearanceBody.append(
          createExpressiveSlider({
            label: loc.lbl.bright,
            value: state.burnInConfig.idleBrightness,
            min: 0.10,
            max: 0.85,
            format: (v) => `${Math.round(v * 100)}%`,
            onChange: (v) => saveBurnIn({ idleBrightness: v })
          }),
          createToggleRow(loc.pureBlackIdle, state.burnInConfig.pureBlackIdle, (val) => {
            saveBurnIn({ pureBlackIdle: val });
            renderAppearancePanel();
          })
        );
        const p = document.createElement('p');
        p.className = 'hint-text';
        p.textContent = isFreeTierRestricted()
          ? loc.burnInOnSeekOnly
          : loc.burnInOnFull;
        appearanceBody.appendChild(p);
      } else {
        const p = document.createElement('p');
        p.className = 'hint-text';
        p.textContent = isFreeTierRestricted()
          ? loc.burnInOffSeekOnly
          : loc.burnInOffFull;
        appearanceBody.appendChild(p);
      }
    } else if (state.appearanceTab === 4) {
      // 盤面質感與空白蠟區刻字分頁（從排版工作台移入）
      const dStyle = state.discStyleConfig;

      const topRow = document.createElement('div');
      topRow.className = 'row-between';
      const lbl = document.createElement('span');
      lbl.className = 'row-label';
      lbl.textContent = loc.vinylFinish;
      topRow.append(lbl);

      const waxSec = document.createElement('div');
      waxSec.className = 'anchor-section';
      const waxLbl = document.createElement('span');
      waxLbl.className = 'row-sub-label';
      waxLbl.textContent = loc.deadWaxEtching;
      const waxGrid = document.createElement('div');
      waxGrid.className = 'deadwax-expressive-row';
      const curWaxMode = dStyle.deadWaxMode || 'none';
      [
        { id: 'none', label: '無' },
        { id: 'spec', label: '規格' },
        { id: 'duration', label: '曲長' },
        { id: 'custom', label: '自訂' }
      ].forEach((opt) => {
        const b = document.createElement('button');
        b.type = 'button';
        b.className = `expressive-tab ${curWaxMode === opt.id ? 'selected' : ''}`;
        const wLbl = loc.deadWax[opt.id] || opt.label;
        b.title = wLbl;
        b.setAttribute('aria-label', wLbl);
        b.innerHTML = getDeadWaxIconSvg(opt.id);
        b.addEventListener('click', () => {
          registerTouch();
          if (navigator.vibrate) navigator.vibrate(10);
          saveDiscStyle({ deadWaxMode: opt.id });
          renderAppearancePanel();
        });
        waxGrid.appendChild(b);
      });
      waxSec.append(waxLbl, waxGrid);

      appearanceBody.append(
        topRow,
        createToggleRow(loc.sheenBreath, dStyle.sheenBreath !== false, (val) => {
          saveDiscStyle({ sheenBreath: val });
          renderAppearancePanel();
        }),
        createToggleRow(loc.translucentVinyl, dStyle.translucentVinyl === true, (val) => {
          saveDiscStyle({ translucentVinyl: val });
          renderAppearancePanel();
        }),
        createToggleRow(loc.deadWaxArc, dStyle.deadWaxArc !== false, (val) => {
          saveDiscStyle({ deadWaxArc: val });
          renderAppearancePanel();
        }),
        waxSec
      );

      if (curWaxMode === 'custom') {
        const waxInput = document.createElement('input');
        waxInput.type = 'text';
        waxInput.className = 'deadwax-input';
        waxInput.maxLength = 28;
        waxInput.placeholder = loc.deadWaxPlaceholder;
        waxInput.value = dStyle.deadWaxCustom ?? 'QUIET VINYL';
        waxInput.addEventListener('input', () => {
          registerTouch();
          saveDiscStyle({ deadWaxCustom: waxInput.value });
        });
        appearanceBody.appendChild(waxInput);
      }
    } else if (state.appearanceTab === 5) {
      // 設定分頁（語言選擇）
      const langLbl = document.createElement('span');
      langLbl.className = 'row-sub-label';
      langLbl.textContent = loc.settingsLangTitle;

      const langRow = document.createElement('div');
      langRow.className = 'lang-expressive-row';
      [
        { id: 'system', label: loc.langSystem },
        { id: 'zh', label: loc.langZh },
        { id: 'en', label: loc.langEn }
      ].forEach((opt) => {
        const b = document.createElement('button');
        b.type = 'button';
        b.className = `lang-expressive-btn ${state.langMode === opt.id ? 'selected' : ''}`;
        b.textContent = opt.label;
        b.addEventListener('click', () => {
          registerTouch();
          if (navigator.vibrate) navigator.vibrate(10);
          state.langMode = opt.id;
          try { localStorage.setItem('qv_lang', opt.id); } catch (_) {}
          applyStaticLocale();
          renderAppearancePanel();
          if (state.showLayoutPanel) renderLayoutPanel();
        });
        langRow.appendChild(b);
      });

      const langHint = document.createElement('p');
      langHint.className = 'hint-text';
      langHint.textContent = loc.settingsLangHint;

      const guideBtn = document.createElement('button');
      guideBtn.type = 'button';
      guideBtn.className = 'secondary-btn';
      guideBtn.textContent = loc.openGestureGuide;
      guideBtn.addEventListener('click', () => {
        registerTouch();
        if (navigator.vibrate) navigator.vibrate(10);
        closeAllPanels();
        openGestureGuide();
      });

      appearanceBody.append(langLbl, langRow, langHint, guideBtn);
    } else {
      // 連線與分享分頁
      const info = document.createElement('p');
      info.className = 'hint-text';
      if (state.mode === 'spotify') {
        if (state.spotifyTier === 'premium') {
          info.textContent = loc.connPremium;
        } else if (state.spotifyTier === 'free') {
          info.textContent = loc.connFree;
        } else {
          info.textContent = loc.connDetecting;
        }
      } else {
        info.textContent = loc.connDemo;
      }

      const freeToggle = createToggleRow(loc.pureViewMode, state.freeUiOverride, (val) => {
        state.freeUiOverride = val;
        try { localStorage.setItem('qv_free_ui_preview', val ? '1' : '0'); } catch (_) {}
        syncTierUi();
        renderAppearancePanel();
      });

      const stack = document.createElement('div');
      stack.className = 'action-stack';

      const fsBtn = document.createElement('button');
      fsBtn.type = 'button';
      fsBtn.className = 'panel-btn';
      fsBtn.textContent = document.fullscreenElement ? loc.exitFullscreen : loc.enterFullscreen;
      fsBtn.addEventListener('click', () => {
        if (document.fullscreenElement) document.exitFullscreen().catch(() => {});
        else document.documentElement.requestFullscreen?.().catch(() => showToast(loc.iosFullscreenTip));
        closeAllPanels();
      });
      stack.appendChild(fsBtn);

      const cid = spotifyAuth.getClientId();
      if (cid) {
        const shareBtn = document.createElement('button');
        shareBtn.type = 'button';
        shareBtn.className = 'panel-btn accent-btn';
        shareBtn.textContent = loc.copyShareLink;
        shareBtn.addEventListener('click', async () => {
          const shareUrl = `${REDIRECT_URI}?client_id=${encodeURIComponent(cid)}`;
          try {
            await navigator.clipboard.writeText(shareUrl);
            showToast(loc.shareLinkCopied);
          } catch (_) {
            showToast(shareUrl);
          }
        });
        stack.appendChild(shareBtn);
      }

      const presetRow = document.createElement('div');
      presetRow.className = 'preset-btn-row';

      const exportBtn = document.createElement('button');
      exportBtn.type = 'button';
      exportBtn.className = 'preset-pill-btn';
      exportBtn.innerHTML = `${COPY_ICON_SVG}<span>${loc.copyPresetBtn}</span>`;
      exportBtn.addEventListener('click', async () => {
        const code = await exportPresetCode();
        try {
          await navigator.clipboard.writeText(code);
          showToast(loc.presetCopiedToast);
        } catch (_) {
          window.prompt(loc.manualCopyPrompt, code);
        }
      });

      const importBtn = document.createElement('button');
      importBtn.type = 'button';
      importBtn.className = 'preset-pill-btn';
      importBtn.innerHTML = `${IMPORT_ICON_SVG}<span>${loc.importPresetBtn}</span>`;
      importBtn.addEventListener('click', () => {
        registerTouch();
        openPresetImportModal();
      });

      presetRow.append(exportBtn, importBtn);
      stack.appendChild(presetRow);

      const switchBtn = document.createElement('button');
      switchBtn.type = 'button';
      switchBtn.className = 'panel-btn subtle-btn';
      switchBtn.textContent = state.mode === 'spotify' ? loc.logoutSpotify : loc.gotoSpotifyLogin;
      switchBtn.addEventListener('click', () => {
        clearInterval(pollTimer);
        if (state.mode === 'spotify') {
          spotifyAuth.logout();
          state.spotifyTier = 'unknown';
          state.premiumProbeState = 'idle';
          syncTierUi();
        }
        closeAllPanels();
        enterSetupMode();
      });
      stack.appendChild(switchBtn);

      appearanceBody.append(info, freeToggle, stack);
    }
  }

  function syncDefaultPanelDock(panelEl, dockBtnEl, isLayout) {
    const isLandPanel = state.vw > state.vh && state.vw >= 500;
    const defaultTop = !isLandPanel; // 直向預設至上，橫向預設靠右
    if (isLayout) state.layoutDockTop = defaultTop;
    else state.appearanceDockTop = defaultTop;
    panelEl.classList.toggle('dock-top', defaultTop);
    panelEl.classList.toggle('dock-bottom', !defaultTop);
    dockBtnEl.classList.toggle('docked-top', defaultTop);
  }

  function openLayoutPanel() {
    stopBrightnessPreview();
    state.showAppearancePanel = false;
    appearancePanel.classList.add('hidden');
    state.showLayoutPanel = !state.showLayoutPanel;
    if (state.showLayoutPanel) syncDefaultPanelDock(layoutPanel, layoutDockBtn, true);
    layoutPanel.classList.toggle('hidden', !state.showLayoutPanel);
    if (state.showLayoutPanel) renderLayoutPanel();
  }

  function openAppearancePanel() {
    state.showLayoutPanel = false;
    layoutPanel.classList.add('hidden');
    state.showAppearancePanel = !state.showAppearancePanel;
    if (state.showAppearancePanel) syncDefaultPanelDock(appearancePanel, appearanceDockBtn, false);
    appearancePanel.classList.toggle('hidden', !state.showAppearancePanel);
    if (state.showAppearancePanel) renderAppearancePanel();
    else stopBrightnessPreview();
  }

  function closeAllPanels() {
    stopBrightnessPreview();
    document.querySelectorAll('.m3-panel.slider-scrubbing').forEach((p) => p.classList.remove('slider-scrubbing'));
    document.querySelectorAll('.slider-row.is-scrubbing').forEach((r) => r.classList.remove('is-scrubbing'));
    state.showLayoutPanel = false;
    state.showAppearancePanel = false;
    layoutPanel.classList.add('hidden');
    appearancePanel.classList.add('hidden');
  }

  function enterSetupMode() {
    state.mode = 'setup';
    clearInterval(pollTimer);
    clientIdInput.value = spotifyAuth.getClientId();
    redirectUriDisplay.textContent = REDIRECT_URI;
    setupOverlay.classList.remove('hidden');
  }

  // =========================================================================
  // 15. 事件綁定（長按 / 雙擊 / 右鍵 / 鍵盤快捷鍵 / 拖動進度條）
  // =========================================================================
  function bindLongPress(el, onLongPress) {
    let timer = null;
    let startX = 0, startY = 0;
    let fired = false;
    const cancel = () => { if (timer) { clearTimeout(timer); timer = null; } };

    el.addEventListener('pointerdown', (e) => {
      if (e.button === 2) return;
      registerTouch();
      startX = e.clientX;
      startY = e.clientY;
      fired = false;
      cancel();
      timer = setTimeout(() => {
        timer = null;
        fired = true;
        if (navigator.vibrate) navigator.vibrate(14);
        onLongPress(e);
      }, 380);
    });
    el.addEventListener('pointermove', (e) => {
      if (!timer) return;
      if (Math.hypot(e.clientX - startX, e.clientY - startY) > 24) cancel();
    });
    el.addEventListener('pointerup', cancel);
    el.addEventListener('pointercancel', cancel);
    el.addEventListener('contextmenu', (e) => {
      e.preventDefault();
      if (fired) { fired = false; return; }
      cancel();
      registerTouch();
      onLongPress(e);
    });
  }

  function handleCanvasGesture(clientX, clientY) {
    const meta = state.layoutMeta || computeLayoutTargets();
    const baseCX = state.spring.centerX.v + state.shiftX;
    const baseCY = state.spring.centerY.v + state.shiftY;
    const discSize = state.spring.discSize.v;
    const isSeekActive = state.isDraggingSeek || state.pendingSeekTargetMs !== null;
    const isEngaged = (state.track.isPlaying || (isSeekActive && state.wasPlayingBeforeSeek)) && !state.isSwitchingTrack;
    const displayRatio = state.isDraggingSeek ? state.dragProgressRatio : state.progressRatio;

    const hitArm = meta.tuning.tonearmEnabled && isPointOnTonearm(
      clientX, clientY, baseCX, baseCY, discSize,
      meta.tuning.tonearmAngleDeg, meta.tuning.tonearmScale, displayRatio, isEngaged, 32
    );

    if (hitArm) {
      openAppearancePanel();
      return;
    }

    const dx = clientX - baseCX;
    const dy = clientY - baseCY;
    const hitR = discSize * 0.58;
    if (dx * dx + dy * dy <= hitR * hitR) {
      state.isZoomed = !state.isZoomed;
      state.zoomSpringUntil = performance.now() + 750;
      localStorage.setItem('qv_zoomed', state.isZoomed ? '1' : '0');
      if (state.showLayoutPanel) renderLayoutPanel();
    }
  }

  // 統一畫布手勢控制器：長按唱臂／長按唱片放大 ＋ 搓唱片調進度 ＋ 拖曳唱臂調進度
  (() => {
    let longPressTimer = null;
    let activePointerId = null;
    let startX = 0;
    let startY = 0;
    let longPressFired = false;
    let downHitArm = false;
    let downHitDisc = false;
    let dragMode = null; // null | 'disc' | 'tonearm'
    let lastScrubAngle = 0;
    let lastScrubEndPerf = 0;
    let lastScrubBucket = -1;
    let lastHapticPerf = 0;

    const cancelLongPress = () => {
      if (longPressTimer) {
        clearTimeout(longPressTimer);
        longPressTimer = null;
      }
    };

    const endCanvasInteraction = (commitSeek) => {
      cancelLongPress();
      if (dragMode !== null) {
        const endedMode = dragMode;
        const finalRatio = state.dragProgressRatio;
        dragMode = null;
        state.canvasScrubMode = null;
        state.isDraggingSeek = false;
        seekBar.classList.remove('dragging');
        lastScrubEndPerf = performance.now();
        if (commitSeek) {
          if (endedMode === 'tonearm') triggerHaptic(24);
          actionSeek(finalRatio);
        }
      }
      activePointerId = null;
    };

    const toStagePt = (ev) => {
      const sc = (state.layoutMeta && state.layoutMeta.stageScale) || 1;
      return { x: ev.clientX / sc, y: ev.clientY / sc };
    };

    canvas.addEventListener('pointerdown', (e) => {
      if (e.button === 2) return;
      if (activePointerId !== null) return;
      registerTouch();

      const pt = toStagePt(e);
      activePointerId = e.pointerId;
      startX = pt.x;
      startY = pt.y;
      longPressFired = false;
      dragMode = null;

      const meta = state.layoutMeta || computeLayoutTargets();
      const baseCX = state.spring.centerX.v + state.shiftX;
      const baseCY = state.spring.centerY.v + state.shiftY;
      const discSize = state.spring.discSize.v;
      const radius = Math.max(1, discSize / 2);
      const isSeekActive = state.isDraggingSeek || state.pendingSeekTargetMs !== null;
      const isEngaged = (state.track.isPlaying || (isSeekActive && state.wasPlayingBeforeSeek)) && !state.isSwitchingTrack;
      const displayRatio = state.isDraggingSeek ? state.dragProgressRatio : state.progressRatio;

      downHitArm = meta.tuning.tonearmEnabled && isPointOnTonearm(
        pt.x, pt.y, baseCX, baseCY, discSize,
        state.spring.armAnchor.v, state.spring.armScale.v,
        displayRatio, isEngaged, 34, state.spring.armSwing.v
      );
      downHitDisc = Math.hypot(pt.x - baseCX, pt.y - baseCY) <= radius * 1.08;

      cancelLongPress();
      longPressTimer = setTimeout(() => {
        longPressTimer = null;
        if (dragMode !== null) return;
        longPressFired = true;
        if (navigator.vibrate) navigator.vibrate(14);
        handleCanvasGesture(startX, startY);
      }, 380);
    });

    canvas.addEventListener('pointermove', (e) => {
      if (e.pointerId !== activePointerId || longPressFired) return;

      const pt = toStagePt(e);
      const baseCX = state.spring.centerX.v + state.shiftX;
      const baseCY = state.spring.centerY.v + state.shiftY;
      const discSize = state.spring.discSize.v;

      if (dragMode === null) {
        const moveDist = Math.hypot(pt.x - startX, pt.y - startY);
        if (moveDist <= 12) return;

        cancelLongPress();

        const canScrub = !isFreeTierRestricted()
          && state.track.durationMs > 1
          && !state.isSwitchingTrack
          && !state.showLayoutPanel
          && !state.showAppearancePanel;

        if (!canScrub) return;

        if (downHitArm && state.gestureConfig.tonearmScrubEnabled !== false) {
          dragMode = 'tonearm';
          state.canvasScrubMode = 'tonearm';
          state.wasPlayingBeforeSeek = state.track.isPlaying;
          state.isDraggingSeek = true;
          const initRatio = computeTonearmProgressFromPoint(
            pt.x, pt.y, baseCX, baseCY, discSize, state.spring.armAnchor.v
          );
          state.dragProgressRatio = initRatio !== null ? initRatio : state.progressRatio;
          lastScrubBucket = Math.floor(state.dragProgressRatio * 20);
          lastHapticPerf = performance.now();
          seekBar.classList.add('dragging');
          try { canvas.setPointerCapture(e.pointerId); } catch (_) {}
          triggerHaptic(18);
          return;
        }

        if (downHitDisc && state.gestureConfig.discScrubEnabled !== false) {
          dragMode = 'disc';
          state.canvasScrubMode = 'disc';
          state.wasPlayingBeforeSeek = state.track.isPlaying;
          state.isDraggingSeek = true;
          state.dragProgressRatio = state.progressRatio;
          lastScrubAngle = Math.atan2(pt.y - baseCY, pt.x - baseCX);
          lastScrubBucket = Math.floor((state.dragProgressRatio * Math.max(1, state.track.durationMs)) / 5000);
          lastHapticPerf = performance.now();
          seekBar.classList.add('dragging');
          try { canvas.setPointerCapture(e.pointerId); } catch (_) {}
          triggerHaptic(18);
          return;
        }
        return;
      }

      registerTouch();

      if (dragMode === 'tonearm') {
        const pRatio = computeTonearmProgressFromPoint(
          pt.x, pt.y, baseCX, baseCY, discSize, state.spring.armAnchor.v
        );
        if (pRatio !== null) {
          state.dragProgressRatio = pRatio;
          const bucket = Math.floor(pRatio * 20);
          const nowP = performance.now();
          if (bucket !== lastScrubBucket && nowP - lastHapticPerf >= 65) {
            lastScrubBucket = bucket;
            lastHapticPerf = nowP;
            triggerHaptic(14);
          }
        }
      } else if (dragMode === 'disc') {
        const dist = Math.hypot(pt.x - baseCX, pt.y - baseCY);
        if (dist < 16) return;
        const ang = Math.atan2(pt.y - baseCY, pt.x - baseCX);
        let dRad = ang - lastScrubAngle;
        if (dRad > Math.PI) dRad -= Math.PI * 2;
        if (dRad < -Math.PI) dRad += Math.PI * 2;
        lastScrubAngle = ang;

        const dDeg = dRad * 180 / Math.PI;
        state.rotationDeg = (state.rotationDeg + dDeg + 360) % 360;

        const secPerRev = clamp(state.gestureConfig.discScrubSecPerRev || 30, 10, 60);
        const deltaMs = (dRad / (Math.PI * 2)) * (secPerRev * 1000);
        state.dragProgressRatio = clamp(
          state.dragProgressRatio + deltaMs / Math.max(1, state.track.durationMs),
          0,
          1
        );
        const bucket = Math.floor((state.dragProgressRatio * Math.max(1, state.track.durationMs)) / 5000);
        const nowP = performance.now();
        if (bucket !== lastScrubBucket && nowP - lastHapticPerf >= 55) {
          lastScrubBucket = bucket;
          lastHapticPerf = nowP;
          triggerHaptic(15);
        }
      }
    });

    canvas.addEventListener('pointerup', (e) => {
      if (e.pointerId !== activePointerId) return;
      endCanvasInteraction(true);
    });
    canvas.addEventListener('pointercancel', (e) => {
      if (e.pointerId !== activePointerId) return;
      endCanvasInteraction(false);
    });
    canvas.addEventListener('contextmenu', (e) => {
      e.preventDefault();
      if (longPressFired) { longPressFired = false; return; }
      endCanvasInteraction(false);
      registerTouch();
      const pt = toStagePt(e);
      handleCanvasGesture(pt.x, pt.y);
    });

    canvas.addEventListener('dblclick', (e) => {
      if (performance.now() - lastScrubEndPerf < 450) return;
      registerTouch();
      const pt = toStagePt(e);
      const baseCX = state.spring.centerX.v + state.shiftX;
      const baseCY = state.spring.centerY.v + state.shiftY;
      const hitR = state.spring.discSize.v * 0.58;
      if (Math.hypot(pt.x - baseCX, pt.y - baseCY) <= hitR) {
        state.isZoomed = !state.isZoomed;
      state.zoomSpringUntil = performance.now() + 750;
        localStorage.setItem('qv_zoomed', state.isZoomed ? '1' : '0');
        if (state.showLayoutPanel) renderLayoutPanel();
      }
    });
  })();

  bindLongPress(titleHitbox, () => openLayoutPanel());

  // 進度條拖動
  function seekRatioFromEvent(e) {
    const rect = seekBar.getBoundingClientRect();
    return clamp((e.clientX - rect.left) / Math.max(1, rect.width), 0, 1);
  }
  seekBar.addEventListener('pointerdown', (e) => {
    if (isFreeTierRestricted() || state.track.durationMs <= 1) return;
    e.preventDefault();
    registerTouch();
    state.wasPlayingBeforeSeek = state.track.isPlaying;
    state.isDraggingSeek = true;
    state.dragProgressRatio = seekRatioFromEvent(e);
    seekBar.classList.add('dragging');
    seekBar.setPointerCapture(e.pointerId);
  });
  seekBar.addEventListener('pointermove', (e) => {
    if (!state.isDraggingSeek || state.canvasScrubMode) return;
    registerTouch();
    state.dragProgressRatio = seekRatioFromEvent(e);
  });
  const finishSeek = () => {
    if (!state.isDraggingSeek || state.canvasScrubMode) return;
    state.isDraggingSeek = false;
    seekBar.classList.remove('dragging');
    actionSeek(state.dragProgressRatio);
  };
  seekBar.addEventListener('pointerup', finishSeek);
  seekBar.addEventListener('pointercancel', finishSeek);

  // 播放按鍵
  prevBtn.addEventListener('click', () => actionSkip(-1));
  playPauseBtn.addEventListener('click', () => actionTogglePlay());
  nextBtn.addEventListener('click', () => actionSkip(1));

  // 排版面板控制
  layoutDockBtn.addEventListener('click', () => {
    state.layoutDockTop = !state.layoutDockTop;
    layoutPanel.classList.toggle('dock-top', state.layoutDockTop);
    layoutPanel.classList.toggle('dock-bottom', !state.layoutDockTop);
    layoutDockBtn.classList.toggle('docked-top', state.layoutDockTop);
  });
  layoutCloseBtn.addEventListener('click', closeAllPanels);
  layoutCategoryTabs.addEventListener('click', (e) => {
    const btn = e.target.closest('.expressive-tab');
    if (!btn || btn.classList.contains('hidden')) return;
    if (navigator.vibrate) navigator.vibrate(10);
    state.layoutCategory = Number(btn.dataset.cat);
    renderLayoutPanel();
  });
  resetLayoutBtn.addEventListener('click', () => {
    const pk = (state.layoutMeta || computeLayoutTargets()).profileKey;
    const cur = state.tunings[pk] || defaultTuningFor(pk);
    const def = defaultTuningFor(pk, cur.zoomAnchor || 'auto');
    let patch = {};
    let label = '';
    if (state.layoutCategory === 0) {
      patch = { discScale: def.discScale, discOffsetX: def.discOffsetX, discOffsetY: def.discOffsetY };
      label = L().resetTargetNames[0];
    } else if (state.layoutCategory === 1) {
      patch = { tonearmEnabled: def.tonearmEnabled, tonearmAngleDeg: def.tonearmAngleDeg, tonearmScale: def.tonearmScale };
      label = L().resetTargetNames[1];
    } else if (state.layoutCategory === 2) {
      patch = { titleOffsetY: def.titleOffsetY, titleScale: def.titleScale, marginOffsetX: def.marginOffsetX };
      label = L().resetTargetNames[2];
    } else if (state.layoutCategory === 3) {
      if (isFreeTierRestricted()) {
        patch = { seekOffsetY: def.seekOffsetY, seekWidthScale: def.seekWidthScale };
        label = L().resetTargetNames[3];
      } else {
        patch = { seekOffsetY: def.seekOffsetY, seekWidthScale: def.seekWidthScale, controlsOffsetY: def.controlsOffsetY, controlsScale: def.controlsScale };
        label = L().resetTargetNames[4];
      }
    } else if (state.layoutCategory === 4) {
      patch = {
        lyricsEnabled: def.lyricsEnabled,
        lyricsAlpha: def.lyricsAlpha,
        lyricsScale: def.lyricsScale,
        lyricsLineGap: def.lyricsLineGap,
        lyricsWeight: def.lyricsWeight,
        lyricsOffsetX: def.lyricsOffsetX,
        lyricsOffsetY: def.lyricsOffsetY
      };
      label = L().resetTargetNames[5];
    } else {
      saveGesture({ discScrubEnabled: true, tonearmScrubEnabled: true, discScrubSecPerRev: 30, hapticsEnabled: true, hapticStrength: 40 });
      renderLayoutPanel();
      showToast(L().toastResetGesture);
      return;
    }
    state.tunings[pk] = { ...cur, ...patch };
    saveTuning(pk, state.tunings[pk]);
    renderLayoutPanel();
    showToast(`${L().toastResetPrefix}${label}`);
  });

  // 外觀面板控制
  if (appearanceResetBtn) {
    appearanceResetBtn.addEventListener('click', () => {
      if (navigator.vibrate) navigator.vibrate(14);
      if (state.appearanceTab === 0) {
        saveBg({ enabled: true, blurDp: 58, darkness: 0.65, zoom: 1.12, panX: 0, panY: 0 });
        renderAppearancePanel();
        showToast(L().toastResetBg);
      } else if (state.appearanceTab === 4) {
        saveDiscStyle({
          sheenBreath: true,
          translucentVinyl: false,
          deadWaxArc: true,
          deadWaxMode: 'none',
          deadWaxCustom: 'QUIET VINYL'
        });
        renderAppearancePanel();
        showToast(L().toastResetDisc);
      }
    });
  }
  appearanceDockBtn.addEventListener('click', () => {
    state.appearanceDockTop = !state.appearanceDockTop;
    appearancePanel.classList.toggle('dock-top', state.appearanceDockTop);
    appearancePanel.classList.toggle('dock-bottom', !state.appearanceDockTop);
    appearanceDockBtn.classList.toggle('docked-top', state.appearanceDockTop);
  });
  appearanceCloseBtn.addEventListener('click', closeAllPanels);
  appearanceTabs.addEventListener('click', (e) => {
    const btn = e.target.closest('.expressive-tab');
    if (!btn) return;
    if (navigator.vibrate) navigator.vibrate(10);
    state.appearanceTab = Number(btn.dataset.tab);
    renderAppearancePanel();
  });

  // 登入設定彈窗控制
  copyRedirectBtn.addEventListener('click', async () => {
    try {
      await navigator.clipboard.writeText(REDIRECT_URI);
      showToast(L().toastRedirectCopied);
    } catch (_) {
      showToast(L().toastRedirectManual);
    }
  });
  spotifyLoginBtn.addEventListener('click', () => spotifyAuth.startLogin(clientIdInput.value));
  demoModeBtn.addEventListener('click', () => {
    setupOverlay.classList.add('hidden');
    state.mode = 'demo';
    syncTierUi();
    loadDemoTrack(0, 1);
    showToast(L().toastDemoEntered);
    setTimeout(maybeShowFirstLaunchGuide, 260);
  });

  // 全域觸控與鍵盤快捷鍵（Windows / Mac 桌搭超順手）
  window.addEventListener('pointerdown', registerTouch, { passive: true });
  window.addEventListener('keydown', (e) => {
    if (e.target.tagName === 'INPUT' || e.target.tagName === 'TEXTAREA') return;
    registerTouch();
    if (e.code === 'Space') { e.preventDefault(); actionTogglePlay(); }
    else if (e.code === 'ArrowRight') { e.preventDefault(); actionSkip(1); }
    else if (e.code === 'ArrowLeft') { e.preventDefault(); actionSkip(-1); }
    else if (e.key === 'z' || e.key === 'Z') {
      state.isZoomed = !state.isZoomed;
      state.zoomSpringUntil = performance.now() + 750;
      localStorage.setItem('qv_zoomed', state.isZoomed ? '1' : '0');
    } else if (e.key === 'f' || e.key === 'F') {
      if (document.fullscreenElement) document.exitFullscreen().catch(() => {});
      else document.documentElement.requestFullscreen?.().catch(() => {});
    } else if (e.key === 'a' || e.key === 'A') {
      openAppearancePanel();
    } else if (e.key === 'l' || e.key === 'L') {
      openLayoutPanel();
    } else if (e.key === 'Escape') {
      closeAllPanels();
      closeGestureGuide(true);
    }
  });

  // 防烙印 40 秒像素微移定時器
  setInterval(() => {
    const anyPanel = state.showLayoutPanel || state.showAppearancePanel;
    if (anyPanel || !state.burnInConfig.enabled) {
      state.shiftTargetX = 0;
      state.shiftTargetY = 0;
    } else {
      const meta = state.layoutMeta;
      state.shiftTargetX = Math.floor(Math.random() * 11) - 5;
      state.shiftTargetY = (meta && meta.isSquare)
        ? (Math.floor(Math.random() * 7) - 3)
        : (Math.floor(Math.random() * 13) - 6);
    }
  }, 40000);

  // 視口大小同步
  function resizeCanvas() {
    state.vw = window.innerWidth;
    state.vh = window.innerHeight;
    state.dpr = Math.min(window.devicePixelRatio || 1, 3);
    canvas.width = Math.round(state.vw * state.dpr);
    canvas.height = Math.round(state.vh * state.dpr);
    if (state.showLayoutPanel) renderLayoutPanel();
  }
  window.addEventListener('resize', resizeCanvas);
  document.addEventListener('visibilitychange', () => {
    if (!document.hidden && state.mode === 'spotify') pollSpotifyPlayer();
    manageWakeLock();
  });

  const guideOverlay = $('guideOverlay');
  const guideCard = $('guideCard');
  const guideDismissBtn = $('guideDismissBtn');

  function openGestureGuide() {
    if (!guideOverlay) return;
    applyStaticLocale();
    guideOverlay.classList.remove('hidden');
  }

  function closeGestureGuide(markSeen = true) {
    if (!guideOverlay) return;
    guideOverlay.classList.add('hidden');
    if (markSeen) {
      try { localStorage.setItem('qv_seen_guide_v1', '1'); } catch (_) {}
    }
  }

  function maybeShowFirstLaunchGuide() {
    if (localStorage.getItem('qv_seen_guide_v1') === '1') return;
    if (setupOverlay && !setupOverlay.classList.contains('hidden')) return;
    openGestureGuide();
  }

  if (guideDismissBtn) {
    guideDismissBtn.addEventListener('click', () => {
      registerTouch();
      closeGestureGuide(true);
    });
  }
  if (guideOverlay) {
    guideOverlay.addEventListener('click', (e) => {
      if (e.target === guideOverlay) closeGestureGuide(true);
    });
  }

  // =========================================================================
  // 16. 啟動初始化
  // =========================================================================
  async function init() {
    resizeCanvas();
    applyStaticLocale();
    updateThemeTarget();
    state.themeCurr = Object.fromEntries(COLOR_KEYS.map((k) => [k, [...state.themeTarget[k]]]));
    applyThemeCss(state.themeCurr);

    if ('serviceWorker' in navigator && window.location.protocol === 'https:') {
      navigator.serviceWorker.register('./sw.js').catch(() => {});
    }

    const justLoggedIn = await spotifyAuth.handleCallbackIfPresent();
    if (justLoggedIn || spotifyAuth.isLoggedIn()) {
      setupOverlay.classList.add('hidden');
      state.mode = 'spotify';
      startSpotifyPolling();
    } else {
      enterSetupMode();
    }

    syncTierUi();
    setTimeout(maybeShowFirstLaunchGuide, 450);
    requestAnimationFrame(tick);
  }

  init();
})();
