import { shitheadDeck } from '~/server/data/deck';
import { shitheadDiscard } from '~/server/data/discard';
import { getLobby, setLobby } from '~/server/data/lobby';
import { runTransaction } from '~/server/data/redis';
import { setShitheadState } from '~/server/data/shithead';
import { publishShitheadState } from '~/server/events/shithead';
import { withLock } from '~/server/state/lib/locks';
import { standardDeck } from '~/types/cards';
import type { UserId } from '~/types/entities';
import { type GameCode, GameType } from '~/types/game';
import {
  GameStage,
  HAND_SIZE,
  MAX_PLAYERS,
  MIN_PLAYERS,
  type Player,
  type SwappingState,
  TABLE_SLOT_COUNT,
} from '~/types/games/shithead';
import { shuffle } from '~/utils/cards';
import { isBurn } from '~/utils/shithead/validation';

const dealTableCards = async (
  code: GameCode,
): Promise<Player['tableCards']> => {
  const faceDownCards = await shitheadDeck.drawCards(code, TABLE_SLOT_COUNT);
  const faceUpCards = await shitheadDeck.drawCards(code, TABLE_SLOT_COUNT);
  return faceDownCards.map((faceDownCard, slotIndex) => ({
    faceDownCard,
    faceUpCard: faceUpCards[slotIndex] ?? null,
  }));
};

/** Turns over the first discard, which counts as played, so a 10 burns it. */
const dealFirstDiscard = async (code: GameCode) => {
  await shitheadDiscard.createDiscard(code);
  const firstDiscard = await shitheadDeck.drawCard(code);
  if (!firstDiscard) throw new Error('Deck ran out of cards seeding discard');
  if (isBurn([firstDiscard])) return;
  await shitheadDiscard.pushDiscard(code, firstDiscard);
};

export const startGame = async (code: GameCode, userId: UserId) =>
  withLock('lobby', code, async () => {
    const lobby = await getLobby({ code });
    if (!lobby) throw new Error('Lobby not found');
    if (lobby.type !== GameType.SHITHEAD)
      throw new Error('Not a Shithead lobby');
    if (lobby.isGameStarted) throw new Error('Game has already started');
    if (lobby.host !== userId)
      throw new Error('Only the host can start the game');
    if (lobby.players.length < MIN_PLAYERS)
      throw new Error('Not enough players to start the game');
    if (lobby.players.length > MAX_PLAYERS)
      throw new Error('Too many players to start the game');
    if (!lobby.players.every((player) => player.isReady))
      throw new Error('Not every player is ready');

    await shitheadDeck.createDeck(code, shuffle([...standardDeck]));

    const players: Player[] = [];
    for (const lobbyPlayer of lobby.players) {
      const tableCards = await dealTableCards(code);
      const hand = await shitheadDeck.drawCards(code, HAND_SIZE);
      players.push({
        id: lobbyPlayer.id,
        name: lobbyPlayer.name,
        color: lobbyPlayer.color,
        hand,
        tableCards,
        isSwapConfirmed: false,
        finishingPosition: null,
      });
    }

    await dealFirstDiscard(code);

    const state: SwappingState = { gameStage: GameStage.SWAPPING, players };

    await runTransaction(async (transaction) => {
      await setLobby({ code }, { ...lobby, isGameStarted: true }, transaction);
      await setShitheadState({ code }, state, transaction);
    });
    await publishShitheadState(code, state);
  });
