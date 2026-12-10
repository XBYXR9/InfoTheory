import { describe, expect, it } from 'vitest';
import { buildDFA, buildNFA } from './build';
import { accepts, allStrings, describeRun, epsClosure, runFA } from './fa';
import { EPS, parseSymbolList } from './types';

const evenOnes = buildDFA({
  alphabet: ['0', '1'],
  start: 'e',
  states: [['e', 'even', true], ['o', 'odd']],
  delta: { e: { 0: 'e', 1: 'o' }, o: { 0: 'o', 1: 'e' } },
});

// NFA: contains an a and later a b (3 states)
const aThenB = buildNFA({
  alphabet: ['a', 'b'],
  start: 'p',
  states: [['p', 'waiting'], ['q', 'saw an a'], ['r', 'saw a then b', true]],
  edges: [['p', 'a,b', 'p'], ['p', 'a', 'q'], ['q', 'a,b', 'q'], ['q', 'b', 'r'], ['r', 'a,b', 'r']],
});

describe('DFA simulation', () => {
  it('accepts even number of 1s', () => {
    expect(accepts(evenOnes, '')).toBe(true);
    expect(accepts(evenOnes, '1')).toBe(false);
    expect(accepts(evenOnes, '0110')).toBe(true);
  });
  it('records one step per symbol', () => {
    const r = runFA(evenOnes, '101');
    expect(r.steps).toHaveLength(4);
    expect(r.steps[3].active).toEqual(['e']); // two 1s: even
    expect(r.steps[1].edges).toHaveLength(1);
  });
  it('describes the path', () => {
    expect(describeRun(evenOnes, '10')).toBe('e -1-> o -0-> o');
  });
});

describe('NFA simulation', () => {
  it('tracks sets of states', () => {
    expect(accepts(aThenB, 'ab')).toBe(true);
    expect(accepts(aThenB, 'ba')).toBe(false);
    expect(accepts(aThenB, 'bbabb')).toBe(true);
    expect(runFA(aThenB, 'a').steps[1].active.sort()).toEqual(['p', 'q']);
  });
  it('follows epsilon arrows (closure)', () => {
    const n = buildNFA({
      alphabet: ['0'],
      start: 'a',
      states: [['a', ''], ['b', ''], ['c', '', true]],
      edges: [['a', 'eps', 'b'], ['b', 'eps', 'c']],
    });
    expect([...epsClosure(n, ['a'])].sort()).toEqual(['a', 'b', 'c']);
    expect(accepts(n, '')).toBe(true);
    expect(accepts(n, '0')).toBe(false);
  });
  it('reports getting stuck', () => {
    const n = buildNFA({ alphabet: ['0', '1'], start: 'a', states: [['a', '', true]], edges: [['a', '0', 'a']] });
    expect(runFA(n, '010').stuckAt).toBe(1);
  });
});

describe('helpers', () => {
  it('lists strings in shortlex order', () => {
    expect([...allStrings(['0', '1'], 2)]).toEqual(['', '0', '1', '00', '01', '10', '11']);
    expect([...allStrings(['0', '1'], 12)]).toHaveLength(8191);
  });
  it('parses symbol lists and epsilon spellings', () => {
    expect(parseSymbolList('0, 1,0')).toEqual(['0', '1']);
    expect(parseSymbolList('eps')).toEqual([EPS]);
    expect(parseSymbolList('epsilon,1')).toEqual([EPS, '1']);
  });
});
