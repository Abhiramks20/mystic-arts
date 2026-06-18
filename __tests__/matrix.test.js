const { computeMatrixParams, HAND_CONNECTIONS, FINGER_TIPS } = require('../lib/core');

describe('computeMatrixParams', () => {
  test('uses fontSize 14 for narrow viewports (< 720)', () => {
    const params = computeMatrixParams(600, 400);
    expect(params.fontSize).toBe(14);
  });

  test('uses fontSize 18 for wide viewports (>= 720)', () => {
    const params = computeMatrixParams(720, 480);
    expect(params.fontSize).toBe(18);
  });

  test('uses fontSize 18 for large viewports', () => {
    const params = computeMatrixParams(1920, 1080);
    expect(params.fontSize).toBe(18);
  });

  test('columns = ceil(W / fontSize) for narrow viewport', () => {
    const params = computeMatrixParams(600, 400);
    expect(params.columns).toBe(Math.ceil(600 / 14));
  });

  test('columns = ceil(W / fontSize) for wide viewport', () => {
    const params = computeMatrixParams(1920, 1080);
    expect(params.columns).toBe(Math.ceil(1920 / 18));
  });

  test('handles very small viewport', () => {
    const params = computeMatrixParams(100, 100);
    expect(params.fontSize).toBe(14);
    expect(params.columns).toBe(Math.ceil(100 / 14));
  });

  test('boundary: W=719 uses small font', () => {
    expect(computeMatrixParams(719, 400).fontSize).toBe(14);
  });

  test('boundary: W=720 uses large font', () => {
    expect(computeMatrixParams(720, 400).fontSize).toBe(18);
  });
});

describe('HAND_CONNECTIONS', () => {
  test('has 21 connections', () => {
    expect(HAND_CONNECTIONS).toHaveLength(21);
  });

  test('each connection is a pair of landmark indices', () => {
    for (const conn of HAND_CONNECTIONS) {
      expect(conn).toHaveLength(2);
      expect(conn[0]).toBeGreaterThanOrEqual(0);
      expect(conn[0]).toBeLessThanOrEqual(20);
      expect(conn[1]).toBeGreaterThanOrEqual(0);
      expect(conn[1]).toBeLessThanOrEqual(20);
    }
  });

  test('includes wrist-to-thumb connection [0,1]', () => {
    expect(HAND_CONNECTIONS).toContainEqual([0, 1]);
  });

  test('includes wrist-to-pinky-base connection [0,17]', () => {
    expect(HAND_CONNECTIONS).toContainEqual([0, 17]);
  });
});

describe('FINGER_TIPS', () => {
  test('contains 5 fingertip landmark indices', () => {
    expect(FINGER_TIPS).toEqual([4, 8, 12, 16, 20]);
  });
});
