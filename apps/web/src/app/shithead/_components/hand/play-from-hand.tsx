import { CircleCheckIcon } from 'lucide-react';
import { ToggleVisibilityButton } from '~/components/toggle-visibility-button';
import { Button } from '~/components/ui/button';
import { useCardSelection } from '~/hooks/use-card-selection';
import type { StandardPlayingCard } from '~/types/cards';
import type { PlayerColor } from '~/utils/player-color';
import { HandCards } from './hand-cards';
import { HandBox, HandLayout } from './hand-layout';

type PlayFromHandProps = {
  className?: string | undefined;
  color: PlayerColor;
  cards: StandardPlayingCard[];
  isPlayersTurn: boolean;
  isHandHidden: boolean;
  onPlayCards: (cards: StandardPlayingCard[]) => void;
  onVisibilityToggle: () => void;
};

/** Plays one or more cards of a rank. */
export function PlayFromHand({
  className,
  color,
  cards,
  isPlayersTurn,
  isHandHidden,
  onPlayCards,
  onVisibilityToggle,
}: PlayFromHandProps) {
  const { selectedCards, toggleCard, clearSelectedCards } =
    useCardSelection(cards);

  // Cards played together share a rank, so choosing another rank starts again
  const handleCardClick = (card: StandardPlayingCard) => {
    if (selectedCards.some((selected) => selected.rank !== card.rank)) {
      clearSelectedCards();
    }
    toggleCard(card);
  };

  return (
    <HandLayout
      className={className}
      color={color}
      actions={
        isPlayersTurn && (
          <Button
            disabled={selectedCards.length === 0}
            onClick={() => onPlayCards(selectedCards)}
          >
            <CircleCheckIcon />
            Play Cards
          </Button>
        )
      }
    >
      <HandBox
        className='flex-1'
        title='Your hand'
        isUserActing={isPlayersTurn}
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
          selectedCards={selectedCards}
          isHidden={isHandHidden}
          onCardClick={isPlayersTurn ? handleCardClick : undefined}
        />
      </HandBox>
    </HandLayout>
  );
}
