import {
  Anchor,
  Canvas,
  Description,
  DocsContext,
  type DocsStory,
  Subheading,
  useOf,
} from '@storybook/addon-docs/blocks';
import { JumpToIcon } from '@storybook/icons';
import { type ComponentProps, useContext } from 'react';
import { SELECT_STORY } from 'storybook/internal/core-events';

/** A copy of Storybook's DocsStory block, which can't add Canvas actions */
export const DocsStoryWithStoryViewAction = ({
  of,
  expanded = true,
  withToolbar = false,
  __forceInitialArgs = false,
  __primary = false,
}: ComponentProps<typeof DocsStory>) => {
  const { channel } = useContext(DocsContext);
  const { story } = useOf(of ?? 'story', ['story']);

  return (
    <Anchor storyId={__primary ? `primary--${story.id}` : story.id}>
      {expanded && (
        <>
          <Subheading>{story.name}</Subheading>
          <Description of={of} />
        </>
      )}
      <Canvas
        of={of}
        withToolbar={story.parameters.docs?.canvas?.withToolbar ?? withToolbar}
        additionalActions={[
          {
            title: (
              <>
                <JumpToIcon /> View story
              </>
            ),
            onClick: () => channel.emit(SELECT_STORY, { storyId: story.id }),
          },
        ]}
        story={{ __forceInitialArgs, __primary }}
        source={{ __forceInitialArgs }}
      />
    </Anchor>
  );
};
