import postcss, { type Comment } from 'postcss';

export type Token = {
  name: string;
  className: string | undefined;
  value: string;
  usage: string | undefined;
  inheritsFrom: string | undefined;
  textColour: string | undefined;
  mutedTextColour: string | undefined;
  dangerTextColour: string | undefined;
  borderColour: string | undefined;
  mutedBorderColour: string | undefined;
  dangerBorderColour: string | undefined;
};

export type TokenKind = 'palette' | 'semantic';

export type TokenGroup = {
  name: string;
  kind: TokenKind;
  description: string | undefined;
  tokens: Token[];
};

type TokenFile = {
  name: string;
  kind: TokenKind;
  namespace: string;
  utility: string | undefined;
};

/** In the order the docs show them */
export const TOKEN_FILES = [
  {
    name: 'palette',
    kind: 'palette',
    namespace: '--color-',
    utility: undefined,
  },
  {
    name: 'background',
    kind: 'semantic',
    namespace: '--background-color-',
    utility: 'bg-',
  },
  {
    name: 'text',
    kind: 'semantic',
    namespace: '--foreground-',
    utility: undefined,
  },
  {
    name: 'border',
    kind: 'semantic',
    namespace: '--border-',
    utility: undefined,
  },
  {
    name: 'ring',
    kind: 'semantic',
    namespace: '--ring-color-',
    utility: 'ring-',
  },
  {
    name: 'suit',
    kind: 'semantic',
    namespace: '--text-color-',
    utility: 'text-',
  },
] as const satisfies TokenFile[];

const inheritedVariable = (value: string) =>
  value.match(/^var\((--[\w-]+)\)$/)?.[1];

const tokenFileSources = import.meta.glob<string>('../*.css', {
  query: '?raw',
  import: 'default',
  eager: true,
});

const commentText = (comment: Comment) =>
  comment.text
    .split('\n')
    .map((line) => line.replace(/^\s*\*\s?/, ''))
    .join(' ')
    .trim();

export const parseTokenFile = (
  source: string,
  tokenFile: TokenFile,
): Omit<TokenGroup, 'name' | 'kind'> => {
  const root = postcss.parse(source);
  const tokens: Token[] = [];

  const utilityVariables = new Map<string, Map<string, string | undefined>>();
  root.walkAtRules('utility', (utilityRule) => {
    const variables = new Map<string, string | undefined>();
    utilityRule.walkDecls((declaration) => {
      variables.set(declaration.prop, inheritedVariable(declaration.value));
    });
    utilityVariables.set(utilityRule.params, variables);
  });

  root.walkAtRules('theme', (themeRule) => {
    themeRule.each((node) => {
      if (node.type !== 'decl') return;

      const previousNode = node.prev();
      const className =
        tokenFile.utility && node.prop.startsWith(tokenFile.namespace)
          ? `${tokenFile.utility}${node.prop.slice(tokenFile.namespace.length)}`
          : undefined;
      const variablesSetByClass = className
        ? utilityVariables.get(className)
        : undefined;
      tokens.push({
        name: node.prop,
        className,
        value: node.value,
        usage:
          previousNode?.type === 'comment'
            ? commentText(previousNode)
            : undefined,
        inheritsFrom: inheritedVariable(node.value),
        textColour: variablesSetByClass?.get('--foreground-normal'),
        mutedTextColour: variablesSetByClass?.get('--foreground-muted'),
        dangerTextColour: variablesSetByClass?.get('--foreground-danger'),
        borderColour: variablesSetByClass?.get('--border-normal'),
        mutedBorderColour: variablesSetByClass?.get('--border-muted'),
        dangerBorderColour: variablesSetByClass?.get('--border-danger'),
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

export const readTokenGroups = (
  sources: Record<string, string> = tokenFileSources,
): TokenGroup[] =>
  TOKEN_FILES.map((tokenFile) => {
    const source = Object.entries(sources).find(([path]) =>
      path.endsWith(`/${tokenFile.name}.css`),
    )?.[1];
    if (source === undefined) {
      throw new Error(`No token file named ${tokenFile.name}.css`);
    }
    return {
      name: tokenFile.name,
      kind: tokenFile.kind,
      ...parseTokenFile(source, tokenFile),
    };
  });
