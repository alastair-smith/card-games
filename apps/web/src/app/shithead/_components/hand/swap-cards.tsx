import { LockIcon } from 'lucide-react';
import { useState } from 'react';
import { ToggleVisibilityButton } from '~/components/toggle-visibility-button';
import { Button } from '~/components/ui/button';
import type { StandardPlayingCard } from '~/types/cards';
import type { CardSwap, TableCardSlot } from '~/types/games/shithead';
import { isSameCard } from '~/utils/cards';
import type { PlayerColor } from '~/utils/player-color';
import { TableCards } from '../table-cards';
import { HandCards } from './hand-cards';
import { HandBox, HandLayout } from './hand-layout';

type SwapCardsProps = {
  className?: string | undefined;
  color: PlayerColor;
  cards: StandardPlayingCard[];
  tableCards: TableCardSlot[];
  isSwapConfirmed: boolean;
  isHandHidden: boolean;
  /** Settles once the server has the swap, or rejects if it refuses it */
  onSwapCards: (swap: CardSwap) => Promise<unknown>;
  onConfirmSwap: () => void;
  onVisibilityToggle: () => void;
};

type PendingSwap = {
  handCard: StandardPlayingCard | null;
  faceUpCard: StandardPlayingCard | null;
};

const NO_PENDING_SWAP: PendingSwap = { handCard: null, faceUpCard: null };

// Matches the cards' duration-200
const SWAP_ANIMATION_MS = 200;

/** Choosing a hand card and a face-up card swaps them, until confirmed. */
export function SwapCards({
  className,
  color,
  cards,
  tableCards,
  isSwapConfirmed,
  isHandHidden,
  onSwapCards,
  onConfirmSwap,
  onVisibilityToggle,
}: SwapCardsProps) {
  const [pendingSwap, setPendingSwap] = useState(NO_PENDING_SWAP);
  const [leavingSwap, setLeavingSwap] = useState<CardSwap | null>(null);

  // The swapped cards stay faded out until the server's new hand replaces them
  if (
    leavingSwap &&
    !cards.some((card) => isSameCard(card, leavingSwap.handCard))
  ) {
    setLeavingSwap(null);
  }

  const swap = async (cardSwap: CardSwap) => {
    setPendingSwap(NO_PENDING_SWAP);
    if (matchMedia('(prefers-reduced-motion: no-preference)').matches) {
      setLeavingSwap(cardSwap);
      await new Promise((resolve) => setTimeout(resolve, SWAP_ANIMATION_MS));
    }
    // The server's reason shows as a toast, and the cards come back
    await onSwapCards(cardSwap).catch(() => setLeavingSwap(null));
  };

  // Cards stay buttons while leaving, so they animate rather than remount
  const choose = (choice: Partial<PendingSwap>) => {
    if (leavingSwap) return;
    const { handCard, faceUpCard } = { ...pendingSwap, ...choice };
    if (handCard && faceUpCard) {
      void swap({ handCard, faceUpCard });
      return;
    }
    setPendingSwap({ handCard, faceUpCard });
  };

  const handleHandCardClick = (card: StandardPlayingCard) =>
    choose({ handCard: isSameCard(pendingSwap.handCard, card) ? null : card });

  const handleSlotClick = (slotIndex: number) => {
    const card = tableCards[slotIndex]?.faceUpCard;
    if (!card) return;
    choose({
      faceUpCard: isSameCard(pendingSwap.faceUpCard, card) ? null : card,
    });
  };

  const faceUpSlotIndexes = tableCards.flatMap((slot, slotIndex) =>
    slot.faceUpCard ? [slotIndex] : [],
  );
  const selectedSlotIndexes = tableCards.flatMap((slot, slotIndex) =>
    isSameCard(slot.faceUpCard, pendingSwap.faceUpCard) ? [slotIndex] : [],
  );

  return (
    <HandLayout
      className={className}
      color={color}
      actions={
        !isSwapConfirmed && (
          <Button onClick={onConfirmSwap}>
            <LockIcon />
            Confirm Cards
          </Button>
        )
      }
    >
      <HandBox
        className='shrink-0'
        title='Your hand'
        isUserActing={!isSwapConfirmed}
        isScrollable={false}
        headerAction={
          <ToggleVisibilityButton
            className='hidden lg:flex'
            isHandHidden={isHandHidden}
            onClick={onVisibilityToggle}
          />
        }
      >
        <HandCards
          cards={cards}
          selectedCards={pendingSwap.handCard ? [pendingSwap.handCard] : []}
          leavingCard={leavingSwap?.handCard}
          // Keeps a swapped card where the card it replaced was
          isSorted={isSwapConfirmed}
          isHidden={isHandHidden}
          onCardClick={isSwapConfirmed ? undefined : handleHandCardClick}
        />
      </HandBox>
      <HandBox
        className='flex-1'
        title='Your table cards'
        isUserActing={!isSwapConfirmed}
        isScrollable={false}
      >
        <TableCards
          className='self-center text-base min-[360px]:text-lg sm:text-lg md:text-2xl'
          slots={tableCards}
          selectableSlotIndexes={faceUpSlotIndexes}
          selectedSlotIndexes={selectedSlotIndexes}
          leavingSlotIndex={
            leavingSwap
              ? tableCards.findIndex((slot) =>
                  isSameCard(slot.faceUpCard, leavingSwap.faceUpCard),
                )
              : null
          }
          onSlotClick={isSwapConfirmed ? undefined : handleSlotClick}
        />
      </HandBox>
    </HandLayout>
  );
}
