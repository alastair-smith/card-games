import { useEffect, useState } from 'react';
import { Button } from '~/components/ui/button';
import {
  readScale,
  type Scale,
  type ScaleToken,
} from '~/styles/tokens/lib/read-scale';
import { ScaleTokens } from '.';

const MotionSample = ({ token }: { token: ScaleToken }) => {
  const [playCount, setPlayCount] = useState(0);
  const [isMotionAllowed, setIsMotionAllowed] = useState(false);
  const isDuration = token.name.startsWith('--transition-duration-');

  useEffect(() => {
    setIsMotionAllowed(
      matchMedia('(prefers-reduced-motion: no-preference)').matches,
    );
  }, []);

  if (!isMotionAllowed) {
    return (
      <span className='text-muted text-xs'>
        Not shown, as your device asks for less motion.
      </span>
    );
  }

  return (
    <span className='flex items-center gap-3'>
      <Button
        variant='secondary'
        size='sm'
        onClick={() => setPlayCount((count) => count + 1)}
      >
        Play
      </Button>
      <span
        aria-hidden
        className='relative flex h-16 w-48 items-center overflow-hidden rounded-md bg-surface'
      >
        {isDuration ? (
          <span
            className='block size-8 rounded-sm bg-action-primary'
            style={{
              transitionProperty: 'transform',
              transitionDuration: `var(${token.name})`,
              transform:
                playCount % 2 === 1 ? 'translateX(9rem)' : 'translateX(0.5rem)',
            }}
          />
        ) : (
          <span
            key={playCount}
            className='flex h-full w-full items-center justify-center text-2xl'
            style={{ animation: `var(${token.name})` }}
          >
            🎉
          </span>
        )}
      </span>
    </span>
  );
};

export const AnimationTokens = ({
  animation = readScale('animation'),
}: {
  animation?: Scale;
}) => (
  <ScaleTokens
    sections={[
      {
        title: 'Animations',
        scale: animation,
        renderSample: (token) => <MotionSample token={token} />,
      },
    ]}
  />
);
