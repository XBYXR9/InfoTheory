import { describe, expect, it } from 'vitest';
import { buildDFA, buildNFA } from './build';
import { complement, equivalent, product, subsetConstruction } from './constructions';
import { accepts, allStrings } from './fa';
import { substringDFA, overlap } from './patterns';
import { gradeFA } from './grader';
import { computeStars, isUnlocked } from './progressRules';
import { autoLayout } from './layout';

const B = ['0', '1'];
const evenOnes = buildDFA({ alphabet: B, start: 'e', states: [['e', 'even 1s', true], ['o', 'odd 1s']], delta: { e: { 0: 'e', 1: 'o' }, o: { 0: 'o', 1: 'e' } } });
const evenZeros = buildDFA({ alphabet: B, start: 'E', states: [['E', 'even 0s', true], ['O', 'odd 0s']], delta: { E: { 0: 'O', 1: 'E' }, O: { 0: 'E', 1: 'O' } } });
const endsWith10 = buildNFA({ alphabet: B, start: 'p', states: [['p', ''], ['q', ''], ['r', '', true]], edges: [['p', '0,1', 'p'], ['p', '1', 'q'], ['q', '0', 'r']] });

describe('subset construction', () => {
  it('produces an equivalent DFA', () => {
    const { dfa, rows } = subsetConstruction(endsWith10);
    expect(dfa.kind).toBe('DFA');
    expect(rows[0].label).toBe('{p}');
    expect(equivalent(dfa, endsWith10).equal).toBe(true);
    expect(gradeFA(dfa, (w) => w.endsWith('10')).status).toBe('correct');
  });
  it('handles epsilon moves and the empty set', () => {
    const n = buildNFA({ alphabet: B, start: 'a', states: [['a', ''], ['b', '', true]], edges: [['a', 'eps', 'b'], ['b', '1', 'b']] });
    const { rows, dfa } = subsetConstruction(n);
    expect(rows[0].label).toBe('{a,b}');
    expect(rows.some((r) => r.label === '∅')).toBe(true);
    for (const w of allStrings(B, 6)) expect(accepts(dfa, w)).toBe(/^1*$/.test(w));
  });
});

describe('equivalence', () => {
  it('finds a shortest difference', () => {
    const r = equivalent(evenOnes, evenZeros);
    expect(r).toEqual({ equal: false, counterexample: '0', acceptedBy: 'first' });
  });
});

describe('product construction', () => {
  it('AND = intersection, OR = union, with the full grid', () => {
    const and = product(evenOnes, evenZeros, 'and');
    const or = product(evenOnes, evenZeros, 'or');
    expect(and.states).toHaveLength(4);
    for (const w of allStrings(B, 8)) {
      expect(accepts(and, w)).toBe(accepts(evenOnes, w) && accepts(evenZeros, w));
      expect(accepts(or, w)).toBe(accepts(evenOnes, w) || accepts(evenZeros, w));
    }
  });
  it('complement flips a DFA', () => {
    const c = complement(evenOnes);
    for (const w of allStrings(B, 6)) expect(accepts(c, w)).toBe(!accepts(evenOnes, w));
  });
});

describe('patterns', () => {
  it('computes overlaps (fall-back targets)', () => {
    expect(overlap('10110', '101110')).toBe(2);
    expect(overlap('101111', '101110')).toBe(1);
  });
  it('substring DFAs are correct', () => {
    expect(gradeFA(substringDFA('101110', B), (w) => w.includes('101110')).status).toBe('correct');
    expect(gradeFA(substringDFA('101', B, 'avoid'), (w) => !w.includes('101')).status).toBe('correct');
  });
});

describe('progress rules', () => {
  it('stars', () => {
    expect(computeStars(0, false)).toBe(3);
    expect(computeStars(2, false)).toBe(3);
    expect(computeStars(3, false)).toBe(2);
    expect(computeStars(3, true)).toBe(1);
    expect(computeStars(0, true)).toBe(2);
  });
  it('unlocks in order', () => {
    expect(isUnlocked(0, [])).toBe(true);
    expect(isUnlocked(1, [false])).toBe(false);
    expect(isUnlocked(1, [true])).toBe(true);
  });
});

describe('layout', () => {
  it('puts states in columns by distance from start', () => {
    const m = autoLayout(substringDFA('11', B));
    const xs = m.states.map((s) => s.x);
    expect(new Set(xs).size).toBe(3);
  });
});

import { blockedBy, distToSegment } from './geometry';
describe('geometry', () => {
  it('detects arrows that would cross a state', () => {
    expect(distToSegment({ x: 5, y: 3 }, { x: 0, y: 0 }, { x: 10, y: 0 })).toBe(3);
    expect(blockedBy({ x: 0, y: 0 }, { x: 300, y: 0 }, [{ x: 150, y: 5 }])).toBe(true);
    expect(blockedBy({ x: 0, y: 0 }, { x: 300, y: 0 }, [{ x: 150, y: 120 }])).toBe(false);
  });
});
