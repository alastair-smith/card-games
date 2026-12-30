import type { Meta, StoryObj } from '@storybook/nextjs-vite';
import { cn } from '~/utils/cn';

type Color = {
  name: string;
  hsl: string;
  inheritsFrom?: string;
};

const ColorList = ({ colors }: { colors: Color[] }) => {
  return (
    <dl className='flex flex-wrap gap-3'>
      {colors.map((color) => {
        return (
          <div
            key={color.name}
            className='grid grid-cols-1 items-center justify-center border-white border rounded-md p-1 bg-panel-background'
          >
            <dt className='row-start-2 font-medium'>{color.name}</dt>
            <dd className={cn('h-10 w-full rounded', `bg-${color.name}`)}></dd>
            <dd className='text-dark-text-disabled text-xs'>
              hsl({color.hsl})
            </dd>
            {color.inheritsFrom && <dd>{color.inheritsFrom}</dd>}
          </div>
        );
      })}
    </dl>
  );
};

const meta = {
  title: 'Design Tokens / Colors',
  args: {
    colors: [
      {
        name: 'slate',
        hsl: '0, 100%, 100%',
      },
      {
        name: 'white',
        hsl: '290, 25%, 95%',
      },
    ],
  },
  component: ColorList,
} satisfies Meta<typeof ColorList>;

export default meta;

/**
 * Primitive colors are the base colours used to define our semantic colors.
 * - Direct use of them should be avoided.
 * - If a new colour is needed within the app then a primitive colour should be defined and then a semantic one to use it.
 */
export const PrimitiveColors: StoryObj = {};

/**
 * Semantic colors convey meaning for their usage and should be used directly in components.
 * - If a new usage is identified for a colour that doesn't fit in with an existing semantic meaning then a new token should be defined. As such duplicates may exist.
 * - We do not have component tokens. Components should directly leverage semantic tokens.
 */
export const SemanticColors: StoryObj = {};
