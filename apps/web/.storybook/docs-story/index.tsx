import { DocsContext, DocsStory, useOf } from '@storybook/addon-docs/blocks';
import { JumpToIcon } from '@storybook/icons';
import {
  type ComponentProps,
  type MouseEvent,
  type RefObject,
  useContext,
  useEffect,
  useRef,
  useState,
} from 'react';
import { createPortal } from 'react-dom';
import { Button } from 'storybook/internal/components';
import { SELECT_STORY } from 'storybook/internal/core-events';

const CANVAS_OPENER_SELECTOR = '[aria-label="Open canvas in new tab"]';

// Canvas takes no extra toolbar buttons, so this puts a slot beside its
// new-tab button, again whenever the toolbar replaces its loading placeholders
const useToolbarSlot = (containerRef: RefObject<HTMLElement | null>) => {
  const [slot, setSlot] = useState<HTMLElement>();

  useEffect(() => {
    const container = containerRef.current;
    if (!container) return;
    const slotElement = document.createElement('span');
    slotElement.style.display = 'contents';

    const attachSlot = () => {
      const opener = container.querySelector(CANVAS_OPENER_SELECTOR);
      if (opener && slotElement.nextSibling !== opener)
        opener.before(slotElement);
    };
    const mutationObserver = new MutationObserver(attachSlot);
    mutationObserver.observe(container, { childList: true, subtree: true });
    attachSlot();
    setSlot(slotElement);

    return () => {
      mutationObserver.disconnect();
      slotElement.remove();
    };
  }, [containerRef]);

  return slot;
};

type OpenInStoryViewProps = {
  storyId: string;
  containerRef: RefObject<HTMLElement | null>;
};

const OpenInStoryView = ({ storyId, containerRef }: OpenInStoryViewProps) => {
  const { channel } = useContext(DocsContext);
  const slot = useToolbarSlot(containerRef);

  // The href does a full page load, so a plain click switches story inside
  // the manager instead, leaving modified clicks to open a new tab
  const handleClick = (event: MouseEvent<HTMLAnchorElement>) => {
    if (
      event.button !== 0 ||
      event.metaKey ||
      event.ctrlKey ||
      event.shiftKey ||
      event.altKey
    )
      return;
    event.preventDefault();
    channel.emit(SELECT_STORY, { storyId });
  };

  if (!slot) return null;

  return createPortal(
    <Button
      asChild
      padding='small'
      variant='ghost'
      ariaLabel='Open in story view'
    >
      {/* Relative to the preview's iframe.html, beside the manager page */}
      <a href={`./?path=/story/${storyId}`} target='_top' onClick={handleClick}>
        <JumpToIcon />
      </a>
    </Button>,
    slot,
  );
};

/** Storybook's DocsStory, with a link to the story view in its toolbar */
export const DocsStoryWithStoryViewLink = (
  props: ComponentProps<typeof DocsStory>,
) => {
  const { story } = useOf(props.of ?? 'story', ['story']);
  const containerRef = useRef<HTMLDivElement>(null);

  return (
    <div ref={containerRef}>
      <DocsStory {...props} />
      <OpenInStoryView storyId={story.id} containerRef={containerRef} />
    </div>
  );
};
