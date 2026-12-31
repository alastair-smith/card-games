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

/** Replaces each var() with that variable's value from the token files, so the result has no var() left */
export const resolveVariables = (
  value: string,
  valuesByName: ReadonlyMap<string, string>,
): string =>
  value.replace(/var\((--[\w-]+)\)/g, (variable, name: string) => {
    const variableValue = valuesByName.get(name);
    return variableValue === undefined
      ? variable
      : resolveVariables(variableValue, valuesByName);
  });

/**
 * Reads a colour value with no var() in it as hsl(). Works out relative
 * colours such as hsl(from hsl(210 33% 18%) h s 40%) by swapping in the base
 * colour's channels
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

export const readHue = (value: string): number | undefined => {
  const hsl = parseHsl(readHsl(value) ?? '');
  return hsl && Number(hsl.hue);
};
