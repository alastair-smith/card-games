import { TRPCError } from '@trpc/server';
import { shitheadDeck } from '~/server/data/deck';
import { shitheadDiscard } from '~/server/data/discard';
import { getShitheadState, setShitheadState } from '~/server/data/shithead';
import { publishShitheadState } from '~/server/events/shithead';
import { withLock } from '~/server/state/lib/locks';
import { Rank, type StandardPlayingCard } from '~/types/cards';
import type { UserId } from '~/types/entities';
import type { GameCode } from '~/types/game';
import {
  HAND_SIZE,
  type HandPlay,
  type InProgressState,
  type Player,
  TurnStep,
} from '~/types/games/shithead';
import { isSameCard } from '~/utils/cards';
import {
  BURN_RUN_LENGTH,
  describePlayableCards,
  hasValidPlay,
  isBurn,
  isValidPlay,
} from '~/utils/shithead/validation';
import { endTurn, getPlayerPlaySource, getTurn, withPlayer } from './lib/turn';

/** Takes the played cards from where the player is playing from. */
const takeCards = (
  player: Player,
  play: HandPlay,
): { cards: StandardPlayingCard[]; player: Player } => {
  switch (play.source) {
    case 'hand': {
      const hand = [...player.hand];
      for (const card of play.cards) {
        const handIndex = hand.findIndex((handCard) =>
          isSameCard(handCard, card),
        );
        if (handIndex === -1) {
          throw new TRPCError({
            code: 'BAD_REQUEST',
            message: "That card isn't in your hand",
          });
        }
        hand.splice(handIndex, 1);
      }
      return { cards: play.cards, player: { ...player, hand } };
    }
    case 'faceUp': {
      let tableCards = player.tableCards;
      for (const card of play.cards) {
        const slotIndex = tableCards.findIndex((slot) =>
          isSameCard(slot.faceUpCard, card),
        );
        if (slotIndex === -1) {
          throw new TRPCError({
            code: 'BAD_REQUEST',
            message: "That card isn't face up",
          });
        }
        tableCards = tableCards.map((slot, index) =>
          index === slotIndex ? { ...slot, faceUpCard: null } : slot,
        );
      }
      return { cards: play.cards, player: { ...player, tableCards } };
    }
    case 'faceDown': {
      const faceDownCard = player.tableCards[play.slotIndex]?.faceDownCard;
      if (!faceDownCard) {
        throw new TRPCError({
          code: 'BAD_REQUEST',
          message: "There's no face-down card there",
        });
      }
      return {
        cards: [faceDownCard],
        player: {
          ...player,
          tableCards: player.tableCards.map((slot, index) =>
            index === play.slotIndex ? { ...slot, faceDownCard: null } : slot,
          ),
        },
      };
    }
  }
};

/** Table cards that can't be played go into the hand with the pile. */
const pickUpWith = async (
  code: GameCode,
  state: InProgressState,
  player: Player,
  cards: StandardPlayingCard[],
  source: HandPlay['source'],
) => {
  const discardCards = await shitheadDiscard.drainDiscard(code);
  const [faceDownCard] = cards;
  return endTurn(
    {
      ...withPlayer(state, {
        ...player,
        hand: [...player.hand, ...discardCards, ...cards],
      }),
      lastEvent:
        source === 'faceDown' && faceDownCard
          ? {
              type: 'faceDownPickUp',
              number: (state.lastEvent?.number ?? 0) + 1,
              playerId: player.id,
              card: faceDownCard,
            }
          : state.lastEvent,
    },
    { isPlayingAgain: false },
  );
};

const playOnPile = async (
  code: GameCode,
  state: InProgressState,
  player: Player,
  cards: StandardPlayingCard[],
  discardCards: StandardPlayingCard[],
) => {
  await shitheadDiscard.pushDiscard(code, cards);

  const isBurnt = isBurn([...cards, ...discardCards]);
  if (isBurnt) await shitheadDiscard.drainDiscard(code);

  const [playedCard] = cards;
  const stateAfterPlay: InProgressState = {
    ...withPlayer(state, player),
    lastEvent:
      isBurnt && playedCard
        ? {
            type: 'burn',
            number: (state.lastEvent?.number ?? 0) + 1,
            playerId: player.id,
            rank: playedCard.rank,
            // A 10 burns however many are played, any other rank by four in a row
            cardCount:
              playedCard.rank === Rank.TEN ? cards.length : BURN_RUN_LENGTH,
          }
        : state.lastEvent,
  };

  const isDrawNeeded =
    player.hand.length < HAND_SIZE &&
    (await shitheadDeck.getDeckSize(code)) > 0;
  if (isDrawNeeded) {
    return { ...stateAfterPlay, turnStep: TurnStep.DRAW };
  }

  // A player who burns the pile goes again
  return endTurn(stateAfterPlay, { isPlayingAgain: isBurnt });
};

export const playCards = async (
  code: GameCode,
  userId: UserId,
  play: HandPlay,
) =>
  withLock('shithead', code, async () => {
    const { state, player } = getTurn(await getShitheadState({ code }), userId);

    if (state.turnStep !== TurnStep.PLAY) {
      throw new TRPCError({
        code: 'BAD_REQUEST',
        message: 'Draw from the deck first',
      });
    }

    if (play.source !== getPlayerPlaySource(player)) {
      throw new TRPCError({
        code: 'BAD_REQUEST',
        message:
          'Play from your hand, then your face-up cards, then your face-down cards',
      });
    }

    const { cards, player: playerAfterPlay } = takeCards(player, play);
    if (!cards.every(({ rank }) => rank === cards[0]?.rank)) {
      throw new TRPCError({
        code: 'BAD_REQUEST',
        message: 'Cards played together must be the same rank',
      });
    }

    const discardCards = await shitheadDiscard.getDiscardCards(code);
    const isPlayable = isValidPlay(cards, discardCards);

    if (!isPlayable && play.source === 'hand') {
      throw new TRPCError({
        code: 'BAD_REQUEST',
        message: describePlayableCards(discardCards),
      });
    }

    const faceUpCards = player.tableCards.flatMap(({ faceUpCard }) =>
      faceUpCard ? [faceUpCard] : [],
    );
    if (
      !isPlayable &&
      play.source === 'faceUp' &&
      hasValidPlay(faceUpCards, discardCards)
    ) {
      throw new TRPCError({
        code: 'BAD_REQUEST',
        message: 'Play a face-up card that can go on the pile',
      });
    }

    const newState = isPlayable
      ? await playOnPile(code, state, playerAfterPlay, cards, discardCards)
      : await pickUpWith(code, state, playerAfterPlay, cards, play.source);
    await setShitheadState({ code }, newState);
    await publishShitheadState(code, newState);
  });
