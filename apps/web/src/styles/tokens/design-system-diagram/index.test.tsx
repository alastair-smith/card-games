import { render, screen } from '@testing-library/react';
import { describe, expect, it } from 'vitest';
import { DesignSystemDiagram } from '.';

describe('DesignSystemDiagram', () => {
  it('shows the layers from feature components down to primitive tokens', () => {
    render(<DesignSystemDiagram />);

    expect(
      screen.getAllByRole('listitem').map((layer) => layer.textContent),
    ).toEqual(
      [
        'Feature components',
        'Base components and layouts',
        'Semantic tokens',
        'Primitive tokens',
      ].map((name) => expect.stringMatching(new RegExp(`^${name}`))),
    );
  });

  it('links each token page from the semantic tokens', () => {
    render(<DesignSystemDiagram />);

    expect(screen.getAllByRole('link', { name: 'Spacing' })).toHaveLength(1);
    expect(screen.getByRole('link', { name: 'Spacing' })).toHaveAttribute(
      'href',
      '/?path=/docs/tokens-spacing--docs',
    );
  });
});
