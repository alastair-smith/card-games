import { readdirSync, readFileSync } from 'node:fs';
import path from 'node:path';
import { describe, expect, it } from 'vitest';
import { SCALE_FILES } from './read-scale';
import { parseTokenFile, readTokenGroups, TOKEN_FILES } from './read-tokens';

// Vitest replaces CSS imports with empty strings, so read the files from disk
const tokensFolder = path.join(
  import.meta.dirname,
  '../../../src/styles/tokens',
);
const tokenFiles = Object.fromEntries(
  readdirSync(tokensFolder)
    // The other files have their own readers
    .filter(
      (fileName) =>
        fileName.endsWith('.css') &&
        fileName !== 'typography.css' &&
        !SCALE_FILES.some((scaleFile) => fileName === `${scaleFile.name}.css`),
    )
    .map((fileName) => [
      `../${fileName}`,
      readFileSync(path.join(tokensFolder, fileName), 'utf8'),
    ]),
);

const [paletteFile, backgroundFile] = TOKEN_FILES;

describe('reading the tokens', () => {
  it('reads each token with its usage comment and the token it inherits', () => {
    const { tokens } = parseTokenFile(
      `@theme {
        /** The felt behind the game table. */
        --background-color-main: var(--color-dark-green);
        --background-color-panel: hsl(from var(--color-dark-green) h s 20%);
      }`,
      backgroundFile,
    );

    expect(tokens).toEqual([
      {
        name: '--background-color-main',
        className: 'bg-main',
        value: 'var(--color-dark-green)',
        usage: 'The felt behind the game table.',
        inheritsFrom: '--color-dark-green',
        textColour: undefined,
        mutedTextColour: undefined,
        dangerTextColour: undefined,
        borderColour: undefined,
        mutedBorderColour: undefined,
        dangerBorderColour: undefined,
      },
      {
        name: '--background-color-panel',
        className: 'bg-panel',
        value: 'hsl(from var(--color-dark-green) h s 20%)',
        usage: undefined,
        inheritsFrom: undefined,
        textColour: undefined,
        mutedTextColour: undefined,
        dangerTextColour: undefined,
        borderColour: undefined,
        mutedBorderColour: undefined,
        dangerBorderColour: undefined,
      },
    ]);
  });

  it('reads the text and border colours each background sets', () => {
    const { tokens } = parseTokenFile(
      `@theme { --background-color-main: var(--color-dark-green); }
      @utility bg-main {
        --foreground-normal: var(--foreground-light);
        --foreground-muted: var(--foreground-light-muted);
        --foreground-danger: var(--foreground-light-danger);
        --border-normal: var(--border-light);
        --border-muted: var(--border-light-muted);
        --border-danger: var(--border-light-danger);
      }`,
      backgroundFile,
    );

    expect(
      tokens.map((token) => [
        token.textColour,
        token.mutedTextColour,
        token.dangerTextColour,
        token.borderColour,
        token.mutedBorderColour,
        token.dangerBorderColour,
      ]),
    ).toEqual([
      [
        '--foreground-light',
        '--foreground-light-muted',
        '--foreground-light-danger',
        '--border-light',
        '--border-light-muted',
        '--border-light-danger',
      ],
    ]);
  });

  it('reads the text and border colours a background takes from a utility it applies', () => {
    const { tokens } = parseTokenFile(
      `@theme { --background-color-main: var(--color-dark-green); }
      @utility on-dark {
        --foreground-normal: var(--foreground-light);
        --border-danger: var(--border-light-danger);
      }
      @utility bg-main {
        @apply on-dark;
      }`,
      backgroundFile,
    );

    expect(
      tokens.map((token) => [token.textColour, token.dangerBorderColour]),
    ).toEqual([['--foreground-light', '--border-light-danger']]);
  });

  it('gives palette colours no class', () => {
    const { tokens } = parseTokenFile(
      '@theme { --color-slate: hsl(210 33% 18%); }',
      paletteFile,
    );

    expect(tokens.map((token) => token.className)).toEqual([undefined]);
  });

  it('reads the comment at the top of the file as its description', () => {
    const { description } = parseTokenFile(
      `/**
        * Background colours.
        * Each one inherits a palette colour.
        */
      @theme { --background-color-main: var(--color-dark-green); }`,
      backgroundFile,
    );

    expect(description).toBe(
      'Background colours. Each one inherits a palette colour.',
    );
  });

  it('lists the token files in order', () => {
    const groups = readTokenGroups({
      './suit.css': '@theme { --text-color-spades: red; }',
      './ring.css': '@theme { --ring-color-focus: red; }',
      './border.css': '@theme { --border-light: red; }',
      './text.css': '@theme { --foreground-light: red; }',
      './background.css': '@theme { --background-color-main: red; }',
      './palette.css': '@theme { --color-red: red; }',
    });

    expect(groups.map((group) => [group.name, group.kind])).toEqual([
      ['palette', 'palette'],
      ['background', 'semantic'],
      ['text', 'semantic'],
      ['border', 'semantic'],
      ['ring', 'semantic'],
      ['suit', 'semantic'],
    ]);
  });

  describe('the token files', () => {
    const groups = readTokenGroups(tokenFiles);
    const paletteNames = new Set(
      groups
        .filter((group) => group.kind === 'palette')
        .flatMap((group) => group.tokens.map((token) => token.name)),
    );
    const semanticTokens = groups
      .filter((group) => group.kind === 'semantic')
      .flatMap((group) => group.tokens);

    it('are all listed, so each one shows in the docs', () => {
      expect(
        Object.keys(tokenFiles)
          .map((filePath) => path.basename(filePath, '.css'))
          .sort(),
      ).toEqual(TOKEN_FILES.map((tokenFile) => tokenFile.name).sort());
    });

    it('each start with a description', () => {
      const groupsWithoutDescription = groups
        .filter((group) => !group.description)
        .map((group) => group.name);

      expect(groupsWithoutDescription).toEqual([]);
    });

    it('only hold variables in their own namespace', () => {
      const tokensOutsideNamespace = TOKEN_FILES.flatMap((tokenFile) =>
        (groups.find((group) => group.name === tokenFile.name)?.tokens ?? [])
          .filter((token) => !token.name.startsWith(tokenFile.namespace))
          .map((token) => token.name),
      );

      expect(tokensOutsideNamespace).toEqual([]);
    });

    it('have a usage comment on every semantic colour', () => {
      const tokensWithoutUsage = semanticTokens
        .filter((token) => !token.usage)
        .map((token) => token.name);

      expect(tokensWithoutUsage).toEqual([]);
    });

    it('give the text and border colours no classes of their own', () => {
      const coloursWithClasses = groups
        .filter((group) => group.name === 'text' || group.name === 'border')
        .flatMap((group) => group.tokens)
        .filter((token) => token.className)
        .map((token) => token.name);

      expect(coloursWithClasses).toEqual([]);
    });

    it('have every background set a border colour and its muted and danger versions', () => {
      const borderColourNames = new Set(
        groups
          .find((group) => group.name === 'border')
          ?.tokens.map((token) => token.name),
      );
      const backgroundsWithoutBorderColours = (
        groups.find((group) => group.name === 'background')?.tokens ?? []
      )
        .filter(
          (token) =>
            !token.borderColour ||
            !borderColourNames.has(token.borderColour) ||
            token.mutedBorderColour !== `${token.borderColour}-muted` ||
            !borderColourNames.has(token.mutedBorderColour) ||
            token.dangerBorderColour !== `${token.borderColour}-danger` ||
            !borderColourNames.has(token.dangerBorderColour),
        )
        .map((token) => token.name);

      expect(backgroundsWithoutBorderColours).toEqual([]);
    });

    it('have every background set a text colour and its muted and danger versions', () => {
      const textColourNames = new Set(
        groups
          .find((group) => group.name === 'text')
          ?.tokens.map((token) => token.name),
      );
      const backgroundsWithoutTextColours = (
        groups.find((group) => group.name === 'background')?.tokens ?? []
      )
        .filter(
          (token) =>
            !token.textColour ||
            !textColourNames.has(token.textColour) ||
            token.mutedTextColour !== `${token.textColour}-muted` ||
            !textColourNames.has(token.mutedTextColour) ||
            token.dangerTextColour !== `${token.textColour}-danger` ||
            !textColourNames.has(token.dangerTextColour),
        )
        .map((token) => token.name);

      expect(backgroundsWithoutTextColours).toEqual([]);
    });

    it('have every semantic colour inherit a palette colour', () => {
      const tokensNotFromPalette = semanticTokens
        .filter(
          (token) =>
            !token.inheritsFrom || !paletteNames.has(token.inheritsFrom),
        )
        .map((token) => token.name);

      expect(tokensNotFromPalette).toEqual([]);
    });
  });
});
