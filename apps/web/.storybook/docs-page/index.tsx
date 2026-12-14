import {
  Controls,
  Description,
  DocsContext,
  Heading,
  Subtitle,
  Title,
} from '@storybook/addon-docs/blocks';
import { useContext, useState } from 'react';
import { UPDATE_GLOBALS } from 'storybook/internal/core-events';
import { StoryAtScreenSize } from '../story-at-screen-size';
import { ViewportPicker } from '../viewport-picker';
import {
  isViewportKey,
  PHONE_VIEWPORT_KEY,
  type ViewportKey,
} from '../viewports';

// Mirrors Storybook's default autodocs page, with every story shown at the
// screen size picked at the top, shared with the story toolbar's viewport
export const DocsPage = () => {
  const { channel, componentStories, getStoryContext } =
    useContext(DocsContext);
  const stories = componentStories().filter(
    (story) => story.tags.includes('autodocs') && !story.usesMount,
  );
  const [primaryStory] = stories;
  const isSingleStory = stories.length === 1;
  const [viewport, setViewport] = useState<ViewportKey>(() => {
    const viewportGlobal = primaryStory
      ? getStoryContext(primaryStory).globals.viewport?.value
      : undefined;
    return isViewportKey(viewportGlobal) ? viewportGlobal : PHONE_VIEWPORT_KEY;
  });

  const handleViewportChange = (newViewport: ViewportKey) => {
    setViewport(newViewport);
    channel.emit(UPDATE_GLOBALS, {
      globals: { viewport: { value: newViewport, isRotated: false } },
    });
  };

  return (
    <>
      <Title />
      <Subtitle />
      <Description of='meta' />
      {isSingleStory && <Description of='story' />}
      <ViewportPicker
        viewport={viewport}
        onViewportChange={handleViewportChange}
      />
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
