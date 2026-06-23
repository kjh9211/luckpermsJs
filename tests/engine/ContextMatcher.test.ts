import { describe, it, expect } from 'vitest';
import { ContextMatcher } from '../../src/engine/ContextMatcher.js';

describe('ContextMatcher.matches', () => {
  it('empty node context always matches', () => {
    expect(ContextMatcher.matches({}, {})).toBe(true);
    expect(ContextMatcher.matches({}, { server: ['lobby'] })).toBe(true);
  });

  it('matching single key', () => {
    expect(ContextMatcher.matches({ server: ['lobby'] }, { server: ['lobby'] })).toBe(true);
  });

  it('node value missing from query', () => {
    expect(ContextMatcher.matches({ server: ['lobby'] }, { server: ['survival'] })).toBe(false);
  });

  it('query missing key entirely', () => {
    expect(ContextMatcher.matches({ server: ['lobby'] }, {})).toBe(false);
  });

  it('multiple keys all must match', () => {
    expect(
      ContextMatcher.matches(
        { server: ['lobby'], world: ['world'] },
        { server: ['lobby'], world: ['world'] },
      ),
    ).toBe(true);

    expect(
      ContextMatcher.matches(
        { server: ['lobby'], world: ['world'] },
        { server: ['lobby'], world: ['nether'] },
      ),
    ).toBe(false);
  });

  it('node wildcard * matches any query value', () => {
    expect(ContextMatcher.matches({ server: ['*'] }, { server: ['anything'] })).toBe(true);
  });

  it('query may have extra keys not in node context', () => {
    expect(ContextMatcher.matches({ server: ['lobby'] }, { server: ['lobby'], world: ['nether'] })).toBe(
      true,
    );
  });
});
