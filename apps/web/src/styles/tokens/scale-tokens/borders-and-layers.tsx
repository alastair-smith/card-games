import { readScale, type Scale } from '~/styles/tokens/lib/read-scale';
import { ScaleTokens } from '.';

export const BordersAndLayersTokens = ({
  borderWidth = readScale('border-width'),
  layer = readScale('layer'),
}: {
  borderWidth?: Scale;
  layer?: Scale;
}) => (
  <ScaleTokens
    sections={[
      {
        title: 'Borders and focus rings',
        scale: borderWidth,
        renderSample: (token) =>
          token.name.startsWith('--border-width-') ? (
            <span
              aria-hidden
              className='block h-12 w-24 rounded-md bg-surface'
              style={{
                borderWidth: `var(${token.name})`,
                borderStyle: 'solid',
                borderColor: 'var(--border-dark)',
              }}
            />
          ) : (
            <span
              aria-hidden
              className='m-2 block h-12 w-24 rounded-md bg-surface focus-ring'
            />
          ),
      },
      {
        title: 'Layers',
        scale: layer,
      },
    ]}
  />
);
