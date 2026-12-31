import { describe, expect, it } from 'vitest';
import { readHsl, readHue, resolveVariables } from './read-hsl';

describe('resolving the variables in a colour', () => {
  const valuesByName = new Map([
    ['--color-slate', 'hsl(210 33% 18%)'],
    ['--color-light-slate', 'hsl(from var(--color-slate) h s 40%)'],
    ['--border-dark', 'var(--color-light-slate)'],
  ]);

  it('swaps in the value of a variable it inherits, through every step', () => {
    expect(resolveVariables('var(--border-dark)', valuesByName)).toBe(
      'hsl(from hsl(210 33% 18%) h s 40%)',
    );
  });

  it('leaves a variable that is not in the token files as it is', () => {
    expect(resolveVariables('var(--unknown)', valuesByName)).toBe(
      'var(--unknown)',
    );
  });
});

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

describe('reading a colour’s hue', () => {
  it('reads the hue of an hsl colour', () => {
    expect(readHue('hsl(120 100% 50%)')).toBe(120);
  });

  it('reads the hue of a colour made from another', () => {
    expect(readHue('hsl(from hsl(210 70% 60%) h s 25%)')).toBe(210);
  });

  it('gives nothing for a colour that is not hsl', () => {
    expect(readHue('#ff0000')).toBeUndefined();
  });
});
