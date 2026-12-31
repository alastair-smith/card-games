import postcss, { type Comment } from 'postcss';

const typographySources = import.meta.glob<string>('../typography.css', {
  query: '?raw',
  import: 'default',
  eager: true,
});

export type FontToken = {
  name: string;
  className: string;
  usage: string | undefined;
};

export type TextStyleToken = {
  name: string;
  className: string;
  usage: string | undefined;
  fontSize: string;
  lineHeight: string | undefined;
  fontWeight: string | undefined;
};

export type Typography = {
  description: string | undefined;
  fonts: FontToken[];
  textStyles: TextStyleToken[];
};

const FONT_PREFIX = '--font-';
const TEXT_PREFIX = '--text-';
const LINE_HEIGHT_SUFFIX = '--line-height';
const FONT_WEIGHT_SUFFIX = '--font-weight';

const commentText = (comment: Comment) =>
  comment.text
    .split('\n')
    .map((line) => line.replace(/^\s*\*\s?/, ''))
    .join(' ')
    .trim();

export const parseTypography = (source: string): Typography => {
  const root = postcss.parse(source);
  const fonts: FontToken[] = [];
  const textStyles: TextStyleToken[] = [];

  root.walkAtRules('theme', (themeRule) => {
    themeRule.each((node) => {
      if (node.type !== 'decl') return;
      const previousNode = node.prev();
      const usage =
        previousNode?.type === 'comment'
          ? commentText(previousNode)
          : undefined;

      if (node.prop.startsWith(FONT_PREFIX)) {
        fonts.push({
          name: node.prop,
          className: `font-${node.prop.slice(FONT_PREFIX.length)}`,
          usage,
        });
        return;
      }

      if (!node.prop.startsWith(TEXT_PREFIX)) return;

      const textStyle = textStyles.find((style) =>
        node.prop.startsWith(`${style.name}--`),
      );
      if (textStyle && node.prop.endsWith(LINE_HEIGHT_SUFFIX)) {
        textStyle.lineHeight = node.value;
      } else if (textStyle && node.prop.endsWith(FONT_WEIGHT_SUFFIX)) {
        textStyle.fontWeight = node.value;
      } else if (!textStyle) {
        textStyles.push({
          name: node.prop,
          className: `text-${node.prop.slice(TEXT_PREFIX.length)}`,
          usage,
          fontSize: node.value,
          lineHeight: undefined,
          fontWeight: undefined,
        });
      }
    });
  });

  const firstNode = root.first;
  return {
    description:
      firstNode?.type === 'comment' ? commentText(firstNode) : undefined,
    fonts,
    textStyles,
  };
};

export const readTypography = () =>
  parseTypography(Object.values(typographySources)[0] ?? '');
