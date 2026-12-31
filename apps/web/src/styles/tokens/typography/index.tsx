import { type ReactNode, useEffect, useId, useRef, useState } from 'react';
import { Input } from '~/components/ui/input';
import { Label } from '~/components/ui/label';
import {
  readTypography,
  type Typography,
} from '~/styles/tokens/lib/read-typography';
import { reactionEmojiSchema } from '~/types/game';
import { cn } from '~/utils/cn';

export const FONT_SIZES = [
  'text-xs',
  'text-sm',
  'text-base',
  'text-lg',
  'text-xl',
  'text-2xl',
  'text-3xl',
  'text-4xl',
  'text-5xl',
] as const;

const DEFAULT_SAMPLE_TEXT = 'Sphinx of black quartz, judge my vow!';

const EMOJI_SAMPLE = reactionEmojiSchema.options.join(' ');

const SampleCard = ({
  name,
  usage,
  sampleClassName,
  sampleText,
  fontClassNames = [],
  isFontNameShown = false,
}: {
  name: string;
  usage?: string | undefined;
  sampleClassName: string;
  sampleText: string;
  fontClassNames?: string[];
  isFontNameShown?: boolean;
}) => {
  const sampleRef = useRef<HTMLParagraphElement>(null);
  const [measurements, setMeasurements] = useState<string>();
  const [fontName, setFontName] = useState<string>();

  useEffect(() => {
    if (!sampleRef.current) return;
    const { fontSize, lineHeight, fontWeight, fontFamily } = getComputedStyle(
      sampleRef.current,
    );
    setMeasurements(
      `Size ${fontSize} · Line height ${lineHeight} · Weight ${fontWeight}`,
    );
    // Storybook's next/font sets each font's variable to its family name
    setFontName(fontFamily.split(',')[0]?.trim().replaceAll(/['"]/g, ''));
  }, []);

  return (
    <div className='flex flex-col gap-1 rounded-md border border-white bg-panel p-2'>
      <dt className='flex flex-wrap items-baseline justify-between gap-x-2 text-sm'>
        <span>
          <code className='font-medium'>{name}</code>
          {isFontNameShown && fontName && (
            <span className='font-semibold'> · {fontName}</span>
          )}
        </span>
        {measurements && (
          <span className='text-muted text-xs'>{measurements}</span>
        )}
      </dt>
      {usage && <dd className='text-sm'>{usage}</dd>}
      {fontClassNames.length === 0 ? (
        <dd>
          <p ref={sampleRef} className={sampleClassName}>
            {sampleText}
          </p>
        </dd>
      ) : (
        fontClassNames.map((fontClassName, index) => (
          <dd
            key={fontClassName}
            className='grid gap-x-3 sm:grid-cols-[6rem_1fr] sm:items-baseline'
          >
            <code className='text-muted text-xs'>{fontClassName}</code>
            <p
              ref={index === 0 ? sampleRef : undefined}
              className={cn(sampleClassName, fontClassName)}
            >
              {sampleText}
            </p>
          </dd>
        ))
      )}
    </div>
  );
};

const Section = ({
  title,
  description,
  children,
}: {
  title: string;
  description: ReactNode;
  children: ReactNode;
}) => {
  const headingId = useId();
  return (
    <section aria-labelledby={headingId} className='flex flex-col gap-3'>
      <h2 id={headingId} className='font-semibold text-xl'>
        {title}
      </h2>
      <p>{description}</p>
      {children}
    </section>
  );
};

const TYPOGRAPHY = readTypography();

export const TypographyTokens = ({
  typography = TYPOGRAPHY,
}: {
  typography?: Typography;
}) => {
  const sampleTextId = useId();
  const [sampleText, setSampleText] = useState(DEFAULT_SAMPLE_TEXT);
  const shownText = sampleText || DEFAULT_SAMPLE_TEXT;
  const fontClassNames = typography.fonts.map((font) => font.className);

  return (
    <div className='flex flex-col gap-6 rounded-md bg-main p-4 font-body'>
      <div className='flex flex-col gap-2'>
        <Label htmlFor={sampleTextId}>Sample text</Label>
        <Input
          id={sampleTextId}
          className='max-w-md'
          value={sampleText}
          onChange={(event) => setSampleText(event.target.value)}
        />
      </div>

      <Section title='Fonts' description={typography.description}>
        <dl className='flex flex-col gap-3'>
          {typography.fonts.map((font) => (
            <SampleCard
              key={font.name}
              name={font.className}
              usage={font.usage}
              sampleClassName={cn(font.className, 'text-2xl')}
              sampleText={shownText}
              isFontNameShown
            />
          ))}
        </dl>
      </Section>

      <Section
        title='Text styles'
        description='Each one sets a size, line height and, for headings, a weight, shown here in each font. Use these for UI text.'
      >
        <dl className='flex flex-col gap-3'>
          {typography.textStyles.map((textStyle) => (
            <SampleCard
              key={textStyle.name}
              name={textStyle.className}
              usage={textStyle.usage}
              sampleClassName={textStyle.className}
              sampleText={shownText}
              fontClassNames={fontClassNames}
            />
          ))}
        </dl>
      </Section>

      <Section
        title='Emojis'
        description='The reaction emoji in each font. A font without emoji falls back to the device’s emoji font, so a font that has its own would show here.'
      >
        <dl className='flex flex-col gap-3'>
          <SampleCard
            name='text-2xl'
            sampleClassName='text-2xl'
            sampleText={EMOJI_SAMPLE}
            fontClassNames={fontClassNames}
          />
        </dl>
      </Section>

      <Section
        title='Sizes'
        description="Tailwind's own sizes, shown here in each font, for things that scale with their font size rather than UI text."
      >
        <dl className='flex flex-col gap-3'>
          {FONT_SIZES.map((fontSize) => (
            <SampleCard
              key={fontSize}
              name={fontSize}
              sampleClassName={fontSize}
              sampleText={shownText}
              fontClassNames={fontClassNames}
            />
          ))}
        </dl>
      </Section>
    </div>
  );
};
