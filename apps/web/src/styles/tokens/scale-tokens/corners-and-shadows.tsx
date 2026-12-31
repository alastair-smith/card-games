import { readScale, type Scale } from '~/styles/tokens/lib/read-scale';
import { ScaleTokens } from '.';

export const CornersAndShadowsTokens = ({
  radius = readScale('radius'),
  shadow = readScale('shadow'),
}: {
  radius?: Scale;
  shadow?: Scale;
}) => (
  <ScaleTokens
    sections={[
      {
        title: 'Corners',
        scale: radius,
        renderSample: (token) => (
          <span
            aria-hidden
            className='block h-12 w-24 bg-surface'
            style={{ borderRadius: `var(${token.name})` }}
          />
        ),
      },
      {
        title: 'Shadows',
        scale: shadow,
        renderSample: (token) => (
          <span aria-hidden className='flex w-fit rounded-md bg-input p-4'>
            <span
              className='block h-12 w-24 rounded-md bg-surface'
              style={
                token.name.startsWith('--drop-shadow-')
                  ? { filter: `drop-shadow(var(${token.name}))` }
                  : { boxShadow: `var(${token.name})` }
              }
            />
          </span>
        ),
      },
    ]}
  />
);
