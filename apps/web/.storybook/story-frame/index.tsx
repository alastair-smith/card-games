import { Canvas, DocsContext } from '@storybook/addon-docs/blocks';
import {
  type CSSProperties,
  type RefObject,
  useContext,
  useEffect,
  useRef,
  useState,
} from 'react';
import type { Channel, ChannelEvent } from 'storybook/internal/channels';
import {
  RESET_STORY_ARGS,
  SELECT_STORY,
  STORY_RENDERED,
  UPDATE_STORY_ARGS,
} from 'storybook/internal/core-events';
import type { Args, PreparedStory } from 'storybook/internal/types';
import { useRenderedSize } from '../use-rendered-size';
import { getScreenSize, type ViewportKey } from '../viewports';

type UpdateArgsRequest = { storyId: string; updatedArgs: Args };
type ResetArgsRequest = { storyId: string; argNames?: string[] };

declare global {
  interface Window {
    __STORYBOOK_ADDONS_CHANNEL__?: Channel;
    __STORYBOOK_PREVIEW__?: {
      onUpdateArgs: (request: UpdateArgsRequest) => Promise<void>;
      onResetArgs: (request: ResetArgsRequest) => Promise<void>;
    };
  }
}

const STORY_CHILDREN_SELECTOR = '#storybook-root > div > *';

const isVisible = (element: Element) =>
  [element, ...element.querySelectorAll('*')].some(
    (descendant) => descendant.getBoundingClientRect().height > 0,
  );

// Dialogs and popovers portal to the body and position against the screen,
// so a story showing one needs the whole screen
const hasOpenOverlay = (frameDocument: Document) =>
  [...frameDocument.body.children].some(
    (child) =>
      !child.id.startsWith('storybook-') &&
      !child.classList.contains('sb-wrapper') &&
      isVisible(child),
  );

// The preview decorator stretches to the frame with min-h-dvh, so measure
// the story inside it instead, leaving out fixed and absolute layers such as
// the toaster
const measureContentHeight = (frameDocument: Document) => {
  const frameWindow = frameDocument.defaultView;
  const decorator = frameDocument.querySelector('#storybook-root > div');
  if (!frameWindow || !decorator) return undefined;
  if (hasOpenOverlay(frameDocument)) return Number.POSITIVE_INFINITY;

  const contentBottoms = [...decorator.children]
    .filter(
      (child) =>
        !['fixed', 'absolute'].includes(
          frameWindow.getComputedStyle(child).position,
        ),
    )
    .map((child) => child.getBoundingClientRect().bottom + frameWindow.scrollY);
  const decoratorPaddingBottom = Number.parseFloat(
    frameWindow.getComputedStyle(decorator).paddingBottom,
  );

  return Math.ceil(Math.max(0, ...contentBottoms) + decoratorPaddingBottom);
};

// The Story block may add its iframe after the first render, and the iframe
// may finish loading before a listener is attached, or reload later on
const useFrameDocument = (
  frameContainerRef: RefObject<HTMLDivElement | null>,
) => {
  const [frameDocument, setFrameDocument] = useState<Document>();

  useEffect(() => {
    const container = frameContainerRef.current;
    if (!container) return;
    let frame: HTMLIFrameElement | null = null;

    const handleFrameLoad = () => {
      if (frame?.contentDocument) setFrameDocument(frame.contentDocument);
    };
    const attachToFrame = () => {
      const currentFrame = container.querySelector('iframe');
      if (!currentFrame || currentFrame === frame) return;
      frame?.removeEventListener('load', handleFrameLoad);
      frame = currentFrame;
      frame.addEventListener('load', handleFrameLoad);
      const isLoaded =
        frame.contentDocument?.readyState === 'complete' &&
        frame.contentWindow?.location.href !== 'about:blank';
      if (isLoaded) handleFrameLoad();
    };

    const mutationObserver = new MutationObserver(attachToFrame);
    mutationObserver.observe(container, { childList: true, subtree: true });
    attachToFrame();

    return () => {
      mutationObserver.disconnect();
      frame?.removeEventListener('load', handleFrameLoad);
    };
  }, [frameContainerRef]);

  return frameDocument;
};

const useContentHeight = (frameDocument: Document | undefined) => {
  const [contentHeight, setContentHeight] = useState<number>();

  useEffect(() => {
    const frameWindow = frameDocument?.defaultView;
    if (!frameDocument || !frameWindow) return;

    const measure = () => setContentHeight(measureContentHeight(frameDocument));
    // Observers from the frame's own window, so they see its layout
    const resizeObserver = new frameWindow.ResizeObserver(measure);
    const observeStoryChildren = () => {
      resizeObserver.disconnect();
      for (const child of frameDocument.querySelectorAll(
        STORY_CHILDREN_SELECTOR,
      )) {
        resizeObserver.observe(child);
      }
      measure();
    };
    const mutationObserver = new frameWindow.MutationObserver(
      observeStoryChildren,
    );
    mutationObserver.observe(frameDocument.body, {
      childList: true,
      subtree: true,
    });
    observeStoryChildren();

    return () => {
      resizeObserver.disconnect();
      mutationObserver.disconnect();
    };
  }, [frameDocument]);

  return contentHeight;
};

