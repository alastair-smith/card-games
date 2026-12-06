import { useState } from 'react';
import type { StandardPlayingCard } from '~/types/cards';
import {
  type CardSwap,
  GameStage,
  type HandPlay,
  type TableCardSlot,
} from '~/types/games/shithead';
import type { PlayerColor } from '~/utils/player-color';
import { getPlaySource } from '~/utils/shithead/play-source';
import { HandBox, HandLayout } from './hand-layout';
import { PlayFromHand } from './play-from-hand';
import { PlayFromTable } from './play-from-table';
import { SwapCards } from './swap-cards';

type HandProps = {
  className?: string | undefined;
  color: PlayerColor;
  gameStage: GameStage.SWAPPING | GameStage.IN_PROGRESS;
  cards: StandardPlayingCard[];
  tableCards: TableCardSlot[];
  isSwapConfirmed: boolean;
  isPlayersTurn: boolean;
  /** Settles once the server has the swap, or rejects if it refuses it */
  onSwapCards: (swap: CardSwap) => Promise<unknown>;
  onConfirmSwap: () => void;
  onPlayCards: (play: HandPlay) => void;
};

/**
 * The player's own cards and the buttons for their next move: swapping before
 * the first turn, then their hand, then their cards on the table once their
 * hand is empty.
 */
export function Hand({
  className,
  color,
  gameStage,
  cards,
  tableCards,
  isSwapConfirmed,
  isPlayersTurn,
  onSwapCards,
  onConfirmSwap,
  onPlayCards,
}: HandProps) {
  const [isHandHidden, setIsHandHidden] = useState(false);
  const handleVisibilityToggle = () => setIsHandHidden((isHidden) => !isHidden);

  if (gameStage === GameStage.SWAPPING) {
    return (
      <SwapCards
        className={className}
        color={color}
        cards={cards}
        tableCards={tableCards}
        isSwapConfirmed={isSwapConfirmed}
        isHandHidden={isHandHidden}
        onSwapCards={onSwapCards}
        onConfirmSwap={onConfirmSwap}
        onVisibilityToggle={handleVisibilityToggle}
      />
    );
  }

  const playSource = getPlaySource({ cardCount: cards.length, tableCards });

  if (playSource === 'hand') {
    return (
      <PlayFromHand
        className={className}
        color={color}
        cards={cards}
        isPlayersTurn={isPlayersTurn}
        isHandHidden={isHandHidden}
        onPlayCards={(playedCards) =>
          onPlayCards({ source: 'hand', cards: playedCards })
        }
        onVisibilityToggle={handleVisibilityToggle}
      />
    );
  }

  if (playSource === 'faceUp' || playSource === 'faceDown') {
    return (
      <PlayFromTable
        className={className}
        color={color}
        tableCards={tableCards}
        playSource={playSource}
        isPlayersTurn={isPlayersTurn}
        onPlayFaceUpCards={(playedCards) =>
          onPlayCards({ source: 'faceUp', cards: playedCards })
        }
        onPlayFaceDownCard={(slotIndex) =>
          onPlayCards({ source: 'faceDown', slotIndex })
        }
      />
    );
  }

  return (
    <HandLayout className={className} color={color}>
      <HandBox className='flex-1' title='Your cards' isUserActing={false}>
        <p className='m-auto text-center'>You've played all your cards</p>
      </HandBox>
    </HandLayout>
  );
}
