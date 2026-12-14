import { type ChangeEvent, useId } from 'react';
import { isViewportKey, VIEWPORTS, type ViewportKey } from '../viewports';

type ViewportPickerProps = {
  viewport: ViewportKey;
  onViewportChange: (viewport: ViewportKey) => void;
};

export const ViewportPicker = ({
  viewport,
  onViewportChange,
}: ViewportPickerProps) => {
  const name = useId();

  const handleChange = (event: ChangeEvent<HTMLInputElement>) => {
    if (isViewportKey(event.target.value)) onViewportChange(event.target.value);
  };

  return (
    <fieldset className='my-6 flex flex-wrap items-center gap-2 border-0 p-0'>
      <legend className='float-left mr-2 p-0 font-bold text-xs uppercase tracking-widest'>
        Screen size
      </legend>
      {Object.entries(VIEWPORTS).map(([key, { name: viewportName }]) => (
        <label
          key={key}
          className='cursor-pointer rounded-full px-3 py-1 text-sm ring-1 ring-current/20 has-checked:bg-current/10 has-checked:font-bold has-focus-visible:outline-2'
        >
          <input
            type='radio'
            name={name}
            value={key}
            checked={key === viewport}
            onChange={handleChange}
            className='sr-only'
          />
          {viewportName}
        </label>
      ))}
    </fieldset>
  );
};