// Storybook's iframe stories only get the story id, so changes from the
// Controls block never reach them. The frame is same-origin, so apply each
// request to its preview directly, along with any changes made before it
// rendered. Emitting on the frame's channel instead would echo back to this
// page and loop. Changes the story makes itself, such as from its buttons,
// already apply in the frame and post up to this page, so they're skipped
// rather than rendered twice
const useFollowControls = (
  frameDocument: Document | undefined,
  story: PreparedStory,
  isFollowingControls: boolean,
) => {
  const { channel, getStoryContext } = useContext(DocsContext);

  useEffect(() => {
    const frameWindow = frameDocument?.defaultView;
    const framePreview = frameWindow?.__STORYBOOK_PREVIEW__;
    const frameChannel = frameWindow?.__STORYBOOK_ADDONS_CHANNEL__;
    if (!isFollowingControls || !frameDocument || !framePreview) return;
    let isStoryRendered = false;
    let frameSender: string | undefined;

    function handleFrameArgsChange(this: ChannelEvent) {
      frameSender = this.from;
    }
    // Only the changed args, as React elements in the others belong to this
    // page's React, which can't render them in the frame
    const applyCurrentArgs = async () => {
      const changedArgs = Object.fromEntries(
        Object.entries(getStoryContext(story).args).filter(
          ([argName, value]) => value !== story.initialArgs[argName],
        ),
      );
      await framePreview.onResetArgs({ storyId: story.id });
      await framePreview.onUpdateArgs({
        storyId: story.id,
        updatedArgs: changedArgs,
      });
    };
    const handleStoryRendered = () => {
      if (isStoryRendered) return;
      isStoryRendered = true;
      void applyCurrentArgs();
    };
    function handleUpdateArgs(this: ChannelEvent, request: UpdateArgsRequest) {
      if (
        isStoryRendered &&
        request.storyId === story.id &&
        this.from !== frameSender
      )
        void framePreview?.onUpdateArgs(request);
    }
    function handleResetArgs(this: ChannelEvent, request: ResetArgsRequest) {
      if (
        isStoryRendered &&
        request.storyId === story.id &&
        this.from !== frameSender
      )
        void framePreview?.onResetArgs(request);
    }

    if (frameDocument.querySelector(STORY_CHILDREN_SELECTOR)) {
      handleStoryRendered();
    } else {
      frameChannel?.on(STORY_RENDERED, handleStoryRendered);
    }
    frameChannel?.on(UPDATE_STORY_ARGS, handleFrameArgsChange);
    frameChannel?.on(RESET_STORY_ARGS, handleFrameArgsChange);
    channel.on(UPDATE_STORY_ARGS, handleUpdateArgs);
    channel.on(RESET_STORY_ARGS, handleResetArgs);

    return () => {
      frameChannel?.off(STORY_RENDERED, handleStoryRendered);
      frameChannel?.off(UPDATE_STORY_ARGS, handleFrameArgsChange);
      frameChannel?.off(RESET_STORY_ARGS, handleFrameArgsChange);
      channel.off(UPDATE_STORY_ARGS, handleUpdateArgs);
      channel.off(RESET_STORY_ARGS, handleResetArgs);
    };
  }, [channel, frameDocument, getStoryContext, isFollowingControls, story]);
};

type StoryFrameProps = {
  story: PreparedStory;
  viewport: ViewportKey;
  isPrimary: boolean;
};

// Tailwind's breakpoints respond to the window, so each story gets an iframe
// at the screen's size, which also keeps its dialogs off the docs page
export const StoryFrame = ({ story, viewport, isPrimary }: StoryFrameProps) => {
  const frameContainerRef = useRef<HTMLDivElement>(null);
  const frameDocument = useFrameDocument(frameContainerRef);
  const contentHeight = useContentHeight(frameDocument);
  const availableWidth = useRenderedSize(
    frameContainerRef,
    '[data-story-block]',
  )?.width;
  useFollowControls(frameDocument, story, isPrimary);
  const { channel } = useContext(DocsContext);

  const screen = getScreenSize(viewport);
  const scale = availableWidth ? Math.min(1, availableWidth / screen.width) : 1;
  const visibleHeight = Math.min(contentHeight ?? screen.height, screen.height);
  const style: CSSProperties &
    Record<'--screen-width' | '--frame-height' | '--frame-scale', string> = {
    '--screen-width': `${screen.width}px`,
    '--frame-height': `${visibleHeight * scale}px`,
    '--frame-scale': String(scale),
  };

  return (
    <div
      ref={frameContainerRef}
      style={style}
      className='[&_[data-story-block]]:h-(--frame-height) [&_[data-story-block]]:overflow-hidden [&_[data-story-block]>div]:mx-auto [&_[data-story-block]>div]:w-(--screen-width)! [&_[data-story-block]>div]:origin-top-left [&_[data-story-block]>div]:scale-(--frame-scale)'
    >
      <Canvas
        of={story.moduleExport}
        withToolbar
        additionalActions={[
          {
            title: 'Open in story view',
            onClick: () => channel.emit(SELECT_STORY, { storyId: story.id }),
          },
        ]}
        story={{
          inline: false,
          height: `${screen.height}px`,
          __primary: isPrimary,
          __forceInitialArgs: !isPrimary,
        }}
        source={{ __forceInitialArgs: !isPrimary }}
      />
    </div>
  );
};
