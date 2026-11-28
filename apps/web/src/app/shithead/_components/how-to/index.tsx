import {
  HowToDialog as HowToDialogBase,
  HowToSlide,
} from '~/components/how-to';
import {
  Table,
  TableBody,
  TableCaption,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from '~/components/ui/table';
import { Rank, type StandardPlayingCard, Suit } from '~/types/cards';
import { GameType } from '~/types/game';
import { MAX_PLAYERS, MIN_PLAYERS } from '~/types/games/shithead';
import { ShitheadPlayingCard } from '../shithead-playing-card';

function SummarySlide() {
  return (
    <HowToSlide title='Summary'>
      <p>
        Shithead is a game for {MIN_PLAYERS} to {MAX_PLAYERS} players where you
        race to get rid of all your cards. Each player is dealt 3 cards face
        down, 3 face up on top of them, and 3 in their hand.
      </p>
      <p>
        Before the first turn, everyone can swap any of their hand cards with
        their face-up cards, as often as they like. Confirm when you&apos;re
        done, and the game starts once everyone has.
      </p>
      <p>
        Take turns playing cards that match or beat the top of the discard pile.
        Magic cards bend the rules, and burning removes the discard cards from
        the game.
      </p>
      <p>
        Once you have no cards left you&apos;re out. The game ends when only one
        player still has cards, and they come last.
      </p>
    </HowToSlide>
  );
}

function TakingATurnSlide() {
  return (
    <HowToSlide title='Taking a turn'>
      <p>The host goes first, then turns go round the players in order.</p>
      <ol className='list-decimal list-inside flex flex-col gap-1'>
        <li>
          <span className='font-medium'>
            Play one card, or several matching cards
          </span>{' '}
          such as three 8s. They must match or beat the top of the pile, where 2
          is lowest and Ace highest. Any card goes on an empty pile, and if you
          can play, you must.
        </li>
        <li>
          <span className='font-medium'>Draw back up to 3 cards</span> while the
          deck lasts.
        </li>
      </ol>
      <p>If you can&apos;t play, pick up the whole pile.</p>
      <p>
        Play from your hand first, then your face-up cards, then your face-down
        cards, turned over without looking. On the table, a card that can&apos;t
        go down is picked up with the pile.
      </p>
    </HowToSlide>
  );
}

const MAGIC_CARDS = [
  {
    card: { rank: Rank.TWO, suit: Suit.CLUBS },
    effect:
      'Plays on any card and brings the pile back down to the lowest card, so the next player can play any card.',
  },
  {
    card: { rank: Rank.FIVE, suit: Suit.HEARTS },
    effect:
      'Plays on any card and is invisible: the next player plays on the card under it.',
  },
  {
    card: { rank: Rank.SEVEN, suit: Suit.SPADES },
    effect: 'The next card must be a 7 or lower.',
  },
  {
    card: { rank: Rank.TEN, suit: Suit.DIAMONDS },
    effect:
      'Plays on any card and burns the pile out of the game. You then play again.',
  },
] as const satisfies { card: StandardPlayingCard; effect: string }[];

function MagicCardsSlide() {
  return (
    <HowToSlide title='Magic cards'>
      <Table rootClassName='overflow-x-clip'>
        <TableCaption className='sr-only'>
          What each magic card does
        </TableCaption>
        <TableHeader>
          <TableRow>
            <TableHead>Card</TableHead>
            <TableHead>Effect</TableHead>
          </TableRow>
        </TableHeader>
        <TableBody>
          {MAGIC_CARDS.map(({ card, effect }) => (
            <TableRow key={card.rank}>
              <TableCell className='text-xs'>
                <ShitheadPlayingCard card={card} border />
              </TableCell>
              <TableCell>{effect}</TableCell>
            </TableRow>
          ))}
        </TableBody>
      </Table>
    </HowToSlide>
  );
}

export function HowToDialog() {
  return (
    <HowToDialogBase gameType={GameType.SHITHEAD}>
      <SummarySlide />
      <TakingATurnSlide />
      <MagicCardsSlide />
    </HowToDialogBase>
  );
}
