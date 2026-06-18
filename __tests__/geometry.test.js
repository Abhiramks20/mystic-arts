const { dist3, dist2, lmToScreen, getPalmCenter, getPalmRadius } = require('../lib/core');

describe('dist3 — 3D distance', () => {
  test('returns 0 for identical points', () => {
    expect(dist3({ x: 1, y: 2, z: 3 }, { x: 1, y: 2, z: 3 })).toBe(0);
  });

  test('computes simple axis-aligned distance', () => {
    expect(dist3({ x: 0, y: 0, z: 0 }, { x: 3, y: 4, z: 0 })).toBe(5);
  });

  test('handles full 3D distance', () => {
    const d = dist3({ x: 1, y: 2, z: 3 }, { x: 4, y: 6, z: 3 });
    expect(d).toBe(5);
  });

  test('treats missing z as 0', () => {
    const d = dist3({ x: 3, y: 0 }, { x: 0, y: 4 });
    expect(d).toBe(5);
  });

  test('handles negative coordinates', () => {
    const d = dist3({ x: -1, y: -1, z: 0 }, { x: 2, y: 3, z: 0 });
    expect(d).toBe(5);
  });

  test('handles one point with z, one without', () => {
    const d = dist3({ x: 0, y: 0, z: 5 }, { x: 0, y: 0 });
    expect(d).toBe(5);
  });
});

describe('dist2 — 2D distance', () => {
  test('returns 0 for identical points', () => {
    expect(dist2({ x: 5, y: 5 }, { x: 5, y: 5 })).toBe(0);
  });

  test('computes 2D distance correctly', () => {
    expect(dist2({ x: 0, y: 0 }, { x: 3, y: 4 })).toBe(5);
  });

  test('is commutative', () => {
    const a = { x: 1, y: 2 }, b = { x: 4, y: 6 };
    expect(dist2(a, b)).toBe(dist2(b, a));
  });

  test('handles negative coordinates', () => {
    expect(dist2({ x: -3, y: 0 }, { x: 0, y: -4 })).toBe(5);
  });
});

describe('lmToScreen — landmark to screen coordinates', () => {
  const W = 1920, H = 1080;

  test('mirrors x-axis (x=0 landmark → right edge)', () => {
    const p = lmToScreen({ x: 0, y: 0.5 }, W, H);
    expect(p.x).toBe(W);
    expect(p.y).toBe(H * 0.5);
  });

  test('mirrors x-axis (x=1 landmark → left edge)', () => {
    const p = lmToScreen({ x: 1, y: 0 }, W, H);
    expect(p.x).toBe(0);
    expect(p.y).toBe(0);
  });

  test('center landmark maps to center of screen', () => {
    const p = lmToScreen({ x: 0.5, y: 0.5 }, W, H);
    expect(p.x).toBe(W * 0.5);
    expect(p.y).toBe(H * 0.5);
  });

  test('works with small viewport', () => {
    const p = lmToScreen({ x: 0.25, y: 0.75 }, 100, 200);
    expect(p.x).toBe(75);
    expect(p.y).toBe(150);
  });
});

describe('getPalmCenter — average of key palm landmarks', () => {
  test('computes average of wrist(0), middle MCP(9), ring MCP(13), pinky MCP(17)', () => {
    const landmarks = new Array(21).fill({ x: 0, y: 0 });
    landmarks[0]  = { x: 0.2, y: 0.4 };
    landmarks[9]  = { x: 0.4, y: 0.6 };
    landmarks[13] = { x: 0.6, y: 0.4 };
    landmarks[17] = { x: 0.8, y: 0.6 };

    const center = getPalmCenter(landmarks, 1000, 1000);
    // x values after mirror: (1-0.2)*1000=800, (1-0.4)*1000=600, (1-0.6)*1000=400, (1-0.8)*1000=200
    // avg x = (800+600+400+200)/4 = 500
    expect(center.x).toBe(500);
    // y values: 0.4*1000=400, 0.6*1000=600, 0.4*1000=400, 0.6*1000=600
    // avg y = (400+600+400+600)/4 = 500
    expect(center.y).toBe(500);
  });
});

describe('getPalmRadius — distance between wrist and middle MCP', () => {
  test('computes distance between wrist(0) and middle MCP(9) in screen coords', () => {
    const landmarks = new Array(21).fill({ x: 0, y: 0 });
    landmarks[0] = { x: 0.5, y: 0.0 };
    landmarks[9] = { x: 0.5, y: 0.4 };

    const r = getPalmRadius(landmarks, 1000, 1000);
    // Both x coords mirror to 500, so dx=0; dy=0-400=-400
    expect(r).toBe(400);
  });

  test('returns 0 when wrist and MCP coincide', () => {
    const landmarks = new Array(21).fill({ x: 0, y: 0 });
    landmarks[0] = { x: 0.3, y: 0.3 };
    landmarks[9] = { x: 0.3, y: 0.3 };
    expect(getPalmRadius(landmarks, 800, 600)).toBe(0);
  });
});
