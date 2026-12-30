import type { Meta, StoryObj } from '@storybook/nextjs-vite';
import React from 'react';
import { cn } from '~/utils/cn';

const fontSizes = [
  'text-xs',
  'text-sm',
  'text-md',
  'text-lg',
  'text-xl',
  'text-2xl',
  'text-3xl',
  'text-4xl',
] as const;

const fontFamilies = [''] as const;

const FontExample = ({
  text,
  fontSize,
  fontFamily,
}: {
  text: string;
  fontSize: (typeof fontSizes)[number];
  fontFamily: (typeof fontFamilies)[number];
}) => <span className={cn(fontFamily, fontSize)}>{text}</span>;

const meta = {
  title: 'Design Tokens / Typeface',
  args: {
    fontFamily: '',
    fontSize: 'text-2xl',
    text: 'Sphinx of black quartz, judge my vow!',
  },
  argTypes: {
    fontSize: {
      control: 'select',
      options: fontSizes,
    },
    fontFamily: {
      control: 'select',
      options: fontFamilies,
    },
  },
  component: FontExample,
} satisfies Meta<typeof FontExample>;

export default meta;

type Story = StoryObj<typeof meta>;

export const SinglePhrase = {
  args: {
    fontSize: 'text-2xl',
  },
};

/** We use the standard font sizes from tailwind */
export const AllSizes: Story = {
  render: ({ fontFamily, text }) => (
    <dl
      className={cn(
        'grid grid-cols-[auto_1fr] gap-2 justify-center items-center w-full',
        fontFamily,
      )}
    >
      {fontSizes.map((size) => {
        return (
          <React.Fragment key={size}>
            <dt>{size}</dt>
            <dd>
              <span key={size} className={cn(size)}>
                {text}
              </span>
            </dd>
          </React.Fragment>
        );
      })}
    </dl>
  ),
};
