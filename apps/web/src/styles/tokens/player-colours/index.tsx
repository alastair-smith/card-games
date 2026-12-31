import { ColourWheel } from '~/styles/tokens/colour-tokens/colour-wheel';
import {
  DEFAULT_PLAYER_COLOR,
  PLAYER_COLOR_OPTIONS,
  type PlayerColor,
  playerColorHighlight,
} from '~/utils/player-color';

type PlayerColourOption = {
  key: PlayerColor;
  name: string;
  value: string;
};

const PlayerColourCard = ({
  colour,
  isDefault,
}: {
  colour: PlayerColourOption;
  isDefault: boolean;
}) => (
  <div className='grid grid-cols-[auto_auto_1fr] items-center gap-x-3 gap-y-1 rounded-md border border-white bg-panel p-2 text-sm'>
    <dt className='col-start-3 row-start-1 font-medium'>
      {colour.name} <code className='text-muted'>{colour.key}</code>
      {isDefault && <span className='text-muted'> · Default</span>}
    </dt>
    <dd
      aria-hidden
      className='col-start-1 row-span-2 row-start-1 flex h-12 w-18 items-center justify-center rounded border-2 border-white font-extrabold text-lg text-outline-black text-white'
      style={{ backgroundColor: colour.value }}
    >
      Aa
    </dd>
    <dd
      aria-hidden
      className='col-start-2 row-span-2 row-start-1 h-12 w-12 rounded border-2 border-white'
      style={{ backgroundColor: playerColorHighlight(colour.key) }}
    />
    <dd className='col-start-3 row-start-2 text-muted text-xs'>
      {colour.value}
    </dd>
  </div>
);

export const PlayerColours = ({
  colours = PLAYER_COLOR_OPTIONS,
}: {
  colours?: PlayerColourOption[];
}) => (
  <section
    aria-label='Player colours'
    className='flex flex-col gap-3 rounded-md bg-main p-4'
  >
    <p>
      Players pick one of these as their colour. Each card shows the colour with
      white outlined text, as a player's name sits on it, then its highlight: a
      lighter, see-through version for marking things in the player's colour on
      the felt.
    </p>
    <ColourWheel
      colours={colours.map((colour) => ({
        name: colour.name,
        value: colour.value,
      }))}
      title='Player colours in order of hue'
      caption='Player colours in order of hue, to show how far apart they are.'
    />
    <dl className='grid gap-3 sm:grid-cols-2'>
      {colours.map((colour) => (
        <PlayerColourCard
          key={colour.key}
          colour={colour}
          isDefault={colour.key === DEFAULT_PLAYER_COLOR}
        />
      ))}
    </dl>
  </section>
);
