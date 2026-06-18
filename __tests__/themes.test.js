const { THEMES, rainbowColor, tColor } = require('../lib/core');

describe('THEMES constant', () => {
  test('contains exactly 6 themes', () => {
    expect(Object.keys(THEMES)).toHaveLength(6);
  });

  test('all themes have required color properties', () => {
    const required = ['primary', 'secondary', 'accent', 'highlight', 'runeChars', 'matrixChars', 'label'];
    for (const [name, theme] of Object.entries(THEMES)) {
      for (const prop of required) {
        expect(theme).toHaveProperty(prop);
      }
    }
  });

  test('rainbow theme is marked animated', () => {
    expect(THEMES.rainbow.animated).toBe(true);
  });

  test('non-rainbow themes are not marked animated', () => {
    for (const name of ['sorcerer', 'cyberpunk', 'galaxy', 'lava', 'ocean']) {
      expect(THEMES[name].animated).toBeFalsy();
    }
  });

  test('color values are valid hex strings', () => {
    const hexRegex = /^#[0-9a-fA-F]{6}$/;
    for (const theme of Object.values(THEMES)) {
      expect(theme.primary).toMatch(hexRegex);
      expect(theme.secondary).toMatch(hexRegex);
      expect(theme.accent).toMatch(hexRegex);
      expect(theme.highlight).toMatch(hexRegex);
    }
  });
});

describe('rainbowColor', () => {
  test('returns an hsl() string', () => {
    const c = rainbowColor(0, 0, 60);
    expect(c).toMatch(/^hsl\(\d+, 100%, \d+%\)$/);
  });

  test('wraps hue past 360', () => {
    const c = rainbowColor(350, 30, 60);
    expect(c).toBe('hsl(20, 100%, 60%)');
  });

  test('uses provided lightness', () => {
    const c = rainbowColor(0, 0, 80);
    expect(c).toContain('80%');
  });

  test('defaults lightness to 60 when undefined', () => {
    const c = rainbowColor(0, 0);
    expect(c).toContain('60%');
  });

  test('offset shifts the hue', () => {
    const c = rainbowColor(100, 60, 60);
    expect(c).toBe('hsl(160, 100%, 60%)');
  });
});

describe('tColor', () => {
  test('returns hex color for static themes', () => {
    expect(tColor('primary', 'sorcerer', 0)).toBe('#ff7a00');
    expect(tColor('secondary', 'cyberpunk', 0)).toBe('#ff00d4');
    expect(tColor('accent', 'galaxy', 0)).toBe('#f72585');
    expect(tColor('highlight', 'lava', 0)).toBe('#ffea00');
  });

  test('returns hsl string for rainbow theme', () => {
    const c = tColor('primary', 'rainbow', 0);
    expect(c).toMatch(/^hsl\(/);
  });

  test('highlight role uses lightness 70 for rainbow theme', () => {
    const c = tColor('highlight', 'rainbow', 0);
    expect(c).toContain('70%');
  });

  test('non-highlight roles use lightness 60 for rainbow theme', () => {
    const c = tColor('primary', 'rainbow', 0);
    expect(c).toContain('60%');
  });

  test('rainbow theme respects hue offset per role', () => {
    const primary = tColor('primary', 'rainbow', 100);
    const secondary = tColor('secondary', 'rainbow', 100);
    // primary offset=0 → hue=100, secondary offset=60 → hue=160
    expect(primary).toBe('hsl(100, 100%, 60%)');
    expect(secondary).toBe('hsl(160, 100%, 60%)');
  });

  test('all 4 roles produce distinct colors for rainbow theme', () => {
    const roles = ['primary', 'secondary', 'accent', 'highlight'];
    const colors = roles.map(r => tColor(r, 'rainbow', 0));
    const unique = new Set(colors);
    expect(unique.size).toBe(4);
  });
});
