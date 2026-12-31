import { readdirSync, readFileSync } from 'node:fs';
import path from 'node:path';
import { describe, expect, it } from 'vitest';
import { readScale, SCALE_FILES } from '../../.storybook/tokens/lib/read-scale';
import { parseTypography } from '../../.storybook/tokens/lib/read-typography';
import { cn } from './cn';

// Vitest replaces CSS imports with empty strings, so read the files from disk
const tokensFolder = path.join(import.meta.dirname, '..', 'styles', 'tokens');
const tokenSources: Record<string, string> = Object.fromEntries(
  readdirSync(tokensFolder)
    .filter((fileName) => fileName.endsWith('.css'))
    .map((fileName) => [
      `../${fileName}`,
      readFileSync(path.join(tokensFolder, fileName), 'utf8'),
    ]),
);

// drop-shadow- comes before shadow- so it's matched first
const TAILWIND_CLASS_BY_PREFIX = [
  ['gap-', 'gap-2'],
  ['p-', 'p-4'],
  ['m-', 'm-4'],
  ['size-', 'size-4'],
  ['rounded-', 'rounded-md'],
  ['drop-shadow-', 'drop-shadow'],
  ['shadow-', 'shadow-lg'],
  ['border-', 'border-2'],
  ['z-', 'z-50'],
  ['duration-', 'duration-300'],
  ['animate-', 'animate-spin'],
  ['text-', 'text-sm'],
  ['font-', 'font-sans'],
] as const;

const typography = parseTypography(tokenSources['../typography.css'] ?? '');
const tokenClassNames = [
  ...SCALE_FILES.flatMap((scaleFile) =>
    readScale(scaleFile.name, tokenSources).tokens.flatMap(
      (token) => token.classNames,
    ),
  ),
  ...typography.fonts.map((font) => font.className),
  ...typography.textStyles.map((textStyle) => textStyle.className),
].filter((className) => !className.endsWith(':'));

describe('cn with the token classes', () => {
  it.each(tokenClassNames)(
    'lets %s replace a Tailwind class of the same kind',
    (className) => {
      const tailwindClassName = TAILWIND_CLASS_BY_PREFIX.find(([prefix]) =>
        className.startsWith(prefix),
      )?.[1];

      expect(tailwindClassName).toBeDefined();
      expect(cn(tailwindClassName, className)).toBe(className);
    },
  );
});

describe('cn', () => {
  it('keeps a text style beside a text colour', () => {
    expect(cn('text-body', 'text-muted')).toBe('text-body text-muted');
  });

  it('keeps the later of two text styles', () => {
    expect(cn('text-body', 'text-title')).toBe('text-title');
  });

  it('keeps a font beside a font weight', () => {
    expect(cn('font-display', 'font-bold')).toBe('font-display font-bold');
  });

  it('keeps the later of two fonts', () => {
    expect(cn('font-display', 'font-accent')).toBe('font-accent');
  });

  it('keeps the later of two spacings', () => {
    expect(cn('p-4', 'p-panel')).toBe('p-panel');
    expect(cn('gap-related', 'gap-2')).toBe('gap-2');
  });

  it('keeps the later of two icon sizes', () => {
    expect(cn('size-4', 'size-icon-large')).toBe('size-icon-large');
  });

  it('keeps the later of two corner radii', () => {
    expect(cn('rounded-md', 'rounded-control')).toBe('rounded-control');
  });

  it('keeps a border width beside a border colour', () => {
    expect(cn('border-thick', 'border-normal')).toBe(
      'border-thick border-normal',
    );
  });

  it('keeps the later of two border widths', () => {
    expect(cn('border-2', 'border-thin')).toBe('border-thin');
  });

  it('keeps the later of two layers', () => {
    expect(cn('z-50', 'z-overlay')).toBe('z-overlay');
  });

  it('keeps the later of two durations', () => {
    expect(cn('duration-300', 'duration-quick')).toBe('duration-quick');
  });

  it('keeps the later of two animations', () => {
    expect(cn('animate-spin', 'animate-pulse-bg')).toBe('animate-pulse-bg');
  });

  it('keeps the later of two shadows', () => {
    expect(cn('shadow-lg', 'shadow-floating')).toBe('shadow-floating');
    expect(cn('drop-shadow', 'drop-shadow-hard')).toBe('drop-shadow-hard');
  });
});
