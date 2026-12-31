import { type ClassValue, clsx } from 'clsx';
import { extendTailwindMerge } from 'tailwind-merge';

// The token names in styles/tokens/, kept in step by hand, as the app's
// bundler can't read the CSS files. Without these, tailwind-merge takes
// text-body for a colour and drops it beside text-muted, and can't tell
// p-panel and p-4 apart
const twMerge = extendTailwindMerge({
  extend: {
    theme: {
      text: ['caption', 'label', 'body', 'heading', 'title', 'display', 'hero'],
      font: ['body', 'display', 'accent'],
      spacing: [
        'tight',
        'related',
        'group',
        'panel',
        'section',
        'icon',
        'icon-large',
      ],
      radius: ['tag', 'control', 'panel'],
      shadow: ['raised', 'floating'],
      'drop-shadow': ['hard'],
      animate: ['celebration-rain', 'reaction-emoji', 'pulse-bg', 'marquee'],
    },
    classGroups: {
      'border-w': [{ border: ['thin', 'thick'] }],
      z: [{ z: ['raised', 'above', 'overlay'] }],
      duration: [{ duration: ['quick', 'moving'] }],
    },
  },
});

export function cn(...inputs: ClassValue[]) {
  return twMerge(clsx(inputs));
}
