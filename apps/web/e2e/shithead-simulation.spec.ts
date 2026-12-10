import { expect, type Locator, type Page, test } from '@playwright/test';
import {
  RANK_FULL_NAME,
  Rank,
  type StandardPlayingCard,
  standardPlayingCardSchema,
} from '../src/types/cards';
import { canPlayRank } from '../src/utils/shithead/validation';
import { getErrorToastMessage, joinLobby } from './helpers';

const RANK_BY_FULL_NAME = new Map<string, number>(
  Object.entries(RANK_FULL_NAME).map(([rank, name]) => [name, Number(rank)]),
);

const MAGIC_RANKS: Rank[] = [Rank.TWO, Rank.FIVE, Rank.TEN];

const USER_MOVE_STATUS = /^(Your turn|You can't play)/;

// Fails a loop well before the test timeout, as games take about 120 turns
const MAX_TURNS = 250;

type Player = {
  page: Page;
  label: string;
  pickCards: (playableCards: StandardPlayingCard[]) => StandardPlayingCard[];
};

type Coverage = {
  pileTakes: number;
  faceUpPlays: number;
  faceDownPlays: number;
  isBurnSeen: boolean;
};

const lowestFirst = (cards: StandardPlayingCard[]) =>
  [...cards].sort((card, otherCard) => card.rank - otherCard.rank);

/** Saves magic cards, to get through its cards quickly. */
const pickGoodPlayerCards = (playableCards: StandardPlayingCard[]) => {
  const [lowestCard] = lowestFirst(
    playableCards.filter(({ rank }) => !MAGIC_RANKS.includes(rank)),
  ).concat(lowestFirst(playableCards));
  return playableCards.filter(({ rank }) => rank === lowestCard?.rank);
};

/** Burns the pile or plays low, to set up the good player. */
const pickHelperCards = (playableCards: StandardPlayingCard[]) => {
  const card =
    playableCards.find(({ rank }) => rank === Rank.TEN) ??
    lowestFirst(playableCards)[0];
  return card ? [card] : [];
};

async function readCards(container: Locator): Promise<StandardPlayingCard[]> {
  const attributes = await container
    .locator('[data-suit]')
    .evaluateAll((elements) =>
      elements.map((element) => ({
        suit: element.getAttribute('data-suit'),
        rankName: element.getAttribute('data-rank') ?? '',
      })),
    );
  return attributes.map(({ suit, rankName }) =>
    standardPlayingCardSchema.parse({
      suit,
      rank: RANK_BY_FULL_NAME.get(rankName),
    }),
  );
}

const findCard = (container: Locator, card: StandardPlayingCard) =>
  container.locator(
    `[data-suit="${card.suit}"][data-rank="${RANK_FULL_NAME[card.rank]}"]`,
  );

const formatCards = (cards: StandardPlayingCard[]) =>
  cards
    .map((card) => `${RANK_FULL_NAME[card.rank]} of ${card.suit}`)
    .join(', ');

// The table sits in an inert tab while smaller screens show the hand, which
// hides it from role queries, so it's read through its markup
const getDiscardPile = (page: Page) =>
  page.locator('section[aria-label="Discard pile"]');

const getPlayersList = (page: Page) => page.locator('ol[aria-label="Players"]');

/** Top-first, as the rules read the pile. */
const readDiscardCards = async (page: Page) =>
  (await readCards(getDiscardPile(page))).reverse();

async function readUserMoveStatus(page: Page): Promise<string | null> {
  const [status] = await page
    .getByRole('status')
    .filter({ hasText: USER_MOVE_STATUS })
    .allTextContents();
  return status?.trim() ?? null;
}

/** Changes whenever a move lands. */
async function getTableFingerprint(page: Page): Promise<string> {
  const [status, players, discardPile] = await Promise.all([
    page.getByRole('status').allTextContents(),
    getPlayersList(page).allTextContents(),
    getDiscardPile(page).allTextContents(),
  ]);
  return [...status, ...players, ...discardPile].join('|');
}

async function getGameSnapshot(players: Player[]): Promise<string> {
  const snapshots = await Promise.all(
    players.map(async ({ page, label }) => {
      const handCards = await readCards(
        page.locator('ol[aria-label="Your hand"]'),
      );
      const [discardPile] = await getDiscardPile(page).allTextContents();
      const [playerTags] = await getPlayersList(page).allTextContents();
      const errorToast = await getErrorToastMessage(page);
      return [
        `  ${label}:`,
        `    Status: ${(await page.getByRole('status').allTextContents()).join(' / ')}`,
        `    Hand: [${formatCards(handCards)}]`,
        `    Discard pile: ${discardPile?.trim()}`,
        `    Players: ${playerTags?.trim()}`,
        ...(errorToast ? [`    !! Error toast: ${errorToast}`] : []),
      ].join('\n');
    }),
  );
  return snapshots.join('\n');
}

/** Smaller screens show the table and the hand in separate tabs. */
async function showTab(page: Page, name: 'Table' | 'Hand'): Promise<void> {
  const tab = page.getByRole('tab', { name });
  if (
    (await tab.isVisible()) &&
    (await tab.getAttribute('aria-selected')) !== 'true'
  ) {
    await tab.click();
  }
}

function pickCards(
  cards: StandardPlayingCard[],
  discardCards: StandardPlayingCard[],
  { pickCards: pickPlayerCards }: Player,
): StandardPlayingCard[] {
  const playableCards = cards.filter(({ rank }) =>
    canPlayRank(rank, discardCards),
  );
  return playableCards.length > 0 ? pickPlayerCards(playableCards) : [];
}

async function clickCards(
  container: Locator,
  cards: StandardPlayingCard[],
): Promise<void> {
  for (const card of cards) {
    await findCard(container, card).click({ timeout: 5_000 });
  }
}

async function swapAndConfirm(page: Page): Promise<void> {
  await expect(
    page
      .getByRole('status')
      .filter({ hasText: 'Swap your cards, then confirm' }),
  ).toBeAttached({ timeout: 15_000 });
  await showTab(page, 'Hand');

  const hand = page.getByRole('list', { name: 'Your hand' });
  const tableCards = page.getByRole('region', { name: 'Your table cards' });
  const [handCard] = await readCards(hand);
  const [faceUpCard] = await readCards(tableCards);
  if (!handCard || !faceUpCard) throw new Error('No cards dealt to swap');

  await findCard(hand, handCard).click();
  await findCard(tableCards, faceUpCard).click();
  await expect(findCard(hand, faceUpCard)).toBeVisible();
  await expect(findCard(tableCards, handCard)).toBeVisible();

  const confirmButton = page.getByRole('button', { name: 'Confirm Cards' });
  await confirmButton.click();
  await expect(confirmButton).toBeHidden({ timeout: 15_000 });
}

/** On smaller screens toasts cover the tabs, and a click retried over one pauses it. */
async function closeToasts(page: Page): Promise<void> {
  const closeButtons = page.getByRole('button', { name: 'Close toast' });
  for (let remaining = await closeButtons.count(); remaining > 0; remaining--) {
    await closeButtons.first().click();
    await expect(closeButtons).toHaveCount(remaining - 1);
  }
}

async function takeTurn(player: Player, coverage: Coverage): Promise<void> {
  const { page } = player;
  await closeToasts(page);
  const status = await readUserMoveStatus(page);
  const fingerprint = await getTableFingerprint(page);

  switch (status) {
    case 'Your turn: draw from the deck': {
      await showTab(page, 'Table');
      await page
        .getByRole('button', { name: /^Draw from the deck/ })
        .click({ timeout: 5_000 });
      break;
    }
    case "You can't play: pick up the discard pile": {
      await showTab(page, 'Table');
      await page
        .getByRole('button', { name: /^Pick up the discard pile/ })
        .click({ timeout: 5_000 });
      coverage.pileTakes++;
      break;
    }
    case 'Your turn: play from your hand': {
      await showTab(page, 'Hand');
      const hand = page.getByRole('list', { name: 'Your hand' });
      const cards = pickCards(
        await readCards(hand),
        await readDiscardCards(page),
        player,
      );
      if (cards.length === 0) {
        throw new Error('Asked to play from the hand with nothing playable');
      }
      await clickCards(hand, cards);
      await page
        .getByRole('button', { name: 'Play Cards', exact: true })
        .click({ timeout: 5_000 });
      break;
    }
    case 'Your turn: play a face-up card': {
      await showTab(page, 'Hand');
      const faceUpCards = page.getByRole('region', {
        name: 'Your face-up cards',
      });
      const cards = await readCards(faceUpCards);
      // A face-up card that can't go on the pile is picked up with it
      const playableCards = pickCards(
        cards,
        await readDiscardCards(page),
        player,
      );
      await clickCards(
        faceUpCards,
        playableCards.length > 0 ? playableCards : cards.slice(0, 1),
      );
      await page
        .getByRole('button', { name: 'Play Cards', exact: true })
        .click({ timeout: 5_000 });
      coverage.faceUpPlays++;
      break;
    }
    case 'Your turn: turn over a face-down card': {
      await showTab(page, 'Hand');
      await page
        .getByRole('region', { name: 'Your face-down cards' })
        .getByRole('button', { name: /^Face-down card/ })
        .first()
        .click({ timeout: 5_000 });
      await page
        .getByRole('button', { name: 'Play Card', exact: true })
        .click({ timeout: 5_000 });
      coverage.faceDownPlays++;
      break;
    }
    default:
      throw new Error(`No move for the turn status "${status}"`);
  }

  await expect
    .poll(() => getTableFingerprint(page), {
      timeout: 15_000,
      intervals: [50],
    })
    .not.toBe(fingerprint);
}

// A click that can't land fails with the game snapshot, rather than at the test timeout
test.use({ actionTimeout: 10_000 });

test('simulates a full 2-player game of Shithead to completion', async ({
  browser,
  isMobile,
}) => {
  // Smaller screens swipe between the table and hand tabs most turns, and
  // each click waits about 1.5s for the swipe to settle, which made games
  // outlast the test timeout. Yaniv's test still plays through the swipe
  const contextOptions = isMobile ? { reducedMotion: 'reduce' as const } : {};
  const hostPage = await (await browser.newContext(contextOptions)).newPage();
  const guestPage = await (await browser.newContext(contextOptions)).newPage();

  await hostPage.goto('/shithead');
  await hostPage.waitForURL(/\/shithead\/[A-Z0-9]+/, { timeout: 15_000 });
  await joinLobby(guestPage, hostPage.url());

  await hostPage.getByRole('switch', { name: 'Ready' }).click();
  const startGameButton = hostPage.getByRole('button', { name: 'Start Game' });
  await startGameButton.waitFor({ state: 'visible', timeout: 15_000 });
  await startGameButton.click();

  const players: Player[] = [
    { page: hostPage, label: 'Host (good)', pickCards: pickGoodPlayerCards },
    { page: guestPage, label: 'Guest (helper)', pickCards: pickHelperCards },
  ];
  const coverage: Coverage = {
    pileTakes: 0,
    faceUpPlays: 0,
    faceDownPlays: 0,
    isBurnSeen: false,
  };

  // Each burn is announced on every screen
  Promise.any(
    players.map(({ page }) =>
      page
        .getByText(/burns? the discard pile with/)
        .first()
        .waitFor({ state: 'attached', timeout: 0 }),
    ),
  ).then(
    () => {
      coverage.isBurnSeen = true;
    },
    () => {},
  );

  await Promise.all(players.map(({ page }) => swapAndConfirm(page)));

  const gameOverLink = { name: 'Pick Another Game' } as const;
  const gameOver = Promise.race(
    players.map(({ page }) =>
      page
        .getByRole('link', gameOverLink)
        .waitFor({ state: 'visible', timeout: 0 }),
    ),
  ).then(() => 'gameOver' as const);

  for (let turn = 0; turn < MAX_TURNS; turn++) {
    let nextMove: 'gameOver' | Player;
    try {
      nextMove = await Promise.race([
        gameOver,
        ...players.map((player) =>
          player.page
            .getByRole('status')
            .filter({ hasText: USER_MOVE_STATUS })
            .waitFor({ state: 'attached', timeout: 15_000 })
            .then(() => player),
        ),
      ]);
    } catch (error) {
      throw new Error(
        `No player had a move at turn ${turn}: ${error instanceof Error ? error.message : error}\n\n${await getGameSnapshot(players)}`,
      );
    }

    if (nextMove === 'gameOver') {
      for (const { page } of players) {
        await expect(page.getByRole('link', gameOverLink)).toBeVisible({
          timeout: 15_000,
        });
        await expect(
          page.getByRole('list', { name: 'Win order' }).getByRole('listitem'),
        ).toHaveCount(players.length);
      }

      expect(coverage.pileTakes, 'picked up the discard pile').toBeGreaterThan(
        0,
      );
      expect(coverage.isBurnSeen, 'burned the discard pile').toBe(true);
      expect(coverage.faceUpPlays, 'played a face-up card').toBeGreaterThan(0);
      expect(
        coverage.faceDownPlays,
        'turned over a face-down card',
      ).toBeGreaterThan(0);
      return;
    }

    try {
      await takeTurn(nextMove, coverage);
    } catch (error) {
      throw new Error(
        `${nextMove.label}'s move failed at turn ${turn}: ${error instanceof Error ? error.message : error}\n\n${await getGameSnapshot(players)}`,
      );
    }

    for (const { page, label } of players) {
      const errorToast = await getErrorToastMessage(page);
      if (errorToast) {
        throw new Error(
          `Error toast on ${label} at turn ${turn}: "${errorToast}"\n\n${await getGameSnapshot(players)}`,
        );
      }
    }
  }

  throw new Error(
    `Game did not finish within ${MAX_TURNS} turns\n\n${await getGameSnapshot(players)}`,
  );
});
