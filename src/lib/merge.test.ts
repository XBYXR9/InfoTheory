import { describe, expect, it } from 'vitest';
import { buildDFA } from './build';
import { checkProduct, pairGrid, productSteps, explainPairStep } from './merge';
import { product } from './constructions';
import { endsWithDFA } from './patterns';
import { gradeFA } from './grader';

const B = ['0', '1'];
const odd1 = buildDFA({ alphabet: B, start: 'e', states: [['e', 'even 1s'], ['o', 'odd 1s', true]], delta: { e: { 0: 'e', 1: 'o' }, o: { 0: 'o', 1: 'e' } } });
const even0 = buildDFA({ alphabet: B, start: 'E', states: [['E', 'even 0s', true], ['O', 'odd 0s']], delta: { E: { 0: 'O', 1: 'E' }, O: { 0: 'E', 1: 'O' } } });

describe('merge lab', () => {
  it('builds the empty grid with all pairs and no arrows', () => {
    const g = pairGrid(odd1, even0);
    expect(g.states).toHaveLength(4);
    expect(g.edges).toHaveLength(0);
    expect(g.states.every((s) => !s.start && !s.accepting)).toBe(true);
    expect(new Set(g.states.map((s) => `${s.x},${s.y}`)).size).toBe(4);
  });
  it('accepts the true product and explains wrong arrows', () => {
    expect(checkProduct(product(odd1, even0, 'and'), odd1, even0, 'and')).toEqual([]);
    const probs = checkProduct(pairGrid(odd1, even0), odd1, even0, 'and');
    expect(probs.filter((p) => p.kind === 'arrow')).toHaveLength(8);
    expect(probs.some((p) => p.kind === 'start')).toBe(true);
    const acc = probs.filter((p) => p.kind === 'accept');
    expect(acc).toHaveLength(1);
    expect(acc[0].text).toMatch(/\(o,E\) should be accepting/);
  });
  it('knows the OR accepting rule', () => {
    const probs = checkProduct(product(odd1, even0, 'and'), odd1, even0, 'or');
    expect(probs.filter((p) => p.kind === 'accept')).toHaveLength(2);
  });
  it('explains one pair step in words', () => {
    expect(explainPairStep(odd1, even0, 'e', 'E', '1')).toBe('(e,E) on 1: first machine e -1-> o, second machine E -1-> E, so go to (o,E).');
  });
  it('auto-solve steps end in the true product', () => {
    const steps = productSteps(odd1, even0, 'or');
    expect(steps).toHaveLength(4);
    expect(checkProduct(steps[3].machine, odd1, even0, 'or')).toEqual([]);
  });
});

describe('ends-with DFA', () => {
  it('is correct', () => {
    expect(gradeFA(endsWithDFA('010', B), (w) => w.endsWith('010')).status).toBe('correct');
  });
});
