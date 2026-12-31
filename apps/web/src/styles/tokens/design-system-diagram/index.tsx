import { Link } from '~/components/ui/link';
import { cn } from '~/utils/cn';

type DocsPage = { title: string; id: string };

type DesignSystemLayer = {
  name: string;
  description: string;
  examples: string;
  pages: DocsPage[];
  widthClassName: string;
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

const LAYERS: DesignSystemLayer[] = [
  {
    name: 'Feature components',
    description:
      'A part of the app or a game, built from base components and layouts. Shared ones live in ~/components, and a game’s own in app/<game>/_components.',
    examples: 'The lobby, a player tag, a game’s hand',
    pages: [],
    widthClassName: 'w-full',
  },
  {
    name: 'Base components and layouts',
    description:
      'The building blocks in ~/components/ui, styled only with semantic tokens, and the layouts in ~/components/layout that arrange them on a page.',
    examples: 'Button, Input, Dialog, Card, GameLayout',
    pages: [],
    widthClassName: 'w-23/25 sm:w-17/20',
  },
  {
    name: 'Semantic tokens',
    description:
      'Values named by what they’re for, each built from a primitive. Components use these.',
    examples: 'bg-surface, text-body, gap-related, rounded-control, z-overlay',
    pages: TOKEN_PAGES,
    widthClassName: 'w-21/25 sm:w-7/10',
  },
  {
    name: 'Primitive tokens',
    description:
      'Raw values with no meaning of their own, which only semantic tokens use.',
    examples: 'The palette, and Tailwind’s spacing step, radii and shadows',
    pages: [{ title: 'Colours', id: 'colours--docs' }],
    widthClassName: 'w-19/25 sm:w-11/20',
  },
];

export const DesignSystemDiagram = () => (
  <figure className='flex flex-col items-center gap-3 rounded-md bg-main p-4'>
    <ol className='m-0 flex w-full max-w-3xl list-none flex-col items-center gap-1 p-0'>
      {LAYERS.map((layer) => (
        <li
          key={layer.name}
          className={cn(
            'm-0 flex flex-col items-center gap-1 rounded-md border border-white bg-panel p-3 text-center text-sm',
            layer.widthClassName,
          )}
        >
          <span className='font-semibold text-base'>{layer.name}</span>
          <span>{layer.description}</span>
          <span className='text-muted'>Such as: {layer.examples}</span>
          {layer.pages.length > 0 && (
            <span className='flex flex-wrap justify-center gap-x-3 gap-y-1'>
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
        </li>
      ))}
    </ol>
    <figcaption className='text-muted text-sm'>
      Each layer is built on the layers below it.
    </figcaption>
  </figure>
);
