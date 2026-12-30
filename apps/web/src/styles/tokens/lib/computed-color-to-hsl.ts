const RGB_PATTERN =
  /^rgba?\(\s*([\d.]+)[\s,]+([\d.]+)[\s,]+([\d.]+)(?:\s*[,/]\s*([\d.]+))?\s*\)$/;
const SRGB_PATTERN =
  /^color\(srgb\s+([\d.e-]+)\s+([\d.e-]+)\s+([\d.e-]+)(?:\s*\/\s*([\d.]+))?\s*\)$/;

const toHsl = (red: number, green: number, blue: number) => {
  const max = Math.max(red, green, blue);
  const min = Math.min(red, green, blue);
  const lightness = (max + min) / 2;
  const chroma = max - min;

  if (chroma === 0) return { hue: 0, saturation: 0, lightness };

  const saturation = chroma / (1 - Math.abs(2 * lightness - 1));
  const hueSector =
    max === red
      ? ((green - blue) / chroma) % 6
      : max === green
        ? (blue - red) / chroma + 2
        : (red - green) / chroma + 4;

  return { hue: (hueSector * 60 + 360) % 360, saturation, lightness };
};

/** Converts a colour from getComputedStyle, which browsers give as rgb() or color(srgb …), to hsl() */
export const computedColorToHsl = (
  computedColor: string,
): string | undefined => {
  const rgbMatch = computedColor.match(RGB_PATTERN);
  const srgbMatch = computedColor.match(SRGB_PATTERN);
  const match = rgbMatch ?? srgbMatch;
  if (!match) return undefined;

  const [, red = '0', green = '0', blue = '0', alpha] = match;
  const channelScale = rgbMatch ? 255 : 1;
  const { hue, saturation, lightness } = toHsl(
    Number(red) / channelScale,
    Number(green) / channelScale,
    Number(blue) / channelScale,
  );

  const hsl = `${Math.round(hue)} ${Math.round(saturation * 100)}% ${Math.round(lightness * 100)}%`;
  return alpha === undefined || Number(alpha) === 1
    ? `hsl(${hsl})`
    : `hsl(${hsl} / ${Math.round(Number(alpha) * 100)}%)`;
};
