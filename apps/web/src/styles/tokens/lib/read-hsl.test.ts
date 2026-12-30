import { describe, expect, it } from 'vitest';
import { readHsl, readHueAndChroma } from './read-hsl';

describe('reading a colour as hsl', () => {
  it('reads an hsl colour as written', () => {
    expect(readHsl('hsl(157 96% 10%)')).toBe('hsl(157 96% 10%)');
  });

  it('reads an hsl colour written with commas', () => {
    expect(readHsl('hsl(186, 71%, 94%)')).toBe('hsl(186 71% 94%)');
  });

  it('works out a colour made by changing the lightness of another', () => {
    expect(readHsl('hsl(from hsl(210 33% 18%) h s 40%)')).toBe(
      'hsl(210 33% 40%)',
    );
  });

  it('works out a colour made by changing the saturation and lightness of another', () => {
    expect(readHsl('hsl(from hsl(186, 71%, 94%) h 20% 30%)')).toBe(
      'hsl(186 20% 30%)',
    );
  });

  it('keeps the transparency given to a colour made from another', () => {
    expect(readHsl('hsl(from hsl(210 70% 60%) h s l / 30%)')).toBe(
      'hsl(210 70% 60% / 30%)',
    );
  });

  it('gives nothing for a colour that is not hsl', () => {
    expect(readHsl('#ff0000')).toBeUndefined();
  });
});

describe('reading a colour’s hue and chroma', () => {
  it('gives a fully saturated mid colour the most chroma', () => {
    expect(readHueAndChroma('hsl(120 100% 50%)')).toEqual({
      hue: 120,
      chroma: 1,
    });
  });

  it('gives white no chroma, whatever its saturation', () => {
    expect(readHueAndChroma('hsl(0, 100%, 100%)')).toEqual({
      hue: 0,
      chroma: 0,
    });
  });

  it('works out the chroma of a colour made from another', () => {
    expect(
      readHueAndChroma('hsl(from hsl(210 70% 60%) h s 25%)')?.chroma,
    ).toBeCloseTo(0.35);
  });

  it('gives nothing for a colour that is not hsl', () => {
    expect(readHueAndChroma('#ff0000')).toBeUndefined();
  });
});
