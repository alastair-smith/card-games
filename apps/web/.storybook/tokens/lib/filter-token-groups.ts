import type { TokenGroup } from './read-tokens';

/** Keeps the tokens matching the search, and every token inheriting one of them, directly or through others */
export const filterTokenGroups = (
  groups: TokenGroup[],
  search: string,
): TokenGroup[] => {
  const searchText = search.trim().toLowerCase();
  if (!searchText) return groups;

  const tokens = groups.flatMap((group) => group.tokens);
  const matchingNames = new Set(
    tokens
      .filter((token) =>
        [token.name, token.className ?? '', token.usage ?? ''].some((text) =>
          text.toLowerCase().includes(searchText),
        ),
      )
      .map((token) => token.name),
  );

  let isStillAdding = true;
  while (isStillAdding) {
    const inheritingTokens = tokens.filter(
      (token) =>
        !matchingNames.has(token.name) &&
        token.inheritsFrom !== undefined &&
        matchingNames.has(token.inheritsFrom),
    );
    for (const token of inheritingTokens) matchingNames.add(token.name);
    isStillAdding = inheritingTokens.length > 0;
  }

  return groups
    .map((group) => ({
      ...group,
      tokens: group.tokens.filter((token) => matchingNames.has(token.name)),
    }))
    .filter((group) => group.tokens.length > 0);
};
