'use client';

import { ArrowLeftIcon, ArrowRightIcon } from 'lucide-react';
import { Children, type ReactNode } from 'react';
import { Button } from '~/components/ui/button';
import {
  Carousel,
  CarouselContent,
  CarouselItem,
  useCarousel,
} from '~/components/ui/carousel';
import {
  Dialog,
  DialogClose,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
} from '~/components/ui/dialog';
import { type GameType, gameDisplayName } from '~/types/game';

export function HowToSlide({
  title,
  children,
}: {
  title: string;
  children: ReactNode;
}) {
  return (
    <section className='flex flex-col gap-1'>
      <h3 className='text-base/relaxed font-semibold'>{title}</h3>
      {children}
    </section>
  );
}

function SlideNav({
  slideCount,
  lastSlideAction,
}: {
  slideCount: number;
  lastSlideAction: ReactNode;
}) {
  const { scrollPrev, scrollNext, canScrollPrev, selectedIndex } =
    useCarousel();

  const isLast = selectedIndex === slideCount - 1;

  return (
    // Fixed thirds so the counter stays centred as the side buttons come and go.
    <div className='grid grid-cols-3 items-center w-full'>
      <div className='justify-self-start'>
        {canScrollPrev && (
          <Button variant='secondary' size='sm' onClick={scrollPrev}>
            <ArrowLeftIcon /> Previous
          </Button>
        )}
      </div>
      <span
        aria-live='polite'
        className='justify-self-center text-sm text-muted-foreground'
      >
        {selectedIndex + 1} of {slideCount}
      </span>
      <div className='justify-self-end'>
        {isLast ? (
          lastSlideAction
        ) : (
          <Button variant='secondary' size='sm' onClick={scrollNext}>
            Next <ArrowRightIcon />
          </Button>
        )}
      </div>
    </div>
  );
}

/** A "How to play" button opening the game's rules, one slide at a time. */
export function HowToDialog({
  gameType,
  children,
}: {
  gameType: GameType;
  children: ReactNode;
}) {
  const title = `How to play ${gameDisplayName[gameType]}`;
  const slideCount = Children.count(children);

  return (
    <Dialog>
      <DialogTrigger asChild>
        <Button size='sm' variant='secondary'>
          How to play
        </Button>
      </DialogTrigger>
      <DialogContent
        className='sm:max-w-4xl max-h-[90dvh] flex flex-col overflow-hidden'
        aria-describedby={undefined}
      >
        <DialogHeader>
          <DialogTitle>{title}</DialogTitle>
        </DialogHeader>

        <Carousel
          aria-label={title}
          className='flex flex-1 flex-col gap-4 w-full min-h-0'
        >
          <div className='flex-1 min-h-0 overflow-y-auto'>
            <CarouselContent>
              {Children.map(children, (slide, index) => (
                <CarouselItem aria-label={`${index + 1} of ${slideCount}`}>
                  {slide}
                </CarouselItem>
              ))}
            </CarouselContent>
          </div>
          <SlideNav
            slideCount={slideCount}
            lastSlideAction={
              <DialogClose asChild>
                <Button size='sm'>Close</Button>
              </DialogClose>
            }
          />
        </Carousel>
      </DialogContent>
    </Dialog>
  );
}
