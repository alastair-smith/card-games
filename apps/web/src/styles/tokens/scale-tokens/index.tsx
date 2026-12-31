import { type ReactNode, useEffect, useId, useRef, useState } from 'react';
import type { Scale, ScaleToken } from '~/styles/tokens/lib/read-scale';

const ScaleTokenCard = ({
  token,
  isLength,
  sample,
}: {
  token: ScaleToken;
  isLength: boolean;
  sample: ReactNode;
}) => {
  const lengthBarRef = useRef<HTMLSpanElement>(null);
  const [pixels, setPixels] = useState<number>();

  // Reads the bar's full width even where the card cuts it off
  useEffect(() => {
    if (!lengthBarRef.current) return;
    setPixels(lengthBarRef.current.getBoundingClientRect().width);
  }, []);

  return (
    <div className='flex flex-col gap-1 rounded-md border border-white bg-panel p-2 text-sm'>
      <dt className='flex flex-wrap gap-x-2 font-medium'>
        {token.classNames.length > 0 ? (
          token.classNames.map((className) => (
            <code key={className}>{className}</code>
          ))
        ) : (
          <code>{token.name}</code>
        )}
      </dt>
      {token.usage && <dd>{token.usage}</dd>}
      {sample && <dd className='py-1'>{sample}</dd>}
      {isLength && (
        <dd aria-hidden className='overflow-hidden'>
          <span
            ref={lengthBarRef}
            className='block h-2 rounded-full bg-white'
            style={{ width: `var(${token.name})` }}
          />
        </dd>
      )}
      <dd className='text-muted text-xs'>
        <code>{token.value}</code>
        {pixels !== undefined &&
          token.value !== `${pixels}px` &&
          ` = ${pixels}px`}
      </dd>
    </div>
  );
};

export type ScaleSection = {
  title: string;
  scale: Scale;
  renderSample?: (token: ScaleToken) => ReactNode;
};

export const ScaleTokens = ({ sections }: { sections: ScaleSection[] }) => {
  const headingId = useId();

  return (
    <div className='flex flex-col gap-6 rounded-md bg-main p-4'>
      {sections.map(({ title, scale, renderSample }) => (
        <section
          key={scale.name}
          aria-labelledby={`${headingId}-${scale.name}`}
          className='flex flex-col gap-3'
        >
          <h2
            id={`${headingId}-${scale.name}`}
            className='font-semibold text-xl'
          >
            {title}
          </h2>
          {scale.description && <p>{scale.description}</p>}
          <dl className='flex flex-col gap-3'>
            {scale.tokens.map((token) => (
              <ScaleTokenCard
                key={token.name}
                token={token}
                isLength={scale.isLength}
                sample={renderSample?.(token)}
              />
            ))}
          </dl>
        </section>
      ))}
    </div>
  );
};
