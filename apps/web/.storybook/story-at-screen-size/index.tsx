import { Anchor, Description, Subheading } from '@storybook/addon-docs/blocks';
import type { PreparedStory } from 'storybook/internal/types';
import { ScreenSizeLink } from '../screen-size-link';
import { StoryFrame } from '../story-frame';
import type { ViewportKey } from '../viewports';

type StoryAtScreenSizeProps = {
  story: PreparedStory;
  viewport: ViewportKey;
  isPrimary?: boolean;
};

export const StoryAtScreenSize = ({
  story,
  viewport,
  isPrimary = false,
}: StoryAtScreenSizeProps) => (
  <Anchor storyId={isPrimary ? `primary--${story.id}` : story.id}>
    {!isPrimary && (
      <>
        <Subheading>{story.name}</Subheading>
        <Description of={story.moduleExport} />
      </>
    )}
    <ScreenSizeLink story={story} viewport={viewport} />
    <StoryFrame story={story} viewport={viewport} isPrimary={isPrimary} />
  </Anchor>
);
