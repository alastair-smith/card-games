import { readFileSync } from 'node:fs';
import path from 'node:path';
import { describe, expect, it } from 'vitest';
import { parseTypography } from './read-typography';

describe('reading typography', () => {
  it('reads each font with its usage comment', () => {
    const { fonts } = parseTypography(`@theme {
      /** Big titles. */
      --font-display: var(--font-sans);
    }`);

    expect(fonts).toEqual([
      {
        name: '--font-display',
        className: 'font-display',
        usage: 'Big titles.',
      },
    ]);
  });

  it('reads each text style with its line height and weight', () => {
    const { textStyles } = parseTypography(`@theme {
      /** Running text. */
      --text-body: 1rem;
      --text-body--line-height: 1.5;

      /** The title of a page. */
      --text-title: 1.5rem;
      --text-title--line-height: calc(2 / 1.5);
      --text-title--font-weight: 600;
    }`);

    expect(textStyles).toEqual([
      {
        name: '--text-body',
        className: 'text-body',
        usage: 'Running text.',
        fontSize: '1rem',
        lineHeight: '1.5',
        fontWeight: undefined,
      },
      {
        name: '--text-title',
        className: 'text-title',
        usage: 'The title of a page.',
        fontSize: '1.5rem',
        lineHeight: 'calc(2 / 1.5)',
        fontWeight: '600',
      },
    ]);
  });

  it('reads the comment at the top of the file as its description', () => {
    const { description } = parseTypography(`/**
      * Fonts and text styles.
      */
    @theme { --text-body: 1rem; }`);

    expect(description).toBe('Fonts and text styles.');
  });

  describe('the typography file', () => {
    const typography = parseTypography(
      readFileSync(
        path.join(
          import.meta.dirname,
          '../../../src/styles/tokens/typography.css',
        ),
        'utf8',
      ),
    );

    it('starts with a description', () => {
      expect(typography.description).toBeTruthy();
    });

    it('has a usage comment on every font and text style', () => {
      const tokensWithoutUsage = [...typography.fonts, ...typography.textStyles]
        .filter((token) => !token.usage)
        .map((token) => token.name);

      expect(tokensWithoutUsage).toEqual([]);
    });

    it('gives every text style a line height', () => {
      const textStylesWithoutLineHeight = typography.textStyles
        .filter((textStyle) => !textStyle.lineHeight)
        .map((textStyle) => textStyle.name);

      expect(textStylesWithoutLineHeight).toEqual([]);
    });
  });
});
