import { describe, expect, it } from 'vitest';
import { parseRegex, show, thompson, regexEquivalent, tryParse, foreignSymbol } from './regex';
import { accepts, allStrings } from './fa';
import { buildDFA } from './build';
import { dfaToRegex, eliminationUpdates, toGNFA, eliminate, innerStates, checkLabel, getLabel, G_START, G_ACCEPT } from './gnfa';
import { product } from './constructions';

const B = ['0', '1'];
const matches = (re: string, w: string) => accepts(thompson(parseRegex(re), B), w);

describe('regex parser and printer', () => {
  it('parses precedence: star > concat > union', () => {
    expect(show(parseRegex('0*1 ∪ 1'))).toBe('0*1 ∪ 1');
    expect(show(parseRegex('(0 ∪ 1)*00'))).toBe('(0 ∪ 1)*00');
    expect(show(parseRegex('(01)+'))).toBe('(01)+');
    expect(show(parseRegex('0|1'))).toBe('0 ∪ 1');
  });
  it('understands ε and ∅ spellings', () => {
    expect(show(parseRegex('eps ∪ 0'))).toBe('ε ∪ 0');
    expect(show(parseRegex('∅*'))).toBe('∅*');
  });
  it('reports friendly errors', () => {
    expect(tryParse('(01')).toEqual({ ok: false, error: 'Missing closing parenthesis ")"' });
    expect(tryParse('*0').ok).toBe(false);
    expect(tryParse('0 ∪').ok).toBe(false);
    expect(foreignSymbol(parseRegex('0a'), B)).toBe('a');
  });
});

describe('Thompson construction', () => {
  const cases: [string, (w: string) => boolean][] = [
    ['0* ∪ (01)+', (w) => /^(0*|(01)+)$/.test(w)],
    ['(((11)*(00)) ∪ 101)*', (w) => /^((11)*00|101)*$/.test(w)],
    ['(0 ∪ 1)*00(0 ∪ 1)*', (w) => w.includes('00')],
    ['∅', () => false],
    ['ε', (w) => w === ''],
    ['∅*', (w) => w === ''],
  ];
  for (const [re, pred] of cases) {
    it(re, () => {
      const n = thompson(parseRegex(re), B);
      for (const w of allStrings(B, 8)) expect(accepts(n, w)).toBe(pred(w));
    });
  }
});

describe('regex identities', () => {
  const eq = (a: string, b: string) => regexEquivalent(parseRegex(a), parseRegex(b), B).equal;
  it('(ε ∪ r)* = r*', () => expect(eq('(ε ∪ 01)*', '(01)*')).toBe(true));
  it('(r ∪ s)* is not r* ∪ s*', () => expect(eq('(0 ∪ 1)*', '0* ∪ 1*')).toBe(false));
  it('r ∪ st is not (r ∪ s)(r ∪ t) in general', () => expect(eq('0 ∪ 10', '(0 ∪ 1)(0 ∪ 0)')).toBe(false));
  it('matches simple strings', () => {
    expect(matches('1(0 ∪ 1)*0', '10')).toBe(true);
    expect(matches('1(0 ∪ 1)*0', '1')).toBe(false);
  });
});

describe('GNFA elimination', () => {
  const evenOnes = buildDFA({ alphabet: B, start: 'e', states: [['e', '', true], ['o', '']], delta: { e: { 0: 'e', 1: 'o' }, o: { 0: 'o', 1: 'e' } } });
  it('adds a new start and accept', () => {
    const g = toGNFA(evenOnes);
    expect(show(getLabel(g, G_START, 'e'))).toBe('ε');
    expect(show(getLabel(g, 'e', G_ACCEPT))).toBe('ε');
    expect(innerStates(g)).toEqual(['e', 'o']);
  });
  it('lists the updates for eliminating a state', () => {
    const g = toGNFA(evenOnes);
    const ups = eliminationUpdates(g, 'o');
    expect(ups).toHaveLength(1);
    expect(show(ups[0].next)).toBe('0 ∪ 10*1');
  });
  it('produces an equivalent regex in any elimination order', () => {
    for (const order of [['e', 'o'], ['o', 'e']]) {
      const { regex } = dfaToRegex(evenOnes, order);
      const n = thompson(regex, B);
      for (const w of allStrings(B, 9)) expect(accepts(n, w)).toBe(accepts(evenOnes, w));
    }
  });
  it('works on the 4-state "odd 1s and even 0s" product', () => {
    const o1 = buildDFA({ alphabet: B, start: 'e', states: [['e', ''], ['o', '', true]], delta: { e: { 0: 'e', 1: 'o' }, o: { 0: 'o', 1: 'e' } } });
    const e0 = buildDFA({ alphabet: B, start: 'E', states: [['E', '', true], ['O', '']], delta: { E: { 0: 'O', 1: 'E' }, O: { 0: 'E', 1: 'O' } } });
    const p = product(o1, e0, 'and');
    const { regex, steps } = dfaToRegex(p);
    expect(steps).toHaveLength(5);
    const n = thompson(regex, B);
    for (const w of allStrings(B, 8)) expect(accepts(n, w)).toBe(accepts(p, w));
    expect(Object.keys(steps[4].label)).toEqual([`${G_START}>${G_ACCEPT}`]);
  });
  it('checks a typed label by language, not by spelling', () => {
    const g = toGNFA(evenOnes);
    const u = eliminationUpdates(g, 'o')[0];
    expect(checkLabel(parseRegex('0 | 1 0* 1'), u.next, B).ok).toBe(true);
    const bad = checkLabel(parseRegex('0 ∪ 11'), u.next, B);
    expect(bad).toEqual({ ok: false, counterexample: '101', typedAccepts: false });
    expect(eliminate(g, 'o').states).toHaveLength(3);
  });
});
