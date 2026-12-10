import { describe, expect, it } from 'vitest';
import { buildDFA, buildNFA } from './build';
import { compareSets, explainClosure, explainStart, explainStep, fmtSet, setAccepting } from './subsetLab';
import { checkConstraints, isNondeterministic, usesEpsilon } from './constraints';
import { gradeEquivalence } from './grader';
import { subsetConstruction } from './constructions';

const n4 = buildNFA({
  alphabet: ['a', 'b'],
  start: 'q1',
  states: [['q1', '', true], ['q2', ''], ['q3', '']],
  edges: [['q1', 'b', 'q2'], ['q1', 'eps', 'q3'], ['q2', 'a', 'q2'], ['q2', 'a,b', 'q3'], ['q3', 'a', 'q1']],
});

describe('subset lab explanations', () => {
  it('explains the start closure', () => {
    const e = explainStart(n4);
    expect(fmtSet(n4, e.result)).toBe('{q1,q3}');
    expect(e.lines.some((l) => l.includes('q1 -ε-> q3'))).toBe(true);
  });
  it('explains a step: move then close', () => {
    const e = explainStep(n4, ['q1', 'q3'], 'a');
    expect(fmtSet(n4, e.moved)).toBe('{q1}');
    expect(fmtSet(n4, e.result)).toBe('{q1,q3}');
    const b = explainStep(n4, ['q1', 'q3'], 'b');
    expect(fmtSet(n4, b.result)).toBe('{q2}');
    expect(b.lines).toContain('q3 has no b-arrow (that branch dies)');
  });
  it('closure with nothing new says so', () => {
    expect(explainClosure(n4, ['q2']).lines[0]).toMatch(/No ε-arrows/);
  });
  it('agrees with the full subset construction', () => {
    const { rows } = subsetConstruction(n4);
    for (const r of rows) for (const a of n4.alphabet) {
      const e = explainStep(n4, r.ids, a);
      expect([...e.result].sort().join(',')).toBe(r.on[a]);
    }
    expect(rows[0].label).toBe('{q1,q3}');
    expect(rows.some((r) => r.label === '∅')).toBe(true);
  });
  it('compares sets', () => {
    expect(compareSets(['a', 'b'], ['b', 'c'])).toEqual({ ok: false, missing: ['a'], extra: ['c'] });
    expect(compareSets([], []).ok).toBe(true);
    expect(setAccepting(n4, ['q2', 'q1'])).toBe(true);
    expect(setAccepting(n4, [])).toBe(false);
  });
});

describe('constraints', () => {
  const dfa = buildDFA({ alphabet: ['0'], start: 'a', states: [['a', '', true]], delta: { a: { 0: 'a' } } });
  it('detects nondeterminism and epsilon', () => {
    expect(isNondeterministic(dfa)).toBe(false);
    expect(isNondeterministic(n4)).toBe(true);
    expect(usesEpsilon(n4)).toBe(true);
  });
  it('produces friendly messages', () => {
    const msgs = checkConstraints(dfa, { maxStates: 0, mustBeNondeterministic: true, mustUseEpsilon: true }).map((i) => i.text);
    expect(msgs[0]).toBe('Use at most 0 states (you have 1).');
    expect(msgs).toHaveLength(3);
  });
});

describe('equivalence grading', () => {
  it('accepts the subset construction and catches a wrong DFA with a shortest counterexample', () => {
    expect(gradeEquivalence(subsetConstruction(n4).dfa, n4).status).toBe('correct');
    const allA = buildDFA({ alphabet: ['a', 'b'], start: 'x', states: [['x', '', true]], delta: { x: { a: 'x', b: 'x' } } });
    const r = gradeEquivalence(allA, n4);
    expect(r.status).toBe('wrong');
    if (r.status === 'wrong') {
      expect(r.counterexample).toBe('b');
      expect(r.verdict).toBe('wrongly-accepted');
    }
  });
});
