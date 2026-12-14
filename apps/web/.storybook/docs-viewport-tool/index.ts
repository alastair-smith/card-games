import {
  BrowserIcon,
  GrowIcon,
  MobileIcon,
  TabletIcon,
} from '@storybook/icons';
import { createElement } from 'react';
import { Select } from 'storybook/internal/components';
import { useGlobals } from 'storybook/manager-api';
import {
  getViewportKey,
  PHONE_VIEWPORT_KEY,
  VIEWPORTS,
  type ViewportKey,
} from '../viewports';

// The manager's bundler compiles JSX to React.createElement with no React in
// scope, so this file calls createElement directly

const VIEWPORT_TYPE_ICONS = {
  mobile: MobileIcon,
  tablet: TabletIcon,
  desktop: BrowserIcon,
} as const;

const OPTIONS = Object.entries(VIEWPORTS).map(([key, { name, type }]) => ({
  value: key,
  title: name,
  icon: createElement(VIEWPORT_TYPE_ICONS[type]),
}));

// Storybook's own viewport menu only shows on stories, so docs pages get this
// copy of it, which sets the same global for the docs page's frames
export const DocsViewportTool = () => {
  const [globals, updateGlobals] = useGlobals();
  const viewport = getViewportKey(globals.viewport) ?? PHONE_VIEWPORT_KEY;

  const selectViewport = (value: ViewportKey | undefined) =>
    updateGlobals({ viewport: { value, isRotated: false } });

  return createElement(
    Select,
    {
      resetLabel: 'Reset viewport',
      onReset: () => selectViewport(undefined),
      ariaLabel: 'Viewport size',
      ariaDescription:
        "Select a viewport among predefined options for the docs page's stories, or reset to the default viewport.",
      tooltip: 'Change viewport',
      defaultOptions: viewport,
      options: OPTIONS,
      onSelect: (selected) => selectViewport(getViewportKey(selected)),
      icon: createElement(GrowIcon),
    },
    VIEWPORTS[viewport].name,
  );
};
