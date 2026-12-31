import { Inclusive_Sans, Permanent_Marker } from 'next/font/google';
import { cn } from '~/utils/cn';

const inclusiveSans = Inclusive_Sans({
  subsets: ['latin'],
  variable: '--font-inclusive-sans',
});

const permanentMarker = Permanent_Marker({
  subsets: ['latin'],
  weight: '400',
  variable: '--font-permanent-marker',
});

/** Defines the variables the font tokens in tokens/typography.css use */
export const fontVariables = cn(
  inclusiveSans.variable,
  permanentMarker.variable,
);
