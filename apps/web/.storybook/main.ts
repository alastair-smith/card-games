import type { StorybookConfig } from '@storybook/nextjs-vite';

const config: StorybookConfig = {
  stories: [
    './introduction.mdx',
    '../src/**/*.mdx',
    '../src/**/*.stories.@(ts|tsx)',
  ],
  addons: ['@storybook/addon-a11y', '@storybook/addon-docs'],
  framework: '@storybook/nextjs-vite',
  core: {
    allowedHosts: ['localhost'],
  },
  staticDirs: ['./assets', '../public'],
  tags: {
    _docs: { defaultFilterSelection: 'include' },
  },
  features: {
    componentsManifest: true,
  },
  storySorts: [
    { method: 'alphabetical', order: ['Introduction', 'Tokens', '*'] },
  ],
};

export default config;
