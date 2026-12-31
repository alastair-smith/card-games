import type { Meta, StoryObj } from '@storybook/nextjs-vite';
import { ToggleVisibilityButton } from '~/components/toggle-visibility-button';
import { PlayingCard } from '~/components/ui/playing-card';
import { Rank, Suit, standardDeck } from '~/types/cards';
import { HandBox, HandLayout } from './hand-layout';

const meta = {
  title: 'Games / Shithead / Hand Box',
  component: HandBox,
  parameters: { containerSize: 'fullWidth' },
  args: {
    title: 'Your hand',
    isUserActing: false,
    children: (
      <div className='flex flex-wrap justify-center gap-2 text-lg'>
        <PlayingCard card={{ suit: Suit.CLUBS, rank: Rank.FOUR }} border />
        <PlayingCard card={{ suit: Suit.HEARTS, rank: Rank.NINE }} border />
        <PlayingCard card={{ suit: Suit.SPADES, rank: Rank.QUEEN }} border />
      </div>
    ),
  },
  // The layout sets the colour the box pulses in
  decorators: [
    (Story) => (
      <HandLayout color='cyan' className='h-80'>
        <Story />
      </HandLayout>
    ),
  ],
} satisfies Meta<typeof HandBox>;

export default meta;

type Story = StoryObj<typeof meta>;

export const Default: Story = {};

/** The player's move is in this box. */
export const UserActing: Story = { args: { isUserActing: true } };

export const WithHeaderAction: Story = {
  args: {
    headerAction: (
      <ToggleVisibilityButton isHandHidden={false} onClick={() => {}} />
    ),
  },
};

/** More cards than fit, so the box scrolls. */
export const Scrolling: Story = {
  args: {
    className: 'flex-1',
    children: (
      <div className='flex flex-wrap justify-center gap-2 text-lg'>
        {standardDeck.map((card) => (
          <PlayingCard key={`${card.suit}-${card.rank}`} card={card} border />
        ))}
      </div>
    ),
  },
};

/** Cards that always fit, so they can animate past the box's edge. */
export const NotScrollable: Story = {
  args: { className: 'flex-1', isScrollable: false },
};
