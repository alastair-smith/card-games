import { icons } from 'lucide-react';

// Loaded only when asked for, so the source reaches the browser only on the
// Icons page
const sourceLoaders = import.meta.glob<string>(
  ['../../../**/*.{ts,tsx}', '!../../../**/*.{test,stories}.{ts,tsx}'],
  { query: '?raw', import: 'default' },
);

const LUCIDE_IMPORT_PATTERN = /import\s*\{([^}]*)\}\s*from\s*'lucide-react'/g;

/** A name in Lucide's icons, such as Crown */
type IconName = keyof typeof icons;

export type ImportedIcon = {
  name: IconName;
  fileCount: number;
};

const isIconName = (name: string): name is IconName =>
  Object.hasOwn(icons, name);

/** The Lucide icon names a file imports, whichever alias it uses */
export const parseLucideImports = (source: string): IconName[] =>
  [...source.matchAll(LUCIDE_IMPORT_PATTERN)]
    .flatMap((match) => (match[1] ?? '').split(','))
    .map((specifier) =>
      (specifier.trim().split(/\s+as\s+/)[0] ?? '')
        .replace(/^type\s+/, '')
        .replace(/^Lucide/, '')
        .replace(/Icon$/, ''),
    )
    .filter(isIconName);

export const listImportedIcons = (
  sources: Record<string, string>,
): ImportedIcon[] => {
  const fileCountByName = new Map<IconName, number>();
  for (const source of Object.values(sources)) {
    for (const name of new Set(parseLucideImports(source))) {
      fileCountByName.set(name, (fileCountByName.get(name) ?? 0) + 1);
    }
  }
  return [...fileCountByName]
    .map(([name, fileCount]) => ({ name, fileCount }))
    .sort((icon, otherIcon) => icon.name.localeCompare(otherIcon.name));
};

export const readImportedIcons = async () =>
  listImportedIcons(
    Object.fromEntries(
      await Promise.all(
        Object.entries(sourceLoaders).map(async ([path, loadSource]) => [
          path,
          await loadSource(),
        ]),
      ),
    ),
  );
