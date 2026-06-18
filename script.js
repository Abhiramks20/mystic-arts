/* ============================================================================
 * MYSTIC // AR Hand-Tracking Sorcery
 * Real-time webcam hand-tracking + magical effects with MediaPipe Hands.
 * ========================================================================== */

(() => {
  'use strict';

  // ---------- DOM REFS ----------
  const $ = (id) => document.getElementById(id);
  const video       = $('video');
  const fxCanvas    = $('fx-canvas');
  const bgCanvas    = $('bg-canvas');
  const fxCtx       = fxCanvas.getContext('2d');
  const bgCtx       = bgCanvas.getContext('2d');
  const fpsEl       = $('fps');
  const handsCountEl= $('hands-count');
  const gestureLEl  = $('gesture-l');
  const gestureREl  = $('gesture-r');
  const statusEl    = $('status');
  const startOverlay= $('start-overlay');
  const startBtn    = $('start-btn');
  const muteBtn     = $('mute-btn');
  const fsBtn       = $('fs-btn');
  const matrixBtn   = $('matrix-btn');
  const loadingEl   = $('loading');
  const errorToast  = $('error-toast');
  const errorMsg    = $('error-msg');
  const root        = document.documentElement;

  // ---------- VIEWPORT & DPR ----------
  let W = 0, H = 0;
  const dpr = Math.min(window.devicePixelRatio || 1, 2);

  function resizeCanvas(canvas, ctx) {
    canvas.width  = Math.floor(W * dpr);
    canvas.height = Math.floor(H * dpr);
    canvas.style.width  = W + 'px';
    canvas.style.height = H + 'px';
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
  }
  function resize() {
    W = window.innerWidth;
    H = window.innerHeight;
    resizeCanvas(fxCanvas, fxCtx);
    resizeCanvas(bgCanvas, bgCtx);
    initMatrix();
  }
  window.addEventListener('resize', resize);

  // ---------- THEMES ----------
  const THEMES = {
    sorcerer: {
      primary: '#ff7a00', secondary: '#ffb347', accent: '#ff3b9a', highlight: '#ffd166',
      runeChars: '⌬⏣✦✧⚝⛤⛥⛧☉☾★',
      matrixChars: '01アカサタナハマヤラワ古代魔法陣魂',
      label: 'SORCERER'
    },
    cyberpunk: {
      primary: '#00f6ff', secondary: '#ff00d4', accent: '#a6ff00', highlight: '#ffea00',
      runeChars: '01XOIΛΣΔΞ◇◈⌬⏣',
      matrixChars: '01アイウエオカキクケコ#$%&*+',
      label: 'CYBERPUNK'
    },
    rainbow: {
      primary: '#ff0080', secondary: '#00ff80', accent: '#80a0ff', highlight: '#ffea00',
      runeChars: '⌬⏣⛤✦✧★◆',
      matrixChars: '01ABCDEFGHIJ',
      label: 'PRISM',
      animated: true
    },
    galaxy: {
      primary: '#8a2be2', secondary: '#4cc9f0', accent: '#f72585', highlight: '#b5179e',
      runeChars: '★✦✧⚝⋆∗⊛',
      matrixChars: '01⋆∗★✦✧·',
      label: 'GALAXY'
    },
    lava: {
      primary: '#ff2a00', secondary: '#ff8c00', accent: '#ffd166', highlight: '#ffea00',
      runeChars: '△▲▽▼◢◣◤◥',
      matrixChars: '01△▲▽▼※*',
      label: 'LAVA'
    },
    ocean: {
      primary: '#00d4d4', secondary: '#00ffd5', accent: '#0066ff', highlight: '#80f0ff',
      runeChars: '∽≋≈∿◌○◍',
      matrixChars: '01∽≋≈∿~',
      label: 'OCEAN'
    }
  };
  let currentTheme = 'sorcerer';
  function T() { return THEMES[currentTheme]; }

  // For rainbow theme: animated hue
  let rainbowHue = 0;
  function rainbowColor(offset = 0, lightness = 60) {
    return `hsl(${(rainbowHue + offset) % 360}, 100%, ${lightness}%)`;
  }
  // Pull effective primary/secondary/accent/highlight, respecting rainbow animation
  function tColor(role) {
    if (currentTheme === 'rainbow') {
      const offsets = { primary: 0, secondary: 60, accent: 180, highlight: 300 };
      return rainbowColor(offsets[role] ?? 0, role === 'highlight' ? 70 : 60);
    }
    return T()[role];
  }

  // ---------- CANVAS DRAWING UTILITIES ----------
  function resetFxState() {
    fxCtx.globalAlpha = 1;
    fxCtx.shadowBlur = 0;
  }

  function setGlowStroke(color, blur, lineWidth) {
    fxCtx.strokeStyle = color;
    fxCtx.shadowColor = color;
    fxCtx.shadowBlur = blur;
    if (lineWidth !== undefined) fxCtx.lineWidth = lineWidth;
  }

  function setGlowFill(color, blur) {
    fxCtx.fillStyle = color;
    fxCtx.shadowColor = color;
    fxCtx.shadowBlur = blur;
  }

  function fillCircle(x, y, r) {
    fxCtx.beginPath();
    fxCtx.arc(x, y, r, 0, Math.PI * 2);
    fxCtx.fill();
  }

  function strokeCircle(x, y, r) {
    fxCtx.beginPath();
    fxCtx.arc(x, y, r, 0, Math.PI * 2);
    fxCtx.stroke();
  }

  function strokePolyline(points) {
    fxCtx.beginPath();
    fxCtx.moveTo(points[0].x, points[0].y);
    for (const p of points) fxCtx.lineTo(p.x, p.y);
    fxCtx.stroke();
  }

  function drawRadialLines(count, innerR, outerR, rotationOffset) {
    for (let i = 0; i < count; i++) {
      const a = (i / count) * Math.PI * 2 + (rotationOffset || 0);
      fxCtx.beginPath();
      fxCtx.moveTo(Math.cos(a) * innerR, Math.sin(a) * innerR);
      fxCtx.lineTo(Math.cos(a) * outerR, Math.sin(a) * outerR);
      fxCtx.stroke();
    }
  }

  // Sync CSS theme variables when changing palette
  function setTheme(name) {
    if (!THEMES[name]) return;
    currentTheme = name;
    root.setAttribute('data-theme', name);
    document.querySelectorAll('.theme-btn').forEach((b) => {
      const a = b.dataset.theme === name;
      b.classList.toggle('active', a);
      b.setAttribute('aria-selected', a ? 'true' : 'false');
    });
    initMatrix(); // refresh rain charset
  }

  // ---------- AUDIO ----------
  const audio = {
    ctx: null, master: null, bus: null,
    humOsc: null, humGain: null, humAux: null,
    enabled: false, muted: false,

    init() {
      if (this.ctx) return;
      const AC = window.AudioContext || window.webkitAudioContext;
      if (!AC) return;
      this.ctx = new AC();
      this.master = this.ctx.createGain();
      this.master.gain.value = 0.45;
      // soft compressor to glue effects
      this.bus = this.ctx.createDynamicsCompressor();
      this.bus.threshold.value = -18;
      this.bus.knee.value = 12;
      this.bus.ratio.value = 4;
      this.bus.attack.value = 0.005;
      this.bus.release.value = 0.12;
      this.master.connect(this.bus).connect(this.ctx.destination);
      this.enabled = true;
    },

    resume() { if (this.ctx && this.ctx.state === 'suspended') this.ctx.resume(); },

    setMute(m) {
      this.muted = m;
      if (this.master) this.master.gain.value = m ? 0 : 0.45;
    },

    canPlay() { return this.enabled && !this.muted; },

    _noiseBurst({ dur, decayExp, filterType, filterFreq, filterQ, peakGain, attackTime }) {
      const c = this.ctx, t0 = c.currentTime;
      const buf = c.createBuffer(1, c.sampleRate * dur, c.sampleRate);
      const d = buf.getChannelData(0);
      for (let i = 0; i < d.length; i++) d[i] = (Math.random() * 2 - 1) * Math.pow(1 - i / d.length, decayExp);
      const src = c.createBufferSource(); src.buffer = buf;
      const filter = c.createBiquadFilter(); filter.type = filterType; filter.frequency.value = filterFreq;
      if (filterQ !== undefined) filter.Q.value = filterQ;
      const g = c.createGain();
      g.gain.setValueAtTime(0.0001, t0);
      g.gain.exponentialRampToValueAtTime(peakGain, t0 + attackTime);
      g.gain.exponentialRampToValueAtTime(0.0001, t0 + dur);
      src.connect(filter).connect(g).connect(this.master);
      src.start(t0); src.stop(t0 + dur);
      return { c, t0, dur };
    },

    // Sharp magical zap (pinch shockwave)
    zap() {
      if (!this.canPlay()) return;
      const { c, t0, dur } = this._noiseBurst({
        dur: 0.45, decayExp: 1.5, filterType: 'highpass', filterFreq: 700,
        peakGain: 0.55, attackTime: 0.01
      });

      // Pitched zap sweep
      const osc = c.createOscillator();
      osc.type = 'sawtooth';
      osc.frequency.setValueAtTime(900, t0);
      osc.frequency.exponentialRampToValueAtTime(120, t0 + dur);
      const og = c.createGain();
      og.gain.setValueAtTime(0.0001, t0);
      og.gain.exponentialRampToValueAtTime(0.32, t0 + 0.012);
      og.gain.exponentialRampToValueAtTime(0.0001, t0 + dur);
      const lp = c.createBiquadFilter(); lp.type = 'lowpass'; lp.frequency.value = 2200;
      osc.connect(og).connect(lp).connect(this.master);
      osc.start(t0); osc.stop(t0 + dur);
    },

    // Soft sparkle (peace gesture / particles)
    sparkle() {
      if (!this.canPlay()) return;
      const c = this.ctx, t0 = c.currentTime;
      const freqs = [880, 1320, 1760];
      freqs.forEach((f, i) => {
        const o = c.createOscillator();
        o.type = 'sine';
        o.frequency.value = f;
        const g = c.createGain();
        g.gain.setValueAtTime(0.0001, t0 + i * 0.04);
        g.gain.exponentialRampToValueAtTime(0.12, t0 + i * 0.04 + 0.01);
        g.gain.exponentialRampToValueAtTime(0.0001, t0 + i * 0.04 + 0.25);
        o.connect(g).connect(this.master);
        o.start(t0 + i * 0.04); o.stop(t0 + i * 0.04 + 0.3);
      });
    },

    // Continuous mystical hum (open palm shield)
    startHum() {
      if (!this.canPlay() || this.humOsc) return;
      const c = this.ctx;
      const o1 = c.createOscillator(); o1.type = 'sine'; o1.frequency.value = 80;
      const o2 = c.createOscillator(); o2.type = 'sine'; o2.frequency.value = 120;
      const o3 = c.createOscillator(); o3.type = 'triangle'; o3.frequency.value = 240;
      const lfo = c.createOscillator(); lfo.type = 'sine'; lfo.frequency.value = 0.3;
      const lfoGain = c.createGain(); lfoGain.gain.value = 6;
      lfo.connect(lfoGain).connect(o1.detune);

      const g1 = c.createGain(); g1.gain.value = 0;
      const g2 = c.createGain(); g2.gain.value = 0;
      const g3 = c.createGain(); g3.gain.value = 0;
      o1.connect(g1).connect(this.master);
      o2.connect(g2).connect(this.master);
      o3.connect(g3).connect(this.master);

      const t0 = c.currentTime;
      g1.gain.setTargetAtTime(0.18, t0, 0.4);
      g2.gain.setTargetAtTime(0.10, t0, 0.4);
      g3.gain.setTargetAtTime(0.04, t0, 0.4);

      o1.start(); o2.start(); o3.start(); lfo.start();
      this.humOsc = o1;
      this.humAux = { o2, o3, lfo, g1, g2, g3 };
      this.humGain = g1;
    },

    stopHum() {
      if (!this.humOsc) return;
      const c = this.ctx, t0 = c.currentTime;
      const a = this.humAux;
      a.g1.gain.setTargetAtTime(0, t0, 0.2);
      a.g2.gain.setTargetAtTime(0, t0, 0.2);
      a.g3.gain.setTargetAtTime(0, t0, 0.2);
      const o = this.humOsc, aux = a;
      setTimeout(() => {
        try { o.stop(); aux.o2.stop(); aux.o3.stop(); aux.lfo.stop(); } catch (e) {}
      }, 600);
      this.humOsc = null; this.humGain = null; this.humAux = null;
    },

    // Subtle thunder/lightning crackle
    crackle() {
      if (!this.canPlay()) return;
      this._noiseBurst({
        dur: 0.18, decayExp: 2, filterType: 'bandpass', filterFreq: 1500,
        filterQ: 0.6, peakGain: 0.18, attackTime: 0.005
      });
    }
  };

  // ---------- MATRIX RAIN ----------
  const MATRIX = { fontSize: 16, columns: 0, drops: [], enabled: true };
  // Restore preference (defaults to ON)
  try {
    const saved = localStorage.getItem('mystic.matrix');
    if (saved !== null) MATRIX.enabled = saved === '1';
  } catch (_) {}

  function initMatrix() {
    MATRIX.fontSize = W < 720 ? 14 : 18;
    MATRIX.columns = Math.ceil(W / MATRIX.fontSize);
    if (MATRIX.drops.length !== MATRIX.columns) {
      MATRIX.drops = new Array(MATRIX.columns).fill(0).map(() => Math.random() * (H / MATRIX.fontSize));
    }
  }
  function clearMatrixCanvas() {
    bgCtx.clearRect(0, 0, W, H);
  }
  function drawMatrix() {
    if (!MATRIX.enabled) return; // toggle is off — leave bg canvas blank
    // Internal fade — black with slight alpha; outer canvas is mix-blend-mode:screen,
    // so black areas appear transparent over the video.
    bgCtx.fillStyle = 'rgba(0, 0, 0, 0.12)';
    bgCtx.fillRect(0, 0, W, H);

    bgCtx.font = `${MATRIX.fontSize}px "Space Mono", monospace`;
    const t = T();
    const chars = t.matrixChars;
    const primary = tColor('primary');
    const highlight = tColor('highlight');

    // Single brighter lead char per column — far cheaper than per-column shadow swaps.
    bgCtx.shadowBlur = 10;
    bgCtx.shadowColor = primary;
    bgCtx.fillStyle = highlight;
    for (let i = 0; i < MATRIX.columns; i++) {
      const ch = chars[Math.floor(Math.random() * chars.length)];
      const x = i * MATRIX.fontSize;
      const y = MATRIX.drops[i] * MATRIX.fontSize;
      bgCtx.fillText(ch, x, y);
      if (y > H && Math.random() > 0.975) MATRIX.drops[i] = 0;
      MATRIX.drops[i] += 0.55 + Math.random() * 0.25;
    }
    bgCtx.shadowBlur = 0;
  }

  // ---------- PARTICLES ----------
  const particles = [];
  const MAX_PARTICLES = 600;
  function spawnParticle(x, y, opts = {}) {
    if (particles.length > MAX_PARTICLES) particles.shift();
    const speed = opts.speed ?? 5;
    const ang = opts.angle ?? Math.random() * Math.PI * 2;
    const sp = (Math.random() * 0.6 + 0.5) * speed;
    particles.push({
      x, y,
      vx: Math.cos(ang) * sp,
      vy: Math.sin(ang) * sp,
      life: 1,
      decay: opts.decay ?? (0.012 + Math.random() * 0.018),
      size: opts.size ?? (1.4 + Math.random() * 2.6),
      color: opts.color ?? tColor('primary'),
      glow: opts.glow ?? 14,
      gravity: opts.gravity ?? 0.04
    });
  }
  function updateParticles() {
    for (let i = particles.length - 1; i >= 0; i--) {
      const p = particles[i];
      p.x += p.vx; p.y += p.vy;
      p.vx *= 0.97; p.vy *= 0.97;
      p.vy += p.gravity;
      p.life -= p.decay;
      if (p.life <= 0) particles.splice(i, 1);
    }
  }
  function drawParticles() {
    for (const p of particles) {
      fxCtx.globalAlpha = Math.max(0, p.life);
      setGlowFill(p.color, p.glow);
      fillCircle(p.x, p.y, Math.max(0.3, p.size * p.life));
    }
    resetFxState();
  }

  // ---------- TRAILS ----------
  // Per-finger trails: key = `${handIdx}:${fingerIdx}`
  const trails = new Map();
  const TRAIL_MAX = 22;
  const TRAIL_TTL = 6; // frames without update before purge
  function pushTrail(key, x, y) {
    let arr = trails.get(key);
    if (!arr) { arr = []; trails.set(key, arr); }
    arr.push({ x, y, age: 0 });
    if (arr.length > TRAIL_MAX) arr.shift();
  }
  function ageTrails() {
    for (const [k, arr] of trails) {
      for (const p of arr) p.age++;
      // remove old points / keys
      while (arr.length && arr[0].age > TRAIL_MAX + TRAIL_TTL) arr.shift();
      if (arr.length === 0) trails.delete(k);
    }
  }
  function strokeAllTrails(color, blur, lineWidth, alpha) {
    setGlowStroke(color, blur, lineWidth);
    for (const arr of trails.values()) {
      if (arr.length < 2) continue;
      fxCtx.beginPath();
      fxCtx.moveTo(arr[0].x, arr[0].y);
      for (let i = 1; i < arr.length; i++) fxCtx.lineTo(arr[i].x, arr[i].y);
      fxCtx.globalAlpha = alpha;
      fxCtx.stroke();
    }
  }
  function drawTrails() {
    fxCtx.lineCap = 'round'; fxCtx.lineJoin = 'round';
    strokeAllTrails(tColor('primary'), 18, 5, 0.55);
    strokeAllTrails(tColor('highlight'), 8, 1.6, 0.9);
    resetFxState();
  }

  // ---------- SHOCKWAVES ----------
  const shockwaves = [];
  function spawnShockwave(x, y) {
    shockwaves.push({ x, y, r: 8, life: 1, maxR: Math.min(W, H) * 0.45 });
    // Particle burst
    const color = tColor('primary');
    const colorB = tColor('highlight');
    for (let i = 0; i < 48; i++) {
      const ang = Math.random() * Math.PI * 2;
      spawnParticle(x, y, {
        angle: ang,
        speed: 6 + Math.random() * 6,
        color: Math.random() < 0.5 ? color : colorB,
        glow: 22, size: 2 + Math.random() * 2.2,
        decay: 0.012 + Math.random() * 0.012, gravity: 0.02
      });
    }
    audio.zap();
    flashStatus('PINCH // SHOCKWAVE');
  }
  function updateShockwaves() {
    for (let i = shockwaves.length - 1; i >= 0; i--) {
      const s = shockwaves[i];
      s.r += 7;
      s.life -= 0.018;
      if (s.life <= 0 || s.r > s.maxR) shockwaves.splice(i, 1);
    }
  }
  function drawShockwaves() {
    const primary = tColor('primary');
    const highlight = tColor('highlight');
    for (const s of shockwaves) {
      fxCtx.globalAlpha = s.life;
      setGlowStroke(primary, 30, 4 * s.life);
      strokeCircle(s.x, s.y, s.r);
      setGlowStroke(highlight, 30, 2 * s.life);
      strokeCircle(s.x, s.y, s.r * 0.72);
      strokeCircle(s.x, s.y, s.r * 0.4);
    }
    resetFxState();
  }

  // ---------- LIGHTNING ----------
  function drawLightning(x1, y1, x2, y2) {
    const segments = 16;
    const dx = x2 - x1, dy = y2 - y1;
    const dist = Math.hypot(dx, dy);
    if (dist < 4) return;
    const px = -dy / dist, py = dx / dist;
    const points = [{ x: x1, y: y1 }];
    for (let i = 1; i < segments; i++) {
      const t = i / segments;
      const off = (Math.random() - 0.5) * 50 * Math.sin(t * Math.PI);
      points.push({ x: x1 + dx * t + px * off, y: y1 + dy * t + py * off });
    }
    points.push({ x: x2, y: y2 });

    const primary = tColor('primary');
    const highlight = tColor('highlight');
    const accent = tColor('accent');

    // Outer bloom
    fxCtx.lineCap = 'round'; fxCtx.lineJoin = 'round';
    setGlowStroke(primary, 30, 9);
    fxCtx.globalAlpha = 0.45;
    strokePolyline(points);

    // Mid layer
    setGlowStroke(accent, 30, 4);
    fxCtx.globalAlpha = 0.8;
    strokePolyline(points);

    // Bright core
    setGlowStroke(highlight, 30, 1.6);
    fxCtx.globalAlpha = 1;
    strokePolyline(points);

    // Branches
    setGlowStroke(highlight, 14, 1.4);
    for (let i = 2; i < points.length - 2; i++) {
      if (Math.random() < 0.3) {
        const p = points[i];
        const ang = Math.random() * Math.PI * 2;
        const len = 18 + Math.random() * 36;
        fxCtx.globalAlpha = 0.85;
        fxCtx.beginPath();
        fxCtx.moveTo(p.x, p.y);
        fxCtx.lineTo(p.x + Math.cos(ang) * len, p.y + Math.sin(ang) * len);
        fxCtx.stroke();
      }
    }
    // Endpoint flares
    setGlowFill(highlight, 30);
    fxCtx.globalAlpha = 0.9;
    for (const p of [points[0], points[points.length - 1]]) {
      fillCircle(p.x, p.y, 10 + Math.random() * 6);
    }

    resetFxState();
  }

  // ---------- DOCTOR-STRANGE SHIELD ----------
  function drawShield(cx, cy, radius, rotation, alpha = 1) {
    const primary = tColor('primary');
    const secondary = tColor('secondary');
    const accent = tColor('accent');
    const highlight = tColor('highlight');
    const runes = T().runeChars || '⌬⏣✦';

    fxCtx.save();
    fxCtx.translate(cx, cy);
    fxCtx.globalAlpha = alpha;

    // Layer 1: outer ring with arc segments (hex-ish)
    fxCtx.rotate(rotation);
    fxCtx.lineCap = 'round';
    setGlowStroke(primary, 28, 3);
    const seg = 12;
    for (let i = 0; i < seg; i++) {
      const a1 = (i / seg) * Math.PI * 2;
      const a2 = a1 + (Math.PI * 2 / seg) * 0.7;
      fxCtx.beginPath();
      fxCtx.arc(0, 0, radius, a1, a2);
      fxCtx.stroke();
    }
    // tick marks
    fxCtx.lineWidth = 2;
    drawRadialLines(36, radius * 1.02, radius * 1.08, 0);

    // Layer 2: runes around at radius * 0.92, counter-rotating
    fxCtx.save();
    fxCtx.rotate(-rotation * 0.5);
    fxCtx.font = `${Math.max(11, radius * 0.09)}px "Space Mono", monospace`;
    setGlowFill(highlight, 14);
    fxCtx.textAlign = 'center';
    fxCtx.textBaseline = 'middle';
    const N = 24;
    for (let i = 0; i < N; i++) {
      const a = (i / N) * Math.PI * 2;
      const rx = Math.cos(a) * radius * 0.88;
      const ry = Math.sin(a) * radius * 0.88;
      fxCtx.save();
      fxCtx.translate(rx, ry);
      fxCtx.rotate(a + Math.PI / 2);
      fxCtx.fillText(runes[i % runes.length], 0, 0);
      fxCtx.restore();
    }
    fxCtx.restore();

    // Layer 3: middle dashed ring (counter-rotating)
    fxCtx.rotate(-rotation * 1.6);
    setGlowStroke(secondary, 18, 2);
    fxCtx.setLineDash([10, 8]);
    strokeCircle(0, 0, radius * 0.74);
    fxCtx.setLineDash([]);

    // Inner ring solid
    setGlowStroke(accent, 18, 1.5);
    strokeCircle(0, 0, radius * 0.6);

    // Layer 4: spinning star polygon (the eldritch glyph)
    fxCtx.rotate(rotation * 2.4);
    setGlowStroke(accent, 18, 1.6);
    const spikes = 8;
    fxCtx.beginPath();
    for (let i = 0; i <= spikes * 2; i++) {
      const a = (i / (spikes * 2)) * Math.PI * 2;
      const r = i % 2 === 0 ? radius * 0.5 : radius * 0.22;
      const x = Math.cos(a) * r, y = Math.sin(a) * r;
      if (i === 0) fxCtx.moveTo(x, y); else fxCtx.lineTo(x, y);
    }
    fxCtx.closePath();
    fxCtx.stroke();

    // Center pulsing core
    const corePulse = 0.5 + 0.5 * Math.sin(performance.now() * 0.006);
    setGlowFill(highlight, 30);
    fillCircle(0, 0, 4 + corePulse * 4);

    // Subtle radial flare lines
    setGlowStroke(primary, 12, 1);
    fxCtx.globalAlpha = alpha * 0.5;
    drawRadialLines(24, radius * 0.68, radius * 0.78, rotation * 0.5);

    fxCtx.restore();
    resetFxState();
  }

  // ---------- HAND SKELETON ----------
  const HAND_CONNECTIONS = [
    [0,1],[1,2],[2,3],[3,4],
    [0,5],[5,6],[6,7],[7,8],
    [5,9],[9,10],[10,11],[11,12],
    [9,13],[13,14],[14,15],[15,16],
    [13,17],[17,18],[18,19],[19,20],
    [0,17]
  ];
  const FINGER_TIPS = [4, 8, 12, 16, 20]; // thumb, index, middle, ring, pinky

  function lmToScreen(lm) {
    // Mirror horizontally to match the (already-mirrored) video
    return { x: (1 - lm.x) * W, y: lm.y * H };
  }

  function drawHandSkeleton(landmarks, alpha = 1) {
    fxCtx.globalAlpha = alpha;
    fxCtx.lineCap = 'round'; fxCtx.lineJoin = 'round';
    setGlowStroke(tColor('primary'), 14, 2.4);
    for (const [a, b] of HAND_CONNECTIONS) {
      const p1 = lmToScreen(landmarks[a]);
      const p2 = lmToScreen(landmarks[b]);
      fxCtx.beginPath();
      fxCtx.moveTo(p1.x, p1.y);
      fxCtx.lineTo(p2.x, p2.y);
      fxCtx.stroke();
    }
    setGlowFill(tColor('highlight'), 16);
    for (let i = 0; i < landmarks.length; i++) {
      const p = lmToScreen(landmarks[i]);
      fillCircle(p.x, p.y, FINGER_TIPS.includes(i) ? 4.5 : 2.6);
    }
    resetFxState();
  }

  // ---------- GESTURE DETECTION ----------
  function dist3(a, b) {
    const dx = a.x - b.x, dy = a.y - b.y, dz = (a.z || 0) - (b.z || 0);
    return Math.hypot(dx, dy, dz);
  }
  function dist2(a, b) { return Math.hypot(a.x - b.x, a.y - b.y); }

  function isFingerExtended(lms, tipIdx, pipIdx) {
    // tip should be farther from wrist than the proximal joint
    const wrist = lms[0];
    return dist3(lms[tipIdx], wrist) > dist3(lms[pipIdx], wrist) * 1.04;
  }
  function isThumbExtended(lms, isRight) {
    // Heuristic via x-axis comparison of thumb tip vs IP joint
    return Math.abs(lms[4].x - lms[2].x) > Math.abs(lms[3].x - lms[2].x) * 0.9;
  }
  function detectGesture(landmarks, handednessLabel) {
    const handSize = dist3(landmarks[0], landmarks[9]); // wrist → middle MCP
    const pinchDist = dist3(landmarks[4], landmarks[8]);
    const pinchRatio = pinchDist / Math.max(0.0001, handSize);
    const pinch = pinchRatio < 0.45;

    const idx = isFingerExtended(landmarks, 8, 6);
    const mid = isFingerExtended(landmarks, 12, 10);
    const ring = isFingerExtended(landmarks, 16, 14);
    const pinky = isFingerExtended(landmarks, 20, 18);
    const thumb = isThumbExtended(landmarks, handednessLabel === 'Right');

    const extCount = (idx ? 1 : 0) + (mid ? 1 : 0) + (ring ? 1 : 0) + (pinky ? 1 : 0);

    if (pinch && !idx) return 'pinch';
    if (extCount >= 4) return 'open';
    if (extCount === 0) return 'fist';
    if (idx && mid && !ring && !pinky) return 'peace';
    if (idx && !mid && !ring && !pinky) return 'point';
    return 'hold';
  }

  function gestureToLabel(g) {
    return ({
      pinch: 'PINCH',
      open: 'OPEN-PALM',
      fist: 'FIST',
      peace: 'PEACE',
      point: 'POINT',
      hold: 'HOLD'
    })[g] || g.toUpperCase();
  }

  // ---------- HAND STATE TRACKING ----------
  // Store per-hand previous gesture for edge detection
  const handState = new Map(); // key = handIndex → { prevGesture, palmCenter, palmRadius, openSince }

  function getPalmCenter(landmarks) {
    // average of wrist (0), middle MCP (9), ring MCP (13), pinky MCP (17)
    const ids = [0, 9, 13, 17];
    let sx = 0, sy = 0;
    for (const i of ids) { const p = lmToScreen(landmarks[i]); sx += p.x; sy += p.y; }
    return { x: sx / ids.length, y: sy / ids.length };
  }
  function getPalmRadius(landmarks) {
    const w = lmToScreen(landmarks[0]);
    const m = lmToScreen(landmarks[9]);
    return Math.hypot(w.x - m.x, w.y - m.y);
  }

  // ---------- STATUS FLASH ----------
  let statusTimeout = null;
  function flashStatus(text, dur = 1200) {
    statusEl.textContent = text;
    if (statusTimeout) clearTimeout(statusTimeout);
    statusTimeout = setTimeout(() => { statusEl.textContent = 'ACTIVE'; }, dur);
  }

  // ---------- FPS ----------
  let fpsLastTime = performance.now();
  let fpsFrames = 0;
  let fps = 0;
  function tickFps() {
    fpsFrames++;
    const now = performance.now();
    if (now - fpsLastTime >= 500) {
      fps = Math.round((fpsFrames * 1000) / (now - fpsLastTime));
      fpsEl.textContent = String(fps);
      fpsFrames = 0;
      fpsLastTime = now;
    }
  }

  // ---------- RENDER LOOP ----------
  let latestResults = null;
  let shieldRotation = 0;
  let mpReady = false; // becomes true after MediaPipe delivers its first onResults

  function frame() {
    requestAnimationFrame(frame);

    // Rainbow theme hue tick
    if (currentTheme === 'rainbow') rainbowHue = (rainbowHue + 1.2) % 360;

    // 1) BG: matrix rain
    drawMatrix();

    // 2) FX: motion-blur fade. Black w/ low alpha; canvas is mix-blend-mode:screen,
    //    so this fades pixels toward "transparent" smoothly.
    fxCtx.globalCompositeOperation = 'source-over';
    fxCtx.fillStyle = 'rgba(0, 0, 0, 0.2)';
    fxCtx.fillRect(0, 0, W, H);

    // 3) Update simulations
    updateParticles();
    updateShockwaves();
    ageTrails();
    shieldRotation += 0.012;

    // 4) Draw simulation results
    drawTrails();
    drawShockwaves();
    drawParticles();

    // 5) Process hands (latest MediaPipe results)
    let activeOpenPalm = false;
    if (latestResults && latestResults.multiHandLandmarks) {
      const lmsList = latestResults.multiHandLandmarks;
      const handedness = latestResults.multiHandedness || [];
      handsCountEl.textContent = String(lmsList.length);
      const palms = [];
      const seenHands = new Set();

      let leftLabel = '—', rightLabel = '—';

      for (let h = 0; h < lmsList.length; h++) {
        const lms = lmsList[h];
        const hLabel = (handedness[h] && handedness[h].label) || 'Right';
        // MediaPipe handedness comes from the un-mirrored image; since we mirror display,
        // swap labels to match user perspective.
        const userLabel = hLabel === 'Right' ? 'Left' : 'Right';

        const gesture = detectGesture(lms, hLabel);
        const palm = getPalmCenter(lms);
        const radius = getPalmRadius(lms);
        seenHands.add(h);

        // State for this hand
        let st = handState.get(h);
        if (!st) { st = { prevGesture: 'none', openSince: 0 }; handState.set(h, st); }

        // Gesture transition events
        if (gesture === 'pinch' && st.prevGesture !== 'pinch') {
          const tip = lmToScreen(lms[4]);
          const idx = lmToScreen(lms[8]);
          spawnShockwave((tip.x + idx.x) / 2, (tip.y + idx.y) / 2);
        }
        if (gesture === 'peace' && st.prevGesture !== 'peace') {
          const tip = lmToScreen(lms[8]);
          for (let i = 0; i < 24; i++) {
            spawnParticle(tip.x, tip.y, {
              angle: Math.random() * Math.PI * 2,
              speed: 3 + Math.random() * 4,
              color: tColor('highlight'),
              size: 1.5 + Math.random() * 2,
              glow: 18, decay: 0.018, gravity: 0.0
            });
          }
          audio.sparkle();
          flashStatus('PEACE // SPARKLE');
        }
        if (gesture === 'fist' && st.prevGesture !== 'fist') {
          flashStatus('FIST // CHARGE');
        }

        // Continuous effects per gesture
        if (gesture === 'fist') {
          // Inward swirl of particles toward palm
          for (let i = 0; i < 2; i++) {
            const ang = Math.random() * Math.PI * 2;
            const r = radius * (1.2 + Math.random() * 0.8);
            const sx = palm.x + Math.cos(ang) * r;
            const sy = palm.y + Math.sin(ang) * r;
            const tx = palm.x - sx, ty = palm.y - sy;
            const d = Math.hypot(tx, ty);
            spawnParticle(sx, sy, {
              angle: Math.atan2(ty, tx),
              speed: 4 + Math.random() * 2,
              color: tColor('accent'),
              size: 1.2 + Math.random() * 1.6,
              glow: 16, decay: 0.025, gravity: 0
            });
          }
        }

        // OPEN PALM → SHIELD
        if (gesture === 'open') {
          activeOpenPalm = true;
          const sr = radius * 2.3;
          drawShield(palm.x, palm.y, sr, shieldRotation, 1);
          // sparkle particles around the perimeter
          if (Math.random() < 0.4) {
            const ang = Math.random() * Math.PI * 2;
            spawnParticle(palm.x + Math.cos(ang) * sr, palm.y + Math.sin(ang) * sr, {
              angle: ang,
              speed: 1 + Math.random() * 1.5,
              color: tColor('highlight'),
              size: 1 + Math.random() * 1.5,
              glow: 14, decay: 0.022, gravity: 0
            });
          }
        }

        // Trails on all fingertips (always active when hand is visible)
        for (let f = 0; f < FINGER_TIPS.length; f++) {
          const tip = lmToScreen(lms[FINGER_TIPS[f]]);
          pushTrail(`${h}:${f}`, tip.x, tip.y);
        }

        // Draw skeleton
        drawHandSkeleton(lms, 0.95);

        // Save palm for lightning
        palms.push({ palm, radius, gesture });

        st.prevGesture = gesture;

        // Update gesture HUD per hand
        if (userLabel === 'Left') leftLabel = gestureToLabel(gesture);
        else rightLabel = gestureToLabel(gesture);
      }

      // Cleanup unseen hand state
      for (const h of [...handState.keys()]) {
        if (!seenHands.has(h)) handState.delete(h);
      }

      gestureLEl.textContent = leftLabel;
      gestureREl.textContent = rightLabel;

      // DUAL-HAND LIGHTNING
      if (palms.length >= 2) {
        const a = palms[0].palm, b = palms[1].palm;
        drawLightning(a.x, a.y, b.x, b.y);
        // light crackle every few frames
        if (Math.random() < 0.04) audio.crackle();
        // sparks at midpoint
        if (Math.random() < 0.5) {
          const mx = (a.x + b.x) / 2 + (Math.random() - 0.5) * 30;
          const my = (a.y + b.y) / 2 + (Math.random() - 0.5) * 30;
          spawnParticle(mx, my, {
            angle: Math.random() * Math.PI * 2,
            speed: 4, size: 1.5, color: tColor('highlight'), glow: 18, decay: 0.04, gravity: 0
          });
        }
      }
    } else {
      handsCountEl.textContent = '0';
      gestureLEl.textContent = '—';
      gestureREl.textContent = '—';
    }

    // 6) Hum control: on while at least one open palm shield active
    if (activeOpenPalm) audio.startHum(); else audio.stopHum();

    tickFps();
  }

  // ---------- MEDIAPIPE INIT ----------
  let hands = null;
  let mediaStream = null;

  function showError(msg) {
    errorMsg.textContent = msg;
    errorToast.classList.remove('hidden');
    setTimeout(() => errorToast.classList.add('hidden'), 6000);
  }

  async function startCamera() {
    try {
      mediaStream = await navigator.mediaDevices.getUserMedia({
        video: { facingMode: 'user', width: { ideal: 1280 }, height: { ideal: 720 } },
        audio: false
      });
      video.srcObject = mediaStream;
      await video.play();
      return true;
    } catch (err) {
      console.error('Camera error:', err);
      showError('Camera unavailable: ' + (err && err.message ? err.message : err));
      statusEl.textContent = 'NO-CAM';
      return false;
    }
  }

  function initHands() {
    if (typeof Hands === 'undefined') {
      showError('MediaPipe Hands failed to load. Check your internet connection.');
      statusEl.textContent = 'NO-MP';
      return null;
    }
    const h = new Hands({
      locateFile: (file) => `https://cdn.jsdelivr.net/npm/@mediapipe/hands/${file}`
    });
    h.setOptions({
      maxNumHands: 2,
      modelComplexity: 0, // lite model — much faster, still accurate enough for gestures
      minDetectionConfidence: 0.6,
      minTrackingConfidence: 0.55
    });
    h.onResults((results) => {
      mpReady = true;
      latestResults = results;
    });
    return h;
  }

  async function pumpHands() {
    if (!hands) return;
    if (video.readyState >= 2) {
      try { await hands.send({ image: video }); }
      catch (e) { console.warn('hands.send error:', e); }
    }
    requestAnimationFrame(pumpHands);
  }

  // ---------- UI EVENTS ----------
  document.querySelectorAll('.theme-btn').forEach((btn) => {
    btn.addEventListener('click', () => {
      audio.resume();
      setTheme(btn.dataset.theme);
    });
  });

  muteBtn.addEventListener('click', () => {
    const m = !muteBtn.classList.contains('muted');
    muteBtn.classList.toggle('muted', m);
    audio.setMute(m);
  });

  // Matrix-rain toggle (persisted)
  function syncMatrixBtn() {
    matrixBtn.classList.toggle('off', !MATRIX.enabled);
    matrixBtn.title = MATRIX.enabled ? 'Hide Matrix Rain' : 'Show Matrix Rain';
  }
  matrixBtn.addEventListener('click', () => {
    MATRIX.enabled = !MATRIX.enabled;
    try { localStorage.setItem('mystic.matrix', MATRIX.enabled ? '1' : '0'); } catch (_) {}
    if (!MATRIX.enabled) clearMatrixCanvas();
    syncMatrixBtn();
  });
  syncMatrixBtn();

  fsBtn.addEventListener('click', () => {
    if (!document.fullscreenElement) {
      document.documentElement.requestFullscreen?.().catch(() => {});
    } else {
      document.exitFullscreen?.();
    }
  });

  startBtn.addEventListener('click', async () => {
    audio.init(); audio.resume();
    startBtn.disabled = true;
    const sbText = startBtn.querySelector('.sb-text');
    sbText.textContent = 'REQUESTING CAMERA';

    const camOk = await startCamera();
    if (!camOk) {
      startBtn.disabled = false;
      sbText.textContent = 'INITIATE SORCERY';
      return;
    }

    sbText.textContent = 'LOADING NEURAL MODEL';
    hands = initHands();
    if (!hands) {
      startBtn.disabled = false;
      sbText.textContent = 'INITIATE SORCERY';
      return;
    }

    // Begin mediapipe pump (model files download lazily on first send)
    pumpHands();

    // Wait for first results (model + WASM ready) — with safety timeout
    const t0 = performance.now();
    while (!mpReady && performance.now() - t0 < 15000) {
      await new Promise((r) => setTimeout(r, 80));
    }

    sbText.textContent = mpReady ? 'BOUND' : 'READY (MODEL LATE)';
    // brief beat so the user sees "BOUND" then portal closes
    await new Promise((r) => setTimeout(r, 350));

    startOverlay.classList.add('hidden');
    statusEl.textContent = 'ACTIVE';
  });

  // Restore audio context on first user interaction (some browsers)
  ['click', 'touchstart', 'keydown'].forEach(ev =>
    document.addEventListener(ev, () => audio.resume(), { passive: true })
  );

  // ---------- BOOT ----------
  resize();
  // Start render loop immediately so the start screen has cinematic motion behind it
  requestAnimationFrame(frame);

  // Pause/resume on tab visibility (saves CPU)
  document.addEventListener('visibilitychange', () => {
    if (document.hidden) audio.stopHum();
  });
})();
