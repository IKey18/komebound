import { describe, it, expect } from 'vitest';
import { SECTION_KEYS, BRIEFING_PHASES } from './types';

describe('BRIEFING_PHASES configuration', () => {
  it('covers all 9 section keys exactly once', () => {
    const flat = BRIEFING_PHASES.flatMap((p) => p.sections);
    expect(flat.sort()).toEqual([...SECTION_KEYS].sort());
  });

  it('has 3 phases (pre / travel / local)', () => {
    expect(BRIEFING_PHASES.map((p) => p.id)).toEqual(['pre', 'travel', 'local']);
  });
});
