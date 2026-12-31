import { icons } from 'lucide-react';
import { useEffect, useId, useState } from 'react';
import { Input } from '~/components/ui/input';
import { Label } from '~/components/ui/label';
import { Link } from '~/components/ui/link';
import {
  type ImportedIcon,
  readImportedIcons,
} from '~/styles/tokens/lib/read-icons';
import { readScale, type Scale } from '~/styles/tokens/lib/read-scale';
import { ScaleTokens } from '~/styles/tokens/scale-tokens';

const IconSizes = ({ iconSizes }: { iconSizes: Scale }) => (
  <ScaleTokens
    sections={[
      {
        title: 'Sizes',
        scale: iconSizes,
        renderSample: (token) => (
          <icons.Crown
            aria-hidden
            style={{
              width: `var(${token.name})`,
              height: `var(${token.name})`,
            }}
          />
        ),
      },
    ]}
  />
);

export const ImportedIcons = ({
  importedIcons,
}: {
  importedIcons: ImportedIcon[] | undefined;
}) => {
  const searchId = useId();
  const [search, setSearch] = useState('');
  const shownIcons = importedIcons?.filter((icon) =>
    icon.name.toLowerCase().includes(search.trim().toLowerCase()),
  );

  return (
    <section
      aria-labelledby={`${searchId}-heading`}
      className='flex flex-col gap-3 rounded-md bg-main p-4'
    >
      <h2 id={`${searchId}-heading`} className='font-semibold text-xl'>
        Icons in use
      </h2>
      <p>
        Every Lucide icon the app imports, so the same idea gets the same icon.
        To find a new one, search{' '}
        <Link href='https://lucide.dev/icons/' target='_blank'>
          Lucide's icons
        </Link>
        .
      </p>
      <div className='flex max-w-md flex-col gap-2'>
        <Label htmlFor={searchId}>Search icons</Label>
        <Input
          id={searchId}
          type='search'
          value={search}
          placeholder='An icon name, such as crown'
          onChange={(event) => setSearch(event.target.value)}
        />
      </div>
      {shownIcons === undefined ? (
        <p>Finding the icons…</p>
      ) : shownIcons.length === 0 ? (
        <p>No icons match “{search}”.</p>
      ) : (
        <ul className='grid grid-cols-[repeat(auto-fill,minmax(8rem,1fr))] gap-3'>
          {shownIcons.map((icon) => {
            const Icon = icons[icon.name];
            return (
              <li
                key={icon.name}
                className='flex flex-col items-center gap-1 rounded-md border border-white bg-panel p-2 text-center text-sm'
              >
                <Icon aria-hidden className='size-6' />
                <span className='font-medium wrap-anywhere'>{icon.name}</span>
                <span className='text-muted text-xs'>
                  {icon.fileCount} {icon.fileCount === 1 ? 'file' : 'files'}
                </span>
              </li>
            );
          })}
        </ul>
      )}
    </section>
  );
};

export const IconTokens = ({
  iconSizes = readScale('icon'),
}: {
  iconSizes?: Scale;
}) => {
  const [importedIcons, setImportedIcons] = useState<ImportedIcon[]>();

  useEffect(() => {
    readImportedIcons().then(setImportedIcons);
  }, []);

  return (
    <div className='flex flex-col gap-6'>
      <IconSizes iconSizes={iconSizes} />
      <ImportedIcons importedIcons={importedIcons} />
    </div>
  );
};
