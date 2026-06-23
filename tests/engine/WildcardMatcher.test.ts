import { describe, it, expect } from 'vitest';
import { WildcardMatcher } from '../../src/engine/WildcardMatcher.js';

describe('WildcardMatcher.matches', () => {
  it('exact match', () => {
    expect(WildcardMatcher.matches('a.b.c', 'a.b.c')).toBe(true);
  });

  it('no match on different key', () => {
    expect(WildcardMatcher.matches('a.b.c', 'a.b.d')).toBe(false);
  });

  it('* matches anything', () => {
    expect(WildcardMatcher.matches('*', 'dashboard.manage')).toBe(true);
    expect(WildcardMatcher.matches('*', 'x')).toBe(true);
  });

  it('trailing wildcard matches prefix itself', () => {
    expect(WildcardMatcher.matches('dashboard.*', 'dashboard')).toBe(true);
  });

  it('trailing wildcard matches deeper paths', () => {
    expect(WildcardMatcher.matches('dashboard.*', 'dashboard.manage')).toBe(true);
    expect(WildcardMatcher.matches('dashboard.*', 'dashboard.admin.delete')).toBe(true);
  });

  it('trailing wildcard does NOT match unrelated paths', () => {
    expect(WildcardMatcher.matches('dashboard.*', 'users.manage')).toBe(false);
  });

  it('partial prefix does not match', () => {
    expect(WildcardMatcher.matches('dash.*', 'dashboard.manage')).toBe(false);
  });
});

describe('WildcardMatcher.specificity', () => {
  it('exact node has higher specificity than wildcard of same depth', () => {
    expect(WildcardMatcher.specificity('a.b.c')).toBeGreaterThan(
      WildcardMatcher.specificity('a.b.*'),
    );
  });

  it('deeper wildcard beats shallower wildcard', () => {
    expect(WildcardMatcher.specificity('a.b.*')).toBeGreaterThan(
      WildcardMatcher.specificity('a.*'),
    );
  });

  it('bare * has the lowest specificity', () => {
    expect(WildcardMatcher.specificity('a.*')).toBeGreaterThan(
      WildcardMatcher.specificity('*'),
    );
  });
});
