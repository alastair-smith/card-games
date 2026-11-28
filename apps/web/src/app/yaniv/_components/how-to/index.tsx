import { ClubIcon, DiamondIcon, HeartIcon, SpadeIcon } from 'lucide-react';
import {
  HowToDialog as HowToDialogBase,
  HowToSlide,
} from '~/components/how-to';
import { PlayingCard } from '~/components/ui/playing-card';
import {
  Table,
  TableBody,
  TableCaption,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from '~/components/ui/table';
import {
  JOKER_RANK,
  JokerSuit,
  Rank,
  Suit,
  suitColorClass,
} from '~/types/cards';
import { GameType } from '~/types/game';
import { cn } from '~/utils/cn';

function OverviewSlide() {
  return (
    <HowToSlide title='Summary'>
      <p>
        Yaniv is a fast card game where the smallest hand wins. Shed your cards,
        and draw carefully from the deck or discard pile to make your hand total
        as small as possible.
      </p>
      <p>
        The moment your hand drops to 7 or less, you can call &apos;Yaniv&apos;
        to signal the end of the round and score zero for the round. But call
        too soon and a rival with an even lower hand can steal the zero-points
        bonus and leave you with a penalty instead.
      </p>
      <p>
        Once a player reaches a total score over 100 the game ends and the
        player with the lowest total score wins!
      </p>
    </HowToSlide>
  );
}

function CardValuesSlide() {
  return (
    <HowToSlide title='Card values'>
      <Table rootClassName='overflow-x-clip'>
        <TableCaption className='sr-only'>Points per card</TableCaption>
        <TableHeader>
          <TableRow>
            <TableHead>Card</TableHead>
            <TableHead className='text-center'>Value</TableHead>
          </TableRow>
        </TableHeader>
        <TableBody>
          <TableRow>
            <TableCell className='flex flex-wrap gap-2 items-center text-xs'>
              <PlayingCard
                card={{ rank: JOKER_RANK, suit: JokerSuit.RED }}
                border
              />
              <PlayingCard
                card={{ rank: JOKER_RANK, suit: JokerSuit.BLACK }}
                border
              />
            </TableCell>
            <TableCell className='text-center'>0</TableCell>
          </TableRow>
          <TableRow>
            <TableCell className='flex flex-wrap gap-2 items-center text-xs'>
              <PlayingCard
                card={{ rank: Rank.ACE, suit: Suit.DIAMONDS }}
                border
              />
              <PlayingCard card={{ rank: Rank.ACE, suit: Suit.CLUBS }} border />
              <PlayingCard
                card={{ rank: Rank.ACE, suit: Suit.HEARTS }}
                border
              />
              <PlayingCard
                card={{ rank: Rank.ACE, suit: Suit.SPADES }}
                border
              />
            </TableCell>
            <TableCell className='text-center'>1</TableCell>
          </TableRow>
          <TableRow>
            <TableCell className='flex flex-wrap gap-2 items-center text-xs'>
              <PlayingCard card={{ rank: Rank.TWO, suit: Suit.CLUBS }} border />
              <PlayingCard
                card={{ rank: Rank.THREE, suit: Suit.DIAMONDS }}
                border
              />
              <PlayingCard
                card={{ rank: Rank.FOUR, suit: Suit.SPADES }}
                border
              />
              <PlayingCard
                card={{ rank: Rank.FIVE, suit: Suit.HEARTS }}
                border
              />
              <PlayingCard card={{ rank: Rank.SIX, suit: Suit.CLUBS }} border />
              <PlayingCard
                card={{ rank: Rank.SEVEN, suit: Suit.DIAMONDS }}
                border
              />
              <PlayingCard
                card={{ rank: Rank.EIGHT, suit: Suit.SPADES }}
                border
              />
              <PlayingCard
                card={{ rank: Rank.NINE, suit: Suit.HEARTS }}
                border
              />
              <PlayingCard card={{ rank: Rank.TEN, suit: Suit.CLUBS }} border />
            </TableCell>
            <TableCell className='text-center'>Face value</TableCell>
          </TableRow>
          <TableRow>
            <TableCell className='flex flex-wrap gap-2 items-center text-xs'>
              <PlayingCard
                card={{ rank: Rank.JACK, suit: Suit.DIAMONDS }}
                border
              />
              <PlayingCard
                card={{ rank: Rank.QUEEN, suit: Suit.SPADES }}
                border
              />
              <PlayingCard
                card={{ rank: Rank.KING, suit: Suit.HEARTS }}
                border
              />
            </TableCell>
            <TableCell className='text-center'>10</TableCell>
          </TableRow>
        </TableBody>
      </Table>
    </HowToSlide>
  );
}

function TakingATurnSlide() {
  return (
    <HowToSlide title='Taking a turn'>
      <ol className='list-decimal list-inside flex flex-col gap-1'>
        <li>
          <span className='font-medium'>
            Play one or more cards from your hand.
          </span>
          <ul className='list-disc list-inside ml-4 mt-0.5 flex flex-col gap-0.5'>
            <li>Any single card.</li>
            <li>
              Multiple cards of the same number. For example:{' '}
              <span
                className={cn(
                  'inline-flex items-center gap-0.5 font-bold',
                  suitColorClass.hearts,
                )}
              >
                7
                <HeartIcon fill='currentColor' size={12} aria-label='hearts' />
              </span>
              ,{' '}
              <span
                className={cn(
                  'inline-flex items-center gap-0.5 font-bold',
                  suitColorClass.clubs,
                )}
              >
                7
                <ClubIcon fill='currentColor' size={12} aria-label='clubs' />
              </span>
              ,{' '}
              <span
                className={cn(
                  'inline-flex items-center gap-0.5 font-bold',
                  suitColorClass.diamonds,
                )}
              >
                7
                <DiamondIcon
                  fill='currentColor'
                  size={12}
                  aria-label='diamonds'
                />
              </span>
              .
            </li>
            <li>
              A run of 3 or more cards with matching suit. For example:{' '}
              <span
                className={cn(
                  'inline-flex items-center gap-0.5 font-bold',
                  suitColorClass.hearts,
                )}
              >
                8
                <HeartIcon fill='currentColor' size={12} aria-label='hearts' />
              </span>
              ,{' '}
              <span
                className={cn(
                  'inline-flex items-center gap-0.5 font-bold',
                  suitColorClass.hearts,
                )}
              >
                9
                <HeartIcon fill='currentColor' size={12} aria-label='hearts' />
              </span>
              ,{' '}
              <span
                className={cn(
                  'inline-flex items-center gap-0.5 font-bold',
                  suitColorClass.hearts,
                )}
              >
                10
                <HeartIcon fill='currentColor' size={12} aria-label='hearts' />
              </span>
              .
            </li>
            <li>
              A run can be bridged by using jokers inside of it. But they
              can&apos;t be used on the ends. For example:{' '}
              <span
                className={cn(
                  'inline-flex items-center gap-0.5 font-bold',
                  suitColorClass.clubs,
                )}
              >
                4
                <ClubIcon fill='currentColor' size={12} aria-label='clubs' />
              </span>
              ,{' '}
              <span
                className={cn(
                  'inline-flex items-center gap-0.5 font-bold',
                  suitColorClass.clubs,
                )}
              >
                Joker
              </span>
              ,{' '}
              <span
                className={cn(
                  'inline-flex items-center gap-0.5 font-bold',
                  suitColorClass.clubs,
                )}
              >
                6
                <ClubIcon fill='currentColor' size={12} aria-label='clubs' />
              </span>
            </li>
            <li>
              A run of 2 cards can be played when extending from the discard
              card. For example:{' '}
              <span
                className={cn(
                  'inline-flex items-center gap-0.5 font-bold',
                  suitColorClass.spades,
                )}
              >
                3
                <SpadeIcon fill='currentColor' size={12} aria-label='spades' />
              </span>
              ,{' '}
              <span
                className={cn(
                  'inline-flex items-center gap-0.5 font-bold',
                  suitColorClass.spades,
                )}
              >
                2
                <SpadeIcon fill='currentColor' size={12} aria-label='spades' />
              </span>
              when the discard card is{' '}
              <span
                className={cn(
                  'inline-flex items-center gap-0.5 font-bold',
                  suitColorClass.spades,
                )}
              >
                A
                <SpadeIcon fill='currentColor' size={12} aria-label='spades' />
              </span>
              .
            </li>
          </ul>
        </li>
        <li>
          <span className='font-medium'>
            Draw a card from either the top of the deck or discard pile.
          </span>
          <ul className='list-disc list-inside ml-4 mt-0.5'>
            <li>
              If you play a card matching the number of the top discard, you may
              skip drawing entirely. For example, if the top discard is{' '}
              <span
                className={cn(
                  'inline-flex items-center gap-0.5 font-bold',
                  suitColorClass.diamonds,
                )}
              >
                4
                <DiamondIcon
                  fill='currentColor'
                  size={12}
                  aria-label='diamonds'
                />
              </span>{' '}
              and you play a{' '}
              <span
                className={cn(
                  'inline-flex items-center gap-0.5 font-bold',
                  suitColorClass.clubs,
                )}
              >
                4
                <ClubIcon fill='currentColor' size={12} aria-label='clubs' />
              </span>
              , you may end your turn immediately.
            </li>
            <li>
              If you draw a card that matches the number of the last card you
              played, you can instantly play the card.
            </li>
          </ul>
        </li>
      </ol>
    </HowToSlide>
  );
}

function CallingYanivSlide() {
  return (
    <HowToSlide title='Calling Yaniv'>
      <p>
        At the end of your turn, if your hand totals 7 or less, you can call
        &apos;Yaniv&apos; to signal the end of the round. Every other player
        then gets one final turn.
      </p>
      <p>
        Be careful calling &apos;Yaniv&apos; with a high hand total as you will
        get penalised if someone else calls it with a lower total.
      </p>
    </HowToSlide>
  );
}

function ScoringSlide() {
  return (
    <HowToSlide title='Scoring'>
      <ul className='list-disc list-inside flex flex-col gap-1'>
        <li>
          At the end of each round each player scores the total value of cards
          left in their hand.
        </li>
        <li>
          The Yaniv caller with the lowest value scores 0. Other players who
          also called Yaniv score 25 instead.
        </li>
        <li>
          The first time your total score reaches exactly 50 it halves to 25.
          The same happens for when you first get exactly 100.
        </li>
        <li>
          The game ends when any player reaches 100 or more. And the player with
          the lowest total score wins.
        </li>
      </ul>
    </HowToSlide>
  );
}

export function HowToDialog() {
  return (
    <HowToDialogBase gameType={GameType.YANIV}>
      <OverviewSlide />
      <TakingATurnSlide />
      <CardValuesSlide />
      <CallingYanivSlide />
      <ScoringSlide />
    </HowToDialogBase>
  );
}
