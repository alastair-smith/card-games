import { LockIcon } from 'lucide-react';
import { useState } from 'react';
import { ToggleVisibilityButton } from '~/components/toggle-visibility-button';
import { Button } from '~/components/ui/button';
import type { StandardPlayingCard } from '~/types/cards';
import type {
  CardArrangement,
  CardSwap,
  TableCardSlot,
} from '~/types/games/shithead';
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
  /** Settles once the server has the cards, or rejects if it refuses them */
  onConfirmSwap: (arrangement: CardArrangement) => Promise<unknown>;
  onVisibilityToggle: () => void;
};

type PendingSwap = {
  handCard: StandardPlayingCard | null;
  faceUpCard: StandardPlayingCard | null;
};

const NO_PENDING_SWAP: PendingSwap = { handCard: null, faceUpCard: null };

// Matches the cards' duration-300
const SWAP_ANIMATION_MS = 300;

const applySwap = (
  {
    cards,
    tableCards,
  }: { cards: StandardPlayingCard[]; tableCards: TableCardSlot[] },
  { handCard, faceUpCard }: CardSwap,
) => ({
  cards: cards.map((card) => (isSameCard(card, handCard) ? faceUpCard : card)),
  tableCards: tableCards.map((slot) =>
    isSameCard(slot.faceUpCard, faceUpCard)
      ? { ...slot, faceUpCard: handCard }
      : slot,
  ),
});

/**
 * Choosing a hand card and a face-up card swaps them on the player's own
 * screen. Confirming sends where the swaps left the cards.
 */
export function SwapCards({
  className,
  color,
  cards,
  tableCards,
  isSwapConfirmed,
  isHandHidden,
  onConfirmSwap,
  onVisibilityToggle,
}: SwapCardsProps) {
  const [swappedCards, setSwappedCards] = useState({ cards, tableCards });
  const [pendingSwap, setPendingSwap] = useState(NO_PENDING_SWAP);
  const [leavingSwap, setLeavingSwap] = useState<CardSwap | null>(null);
  const [isConfirming, setIsConfirming] = useState(false);

  // A chosen card can't be seen once the hand is hidden, so it's let go
  if (isHandHidden && pendingSwap.handCard) {
    setPendingSwap({ ...pendingSwap, handCard: null });
  }

  // Once locked in, the server's cards are the ones that count
  const shown = isSwapConfirmed ? { cards, tableCards } : swappedCards;
  const isLocked = isSwapConfirmed || isConfirming;

  const swap = (cardSwap: CardSwap) => {
    setPendingSwap(NO_PENDING_SWAP);
    if (!matchMedia('(prefers-reduced-motion: no-preference)').matches) {
      setSwappedCards((previous) => applySwap(previous, cardSwap));
      return;
    }
    setLeavingSwap(cardSwap);
    setTimeout(() => {
      setSwappedCards((previous) => applySwap(previous, cardSwap));
      setLeavingSwap(null);
    }, SWAP_ANIMATION_MS);
  };

  // Cards stay buttons while leaving, so they animate rather than remount
  const choose = (choice: Partial<PendingSwap>) => {
    if (leavingSwap || isLocked) return;
    const { handCard, faceUpCard } = { ...pendingSwap, ...choice };
    if (handCard && faceUpCard) {
      swap({ handCard, faceUpCard });
      return;
    }
    setPendingSwap({ handCard, faceUpCard });
  };

  const handleHandCardClick = (card: StandardPlayingCard) =>
    choose({ handCard: isSameCard(pendingSwap.handCard, card) ? null : card });

  const handleSlotClick = (slotIndex: number) => {
    const card = shown.tableCards[slotIndex]?.faceUpCard;
    if (!card) return;
    choose({
      faceUpCard: isSameCard(pendingSwap.faceUpCard, card) ? null : card,
    });
  };

  const handleConfirmClick = () => {
    setIsConfirming(true);
    setPendingSwap(NO_PENDING_SWAP);
    // The server's reason shows as a toast, and swapping carries on
    onConfirmSwap({
      hand: swappedCards.cards,
      faceUpCards: swappedCards.tableCards.flatMap(({ faceUpCard }) =>
        faceUpCard ? [faceUpCard] : [],
      ),
    }).catch(() => setIsConfirming(false));
  };

  const faceUpSlotIndexes = shown.tableCards.flatMap((slot, slotIndex) =>
    slot.faceUpCard ? [slotIndex] : [],
  );
  const selectedSlotIndexes = shown.tableCards.flatMap((slot, slotIndex) =>
    isSameCard(slot.faceUpCard, pendingSwap.faceUpCard) ? [slotIndex] : [],
  );

  return (
    <HandLayout
      className={className}
      color={color}
      actions={
        !isSwapConfirmed && (
          <Button
            disabled={isConfirming || leavingSwap !== null}
            onClick={handleConfirmClick}
          >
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
          cards={shown.cards}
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
          slots={shown.tableCards}
          selectableSlotIndexes={faceUpSlotIndexes}
          selectedSlotIndexes={selectedSlotIndexes}
          leavingSlotIndex={
            leavingSwap
              ? shown.tableCards.findIndex((slot) =>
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
