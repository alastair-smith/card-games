import { beforeEach, describe, expect, test, vi } from 'vitest';
import { getShitheadState, setShitheadState } from '~/server/data/shithead';
import { publishShitheadState } from '~/server/events/shithead';
import { buildCard } from '~/test-utils/cards';
import { buildInProgressState, buildPlayer } from '~/test-utils/shithead';
import { fakeShitheadStores } from '~/test-utils/shithead-stores';
import { Rank, type StandardPlayingCard, Suit } from '~/types/cards';
import type { UserId } from '~/types/entities';
import type { GameCode } from '~/types/game';
import {
  type FinishedState,
  GameStage,
  type GameState,
  type InProgressState,
  type Player,
  TurnStep,
} from '~/types/games/shithead';

vi.mock('~/server/data/shithead', () => ({
  getShitheadState: vi.fn(),
  setShitheadState: vi.fn(),
}));
vi.mock('~/server/events/shithead', () => ({
  publishShitheadState: vi.fn(),
}));
vi.mock('~/server/data/deck', async () => {
  const { fakeShitheadStores } = await import('~/test-utils/shithead-stores');
  return { shitheadDeck: fakeShitheadStores.deck };
});
vi.mock('~/server/data/discard', async () => {
  const { fakeShitheadStores } = await import('~/test-utils/shithead-stores');
  return { shitheadDiscard: fakeShitheadStores.discard };
});

const { playCards } = await import('./play-cards');

const CODE = 'ABCDEF' as GameCode;
const USER_1 = 'user-1' as UserId;
const USER_2 = 'user-2' as UserId;
const USER_3 = 'user-3' as UserId;
const USER_4 = 'user-4' as UserId;
const USER_5 = 'user-5' as UserId;

const slot = (
  faceUpCard: StandardPlayingCard | null,
  faceDownCard: StandardPlayingCard | null,
) => ({ faceUpCard, faceDownCard });

const FULL_TABLE = [
  slot(buildCard(Rank.FOUR, Suit.CLUBS), buildCard(Rank.SIX, Suit.CLUBS)),
  slot(buildCard(Rank.EIGHT, Suit.CLUBS), buildCard(Rank.NINE, Suit.CLUBS)),
  slot(buildCard(Rank.JACK, Suit.CLUBS), buildCard(Rank.KING, Suit.CLUBS)),
];

const givenGame = (
  players: Player[],
  overrides: Partial<InProgressState> = {},
) => {
  vi.mocked(getShitheadState).mockResolvedValue(
    buildInProgressState({ currentPlayerId: USER_1, players, ...overrides }),
  );
};

const savedState = (): GameState => {
  expect(setShitheadState).toHaveBeenCalledOnce();
  const state = vi.mocked(setShitheadState).mock.calls[0]?.[1];
  if (!state) throw new Error('No state saved');
  return state;
};

const savedInProgressState = (): InProgressState => {
  const state = savedState();
  if (state.gameStage !== GameStage.IN_PROGRESS)
    throw new Error(`Expected IN_PROGRESS, got ${state.gameStage}`);
  return state;
};

const savedFinishedState = (): FinishedState => {
  const state = savedState();
  if (state.gameStage !== GameStage.FINISHED)
    throw new Error(`Expected FINISHED, got ${state.gameStage}`);
  return state;
};

const savedPlayer = (userId: UserId) => {
  const player = savedInProgressState().players.find(({ id }) => id === userId);
  if (!player) throw new Error('Player not saved');
  return player;
};

