const HSL_PATTERN =
  /^hsl\(\s*([\d.]+)(?:deg)?[\s,]+([\d.]+)%[\s,]+([\d.]+)%(?:\s*[/,]\s*([\d.]+%?))?\s*\)$/;
const RELATIVE_HSL_PATTERN =
  /^hsl\(\s*from\s+(hsl\([^()]*\))\s+(\S+)\s+(\S+)\s+([^\s/)]+)(?:\s*\/\s*([^\s)]+))?\s*\)$/;

type Hsl = {
  hue: string;
  saturation: string;
  lightness: string;
  alpha: string | undefined;
};

const formatHsl = ({ hue, saturation, lightness, alpha }: Hsl) =>
  alpha === undefined
    ? `hsl(${hue} ${saturation} ${lightness})`
    : `hsl(${hue} ${saturation} ${lightness} / ${alpha})`;

const parseHsl = (value: string): Hsl | undefined => {
  const match = value.match(HSL_PATTERN);
  if (!match) return undefined;

  const [, hue = '0', saturation = '0', lightness = '0', alpha] = match;
  return {
    hue,
    saturation: `${saturation}%`,
    lightness: `${lightness}%`,
    alpha,
  };
};

/**
 * Reads a colour variable's value, with var() already replaced by the
 * browser, as hsl(). Works out relative colours such as
 * hsl(from hsl(210 33% 18%) h s 40%) by swapping in the base colour's channels
 */
export const readHsl = (value: string): string | undefined => {
  const hsl = parseHsl(value);
  if (hsl) return formatHsl(hsl);

  const relativeMatch = value.match(RELATIVE_HSL_PATTERN);
  if (!relativeMatch) return undefined;

  const [, baseValue = '', hue = '', saturation = '', lightness = '', alpha] =
    relativeMatch;
  const base = parseHsl(baseValue);
  if (!base) return undefined;

  const channels: Record<string, string> = {
    h: base.hue,
    s: base.saturation,
    l: base.lightness,
  };
  return formatHsl({
    hue: channels[hue] ?? hue,
    saturation: channels[saturation] ?? saturation,
    lightness: channels[lightness] ?? lightness,
    alpha: alpha ?? base.alpha,
  });
};

/** How colourful a colour is, from 0 for grey, white or black to 1 */
export const readHueAndChroma = (
  value: string,
): { hue: number; chroma: number } | undefined => {
  const hsl = parseHsl(readHsl(value) ?? '');
  if (!hsl) return undefined;

  const saturation = Number.parseFloat(hsl.saturation) / 100;
  const lightness = Number.parseFloat(hsl.lightness) / 100;
  return {
    hue: Number(hsl.hue),
    chroma: saturation * (1 - Math.abs(2 * lightness - 1)),
  };
};
