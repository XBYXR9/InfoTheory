import { describe, expect, it } from 'vitest';
import { buildDFA, buildNFA } from './build';
import { gradeFA } from './grader';

const endsIn0Wrong = buildDFA({
  alphabet: ['0', '1'],
  start: 'a',
  // bug: start state accepts, so the empty string is wrongly accepted
  states: [['a', 'not 0', true], ['b', 'last 0', true]],
  delta: { a: { 0: 'b', 1: 'a' }, b: { 0: 'b', 1: 'a' } },
});

describe('gradeFA', () => {
  it('finds the SHORTEST counterexample and says which way it is wrong', () => {
    const r = gradeFA(endsIn0Wrong, (w) => w.endsWith('0'));
    expect(r.status).toBe('wrong');
    if (r.status !== 'wrong') return;
    expect(r.counterexample).toBe('');
    expect(r.verdict).toBe('wrongly-accepted');
  });
  it('reports wrongly rejected strings with a trace', () => {
    const r = gradeFA(endsIn0Wrong, (w) => w.length === 1);
    // '' is accepted but should not be
    expect(r.status === 'wrong' && r.counterexample).toBe('');
    const r2 = gradeFA(buildDFA({ alphabet: ['0', '1'], start: 'a', states: [['a', '']], delta: { a: { 0: 'a', 1: 'a' } } }), (w) => w === '01');
    expect(r2.status).toBe('wrong');
    if (r2.status !== 'wrong') return;
    expect(r2.counterexample).toBe('01');
    expect(r2.verdict).toBe('wrongly-rejected');
    expect(r2.trace).toBe('a -0-> a -1-> a');
  });
  it('accepts a correct machine after checking every string up to length 12', () => {
    const r = gradeFA(
      buildDFA({ alphabet: ['0', '1'], start: 'e', states: [['e', '', true], ['o', '']], delta: { e: { 0: 'e', 1: 'o' }, o: { 0: 'o', 1: 'e' } } }),
      (w) => [...w].filter((c) => c === '1').length % 2 === 0,
    );
    expect(r).toEqual({ status: 'correct', checked: 8191, maxLen: 12 });
  });
  it('refuses to grade an invalid DFA and lists the problems', () => {
    const bad = buildNFA({ alphabet: ['0', '1'], start: 'a', states: [['a', '', true]], edges: [['a', '0', 'a']] }, 'DFA');
    const r = gradeFA(bad, () => true);
    expect(r.status).toBe('invalid');
  });
  it('grades NFAs too', () => {
    const n = buildNFA({
      alphabet: ['0', '1'], start: 'p',
      states: [['p', ''], ['q', ''], ['r', '', true]],
      edges: [['p', '0,1', 'p'], ['p', '1', 'q'], ['q', '0', 'r']],
    });
    expect(gradeFA(n, (w) => w.endsWith('10')).status).toBe('correct');
  });
});
