import { useEffect, useId, useRef, useState } from 'react';
import { Button } from '~/components/ui/button';
import { Input } from '~/components/ui/input';
import { Label } from '~/components/ui/label';
import { computedColorToHsl } from '~/styles/tokens/lib/computed-color-to-hsl';
import { filterTokenGroups } from '~/styles/tokens/lib/filter-token-groups';
import { readHsl } from '~/styles/tokens/lib/read-hsl';
import {
  readTokenGroups,
  type Token,
  type TokenGroup,
} from '~/styles/tokens/lib/read-tokens';
import { cn } from '~/utils/cn';
import { ColourWheel } from './colour-wheel';

const TokenCard = ({
  token,
  onTokenNameClick,
}: {
  token: Token;
  onTokenNameClick: (name: string) => void;
}) => {
  const swatchRef = useRef<HTMLElement>(null);
  const [computedHsl, setComputedHsl] = useState<string>();

  // The browser replaces var() in the variable's value; the shown colour is a
  // fallback, as it's rounded to 8-bit RGB
  useEffect(() => {
    if (!swatchRef.current) return;
    const variableValue = getComputedStyle(document.documentElement)
      .getPropertyValue(token.name)
      .trim();
    setComputedHsl(
      readHsl(variableValue) ??
        computedColorToHsl(getComputedStyle(swatchRef.current).backgroundColor),
    );
  }, [token.name]);

  return (
    <div className='grid grid-cols-[auto_1fr] grid-rows-[auto_auto_1fr] gap-x-3 gap-y-1 rounded-md border border-white bg-panel p-2 text-sm'>
      <dt className='col-start-2 font-medium'>
        <Button
          variant='link'
          size='fit'
          aria-label={`Show ${token.name} and the colours inheriting it`}
          onClick={() => onTokenNameClick(token.name)}
        >
          <code>{token.className ?? token.name}</code>
        </Button>
      </dt>
      <dd
        ref={swatchRef}
        aria-hidden
        className='col-start-1 row-span-3 row-start-1 flex h-12 w-18 items-center justify-center rounded-tr-full rounded-bl-full border-2 border-white font-bold text-lg'
        style={{
          background: `var(${token.name})`,
          ...(token.borderColour && {
            borderTopColor: `var(${token.borderColour})`,
            borderRightColor: `var(${token.borderColour})`,
            borderBottomColor: `var(${token.mutedBorderColour})`,
            borderLeftColor: `var(${token.dangerBorderColour})`,
          }),
        }}
      >
        {token.textColour && (
          <span style={{ color: `var(${token.textColour})` }}>A</span>
        )}
        {token.mutedTextColour && (
          <span style={{ color: `var(${token.mutedTextColour})` }}>a</span>
        )}
        {token.dangerTextColour && (
          <span style={{ color: `var(${token.dangerTextColour})` }}>!</span>
        )}
      </dd>
      {token.usage && <dd className='col-start-2'>{token.usage}</dd>}
      <dd
        className={cn(
          'col-start-2 flex flex-wrap items-end justify-between gap-x-2 text-muted text-xs',
          token.usage ? 'row-start-3' : 'row-start-2',
        )}
      >
        <span className='whitespace-nowrap'>{computedHsl ?? token.value}</span>
        {token.inheritsFrom && (
          <Button
            variant='link'
            size='fit'
            className='ml-auto'
            aria-label={`Show colours inheriting ${token.inheritsFrom}`}
            onClick={() =>
              token.inheritsFrom && onTokenNameClick(token.inheritsFrom)
            }
          >
            <code>{token.inheritsFrom}</code>
          </Button>
        )}
      </dd>
    </div>
  );
};

const TOKEN_GROUPS = readTokenGroups();

export const ColourTokens = ({
  groups = TOKEN_GROUPS,
}: {
  groups?: TokenGroup[];
}) => {
  const searchId = useId();
  const [search, setSearch] = useState('');
  const searchInputRef = useRef<HTMLInputElement>(null);
  const filteredGroups = filterTokenGroups(groups, search);
  const colourCount = filteredGroups.reduce(
    (count, group) => count + group.tokens.length,
    0,
  );

  const handleSearchClear = () => {
    setSearch('');
    searchInputRef.current?.focus();
  };

  return (
    <div className='flex flex-col gap-6 rounded-md bg-main p-4'>
      <div className='flex flex-col gap-2'>
        <Label htmlFor={searchId}>Search colours</Label>
        <div className='flex max-w-md gap-2'>
          <Input
            ref={searchInputRef}
            id={searchId}
            type='search'
            value={search}
            placeholder='A class, variable or usage, such as dark-green'
            onChange={(event) => setSearch(event.target.value)}
          />
          <Button
            variant='secondary'
            disabled={!search}
            onClick={handleSearchClear}
          >
            Clear
          </Button>
        </div>
        <p aria-live='polite' className='sr-only'>
          {search.trim() &&
            `${colourCount} ${colourCount === 1 ? 'colour' : 'colours'} found`}
        </p>
      </div>

      {filteredGroups.length === 0 && <p>No colours match “{search}”.</p>}

      {filteredGroups.map((group) => (
        <section
          key={group.name}
          aria-labelledby={`${searchId}-${group.name}`}
          className='flex flex-col gap-3'
        >
          <h2
            id={`${searchId}-${group.name}`}
            className='font-semibold text-xl capitalize'
          >
            {group.name}
          </h2>
          {group.description && <p>{group.description}</p>}
          {group.kind === 'palette' && (
            <ColourWheel
              colours={group.tokens.map((token) => ({
                name: token.name,
                value: `var(${token.name})`,
              }))}
              title='Palette colours in order of hue'
              caption='Select palette colour.'
              onColourClick={setSearch}
              onClear={() => setSearch('')}
            />
          )}
          <dl className='grid gap-3 sm:grid-cols-2'>
            {group.tokens.map((token) => (
              <TokenCard
                key={token.name}
                token={token}
                onTokenNameClick={setSearch}
              />
            ))}
          </dl>
        </section>
      ))}
    </div>
  );
};
