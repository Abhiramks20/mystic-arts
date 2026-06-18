const { isFingerExtended, isThumbExtended, detectGesture, gestureToLabel } = require('../lib/core');

// Helper: create a minimal 21-landmark hand pose.
// Landmarks are { x, y, z } in MediaPipe normalised space [0..1].
function makeHand(overrides) {
  const base = [];
  for (let i = 0; i < 21; i++) {
    base.push({ x: 0.5, y: 0.5, z: 0 });
  }
  if (overrides) {
    for (const [idx, vals] of Object.entries(overrides)) {
      base[Number(idx)] = { ...base[Number(idx)], ...vals };
    }
  }
  return base;
}

// Realistic landmark generators for specific gestures

function makeOpenHand() {
  // Wrist at bottom-center, all fingers spread upward
  return makeHand({
    0:  { x: 0.5, y: 0.8, z: 0 },    // wrist
    // Thumb
    2:  { x: 0.35, y: 0.7, z: 0 },
    3:  { x: 0.28, y: 0.65, z: 0 },
    4:  { x: 0.22, y: 0.6, z: 0 },    // thumb tip
    // Index
    5:  { x: 0.42, y: 0.55, z: 0 },
    6:  { x: 0.40, y: 0.45, z: 0 },   // PIP
    7:  { x: 0.39, y: 0.35, z: 0 },
    8:  { x: 0.38, y: 0.25, z: 0 },   // tip
    // Middle
    9:  { x: 0.50, y: 0.52, z: 0 },
    10: { x: 0.50, y: 0.40, z: 0 },
    11: { x: 0.50, y: 0.30, z: 0 },
    12: { x: 0.50, y: 0.20, z: 0 },   // tip
    // Ring
    13: { x: 0.58, y: 0.55, z: 0 },
    14: { x: 0.58, y: 0.43, z: 0 },
    15: { x: 0.58, y: 0.33, z: 0 },
    16: { x: 0.58, y: 0.23, z: 0 },   // tip
    // Pinky
    17: { x: 0.66, y: 0.60, z: 0 },
    18: { x: 0.66, y: 0.50, z: 0 },
    19: { x: 0.66, y: 0.40, z: 0 },
    20: { x: 0.66, y: 0.30, z: 0 },   // tip
  });
}

function makeFist() {
  // All finger tips curl down near wrist level; thumb wraps outside fingers
  return makeHand({
    0:  { x: 0.5, y: 0.8, z: 0 },     // wrist
    2:  { x: 0.42, y: 0.72, z: 0 },   // thumb CMC
    3:  { x: 0.34, y: 0.70, z: 0 },   // thumb IP — spread in x from CMC
    4:  { x: 0.41, y: 0.66, z: 0 },   // thumb tip near CMC.x (tucked), but far from index
    5:  { x: 0.44, y: 0.65, z: 0 },
    6:  { x: 0.42, y: 0.60, z: 0 },   // index PIP
    7:  { x: 0.44, y: 0.65, z: 0 },
    8:  { x: 0.46, y: 0.72, z: 0 },   // index tip curled back
    9:  { x: 0.50, y: 0.63, z: 0 },
    10: { x: 0.50, y: 0.58, z: 0 },
    11: { x: 0.52, y: 0.63, z: 0 },
    12: { x: 0.52, y: 0.70, z: 0 },   // middle tip curled
    13: { x: 0.56, y: 0.65, z: 0 },
    14: { x: 0.56, y: 0.60, z: 0 },
    15: { x: 0.58, y: 0.65, z: 0 },
    16: { x: 0.58, y: 0.72, z: 0 },   // ring tip curled
    17: { x: 0.62, y: 0.68, z: 0 },
    18: { x: 0.62, y: 0.65, z: 0 },
    19: { x: 0.64, y: 0.68, z: 0 },
    20: { x: 0.64, y: 0.74, z: 0 },   // pinky tip curled
  });
}

function makePeace() {
  // Index + middle extended, ring + pinky curled
  return makeHand({
    0:  { x: 0.5, y: 0.8, z: 0 },
    2:  { x: 0.42, y: 0.72, z: 0 },
    3:  { x: 0.44, y: 0.70, z: 0 },
    4:  { x: 0.46, y: 0.68, z: 0 },
    5:  { x: 0.42, y: 0.55, z: 0 },
    6:  { x: 0.40, y: 0.45, z: 0 },
    7:  { x: 0.39, y: 0.35, z: 0 },
    8:  { x: 0.38, y: 0.25, z: 0 },   // index extended
    9:  { x: 0.50, y: 0.52, z: 0 },
    10: { x: 0.50, y: 0.40, z: 0 },
    11: { x: 0.50, y: 0.30, z: 0 },
    12: { x: 0.50, y: 0.20, z: 0 },   // middle extended
    // Ring + pinky curled
    13: { x: 0.56, y: 0.65, z: 0 },
    14: { x: 0.56, y: 0.60, z: 0 },
    15: { x: 0.58, y: 0.65, z: 0 },
    16: { x: 0.58, y: 0.72, z: 0 },
    17: { x: 0.62, y: 0.68, z: 0 },
    18: { x: 0.62, y: 0.65, z: 0 },
    19: { x: 0.64, y: 0.68, z: 0 },
    20: { x: 0.64, y: 0.74, z: 0 },
  });
}

