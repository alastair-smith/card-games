import { useEffect, useMemo, useState } from 'react';
import { toast } from '~/components/ui/toast';
import type { EmojiReactionId, PlayerName, UserId } from '~/types/entities';
import type { TableEvent } from '~/types/games/shithead';
import { describeTableEvent } from '~/utils/shithead/table-event';

/**
 * Tells everyone about each table event while they're watching, not one from
 * before they joined, and rains 🔥 for a burn.
 */
export function useTableEventReaction(
  lastEvent: TableEvent | null,
  players: { id: UserId; name: PlayerName; isUser: boolean }[],
) {
  const [firstEventNumber] = useState(lastEvent?.number ?? 0);
  const newEvent =
    lastEvent && lastEvent.number > firstEventNumber ? lastEvent : null;
  const player = players.find(({ id }) => id === newEvent?.playerId);
  const message =
    newEvent && player ? describeTableEvent(newEvent, player) : null;

  // biome-ignore lint/correctness/useExhaustiveDependencies: once per event
  useEffect(() => {
    if (message) toast.info(message);
  }, [newEvent?.number]);

  const newBurnNumber = newEvent?.type === 'burn' ? newEvent.number : null;
  return useMemo(
    () =>
      newBurnNumber === null
        ? null
        : { emoji: '🔥', id: `burn-${newBurnNumber}` as EmojiReactionId },
    [newBurnNumber],
  );
}
