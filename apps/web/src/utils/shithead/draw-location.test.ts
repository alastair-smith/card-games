import { describe, expect, test } from 'vitest';
import { buildCard } from '~/test-utils/cards';
import { buildTableCards } from '~/test-utils/shithead';
import { Rank } from '~/types/cards';
import { TurnStep } from '~/types/games/shithead';
import { identifyDrawLocation } from './draw-location';

const yourTurn = {
  isPlayersTurn: true,
  turnStep: TurnStep.PLAY,
  hand: [buildCard(Rank.THREE), buildCard(Rank.FOUR)],
  tableCards: buildTableCards(),
  discardSize: 1,
  visibleDiscardCards: [buildCard(Rank.KING)],
};

describe('identifyDrawLocation', () => {
  test('has nothing to draw on another player’s turn', () => {
    expect(
      identifyDrawLocation({ ...yourTurn, isPlayersTurn: false }),
    ).toBeNull();
  });

  test('draws once you have played', () => {
    expect(identifyDrawLocation({ ...yourTurn, turnStep: TurnStep.DRAW })).toBe(
      'deck',
    );
  });

  test('picks up when nothing in your hand can go on the pile', () => {
    expect(identifyDrawLocation(yourTurn)).toBe('discardPile');
  });

  test('plays from your hand when a card can go on the pile', () => {
    expect(
      identifyDrawLocation({ ...yourTurn, hand: [buildCard(Rank.TWO)] }),
    ).toBeNull();
  });

  test('looks under 5s for the card to beat', () => {
    expect(
      identifyDrawLocation({
        ...yourTurn,
        hand: [buildCard(Rank.SIX)],
        visibleDiscardCards: [buildCard(Rank.FIVE), buildCard(Rank.SIX)],
      }),
    ).toBeNull();
  });

  test('has nothing to pick up from an empty pile', () => {
    expect(
      identifyDrawLocation({
        ...yourTurn,
        discardSize: 0,
        visibleDiscardCards: [],
      }),
    ).toBeNull();
  });

  test('plays table cards that cannot go on the pile, to pick them up with it', () => {
    expect(identifyDrawLocation({ ...yourTurn, hand: [] })).toBeNull();
  });
});
