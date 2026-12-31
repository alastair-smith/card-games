import { readdirSync, readFileSync } from 'node:fs';
import path from 'node:path';
import { describe, expect, it } from 'vitest';
import { parseScale, readScale, SCALE_FILES } from './read-scale';

// Vitest replaces CSS imports with empty strings, so read the files from disk
const tokensFolder = path.join(
  import.meta.dirname,
  '../../../src/styles/tokens',
);
const scaleSources = Object.fromEntries(
  readdirSync(tokensFolder)
    .filter((fileName) => fileName.endsWith('.css'))
    .map((fileName) => [
      `../${fileName}`,
      readFileSync(path.join(tokensFolder, fileName), 'utf8'),
    ]),
);

const scaleFile = {
  name: 'spacing',
  namespaces: [{ namespace: '--spacing-', classNames: ['gap-*', 'p-*'] }],
  isLength: true,
  isBuiltFromVariables: true,
};

describe('reading a scale', () => {
  it('reads each token with its classes, usage comment and the variable it is built from', () => {
    const { tokens } = parseScale(
      `@theme {
        /** Between things that belong together. */
        --spacing-related: calc(var(--spacing) * 2);
      }`,
      scaleFile,
    );

    expect(tokens).toEqual([
      {
        name: '--spacing-related',
        classNames: ['gap-related', 'p-related'],
        value: 'calc(var(--spacing) * 2)',
        usage: 'Between things that belong together.',
        inheritsFrom: '--spacing',
      },
    ]);
  });

  it('gives a token outside the namespaces no classes', () => {
    const { tokens } = parseScale('@theme { --other: 1px; }', scaleFile);

    expect(tokens.map((token) => token.classNames)).toEqual([[]]);
  });

  it('reads the comment at the top of the file as its description', () => {
    const { description } = parseScale(
      `/** Space between things. */
      @theme { --spacing-related: 0.5rem; }`,
      scaleFile,
    );

    expect(description).toBe('Space between things.');
  });

  describe.each(SCALE_FILES)('$name.css', (file) => {
    const scale = readScale(file.name, scaleSources);

    it('starts with a description', () => {
      expect(scale.description).toBeTruthy();
    });

    it('only holds variables in its namespaces', () => {
      expect(
        scale.tokens
          .filter(
            (token) =>
              !file.namespaces.some(({ namespace }) =>
                token.name.startsWith(namespace),
              ),
          )
          .map((token) => token.name),
      ).toEqual([]);
    });

    it('has a usage comment on every token', () => {
      expect(
        scale.tokens.filter((token) => !token.usage).map((token) => token.name),
      ).toEqual([]);
    });

    it.runIf(file.isBuiltFromVariables)(
      'builds every token from another variable',
      () => {
        expect(
          scale.tokens
            .filter((token) => !token.inheritsFrom)
            .map((token) => token.name),
        ).toEqual([]);
      },
    );
  });
});
