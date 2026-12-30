import { describe, expect, it } from 'vitest';
import { computedColorToHsl } from './computed-color-to-hsl';

describe('converting a computed colour to hsl', () => {
  it('converts an rgb colour', () => {
    expect(computedColorToHsl('rgb(1, 50, 31)')).toBe('hsl(157 96% 10%)');
  });

  it('converts an srgb colour, as browsers give for relative colours', () => {
    expect(computedColorToHsl('color(srgb 0.268 0.4 0.532)')).toBe(
      'hsl(210 33% 40%)',
    );
  });

  it('keeps the transparency of a translucent colour', () => {
    expect(computedColorToHsl('rgba(77, 153, 230, 0.3)')).toBe(
      'hsl(210 75% 60% / 30%)',
    );
  });

  it('gives no hue or saturation for a grey', () => {
    expect(computedColorToHsl('rgb(128, 128, 128)')).toBe('hsl(0 0% 50%)');
  });

  it('gives nothing for a colour it cannot read', () => {
    expect(computedColorToHsl('transparent')).toBeUndefined();
  });
});
