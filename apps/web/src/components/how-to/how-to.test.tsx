import { fireEvent, render, screen } from '@testing-library/react';
import type { ComponentProps, ReactNode } from 'react';
import { describe, expect, test, vi } from 'vitest';
import { GameType } from '~/types/game';
import { HowToDialog, HowToSlide } from '.';

// Embla needs real layout, so stub the carousel with a context-backed fake that
// advances the selected slide synchronously when scrollPrev/scrollNext is called.
const SLIDE_TOTAL = 3;

vi.mock('~/components/ui/carousel', async () => {
  const { Children, createContext, useContext, useState } = await import(
    'react'
  );

  type CarouselContextValue = {
    scrollPrev: () => void;
    scrollNext: () => void;
    canScrollPrev: boolean;
    canScrollNext: boolean;
    selectedIndex: number;
    slideCount: number;
  };

  const Context = createContext<CarouselContextValue | null>(null);

  function useCarousel() {
    const context = useContext(Context);
    if (!context) {
      throw new Error('useCarousel must be used within a <Carousel />');
    }
    return context;
  }

  function Carousel({ children, ...props }: ComponentProps<'section'>) {
    const [index, setIndex] = useState(0);
    const value: CarouselContextValue = {
      selectedIndex: index,
      slideCount: SLIDE_TOTAL,
      canScrollPrev: index > 0,
      canScrollNext: index < SLIDE_TOTAL - 1,
      scrollPrev: () => setIndex((current) => Math.max(0, current - 1)),
      scrollNext: () =>
        setIndex((current) => Math.min(SLIDE_TOTAL - 1, current + 1)),
    };

    return (
      // aria-label is forwarded via props, making this a labelled region.
      <Context.Provider value={value}>
        <section {...props}>{children}</section>
      </Context.Provider>
    );
  }

  // Render only the selected slide, mirroring what the user actually sees, so
  // content assertions reflect the active slide rather than the whole deck.
  function CarouselContent({ children }: { children: ReactNode }) {
    const { selectedIndex } = useCarousel();
    return <div>{Children.toArray(children)[selectedIndex]}</div>;
  }

  return {
    Carousel,
    CarouselContent,
    CarouselItem: ({ children, ...props }: ComponentProps<'div'>) => (
      <div {...props}>{children}</div>
    ),
    useCarousel,
  };
});

function openHowTo() {
  render(
    <HowToDialog gameType={GameType.YANIV}>
      <HowToSlide title='Summary'>
        <p>Summary content</p>
      </HowToSlide>
      <HowToSlide title='Taking a turn'>
        <p>Turn content</p>
      </HowToSlide>
      <HowToSlide title='Scoring'>
        <p>Scoring content</p>
      </HowToSlide>
    </HowToDialog>,
  );
  fireEvent.click(screen.getByRole('button', { name: 'How to play' }));
}

function goToLastSlide() {
  for (let slide = 1; slide < SLIDE_TOTAL; slide++) {
    fireEvent.click(screen.getByRole('button', { name: 'Next' }));
  }
}

describe('HowToDialog', () => {
  test('shows the game in the title when opened', () => {
    openHowTo();
    expect(
      screen.getByRole('heading', { name: 'How to play Yaniv' }),
    ).toBeInTheDocument();
  });

  describe('on the first slide', () => {
    test('shows its title and content', () => {
      openHowTo();
      expect(
        screen.getByRole('heading', { name: 'Summary' }),
      ).toBeInTheDocument();
      expect(screen.getByText('Summary content')).toBeInTheDocument();
    });

    test('counts the slides from 1', () => {
      openHowTo();
      expect(screen.getByText('1 of 3')).toBeInTheDocument();
    });

    test('announces the current slide position politely', () => {
      openHowTo();
      expect(screen.getByText('1 of 3')).toHaveAttribute('aria-live', 'polite');
    });

    test('offers Next but not Previous', () => {
      openHowTo();
      expect(screen.getByRole('button', { name: 'Next' })).toBeInTheDocument();
      expect(
        screen.queryByRole('button', { name: 'Previous' }),
      ).not.toBeInTheDocument();
    });
  });

  describe('moving between slides', () => {
    test('shows the next slide and updates the count', () => {
      openHowTo();
      fireEvent.click(screen.getByRole('button', { name: 'Next' }));
      expect(screen.getByText('Turn content')).toBeInTheDocument();
      expect(screen.getByText('2 of 3')).toBeInTheDocument();
    });

    test('goes back to the first slide', () => {
      openHowTo();
      fireEvent.click(screen.getByRole('button', { name: 'Next' }));
      fireEvent.click(screen.getByRole('button', { name: 'Previous' }));
      expect(screen.getByText('Summary content')).toBeInTheDocument();
      expect(screen.getByText('1 of 3')).toBeInTheDocument();
    });
  });

  describe('on the last slide', () => {
    test('shows Close instead of Next', () => {
      openHowTo();
      goToLastSlide();
      expect(screen.getByText('Scoring content')).toBeInTheDocument();
      expect(
        screen.queryByRole('button', { name: 'Next' }),
      ).not.toBeInTheDocument();
      // Beside the dialog's own X close button
      expect(screen.getAllByRole('button', { name: 'Close' })).toHaveLength(2);
    });
  });
});
