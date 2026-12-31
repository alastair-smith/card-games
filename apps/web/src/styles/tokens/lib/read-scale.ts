import postcss from 'postcss';
import { commentText } from './comment-text';

export type ScaleToken = {
  name: string;
  classNames: string[];
  value: string;
  usage: string | undefined;
  /** The first variable the value is built from */
  inheritsFrom: string | undefined;
};

export type Scale = {
  name: string;
  description: string | undefined;
  isLength: boolean;
  tokens: ScaleToken[];
};

type ScaleNamespace = {
  namespace: string;
  /** Each class a token makes, with * for the name after the namespace */
  classNames: string[];
};

type ScaleFile = {
  name: string;
  namespaces: ScaleNamespace[];
  /** Whether each value is a length, so the docs can show it in pixels */
  isLength: boolean;
  /** Whether each token must be built from another variable */
  isBuiltFromVariables: boolean;
};

export const SCALE_FILES: ScaleFile[] = [
  {
    name: 'spacing',
    namespaces: [
      { namespace: '--spacing-', classNames: ['gap-*', 'p-*', 'm-*'] },
    ],
    isLength: true,
    isBuiltFromVariables: true,
  },
  {
    name: 'radius',
    namespaces: [{ namespace: '--radius-', classNames: ['rounded-*'] }],
    isLength: true,
    isBuiltFromVariables: true,
  },
  {
    name: 'shadow',
    namespaces: [
      { namespace: '--shadow-', classNames: ['shadow-*'] },
      { namespace: '--drop-shadow-', classNames: ['drop-shadow-*'] },
    ],
    isLength: false,
    isBuiltFromVariables: true,
  },
  {
    name: 'border-width',
    namespaces: [
      { namespace: '--border-width-', classNames: ['border-*'] },
      // Both feed the one focus-ring class
      { namespace: '--focus-ring-', classNames: [] },
    ],
    isLength: true,
    isBuiltFromVariables: false,
  },
  {
    name: 'layer',
    namespaces: [{ namespace: '--layer-', classNames: ['z-*'] }],
    isLength: false,
    isBuiltFromVariables: false,
  },
  {
    name: 'animation',
    namespaces: [
      { namespace: '--transition-duration-', classNames: ['duration-*'] },
      { namespace: '--animate-', classNames: ['animate-*'] },
    ],
    isLength: false,
    isBuiltFromVariables: false,
  },
  {
    name: 'breakpoint',
    namespaces: [{ namespace: '--breakpoint-', classNames: ['*:'] }],
    isLength: true,
    isBuiltFromVariables: false,
  },
  {
    name: 'icon',
    namespaces: [{ namespace: '--spacing-', classNames: ['size-*'] }],
    isLength: true,
    isBuiltFromVariables: true,
  },
];

const scaleSources = import.meta.glob<string>('../*.css', {
  query: '?raw',
  import: 'default',
  eager: true,
});

const firstVariable = (value: string) => value.match(/var\((--[\w-]+)\)/)?.[1];

export const parseScale = (
  source: string,
  scaleFile: ScaleFile,
): Omit<Scale, 'name' | 'isLength'> => {
  const root = postcss.parse(source);
  const tokens: ScaleToken[] = [];

  root.walkAtRules('theme', (themeRule) => {
    themeRule.each((node) => {
      if (node.type !== 'decl') return;

      const previousNode = node.prev();
      const scaleNamespace = scaleFile.namespaces.find(({ namespace }) =>
        node.prop.startsWith(namespace),
      );
      const key = scaleNamespace
        ? node.prop.slice(scaleNamespace.namespace.length)
        : undefined;
      tokens.push({
        name: node.prop,
        classNames:
          scaleNamespace?.classNames.map((className) =>
            className.replace('*', key ?? ''),
          ) ?? [],
        value: node.value,
        usage:
          previousNode?.type === 'comment'
            ? commentText(previousNode)
            : undefined,
        inheritsFrom: firstVariable(node.value),
      });
    });
  });

  const firstNode = root.first;
  return {
    description:
      firstNode?.type === 'comment' ? commentText(firstNode) : undefined,
    tokens,
  };
};

export const readScale = (
  name: string,
  sources: Record<string, string> = scaleSources,
): Scale => {
  const scaleFile = SCALE_FILES.find((file) => file.name === name);
  const source = Object.entries(sources).find(([path]) =>
    path.endsWith(`/${name}.css`),
  )?.[1];
  if (!scaleFile || source === undefined) {
    throw new Error(`No scale token file named ${name}.css`);
  }
  return {
    name,
    isLength: scaleFile.isLength,
    ...parseScale(source, scaleFile),
  };
};