function makePoint() {
  // Only index extended
  return makeHand({
    0:  { x: 0.5, y: 0.8, z: 0 },
    2:  { x: 0.42, y: 0.72, z: 0 },
    3:  { x: 0.44, y: 0.70, z: 0 },
    4:  { x: 0.46, y: 0.68, z: 0 },
    5:  { x: 0.42, y: 0.55, z: 0 },
    6:  { x: 0.40, y: 0.45, z: 0 },
    7:  { x: 0.39, y: 0.35, z: 0 },
    8:  { x: 0.38, y: 0.25, z: 0 },   // index extended
    // Middle curled
    9:  { x: 0.50, y: 0.63, z: 0 },
    10: { x: 0.50, y: 0.58, z: 0 },
    11: { x: 0.52, y: 0.63, z: 0 },
    12: { x: 0.52, y: 0.70, z: 0 },
    // Ring curled
    13: { x: 0.56, y: 0.65, z: 0 },
    14: { x: 0.56, y: 0.60, z: 0 },
    15: { x: 0.58, y: 0.65, z: 0 },
    16: { x: 0.58, y: 0.72, z: 0 },
    // Pinky curled
    17: { x: 0.62, y: 0.68, z: 0 },
    18: { x: 0.62, y: 0.65, z: 0 },
    19: { x: 0.64, y: 0.68, z: 0 },
    20: { x: 0.64, y: 0.74, z: 0 },
  });
}

function makePinch() {
  // Thumb + index tips nearly touching, index curled (not extended)
  return makeHand({
    0:  { x: 0.5, y: 0.8, z: 0 },
    2:  { x: 0.40, y: 0.68, z: 0 },
    3:  { x: 0.36, y: 0.62, z: 0 },
    4:  { x: 0.42, y: 0.58, z: 0 },   // thumb tip
    5:  { x: 0.44, y: 0.60, z: 0 },
    6:  { x: 0.42, y: 0.55, z: 0 },   // index PIP
    7:  { x: 0.42, y: 0.57, z: 0 },
    8:  { x: 0.43, y: 0.59, z: 0 },   // index tip near thumb (pinch) + curled
    // Middle curled
    9:  { x: 0.50, y: 0.63, z: 0 },
    10: { x: 0.50, y: 0.58, z: 0 },
    11: { x: 0.52, y: 0.63, z: 0 },
    12: { x: 0.52, y: 0.70, z: 0 },
    // Ring curled
    13: { x: 0.56, y: 0.65, z: 0 },
    14: { x: 0.56, y: 0.60, z: 0 },
    15: { x: 0.58, y: 0.65, z: 0 },
    16: { x: 0.58, y: 0.72, z: 0 },
    // Pinky curled
    17: { x: 0.62, y: 0.68, z: 0 },
    18: { x: 0.62, y: 0.65, z: 0 },
    19: { x: 0.64, y: 0.68, z: 0 },
    20: { x: 0.64, y: 0.74, z: 0 },
  });
}

// ---------- isFingerExtended ----------
describe('isFingerExtended', () => {
  test('returns true when tip is farther from wrist than PIP', () => {
    const hand = makeOpenHand();
    // Index: tip=8, PIP=6
    expect(isFingerExtended(hand, 8, 6)).toBe(true);
  });

  test('returns false when finger is curled (tip closer to wrist than PIP)', () => {
    const hand = makeFist();
    expect(isFingerExtended(hand, 8, 6)).toBe(false);
  });

  test('all fingers extended for open hand', () => {
    const hand = makeOpenHand();
    expect(isFingerExtended(hand, 8, 6)).toBe(true);   // index
    expect(isFingerExtended(hand, 12, 10)).toBe(true);  // middle
    expect(isFingerExtended(hand, 16, 14)).toBe(true);  // ring
    expect(isFingerExtended(hand, 20, 18)).toBe(true);  // pinky
  });

  test('all fingers curled for fist', () => {
    const hand = makeFist();
    expect(isFingerExtended(hand, 8, 6)).toBe(false);
    expect(isFingerExtended(hand, 12, 10)).toBe(false);
    expect(isFingerExtended(hand, 16, 14)).toBe(false);
    expect(isFingerExtended(hand, 20, 18)).toBe(false);
  });
});

// ---------- isThumbExtended ----------
describe('isThumbExtended', () => {
  test('returns true when thumb tip is spread away from IP joint', () => {
    const hand = makeOpenHand();
    expect(isThumbExtended(hand)).toBe(true);
  });

  test('returns false when thumb is tucked', () => {
    const hand = makeFist();
    expect(isThumbExtended(hand)).toBe(false);
  });
});

// ---------- detectGesture ----------
describe('detectGesture', () => {
  test('detects open palm (all fingers extended)', () => {
    expect(detectGesture(makeOpenHand(), 'Right')).toBe('open');
  });

  test('detects fist (no fingers extended)', () => {
    expect(detectGesture(makeFist(), 'Right')).toBe('fist');
  });

  test('detects peace (index + middle only)', () => {
    expect(detectGesture(makePeace(), 'Right')).toBe('peace');
  });

  test('detects point (index only)', () => {
    expect(detectGesture(makePoint(), 'Right')).toBe('point');
  });

  test('detects pinch (thumb + index touching, index not extended)', () => {
    expect(detectGesture(makePinch(), 'Right')).toBe('pinch');
  });

  test('works with Left handedness label', () => {
    expect(detectGesture(makeOpenHand(), 'Left')).toBe('open');
  });
});

// ---------- gestureToLabel ----------
describe('gestureToLabel', () => {
  test('maps known gestures to uppercase labels', () => {
    expect(gestureToLabel('pinch')).toBe('PINCH');
    expect(gestureToLabel('open')).toBe('OPEN-PALM');
    expect(gestureToLabel('fist')).toBe('FIST');
    expect(gestureToLabel('peace')).toBe('PEACE');
    expect(gestureToLabel('point')).toBe('POINT');
    expect(gestureToLabel('hold')).toBe('HOLD');
  });

  test('converts unknown gestures to uppercase', () => {
    expect(gestureToLabel('wave')).toBe('WAVE');
    expect(gestureToLabel('custom')).toBe('CUSTOM');
  });
});
