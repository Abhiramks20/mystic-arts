const { createParticle, updateParticle, updateParticles, pushTrail, ageTrails, createShockwave, updateShockwaves } = require('../lib/core');

// ---------- PARTICLE SYSTEM ----------
describe('createParticle', () => {
  test('returns particle at given position', () => {
    const p = createParticle(100, 200);
    expect(p.x).toBe(100);
    expect(p.y).toBe(200);
  });

  test('particle starts with life = 1', () => {
    const p = createParticle(0, 0);
    expect(p.life).toBe(1);
  });

  test('respects explicit options', () => {
    const p = createParticle(10, 20, {
      speed: 10,
      angle: 0,
      decay: 0.05,
      size: 3,
      color: '#ff0000',
      glow: 20,
      gravity: 0.1
    });
    expect(p.decay).toBe(0.05);
    expect(p.size).toBe(3);
    expect(p.color).toBe('#ff0000');
    expect(p.glow).toBe(20);
    expect(p.gravity).toBe(0.1);
    // With angle=0, vx should be positive (cos(0)>0)
    expect(p.vx).toBeGreaterThan(0);
  });

  test('default gravity is 0.04', () => {
    const p = createParticle(0, 0, { angle: 0, speed: 1 });
    expect(p.gravity).toBe(0.04);
  });

  test('default glow is 14', () => {
    const p = createParticle(0, 0);
    expect(p.glow).toBe(14);
  });
});

describe('updateParticle', () => {
  test('applies velocity to position', () => {
    const p = createParticle(0, 0, { angle: 0, speed: 10, gravity: 0, decay: 0.01 });
    const initVx = p.vx;
    updateParticle(p);
    expect(p.x).toBeCloseTo(initVx, 5);
  });

  test('applies damping (0.97) to velocity', () => {
    const p = createParticle(0, 0, { angle: 0, speed: 10, gravity: 0, decay: 0.01 });
    const initVx = p.vx;
    updateParticle(p);
    expect(p.vx).toBeCloseTo(initVx * 0.97, 5);
  });

  test('applies gravity to vy', () => {
    const p = createParticle(0, 0, { angle: Math.PI / 2, speed: 0, gravity: 0.5, decay: 0.01 });
    const initVy = p.vy;
    updateParticle(p);
    // After damping: vy *= 0.97, then += gravity
    expect(p.vy).toBeCloseTo(initVy * 0.97 + 0.5, 3);
  });

  test('reduces life by decay', () => {
    const p = createParticle(0, 0, { decay: 0.1 });
    updateParticle(p);
    expect(p.life).toBeCloseTo(0.9, 5);
  });

  test('returns true while alive', () => {
    const p = createParticle(0, 0, { decay: 0.01 });
    expect(updateParticle(p)).toBe(true);
  });

  test('returns false when life reaches 0', () => {
    const p = createParticle(0, 0, { decay: 1.0 });
    expect(updateParticle(p)).toBe(false);
  });
});

describe('updateParticles (batch)', () => {
  test('removes dead particles from array', () => {
    const particles = [
      createParticle(0, 0, { decay: 0.01 }),
      createParticle(0, 0, { decay: 1.5 }),  // will die immediately
    ];
    updateParticles(particles);
    expect(particles).toHaveLength(1);
  });

  test('keeps all particles when all alive', () => {
    const particles = [
      createParticle(0, 0, { decay: 0.001 }),
      createParticle(0, 0, { decay: 0.001 }),
    ];
    updateParticles(particles);
    expect(particles).toHaveLength(2);
  });

  test('returns the same array reference', () => {
    const particles = [createParticle(0, 0)];
    const result = updateParticles(particles);
    expect(result).toBe(particles);
  });
});

