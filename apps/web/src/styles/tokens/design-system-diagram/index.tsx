import { ArrowUpIcon } from 'lucide-react';
import { Link } from '~/components/ui/link';

type DocsPage = { title: string; id: string };

type DesignSystemLayer = {
  name: string;
  description: string;
  examples: string;
  pages: DocsPage[];
};

const TOKEN_PAGES: DocsPage[] = [
  { title: 'Colours', id: 'colours--docs' },
  { title: 'Typeface', id: 'typeface--docs' },
  { title: 'Spacing', id: 'spacing--docs' },
  { title: 'Corners and shadows', id: 'corners-and-shadows--docs' },
  { title: 'Borders and layers', id: 'borders-and-layers--docs' },
  { title: 'Animations', id: 'animations--docs' },
  { title: 'Breakpoints', id: 'breakpoints--docs' },
  { title: 'Icons', id: 'icons--docs' },
];

/** From the top of the diagram down, each built from the layers below */
const LAYERS: DesignSystemLayer[] = [
  {
    name: 'Feature components',
    description:
      'A part of the app or a game, built from base components and layouts. Shared ones live in ~/components, and a game’s own in app/<game>/_components.',
    examples: 'The lobby, a player tag, a game’s hand',
    pages: [],
  },
  {
    name: 'Base components and layouts',
    description:
      'The building blocks in ~/components/ui, styled only with semantic tokens, and the layouts in ~/components/layout that arrange them on a page.',
    examples: 'Button, Input, Dialog, Card, GameLayout',
    pages: [],
  },
  {
    name: 'Semantic tokens',
    description:
      'Values named by what they’re for, each built from a primitive. Components use these.',
    examples: 'bg-surface, text-body, gap-related, rounded-control, z-overlay',
    pages: TOKEN_PAGES,
  },
  {
    name: 'Primitive tokens',
    description:
      'Raw values with no meaning of their own, which only semantic tokens use.',
    examples: 'The palette, and Tailwind’s spacing step, radii and shadows',
    pages: [{ title: 'Colours', id: 'colours--docs' }],
  },
];

export const DesignSystemDiagram = () => (
  <figure className='flex flex-col items-center gap-2 rounded-md bg-main p-4'>
    <ol className='m-0 flex w-full list-none flex-col items-center gap-2 p-0'>
      {LAYERS.map((layer, index) => (
        <li
          key={layer.name}
          className='m-0 flex w-full max-w-2xl flex-col items-center gap-2 p-0'
        >
          {index > 0 && (
            <ArrowUpIcon
              aria-hidden
              className='size-icon-large shrink-0 text-muted'
            />
          )}
          <div className='flex w-full flex-col gap-1 rounded-md border border-white bg-panel p-3 text-sm'>
            <span className='font-semibold text-base'>{layer.name}</span>
            <span>{layer.description}</span>
            <span className='text-muted'>Such as: {layer.examples}</span>
            {layer.pages.length > 0 && (
              <span className='flex flex-wrap gap-x-3 gap-y-1'>
                {layer.pages.map((page) => (
                  <Link
                    key={page.id}
                    href={`/?path=/docs/${page.id}`}
                    target='_top'
                  >
                    {page.title}
                  </Link>
                ))}
              </span>
            )}
          </div>
        </li>
      ))}
    </ol>
    <figcaption className='text-muted text-sm'>
      Each layer is built from the layers below it.
    </figcaption>
  </figure>
);
