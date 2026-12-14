const isDocsPage = (pageWindow: Window | null | undefined) =>
  new URLSearchParams(pageWindow?.location.search).get('viewMode') === 'docs';

/**
 * Focus scrolls every page around a frame, so a play function clicking in a
 * story framed in a docs page would scroll the docs page to it. frameElement
 * is null when the parent is on another origin
 */
export function preventFocusScrollInDocsPage() {
  if (!isDocsPage(window.frameElement?.ownerDocument.defaultView)) return;

  const { focus } = HTMLElement.prototype;
  HTMLElement.prototype.focus = function (options) {
    focus.call(this, { ...options, preventScroll: true });
  };
}
