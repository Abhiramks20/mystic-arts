/* ============================================================================
 * MYSTIC // Core Logic Module
 * Pure functions extracted from script.js for testability.
 * Works in both Node (CommonJS) and browser (attaches to window.MysticCore).
 * ========================================================================== */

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

// ---------- COLOR HELPERS ----------
function rainbowColor(hue, offset, lightness) {
  if (lightness === undefined) lightness = 60;
  return `hsl(${(hue + offset) % 360}, 100%, ${lightness}%)`;
}

function tColor(role, currentTheme, rainbowHue) {
  if (currentTheme === 'rainbow') {
    const offsets = { primary: 0, secondary: 60, accent: 180, highlight: 300 };
    return rainbowColor(rainbowHue, offsets[role] ?? 0, role === 'highlight' ? 70 : 60);
  }
  return THEMES[currentTheme][role];
}

// ---------- MATH / GEOMETRY ----------
function dist3(a, b) {
  const dx = a.x - b.x, dy = a.y - b.y, dz = (a.z || 0) - (b.z || 0);
  return Math.hypot(dx, dy, dz);
}

function dist2(a, b) {
  return Math.hypot(a.x - b.x, a.y - b.y);
}

function lmToScreen(lm, W, H) {
  return { x: (1 - lm.x) * W, y: lm.y * H };
}

function getPalmCenter(landmarks, W, H) {
  const ids = [0, 9, 13, 17];
  let sx = 0, sy = 0;
  for (const i of ids) {
    const p = lmToScreen(landmarks[i], W, H);
    sx += p.x;
    sy += p.y;
  }
  return { x: sx / ids.length, y: sy / ids.length };
}

function getPalmRadius(landmarks, W, H) {
  const w = lmToScreen(landmarks[0], W, H);
  const m = lmToScreen(landmarks[9], W, H);
  return Math.hypot(w.x - m.x, w.y - m.y);
}

// ---------- GESTURE DETECTION ----------
function isFingerExtended(lms, tipIdx, pipIdx) {
  const wrist = lms[0];
  return dist3(lms[tipIdx], wrist) > dist3(lms[pipIdx], wrist) * 1.04;
}

function isThumbExtended(lms) {
  return Math.abs(lms[4].x - lms[2].x) > Math.abs(lms[3].x - lms[2].x) * 0.9;
}

function detectGesture(landmarks, handednessLabel) {
  const handSize = dist3(landmarks[0], landmarks[9]);
  const pinchDist = dist3(landmarks[4], landmarks[8]);
  const pinchRatio = pinchDist / Math.max(0.0001, handSize);
  const pinch = pinchRatio < 0.45;

  const idx = isFingerExtended(landmarks, 8, 6);
  const mid = isFingerExtended(landmarks, 12, 10);
  const ring = isFingerExtended(landmarks, 16, 14);
  const pinky = isFingerExtended(landmarks, 20, 18);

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

// ---------- PARTICLE SYSTEM ----------
function createParticle(x, y, opts) {
  if (opts === undefined) opts = {};
  const speed = opts.speed ?? 5;
  const ang = opts.angle ?? Math.random() * Math.PI * 2;
  const sp = (Math.random() * 0.6 + 0.5) * speed;
  return {
    x, y,
    vx: Math.cos(ang) * sp,
    vy: Math.sin(ang) * sp,
    life: 1,
    decay: opts.decay ?? (0.012 + Math.random() * 0.018),
    size: opts.size ?? (1.4 + Math.random() * 2.6),
    color: opts.color ?? '#ff7a00',
    glow: opts.glow ?? 14,
    gravity: opts.gravity ?? 0.04
  };
}

function updateParticle(p) {
  p.x += p.vx;
  p.y += p.vy;
  p.vx *= 0.97;
  p.vy *= 0.97;
  p.vy += p.gravity;
  p.life -= p.decay;
  return p.life > 0;
}

function updateParticles(particles) {
  for (let i = particles.length - 1; i >= 0; i--) {
    if (!updateParticle(particles[i])) {
      particles.splice(i, 1);
    }
  }
  return particles;
}

// ---------- TRAIL SYSTEM ----------
function pushTrail(trails, key, x, y, maxLen) {
  if (maxLen === undefined) maxLen = 22;
  let arr = trails.get(key);
  if (!arr) { arr = []; trails.set(key, arr); }
  arr.push({ x, y, age: 0 });
  if (arr.length > maxLen) arr.shift();
  return trails;
}

function ageTrails(trails, maxAge) {
  if (maxAge === undefined) maxAge = 28; // TRAIL_MAX + TRAIL_TTL = 22 + 6
  for (const [k, arr] of trails) {
    for (const p of arr) p.age++;
    while (arr.length && arr[0].age > maxAge) arr.shift();
    if (arr.length === 0) trails.delete(k);
  }
  return trails;
}

// ---------- SHOCKWAVE SYSTEM ----------
function createShockwave(x, y, W, H) {
  return { x, y, r: 8, life: 1, maxR: Math.min(W, H) * 0.45 };
}

function updateShockwaves(shockwaves) {
  for (let i = shockwaves.length - 1; i >= 0; i--) {
    const s = shockwaves[i];
    s.r += 7;
    s.life -= 0.018;
    if (s.life <= 0 || s.r > s.maxR) shockwaves.splice(i, 1);
  }
  return shockwaves;
}

// ---------- MATRIX RAIN ----------
function computeMatrixParams(W, H) {
  const fontSize = W < 720 ? 14 : 18;
  const columns = Math.ceil(W / fontSize);
  return { fontSize, columns };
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
const FINGER_TIPS = [4, 8, 12, 16, 20];

// ---------- EXPORTS ----------
const MysticCore = {
  THEMES,
  HAND_CONNECTIONS,
  FINGER_TIPS,
  rainbowColor,
  tColor,
  dist3,
  dist2,
  lmToScreen,
  getPalmCenter,
  getPalmRadius,
  isFingerExtended,
  isThumbExtended,
  detectGesture,
  gestureToLabel,
  createParticle,
  updateParticle,
  updateParticles,
  pushTrail,
  ageTrails,
  createShockwave,
  updateShockwaves,
  computeMatrixParams
};

if (typeof module !== 'undefined' && module.exports) {
  module.exports = MysticCore;
} else if (typeof window !== 'undefined') {
  window.MysticCore = MysticCore;
}
