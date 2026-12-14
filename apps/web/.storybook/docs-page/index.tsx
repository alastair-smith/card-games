import {
  Controls,
  Description,
  DocsContext,
  Heading,
  Subtitle,
  Title,
} from '@storybook/addon-docs/blocks';
import { useContext, useEffect, useState } from 'react';
import { UPDATE_GLOBALS } from 'storybook/internal/core-events';
import type { Globals, PreparedStory } from 'storybook/internal/types';
import { StoryAtScreenSize } from '../story-at-screen-size';
import { getViewportKey, PHONE_VIEWPORT_KEY } from '../viewports';

const useViewportGlobal = (primaryStory: PreparedStory | undefined) => {
  const { channel, getStoryContext } = useContext(DocsContext);
  const [viewportGlobal, setViewportGlobal] = useState<unknown>(() =>
    primaryStory ? getStoryContext(primaryStory).globals.viewport : undefined,
  );

  // The toolbar sends only the globals it changes
  useEffect(() => {
    const handleUpdateGlobals = ({ globals }: { globals: Globals }) => {
      if ('viewport' in globals) setViewportGlobal(globals.viewport);
    };
    channel.on(UPDATE_GLOBALS, handleUpdateGlobals);
    return () => channel.off(UPDATE_GLOBALS, handleUpdateGlobals);
  }, [channel]);

  return getViewportKey(viewportGlobal) ?? PHONE_VIEWPORT_KEY;
};

// Mirrors Storybook's default autodocs page, with every story shown at the
// viewport picked in the toolbar
export const DocsPage = () => {
  const { componentStories } = useContext(DocsContext);
  const stories = componentStories().filter(
    (story) => story.tags.includes('autodocs') && !story.usesMount,
  );
  const [primaryStory] = stories;
  const isSingleStory = stories.length === 1;
  const viewport = useViewportGlobal(primaryStory);

  return (
    <>
      <Title />
      <Subtitle />
      <Description of='meta' />
      {isSingleStory && <Description of='story' />}
      {primaryStory && (
        <StoryAtScreenSize story={primaryStory} viewport={viewport} isPrimary />
      )}
      <Controls />
      {!isSingleStory && (
        <>
          <Heading>Stories</Heading>
          {stories.map((story) => (
            <StoryAtScreenSize
              key={story.id}
              story={story}
              viewport={viewport}
            />
          ))}
        </>
      )}
    </>
  );
};
