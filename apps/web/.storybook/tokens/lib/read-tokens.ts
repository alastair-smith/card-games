import postcss, { type AtRule } from 'postcss';
import { commentText } from './comment-text';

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

const tokenFileSources = import.meta.glob<string>(
  '../../../src/styles/tokens/*.css',
  {
    query: '?raw',
    import: 'default',
    eager: true,
  },
);

export const parseTokenFile = (
  source: string,
  tokenFile: TokenFile,
): Omit<TokenGroup, 'name' | 'kind'> => {
  const root = postcss.parse(source);
  const tokens: Token[] = [];

  const utilityRules = new Map<string, AtRule>();
  root.walkAtRules('utility', (utilityRule) => {
    utilityRules.set(utilityRule.params, utilityRule);
  });
  // Includes the variables of each utility it @applies
  const variablesOf = (utilityName: string) => {
    const variables = new Map<string, string | undefined>();
    utilityRules.get(utilityName)?.each((node) => {
      if (node.type === 'atrule' && node.name === 'apply') {
        for (const appliedName of node.params.split(/\s+/)) {
          for (const [name, value] of variablesOf(appliedName)) {
            variables.set(name, value);
          }
        }
      } else if (node.type === 'decl') {
        variables.set(node.prop, inheritedVariable(node.value));
      }
    });
    return variables;
  };

  root.walkAtRules('theme', (themeRule) => {
    themeRule.each((node) => {
      if (node.type !== 'decl') return;

      const previousNode = node.prev();
      const className =
        tokenFile.utility && node.prop.startsWith(tokenFile.namespace)
          ? `${tokenFile.utility}${node.prop.slice(tokenFile.namespace.length)}`
          : undefined;
      const variablesSetByClass = className
        ? variablesOf(className)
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
