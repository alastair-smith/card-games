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
        Take turns playing cards that match or beat the top of the discard pile.
        Magic cards bend the rules, and a burn clears the pile away.
      </p>
      <p>
        Once you have no cards left you&apos;re out. The game ends when only one
        player still has cards, and they come last.
      </p>
    </HowToSlide>
  );
}

function SwappingSlide() {
  return (
    <HowToSlide title='Swapping cards'>
      <p>
        Before the first turn, everyone swaps at the same time. Switch any of
        your hand cards with your face-up cards, as often as you like. Everyone
        can see each other&apos;s face-up cards change as they swap.
      </p>
      <p>
        Confirm when you&apos;re done, whether or not you swapped anything. Once
        confirmed your cards are locked in, and the game starts when everyone
        has confirmed.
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
            Play one card, or several matching cards such as three 8s.
          </span>
          <ul className='list-disc list-inside ml-4 mt-0.5 flex flex-col gap-0.5'>
            <li>
              They must match or beat the top of the discard pile, unless a
              magic card says otherwise. Any card can go on an empty pile.
            </li>
            <li>
              From lowest to highest: 2, 3, 4, 5, 6, 7, 8, 9, 10, Jack, Queen,
              King, Ace.
            </li>
            <li>If you can play, you must.</li>
          </ul>
        </li>
        <li>
          <span className='font-medium'>Draw back up to 3 cards.</span>
          <ul className='list-disc list-inside ml-4 mt-0.5'>
            <li>
              Once the deck runs out, nobody draws and hands can drop below 3.
            </li>
          </ul>
        </li>
      </ol>
      <p>
        If you can&apos;t play, choose the discard pile to pick it all up into
        your hand. The next player then plays onto an empty pile.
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
    effect: 'Plays on any card and burns the pile.',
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
      <p>
        The symbol in the corner of each magic card shows what it does. Several
        5s in a row are all invisible, and a 5 on a 7 keeps the 7&apos;s effect
        going.
      </p>
    </HowToSlide>
  );
}

function BurningSlide() {
  return (
    <HowToSlide title='Burning the pile'>
      <p>
        A burn takes every card in the discard pile out of the game. It happens
        when:
      </p>
      <ul className='list-disc list-inside flex flex-col gap-1'>
        <li>Someone plays a 10.</li>
        <li>
          Four matching cards, such as four Queens, land in a row across any
          number of plays and players. 5s in between don&apos;t break the run.
        </li>
      </ul>
      <p>
        Whoever burnt the pile draws back up, then plays again onto the empty
        pile.
      </p>
    </HowToSlide>
  );
}

function PlayingOutSlide() {
  return (
    <HowToSlide title='Playing out your cards'>
      <p>Play from one place at a time, in this order:</p>
      <ol className='list-decimal list-inside flex flex-col gap-1'>
        <li>
          <span className='font-medium'>Your hand</span>, while you have any
          cards in it.
        </li>
        <li>
          <span className='font-medium'>Your face-up cards</span>, once your
          hand is empty. If none of them can be played, still play one, or
          several matching cards, and pick them up along with the discard pile.
        </li>
        <li>
          <span className='font-medium'>Your face-down cards</span>, once the
          rest are gone. Turn one over without knowing what it is. If it
          can&apos;t be played, pick it up along with the discard pile.
        </li>
      </ol>
      <p>
        So on the table, you pick up by playing a card that can&apos;t go down,
        rather than by choosing the discard pile. Picking up puts cards back in
        your hand, so play those before going back to the table.
      </p>
    </HowToSlide>
  );
}

export function HowToDialog() {
  return (
    <HowToDialogBase gameType={GameType.SHITHEAD}>
      <SummarySlide />
      <SwappingSlide />
      <TakingATurnSlide />
      <MagicCardsSlide />
      <BurningSlide />
      <PlayingOutSlide />
    </HowToDialogBase>
  );
}
