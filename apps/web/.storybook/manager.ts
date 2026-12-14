import { addons, types } from 'storybook/manager-api';
import { DocsViewportTool } from './docs-viewport-tool';
import { SiteLinks } from './site-links';
import { getSystemTheme } from './theme';

addons.setConfig({ theme: getSystemTheme() });

addons.register('play-cards/docs-viewport', () => {
  addons.add('play-cards/docs-viewport/tool', {
    type: types.TOOL,
    title: 'Docs page viewport',
    match: ({ viewMode }) => viewMode === 'docs',
    render: DocsViewportTool,
  });
});

addons.register('play-cards/site-links', () => {
  addons.add('play-cards/site-links/tool', {
    type: types.TOOLEXTRA,
    title: 'Play Cards sites',
    render: SiteLinks,
  });
});
