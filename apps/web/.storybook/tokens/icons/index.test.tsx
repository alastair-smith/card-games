import { fireEvent, render, screen } from '@testing-library/react';
import { describe, expect, it } from 'vitest';
import { ImportedIcons } from '.';

const importedIcons = [
  { name: 'Crown', fileCount: 1 },
  { name: 'X', fileCount: 3 },
] as const;

describe('ImportedIcons', () => {
  it('shows each imported icon with how many files import it', () => {
    render(<ImportedIcons importedIcons={[...importedIcons]} />);

    expect(
      screen.getAllByRole('listitem').map((item) => item.textContent),
    ).toEqual(['Crown1 file', 'X3 files']);
  });

  it('shows only the icons matching the search', () => {
    render(<ImportedIcons importedIcons={[...importedIcons]} />);

    fireEvent.change(screen.getByLabelText('Search icons'), {
      target: { value: 'crow' },
    });

    expect(
      screen.getAllByRole('listitem').map((item) => item.textContent),
    ).toEqual(['Crown1 file']);
  });

  it('says so when no icon matches the search', () => {
    render(<ImportedIcons importedIcons={[...importedIcons]} />);

    fireEvent.change(screen.getByLabelText('Search icons'), {
      target: { value: 'dragon' },
    });

    expect(screen.getByText('No icons match “dragon”.')).toBeInTheDocument();
  });

  it('says it is still finding the icons until they load', () => {
    render(<ImportedIcons importedIcons={undefined} />);

    expect(screen.getByText('Finding the icons…')).toBeInTheDocument();
  });
});