// ---------- TRAIL SYSTEM ----------
describe('pushTrail', () => {
  test('creates a new trail entry in the map', () => {
    const trails = new Map();
    pushTrail(trails, '0:0', 100, 200);
    expect(trails.has('0:0')).toBe(true);
    expect(trails.get('0:0')).toHaveLength(1);
    expect(trails.get('0:0')[0]).toEqual({ x: 100, y: 200, age: 0 });
  });

  test('appends to existing trail', () => {
    const trails = new Map();
    pushTrail(trails, '0:0', 100, 200);
    pushTrail(trails, '0:0', 110, 210);
    expect(trails.get('0:0')).toHaveLength(2);
  });

  test('trims trail to maxLen', () => {
    const trails = new Map();
    for (let i = 0; i < 30; i++) {
      pushTrail(trails, 'k', i, i, 10);
    }
    expect(trails.get('k')).toHaveLength(10);
    // oldest points were shifted out; last point should be the most recent
    expect(trails.get('k')[9].x).toBe(29);
  });

  test('default maxLen is 22', () => {
    const trails = new Map();
    for (let i = 0; i < 50; i++) {
      pushTrail(trails, 'k', i, i);
    }
    expect(trails.get('k')).toHaveLength(22);
  });
});

describe('ageTrails', () => {
  test('increments age of all trail points', () => {
    const trails = new Map();
    pushTrail(trails, 'a', 1, 1);
    pushTrail(trails, 'a', 2, 2);
    ageTrails(trails);
    expect(trails.get('a')[0].age).toBe(1);
    expect(trails.get('a')[1].age).toBe(1);
  });

  test('removes points older than maxAge', () => {
    const trails = new Map();
    pushTrail(trails, 'a', 1, 1);
    // Manually age the point
    trails.get('a')[0].age = 27;
    ageTrails(trails, 28);
    // After aging: age becomes 28, which is > 28? No, > not >=. 28 is not > 28.
    expect(trails.get('a')).toHaveLength(1);
    // Now age once more → 29 > 28, should be removed
    ageTrails(trails, 28);
    expect(trails.has('a')).toBe(false);
  });

  test('deletes key when trail becomes empty', () => {
    const trails = new Map();
    pushTrail(trails, 'x', 0, 0);
    trails.get('x')[0].age = 100;
    ageTrails(trails, 28);
    expect(trails.has('x')).toBe(false);
  });

  test('handles multiple trails independently', () => {
    const trails = new Map();
    pushTrail(trails, 'a', 1, 1);
    pushTrail(trails, 'b', 2, 2);
    trails.get('a')[0].age = 100; // old
    ageTrails(trails);
    expect(trails.has('a')).toBe(false);
    expect(trails.has('b')).toBe(true);
  });
});

// ---------- SHOCKWAVE SYSTEM ----------
describe('createShockwave', () => {
  test('creates shockwave at given position', () => {
    const s = createShockwave(100, 200, 1920, 1080);
    expect(s.x).toBe(100);
    expect(s.y).toBe(200);
  });

  test('starts with r=8 and life=1', () => {
    const s = createShockwave(0, 0, 800, 600);
    expect(s.r).toBe(8);
    expect(s.life).toBe(1);
  });

  test('maxR is 45% of the smaller dimension', () => {
    const s = createShockwave(0, 0, 1000, 500);
    expect(s.maxR).toBe(500 * 0.45);
  });
});

describe('updateShockwaves', () => {
  test('expands radius by 7 per update', () => {
    const shockwaves = [createShockwave(0, 0, 10000, 10000)];
    updateShockwaves(shockwaves);
    expect(shockwaves[0].r).toBe(15); // 8 + 7
  });

  test('reduces life by 0.018 per update', () => {
    const shockwaves = [createShockwave(0, 0, 10000, 10000)];
    updateShockwaves(shockwaves);
    expect(shockwaves[0].life).toBeCloseTo(0.982, 5);
  });

  test('removes shockwave when life reaches 0', () => {
    const shockwaves = [createShockwave(0, 0, 10000, 10000)];
    // Drain life
    for (let i = 0; i < 100; i++) updateShockwaves(shockwaves);
    expect(shockwaves).toHaveLength(0);
  });

  test('removes shockwave when radius exceeds maxR', () => {
    const shockwaves = [createShockwave(0, 0, 100, 100)]; // maxR = 45
    // 8 + 7*6 = 50 > 45
    for (let i = 0; i < 10; i++) updateShockwaves(shockwaves);
    expect(shockwaves).toHaveLength(0);
  });

  test('handles multiple shockwaves', () => {
    const shockwaves = [
      createShockwave(0, 0, 10000, 10000),
      createShockwave(100, 100, 10000, 10000),
    ];
    updateShockwaves(shockwaves);
    expect(shockwaves).toHaveLength(2);
  });
});
