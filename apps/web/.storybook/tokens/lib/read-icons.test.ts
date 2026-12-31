import { describe, expect, it } from 'vitest';
import { listImportedIcons, parseLucideImports } from './read-icons';

describe('reading the imported icons', () => {
  it('reads each Lucide icon a file imports, whichever alias it uses', () => {
    expect(
      parseLucideImports(
        `import { CrownIcon, type LucideIcon, UserRound } from 'lucide-react';
        import { LucideX as Close } from 'lucide-react';
        import { Button } from '~/components/ui/button';`,
      ),
    ).toEqual(['Crown', 'UserRound', 'X']);
  });

  it('lists each icon once, in order, with how many files import it', () => {
    expect(
      listImportedIcons({
        './a.tsx': "import { CrownIcon, XIcon } from 'lucide-react';",
        './b.tsx': "import { XIcon } from 'lucide-react';",
      }),
    ).toEqual([
      { name: 'Crown', fileCount: 1 },
      { name: 'X', fileCount: 2 },
    ]);
  });
});
