import { renderHook } from '@testing-library/react';
import { beforeEach, describe, expect, test, vi } from 'vitest';
import { toast } from '~/components/ui/toast';
import { Rank, Suit } from '~/types/cards';
import type { PlayerName, UserId } from '~/types/entities';
import type { TableEvent } from '~/types/games/shithead';
import { useTableEventReaction } from './use-table-event-reaction';

vi.mock('~/components/ui/toast', () => ({ toast: { info: vi.fn() } }));

const ALICE_ID = 'user-1' as UserId;
const players = [{ id: ALICE_ID, name: 'Alice' as PlayerName, isUser: false }];

const burn = (number: number): TableEvent => ({
  type: 'burn',
  number,
  playerId: ALICE_ID,
  rank: Rank.TEN,
  cardCount: 1,
});

const noEventYet: { lastEvent: TableEvent | null } = { lastEvent: null };

const renderWithEvents = () =>
  renderHook(({ lastEvent }) => useTableEventReaction(lastEvent, players), {
    initialProps: noEventYet,
  });

describe('useTableEventReaction', () => {
  beforeEach(() => vi.clearAllMocks());

  test('rains fire and says who burnt the pile when a burn happens', () => {
    const { result, rerender } = renderWithEvents();

    rerender({ lastEvent: burn(1) });

    expect(result.current).toEqual({ emoji: '🔥', id: 'burn-1' });
    expect(toast.info).toHaveBeenCalledExactlyOnceWith(
      'Alice burns the discard pile with a 10',
    );
  });

  test('says which face-down card was picked up, without fire', () => {
    const { result, rerender } = renderWithEvents();

    rerender({
      lastEvent: {
        type: 'faceDownPickUp',
        number: 1,
        playerId: ALICE_ID,
        card: { suit: Suit.CLUBS, rank: Rank.FOUR },
      },
    });

    expect(result.current).toBeNull();
    expect(toast.info).toHaveBeenCalledExactlyOnceWith(
      'Alice turned over the Four of Clubs and picked up the discard pile',
    );
  });

  test('says nothing about an event from before the player joined', () => {
    const { result } = renderHook(() =>
      useTableEventReaction(burn(3), players),
    );

    expect(result.current).toBeNull();
    expect(toast.info).not.toHaveBeenCalled();
  });
});
