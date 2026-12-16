import type { Preview } from '@storybook/nextjs-vite';
import { sb } from 'storybook/test';
import { MINIMAL_VIEWPORTS } from 'storybook/viewport';
import '~/styles/globals.css';
import { Toaster } from '~/components/ui/toast';
import { cn } from '~/utils/cn';
import { DocsStoryWithStoryViewAction } from './docs-story';
import { PHONE_VIEWPORT, PHONE_VIEWPORT_KEY } from './phone-viewport';
import { preventBrowserSearch } from './prevent-browser-search';
import { getSystemTheme } from './theme';

sb.mock('../src/trpc/otel-link.ts');

window.addEventListener('keydown', preventBrowserSearch);

const CONTAINER_SIZES = ['fit', 'fullWidth', 'fullScreen'];

const preview: Preview = {
  tags: ['autodocs'],
  parameters: {
    layout: 'fullscreen',
    docs: {
      theme: getSystemTheme(),
      canvas: { withToolbar: true },
      components: { DocsStory: DocsStoryWithStoryViewAction },
    },
    controls: {
      disableSaveFromUI: true,
      matchers: {
        color: /(background|color)$/i,
        date: /Date$/i,
      },
    },
    viewport: {
      options: {
        [PHONE_VIEWPORT_KEY]: PHONE_VIEWPORT,
        ...MINIMAL_VIEWPORTS,
      },
    },
    a11y: {
      test: 'todo',
    },
    interactions: { disable: true },
  },
  decorators: [
    (Story, { viewMode, parameters }) => {
      const { containerSize = 'fit' } = parameters;
      // Storybook's parameters are untyped, so catch typos when the story renders
      if (!CONTAINER_SIZES.includes(containerSize)) {
        throw new Error(
          `containerSize must be one of ${CONTAINER_SIZES.join(', ')}, not '${containerSize}'`,
        );
      }

      return (
        <div
          className={cn(
            'bg-main-background background-noise prose text-dark-text',
            // Not min-h-screen, which a phone's browser measures with its address bar hidden
            viewMode === 'story' && 'min-h-dvh',
            containerSize !== 'fullScreen' &&
              'flex flex-col items-center justify-center p-4',
            containerSize === 'fullWidth' && '*:w-full',
          )}
        >
          <Toaster />
          <Story />
        </div>
      );
    },
  ],
};

export default preview;
