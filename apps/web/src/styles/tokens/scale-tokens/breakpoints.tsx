import { useEffect, useState } from 'react';
import {
  readScale,
  type Scale,
  type ScaleToken,
} from '~/styles/tokens/lib/read-scale';
import { ScaleTokens } from '.';

/** Whether the page is at least as wide as the breakpoint, as Tailwind checks it */
const BreakpointStatus = ({ token }: { token: ScaleToken }) => {
  const [isActive, setIsActive] = useState<boolean>();

  useEffect(() => {
    const mediaQuery = matchMedia(`(width >= ${token.value})`);
    const handleChange = () => setIsActive(mediaQuery.matches);
    handleChange();
    mediaQuery.addEventListener('change', handleChange);
    return () => mediaQuery.removeEventListener('change', handleChange);
  }, [token.value]);

  if (isActive === undefined) return null;

  return (
    <span className='text-muted text-xs'>
      {isActive
        ? 'Applies at this width.'
        : "Doesn't apply at this width, as the page is narrower."}
    </span>
  );
};

export const BreakpointTokens = ({
  breakpoint = readScale('breakpoint'),
}: {
  breakpoint?: Scale;
}) => (
  <ScaleTokens
    sections={[
      {
        title: 'Breakpoints',
        scale: breakpoint,
        renderSample: (token) => <BreakpointStatus token={token} />,
      },
    ]}
  />
);
