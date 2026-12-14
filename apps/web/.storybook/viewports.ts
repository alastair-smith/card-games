import { MINIMAL_VIEWPORTS } from 'storybook/viewport';

export const PHONE_VIEWPORT_KEY = 'phone';

export const VIEWPORTS = {
  [PHONE_VIEWPORT_KEY]: {
    name: 'Phone',
    styles: { width: '375px', height: '667px' },
    type: 'mobile',
  },
  ...MINIMAL_VIEWPORTS,
} as const;

export type ViewportKey = keyof typeof VIEWPORTS;

const isViewportKey = (value: unknown): value is ViewportKey =>
  typeof value === 'string' && Object.hasOwn(VIEWPORTS, value);

/** The viewport global is a key, or an object holding one */
export const getViewportKey = (viewportGlobal: unknown) => {
  const value =
    typeof viewportGlobal === 'object' &&
    viewportGlobal !== null &&
    'value' in viewportGlobal
      ? viewportGlobal.value
      : viewportGlobal;
  return isViewportKey(value) ? value : undefined;
};

export const getScreenSize = (viewport: ViewportKey) => {
  const { width, height } = VIEWPORTS[viewport].styles;
  return {
    width: Number.parseFloat(width),
    height: Number.parseFloat(height),
  };
};
