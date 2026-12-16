import { fireEvent, render, screen, waitFor } from '@testing-library/react';
import { beforeEach, describe, expect, test, vi } from 'vitest';
import { toast } from '~/components/ui/toast';
import { type GameCode, GameType } from '~/types/game';
import { Home } from '.';

const push = vi.fn();
const createGame = vi.fn();

vi.mock('next/navigation', () => ({ useRouter: () => ({ push }) }));

vi.mock('~/components/ui/toast', () => ({ toast: { error: vi.fn() } }));

vi.mock('@tanstack/react-query', () => ({
  useMutation: () => ({ mutateAsync: createGame }),
}));

vi.mock('~/trpc/react', async () => {
  const { createTRPCStub } = await import('~/test-utils/trpc');
  return { useTRPC: () => createTRPCStub() };
});

vi.mock('./home.view', () => ({
  HomeView: (props: {
    creatingGameTypes: GameType[];
    onJoinGame: (code: GameCode) => void;
    onCreateGame: (gameType: GameType) => void;
  }) => (
    <div>
      <p>Creating: {props.creatingGameTypes.join(', ') || 'none'}</p>
      <button
        type='button'
        onClick={() => props.onCreateGame(GameType.SHITHEAD)}
      >
        Create Shithead
      </button>
      <button
        type='button'
        onClick={() => props.onJoinGame('ABCDEF' as GameCode)}
      >
        Join
      </button>
    </div>
  ),
}));

beforeEach(() => {
  vi.clearAllMocks();
});

describe('Home', () => {
  test('opens the lobby for the code entered', () => {
    render(<Home />);

    fireEvent.click(screen.getByRole('button', { name: 'Join' }));

    expect(push).toHaveBeenCalledWith('/lobby/ABCDEF');
  });

  test('opens the new game once it has been created', async () => {
    createGame.mockResolvedValue({ code: 'ABCDEF' });
    render(<Home />);

    fireEvent.click(screen.getByRole('button', { name: 'Create Shithead' }));

    expect(createGame).toHaveBeenCalledWith({ gameType: GameType.SHITHEAD });
    await waitFor(() => expect(push).toHaveBeenCalledWith('/shithead/ABCDEF'));
    expect(screen.getByText('Creating: SHITHEAD')).toBeInTheDocument();
  });

  test('shows the error and lets the player try again when creating a game fails', async () => {
    createGame.mockRejectedValue(new Error('Too many games'));
    render(<Home />);

    fireEvent.click(screen.getByRole('button', { name: 'Create Shithead' }));

    expect(await screen.findByText('Creating: none')).toBeInTheDocument();
    await waitFor(() =>
      expect(toast.error).toHaveBeenCalledWith('Too many games'),
    );
    expect(push).not.toHaveBeenCalled();
  });
});
