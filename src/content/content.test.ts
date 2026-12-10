import { describe, expect, it } from 'vitest';
import { readdirSync, readFileSync, statSync } from 'fs';
import { join } from 'path';
import { CHALLENGES } from './challenges';
import { gradeFA } from '../lib/grader';
import { validateFA } from '../lib/validate';
import { gradeEquivalence } from '../lib/grader';
import { checkConstraints } from '../lib/constraints';

describe('every challenge solution is correct', () => {
  for (const c of CHALLENGES) {
    it(c.id, () => {
      const sol = c.solution();
      expect(validateFA(sol).filter((i) => i.level !== 'info')).toEqual([]);
      const r = gradeFA(sol, c.predicate, c.maxLen ?? 12);
      expect(r.status).toBe('correct');
      for (const w of c.examples.yes) expect(c.predicate(w === 'ε' ? '' : w)).toBe(true);
      for (const w of c.examples.no) expect(c.predicate(w === 'ε' ? '' : w)).toBe(false);
      for (const s of sol.states) expect(s.meaning.length).toBeGreaterThan(0);
      expect(checkConstraints(sol, c.constraints)).toEqual([]);
      if (c.reference) expect(gradeEquivalence(sol, c.reference()).status).toBe('correct');
      expect(sol.kind).toBe(c.kind);
    });
  }
  it('ids are unique', () => {
    expect(new Set(CHALLENGES.map((c) => c.id)).size).toBe(CHALLENGES.length);
  });
});

function walk(dir: string): string[] {
  return readdirSync(dir).flatMap((f) => {
    const p = join(dir, f);
    return statSync(p).isDirectory() ? walk(p) : /\.(tsx?|css)$/.test(p) ? [p] : [];
  });
}

describe('style rule: no em dashes or en dashes anywhere in the source', () => {
  it('has none', () => {
    const dashes = new RegExp('[' + String.fromCharCode(0x2013) + String.fromCharCode(0x2014) + ']');
    const bad = walk(join(__dirname, '..')).filter((f) => dashes.test(readFileSync(f, 'utf8')));
    expect(bad).toEqual([]);
  });
});