describe('playCards', () => {
  beforeEach(() => {
    vi.resetAllMocks();
    fakeShitheadStores.reset();
  });

  describe('turns', () => {
    test('rejects a play when the game is not in progress', async () => {
      vi.mocked(getShitheadState).mockResolvedValue({
        gameStage: GameStage.SWAPPING,
        players: [buildPlayer({ id: USER_1 })],
      });

      await expect(
        playCards(CODE, USER_1, {
          source: 'hand',
          cards: [buildCard(Rank.NINE)],
        }),
      ).rejects.toMatchObject({
        code: 'BAD_REQUEST',
        message: "The game isn't in progress",
      });
    });

    test("rejects a play when it's not the player's turn", async () => {
      givenGame([
        buildPlayer({
          id: USER_1,
          hand: [buildCard(Rank.NINE)],
          tableCards: FULL_TABLE,
        }),
        buildPlayer({ id: USER_2, hand: [buildCard(Rank.NINE, Suit.CLUBS)] }),
      ]);

      await expect(
        playCards(CODE, USER_2, {
          source: 'hand',
          cards: [buildCard(Rank.NINE, Suit.CLUBS)],
        }),
      ).rejects.toThrow("It's not your turn");
      expect(setShitheadState).not.toHaveBeenCalled();
    });

    test('passes the turn to the next player', async () => {
      givenGame([
        buildPlayer({
          id: USER_1,
          hand: [buildCard(Rank.NINE)],
          tableCards: FULL_TABLE,
        }),
        buildPlayer({ id: USER_2, hand: [buildCard(Rank.THREE)] }),
      ]);

      await playCards(CODE, USER_1, {
        source: 'hand',
        cards: [buildCard(Rank.NINE)],
      });

      expect(savedInProgressState().currentPlayerId).toBe(USER_2);
    });

    test('passes the turn back to the first player after the last', async () => {
      givenGame(
        [
          buildPlayer({ id: USER_1, hand: [buildCard(Rank.THREE)] }),
          buildPlayer({
            id: USER_2,
            hand: [buildCard(Rank.NINE)],
            tableCards: FULL_TABLE,
          }),
        ],
        { currentPlayerId: USER_2 },
      );

      await playCards(CODE, USER_2, {
        source: 'hand',
        cards: [buildCard(Rank.NINE)],
      });

      expect(savedInProgressState().currentPlayerId).toBe(USER_1);
    });

    test('skips players who have run out of cards', async () => {
      givenGame([
        buildPlayer({
          id: USER_1,
          hand: [buildCard(Rank.NINE)],
          tableCards: FULL_TABLE,
        }),
        buildPlayer({ id: USER_2, finishingPosition: 1 }),
        buildPlayer({ id: USER_3, hand: [buildCard(Rank.THREE)] }),
      ]);

      await playCards(CODE, USER_1, {
        source: 'hand',
        cards: [buildCard(Rank.NINE)],
      });

      expect(savedInProgressState().currentPlayerId).toBe(USER_3);
    });

    test('skips several players who are out, past the end of the list', async () => {
      givenGame(
        [
          buildPlayer({ id: USER_1, finishingPosition: 1 }),
          buildPlayer({ id: USER_2, hand: [buildCard(Rank.THREE)] }),
          buildPlayer({ id: USER_3, finishingPosition: 2 }),
          buildPlayer({
            id: USER_4,
            hand: [buildCard(Rank.NINE)],
            tableCards: FULL_TABLE,
          }),
          buildPlayer({ id: USER_5, finishingPosition: 3 }),
        ],
        { currentPlayerId: USER_4 },
      );

      await playCards(CODE, USER_4, {
        source: 'hand',
        cards: [buildCard(Rank.NINE)],
      });

      expect(savedInProgressState().currentPlayerId).toBe(USER_2);
    });

    test('publishes the saved state', async () => {
      givenGame([
        buildPlayer({
          id: USER_1,
          hand: [buildCard(Rank.NINE)],
          tableCards: FULL_TABLE,
        }),
        buildPlayer({ id: USER_2, hand: [buildCard(Rank.THREE)] }),
      ]);

      await playCards(CODE, USER_1, {
        source: 'hand',
        cards: [buildCard(Rank.NINE)],
      });

      expect(publishShitheadState).toHaveBeenCalledOnce();
      expect(publishShitheadState).toHaveBeenCalledWith(CODE, savedState());
    });
  });

  describe('from the hand', () => {
    test('puts the cards on the pile', async () => {
      fakeShitheadStores.reset({ discard: [buildCard(Rank.SIX)] });
      givenGame([
        buildPlayer({
          id: USER_1,
          hand: [buildCard(Rank.NINE), buildCard(Rank.NINE, Suit.CLUBS)],
          tableCards: FULL_TABLE,
        }),
        buildPlayer({ id: USER_2, hand: [buildCard(Rank.THREE)] }),
      ]);

      await playCards(CODE, USER_1, {
        source: 'hand',
        cards: [buildCard(Rank.NINE), buildCard(Rank.NINE, Suit.CLUBS)],
      });

      expect(fakeShitheadStores.getDiscard()).toEqual([
        buildCard(Rank.NINE, Suit.CLUBS),
        buildCard(Rank.NINE),
        buildCard(Rank.SIX),
      ]);
      expect(savedPlayer(USER_1).hand).toEqual([]);
    });

    test('waits for the player to draw when their hand is below 3 cards', async () => {
      fakeShitheadStores.reset({
        deck: [buildCard(Rank.ACE), buildCard(Rank.KING)],
      });
      givenGame([
        buildPlayer({
          id: USER_1,
          hand: [buildCard(Rank.NINE), buildCard(Rank.THREE)],
        }),
        buildPlayer({ id: USER_2, hand: [buildCard(Rank.THREE)] }),
      ]);

      await playCards(CODE, USER_1, {
        source: 'hand',
        cards: [buildCard(Rank.NINE)],
      });

      const state = savedInProgressState();
      expect(state.turnStep).toBe(TurnStep.DRAW);
      expect(state.currentPlayerId).toBe(USER_1);
      expect(savedPlayer(USER_1).hand).toEqual([buildCard(Rank.THREE)]);
      expect(fakeShitheadStores.getDeck()).toHaveLength(2);
    });

    test('passes the turn without a draw once the deck is empty', async () => {
      givenGame([
        buildPlayer({
          id: USER_1,
          hand: [buildCard(Rank.NINE), buildCard(Rank.THREE)],
        }),
        buildPlayer({ id: USER_2, hand: [buildCard(Rank.THREE)] }),
      ]);

      await playCards(CODE, USER_1, {
        source: 'hand',
        cards: [buildCard(Rank.NINE)],
      });

      const state = savedInProgressState();
      expect(state.turnStep).toBe(TurnStep.PLAY);
      expect(state.currentPlayerId).toBe(USER_2);
    });

    test('rejects a play while the player still has to draw', async () => {
      fakeShitheadStores.reset({ deck: [buildCard(Rank.ACE)] });
      givenGame(
        [
          buildPlayer({ id: USER_1, hand: [buildCard(Rank.NINE)] }),
          buildPlayer({ id: USER_2, hand: [buildCard(Rank.THREE)] }),
        ],
        { turnStep: TurnStep.DRAW },
      );

      await expect(
        playCards(CODE, USER_1, {
          source: 'hand',
          cards: [buildCard(Rank.NINE)],
        }),
      ).rejects.toThrow('Draw from the deck first');
      expect(setShitheadState).not.toHaveBeenCalled();
    });

    test('does not draw while the hand still has 3 cards', async () => {
      fakeShitheadStores.reset({ deck: [buildCard(Rank.ACE)] });
      givenGame([
        buildPlayer({
          id: USER_1,
          hand: [
            buildCard(Rank.NINE),
            buildCard(Rank.THREE),
            buildCard(Rank.FOUR),
            buildCard(Rank.SIX),
          ],
        }),
        buildPlayer({ id: USER_2, hand: [buildCard(Rank.THREE)] }),
      ]);

      await playCards(CODE, USER_1, {
        source: 'hand',
        cards: [buildCard(Rank.NINE)],
      });

      expect(savedPlayer(USER_1).hand).toHaveLength(3);
      expect(fakeShitheadStores.getDeck()).toHaveLength(1);
    });

    test("rejects a card that can't go on the pile", async () => {
      fakeShitheadStores.reset({ discard: [buildCard(Rank.SIX)] });
      givenGame([
        buildPlayer({ id: USER_1, hand: [buildCard(Rank.THREE)] }),
        buildPlayer({ id: USER_2 }),
      ]);

      await expect(
        playCards(CODE, USER_1, {
          source: 'hand',
          cards: [buildCard(Rank.THREE)],
        }),
      ).rejects.toThrow('Play a 6 or higher, or a non-7 magic card');
      expect(setShitheadState).not.toHaveBeenCalled();
      expect(fakeShitheadStores.getDiscard()).toEqual([buildCard(Rank.SIX)]);
    });

    test('rejects cards of different ranks', async () => {
      givenGame([
        buildPlayer({
          id: USER_1,
          hand: [buildCard(Rank.NINE), buildCard(Rank.TEN)],
        }),
        buildPlayer({ id: USER_2 }),
      ]);

      await expect(
        playCards(CODE, USER_1, {
          source: 'hand',
          cards: [buildCard(Rank.NINE), buildCard(Rank.TEN)],
        }),
      ).rejects.toThrow('Cards played together must be the same rank');
    });

    test('rejects a card that is not in the hand', async () => {
      givenGame([
        buildPlayer({
          id: USER_1,
          hand: [buildCard(Rank.NINE)],
          tableCards: FULL_TABLE,
        }),
        buildPlayer({ id: USER_2 }),
      ]);

      await expect(
        playCards(CODE, USER_1, {
          source: 'hand',
          cards: [buildCard(Rank.ACE)],
        }),
      ).rejects.toThrow("That card isn't in your hand");
    });

    test('rejects playing the same card twice', async () => {
      givenGame([
        buildPlayer({
          id: USER_1,
          hand: [buildCard(Rank.NINE)],
          tableCards: FULL_TABLE,
        }),
        buildPlayer({ id: USER_2 }),
      ]);

      await expect(
        playCards(CODE, USER_1, {
          source: 'hand',
          cards: [buildCard(Rank.NINE), buildCard(Rank.NINE)],
        }),
      ).rejects.toThrow("That card isn't in your hand");
    });

    test('rejects playing from the table while the hand has cards', async () => {
      givenGame([
        buildPlayer({
          id: USER_1,
          hand: [buildCard(Rank.NINE)],
          tableCards: FULL_TABLE,
        }),
        buildPlayer({ id: USER_2 }),
      ]);

      await expect(
        playCards(CODE, USER_1, {
          source: 'faceUp',
          cards: [buildCard(Rank.JACK, Suit.CLUBS)],
        }),
      ).rejects.toThrow('Play from your hand');
    });
  });

  describe('burning', () => {
    test('burns the pile on a 10 and gives the player another go', async () => {
      fakeShitheadStores.reset({ discard: [buildCard(Rank.ACE)] });
      givenGame([
        buildPlayer({
          id: USER_1,
          hand: [buildCard(Rank.TEN), buildCard(Rank.THREE)],
        }),
        buildPlayer({ id: USER_2, hand: [buildCard(Rank.THREE)] }),
      ]);

      await playCards(CODE, USER_1, {
        source: 'hand',
        cards: [buildCard(Rank.TEN)],
      });

      expect(fakeShitheadStores.getDiscard()).toEqual([]);
      expect(savedInProgressState().currentPlayerId).toBe(USER_1);
    });

    test('records each burn, so players can be told who burnt the pile', async () => {
      fakeShitheadStores.reset({ discard: [buildCard(Rank.ACE)] });
      givenGame([
        buildPlayer({
          id: USER_1,
          hand: [
            buildCard(Rank.TEN),
            buildCard(Rank.TEN, Suit.SPADES),
            buildCard(Rank.THREE),
          ],
        }),
        buildPlayer({ id: USER_2, hand: [buildCard(Rank.THREE)] }),
      ]);

      await playCards(CODE, USER_1, {
        source: 'hand',
        cards: [buildCard(Rank.TEN), buildCard(Rank.TEN, Suit.SPADES)],
      });

      expect(savedInProgressState().lastEvent).toEqual({
        type: 'burn',
        number: 1,
        playerId: USER_1,
        rank: Rank.TEN,
        cardCount: 2,
      });
    });

    test('burns on four of the same rank in a row across plays', async () => {
      fakeShitheadStores.reset({
        discard: [
          buildCard(Rank.QUEEN, Suit.HEARTS),
          buildCard(Rank.FIVE),
          buildCard(Rank.QUEEN, Suit.SPADES),
        ],
      });
      givenGame([
        buildPlayer({
          id: USER_1,
          hand: [
            buildCard(Rank.QUEEN, Suit.CLUBS),
            buildCard(Rank.QUEEN, Suit.DIAMONDS),
            buildCard(Rank.THREE),
          ],
        }),
        buildPlayer({ id: USER_2, hand: [buildCard(Rank.THREE)] }),
      ]);

      await playCards(CODE, USER_1, {
        source: 'hand',
        cards: [
          buildCard(Rank.QUEEN, Suit.CLUBS),
          buildCard(Rank.QUEEN, Suit.DIAMONDS),
        ],
      });

      expect(fakeShitheadStores.getDiscard()).toEqual([]);
      expect(savedInProgressState().currentPlayerId).toBe(USER_1);
      expect(savedInProgressState().lastEvent).toMatchObject({
        type: 'burn',
        rank: Rank.QUEEN,
        cardCount: 4,
      });
    });

    test('waits for the player to draw before they go again', async () => {
      fakeShitheadStores.reset({
        deck: [buildCard(Rank.ACE), buildCard(Rank.KING)],
      });
      givenGame([
        buildPlayer({
          id: USER_1,
          hand: [buildCard(Rank.TEN), buildCard(Rank.THREE)],
        }),
        buildPlayer({ id: USER_2, hand: [buildCard(Rank.THREE)] }),
      ]);

      await playCards(CODE, USER_1, {
        source: 'hand',
        cards: [buildCard(Rank.TEN)],
      });

      const state = savedInProgressState();
      expect(state.turnStep).toBe(TurnStep.DRAW);
      expect(state.currentPlayerId).toBe(USER_1);
    });

    test('gives the next player the turn when the player who burnt is out', async () => {
      givenGame([
        buildPlayer({ id: USER_1, hand: [buildCard(Rank.TEN)] }),
        buildPlayer({ id: USER_2, hand: [buildCard(Rank.THREE)] }),
        buildPlayer({ id: USER_3, hand: [buildCard(Rank.THREE)] }),
      ]);

      await playCards(CODE, USER_1, {
        source: 'hand',
        cards: [buildCard(Rank.TEN)],
      });

      expect(savedInProgressState().currentPlayerId).toBe(USER_2);
      expect(fakeShitheadStores.getDiscard()).toEqual([]);
    });
  });

  describe('from face-up cards', () => {
    test('plays face-up cards once the hand is empty', async () => {
      fakeShitheadStores.reset({ discard: [buildCard(Rank.SEVEN)] });
      givenGame([
        buildPlayer({ id: USER_1, tableCards: FULL_TABLE }),
        buildPlayer({ id: USER_2, hand: [buildCard(Rank.THREE)] }),
      ]);

      await playCards(CODE, USER_1, {
        source: 'faceUp',
        cards: [buildCard(Rank.FOUR, Suit.CLUBS)],
      });

      expect(fakeShitheadStores.getDiscard()[0]).toEqual(
        buildCard(Rank.FOUR, Suit.CLUBS),
      );
      expect(savedPlayer(USER_1).tableCards[0]).toEqual(
        slot(null, buildCard(Rank.SIX, Suit.CLUBS)),
      );
    });

    test("picks up the pile with a face-up card that can't be played", async () => {
      fakeShitheadStores.reset({
        discard: [buildCard(Rank.ACE), buildCard(Rank.THREE)],
      });
      givenGame([
        buildPlayer({ id: USER_1, tableCards: FULL_TABLE }),
        buildPlayer({ id: USER_2, hand: [buildCard(Rank.THREE)] }),
      ]);

      await playCards(CODE, USER_1, {
        source: 'faceUp',
        cards: [buildCard(Rank.JACK, Suit.CLUBS)],
      });

      expect(fakeShitheadStores.getDiscard()).toEqual([]);
      expect(savedPlayer(USER_1).hand).toEqual([
        buildCard(Rank.ACE),
        buildCard(Rank.THREE),
        buildCard(Rank.JACK, Suit.CLUBS),
      ]);
      expect(savedPlayer(USER_1).tableCards[2]).toEqual(
        slot(null, buildCard(Rank.KING, Suit.CLUBS)),
      );
      expect(savedInProgressState().currentPlayerId).toBe(USER_2);
    });

    test('rejects a face-up card that can’t be played while another can', async () => {
      fakeShitheadStores.reset({ discard: [buildCard(Rank.SIX)] });
      givenGame([
        buildPlayer({ id: USER_1, tableCards: FULL_TABLE }),
        buildPlayer({ id: USER_2 }),
      ]);

      await expect(
        playCards(CODE, USER_1, {
          source: 'faceUp',
          cards: [buildCard(Rank.FOUR, Suit.CLUBS)],
        }),
      ).rejects.toThrow('Play a face-up card that can go on the pile');
      expect(setShitheadState).not.toHaveBeenCalled();
    });

    const PAIR_FACE_UP_TABLE = [
      slot(buildCard(Rank.EIGHT, Suit.CLUBS), buildCard(Rank.SIX, Suit.CLUBS)),
      slot(
        buildCard(Rank.EIGHT, Suit.DIAMONDS),
        buildCard(Rank.NINE, Suit.CLUBS),
      ),
      slot(buildCard(Rank.THREE, Suit.SPADES), null),
    ];

    test('plays several face-up cards of the same rank', async () => {
      fakeShitheadStores.reset({ discard: [buildCard(Rank.SIX)] });
      givenGame([
        buildPlayer({ id: USER_1, tableCards: PAIR_FACE_UP_TABLE }),
        buildPlayer({ id: USER_2, hand: [buildCard(Rank.THREE)] }),
      ]);

      await playCards(CODE, USER_1, {
        source: 'faceUp',
        cards: [
          buildCard(Rank.EIGHT, Suit.CLUBS),
          buildCard(Rank.EIGHT, Suit.DIAMONDS),
        ],
      });

      expect(fakeShitheadStores.getDiscard()).toEqual([
        buildCard(Rank.EIGHT, Suit.DIAMONDS),
        buildCard(Rank.EIGHT, Suit.CLUBS),
        buildCard(Rank.SIX),
      ]);
      expect(
        savedPlayer(USER_1).tableCards.map(({ faceUpCard }) => faceUpCard),
      ).toEqual([null, null, buildCard(Rank.THREE, Suit.SPADES)]);
    });

    test("picks up the pile with several face-up cards that can't be played", async () => {
      fakeShitheadStores.reset({ discard: [buildCard(Rank.ACE)] });
      givenGame([
        buildPlayer({ id: USER_1, tableCards: PAIR_FACE_UP_TABLE }),
        buildPlayer({ id: USER_2, hand: [buildCard(Rank.THREE)] }),
      ]);

      await playCards(CODE, USER_1, {
        source: 'faceUp',
        cards: [
          buildCard(Rank.EIGHT, Suit.CLUBS),
          buildCard(Rank.EIGHT, Suit.DIAMONDS),
        ],
      });

      expect(fakeShitheadStores.getDiscard()).toEqual([]);
      expect(savedPlayer(USER_1).hand).toEqual([
        buildCard(Rank.ACE),
        buildCard(Rank.EIGHT, Suit.CLUBS),
        buildCard(Rank.EIGHT, Suit.DIAMONDS),
      ]);
      expect(savedInProgressState().currentPlayerId).toBe(USER_2);
    });

    test('rejects a card that is not face up', async () => {
      givenGame([
        buildPlayer({ id: USER_1, tableCards: FULL_TABLE }),
        buildPlayer({ id: USER_2 }),
      ]);

      await expect(
        playCards(CODE, USER_1, {
          source: 'faceUp',
          cards: [buildCard(Rank.SIX, Suit.CLUBS)],
        }),
      ).rejects.toThrow("That card isn't face up");
    });
  });

  describe('from face-down cards', () => {
    const FACE_DOWN_TABLE = [
      slot(null, buildCard(Rank.SIX, Suit.CLUBS)),
      slot(null, buildCard(Rank.NINE, Suit.CLUBS)),
      slot(null, null),
    ];

    test('plays a face-down card that can go on the pile', async () => {
      fakeShitheadStores.reset({ discard: [buildCard(Rank.FOUR)] });
      givenGame([
        buildPlayer({ id: USER_1, tableCards: FACE_DOWN_TABLE }),
        buildPlayer({ id: USER_2, hand: [buildCard(Rank.THREE)] }),
      ]);

      await playCards(CODE, USER_1, { source: 'faceDown', slotIndex: 1 });

      expect(fakeShitheadStores.getDiscard()[0]).toEqual(
        buildCard(Rank.NINE, Suit.CLUBS),
      );
      expect(savedPlayer(USER_1).tableCards[1]).toEqual(slot(null, null));
      expect(savedPlayer(USER_1).hand).toEqual([]);
    });

    test("picks up the pile with a face-down card that can't be played", async () => {
      fakeShitheadStores.reset({ discard: [buildCard(Rank.KING)] });
      givenGame([
        buildPlayer({ id: USER_1, tableCards: FACE_DOWN_TABLE }),
        buildPlayer({ id: USER_2, hand: [buildCard(Rank.THREE)] }),
      ]);

      await playCards(CODE, USER_1, { source: 'faceDown', slotIndex: 0 });

      expect(fakeShitheadStores.getDiscard()).toEqual([]);
      expect(savedPlayer(USER_1).hand).toEqual([
        buildCard(Rank.KING),
        buildCard(Rank.SIX, Suit.CLUBS),
      ]);
      expect(savedInProgressState().currentPlayerId).toBe(USER_2);
      // Everyone is told the card, as it goes into the hand unseen
      expect(savedInProgressState().lastEvent).toEqual({
        type: 'faceDownPickUp',
        number: 1,
        playerId: USER_1,
        card: buildCard(Rank.SIX, Suit.CLUBS),
      });
    });

    test('burns the pile with a face-down 10 and gives the player another go', async () => {
      fakeShitheadStores.reset({ discard: [buildCard(Rank.KING)] });
      givenGame([
        buildPlayer({
          id: USER_1,
          tableCards: [
            slot(null, buildCard(Rank.TEN, Suit.CLUBS)),
            slot(null, buildCard(Rank.NINE, Suit.CLUBS)),
          ],
        }),
        buildPlayer({ id: USER_2, hand: [buildCard(Rank.THREE)] }),
      ]);

      await playCards(CODE, USER_1, { source: 'faceDown', slotIndex: 0 });

      expect(fakeShitheadStores.getDiscard()).toEqual([]);
      expect(savedInProgressState().currentPlayerId).toBe(USER_1);
    });

    test('rejects a slot with no face-down card', async () => {
      givenGame([
        buildPlayer({ id: USER_1, tableCards: FACE_DOWN_TABLE }),
        buildPlayer({ id: USER_2 }),
      ]);

      await expect(
        playCards(CODE, USER_1, { source: 'faceDown', slotIndex: 2 }),
      ).rejects.toThrow("There's no face-down card there");
    });

    test('rejects a face-down card while face-up cards are left', async () => {
      givenGame([
        buildPlayer({ id: USER_1, tableCards: FULL_TABLE }),
        buildPlayer({ id: USER_2 }),
      ]);

      await expect(
        playCards(CODE, USER_1, { source: 'faceDown', slotIndex: 0 }),
      ).rejects.toThrow('Play from your hand');
    });
  });

  describe('finishing', () => {
    test('gives a player who runs out of cards their finishing position', async () => {
      givenGame(
        [
          buildPlayer({ id: USER_1, finishingPosition: 1 }),
          buildPlayer({ id: USER_2, hand: [buildCard(Rank.NINE)] }),
          buildPlayer({ id: USER_3, hand: [buildCard(Rank.THREE)] }),
          buildPlayer({
            id: USER_4,
            hand: [buildCard(Rank.THREE, Suit.CLUBS)],
          }),
        ],
        { currentPlayerId: USER_2 },
      );

      await playCards(CODE, USER_2, {
        source: 'hand',
        cards: [buildCard(Rank.NINE)],
      });

      expect(savedPlayer(USER_2).finishingPosition).toBe(2);
      expect(savedInProgressState().currentPlayerId).toBe(USER_3);
    });

    test('gives the next place after everyone already out', async () => {
      givenGame(
        [
          buildPlayer({ id: USER_1, finishingPosition: 2 }),
          buildPlayer({ id: USER_2, hand: [buildCard(Rank.NINE)] }),
          buildPlayer({ id: USER_3, finishingPosition: 1 }),
          buildPlayer({ id: USER_4, hand: [buildCard(Rank.THREE)] }),
          buildPlayer({
            id: USER_5,
            hand: [buildCard(Rank.THREE, Suit.CLUBS)],
          }),
        ],
        { currentPlayerId: USER_2 },
      );

      await playCards(CODE, USER_2, {
        source: 'hand',
        cards: [buildCard(Rank.NINE)],
      });

      expect(savedPlayer(USER_2).finishingPosition).toBe(3);
    });

    test('ends the game when only one player has cards left', async () => {
      givenGame(
        [
          buildPlayer({ id: USER_1, finishingPosition: 1 }),
          buildPlayer({ id: USER_2, hand: [buildCard(Rank.NINE)] }),
          buildPlayer({ id: USER_3, hand: [buildCard(Rank.THREE)] }),
        ],
        { currentPlayerId: USER_2 },
      );

      await playCards(CODE, USER_2, {
        source: 'hand',
        cards: [buildCard(Rank.NINE)],
      });

      expect(
        savedFinishedState().players.map(({ id, finishingPosition }) => ({
          id,
          finishingPosition,
        })),
      ).toEqual([
        { id: USER_1, finishingPosition: 1 },
        { id: USER_2, finishingPosition: 2 },
        { id: USER_3, finishingPosition: 3 },
      ]);
    });
  });
});
