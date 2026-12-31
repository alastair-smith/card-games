import { fireEvent, render, screen, within } from '@testing-library/react';
import { describe, expect, it } from 'vitest';
import { parseTypography } from '~/styles/tokens/lib/read-typography';
import { reactionEmojiSchema } from '~/types/game';
import { FONT_SIZES, TypographyTokens } from '.';

const typography = parseTypography(`/** Fonts and text styles. */
@theme {
  /** Text people read. */
  --font-body: var(--font-sans);
  /** Big titles. */
  --font-display: var(--font-sans);
  /** Running text. */
  --text-body: 1rem;
  --text-body--line-height: 1.5;
}`);

const fontCount = 2;
const sampleCount = fontCount + fontCount * (1 + FONT_SIZES.length);

describe('TypographyTokens', () => {
  it('shows each font, text style and size by its class', () => {
    render(<TypographyTokens typography={typography} />);

    expect(screen.getAllByRole('term').map((term) => term.textContent)).toEqual(
      ['font-body', 'font-display', 'text-body', 'text-2xl', ...FONT_SIZES].map(
        (className) => expect.stringContaining(className),
      ),
    );
  });

  it('shows each text style in every font', () => {
    render(<TypographyTokens typography={typography} />);

    const textStyles = screen.getByRole('region', { name: 'Text styles' });

    expect(
      within(textStyles)
        .getAllByText(/^font-/)
        .map((fontLabel) => fontLabel.textContent),
    ).toEqual(['font-body', 'font-display']);
    expect(
      within(textStyles).getAllByText('Sphinx of black quartz, judge my vow!'),
    ).toHaveLength(fontCount);
  });

  it('shows the reaction emoji in each font', () => {
    render(<TypographyTokens typography={typography} />);

    const emojis = screen.getByRole('region', { name: 'Emojis' });

    expect(
      within(emojis).getAllByText(reactionEmojiSchema.options.join(' ')),
    ).toHaveLength(fontCount);
  });

  it('shows the usage of each font and text style', () => {
    render(<TypographyTokens typography={typography} />);

    expect(screen.getByText('Big titles.')).toBeInTheDocument();
    expect(screen.getByText('Running text.')).toBeInTheDocument();
  });

  it('shows the sample text typed in at every size', () => {
    render(<TypographyTokens typography={typography} />);

    fireEvent.change(screen.getByLabelText('Sample text'), {
      target: { value: 'Yaniv!' },
    });

    expect(screen.getAllByText('Yaniv!')).toHaveLength(sampleCount);
  });

  it('goes back to the default sample text when the box is emptied', () => {
    render(<TypographyTokens typography={typography} />);

    fireEvent.change(screen.getByLabelText('Sample text'), {
      target: { value: '' },
    });

    expect(
      screen.getAllByText('Sphinx of black quartz, judge my vow!'),
    ).toHaveLength(sampleCount);
  });
});
