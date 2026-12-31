import { readScale, type Scale } from '~/styles/tokens/lib/read-scale';
import { ScaleTokens } from '.';

export const SpacingTokens = ({
  spacing = readScale('spacing'),
}: {
  spacing?: Scale;
}) => (
  <ScaleTokens
    sections={[
      {
        title: 'Spacing',
        scale: spacing,
        renderSample: (token) => (
          <span
            aria-hidden
            className='flex w-fit'
            style={{ gap: `var(${token.name})` }}
          >
            <span className='size-8 rounded-sm bg-surface' />
            <span className='size-8 rounded-sm bg-surface' />
            <span className='size-8 rounded-sm bg-surface' />
          </span>
        ),
      },
    ]}
  />
);
