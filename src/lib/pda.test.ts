import { describe, expect, it } from 'vitest';
import { buildPDA, parsePdaLabel, runPDA, gradePDA, validatePDA, formatPdaMove, describePdaPath } from './pda';

const B = ['0', '1'];
// classic 0^n 1^n PDA (Sipser)
const zeroOne = () =>
  buildPDA({
    alphabet: B,
    start: 'q1',
    states: [['q1', 'start', true], ['q2', 'pushing 0s'], ['q3', 'popping for 1s'], ['q4', 'done', true]],
    edges: [['q1', 'ε,ε->$', 'q2'], ['q2', '0,ε->0', 'q2'], ['q2', '1,0->ε', 'q3'], ['q3', '1,0->ε', 'q3'], ['q3', 'ε,$->ε', 'q4']],
  });

describe('PDA labels', () => {
  it('parses all spellings', () => {
    expect(parsePdaLabel('0, ε -> 0')).toEqual({ read: '0', pop: 'ε', push: '0' });
    expect(parsePdaLabel('eps,$ -> eps')).toEqual({ read: 'ε', pop: '$', push: '' });
    expect(parsePdaLabel('1,A/BA')).toEqual({ read: '1', pop: 'A', push: 'BA' });
    expect(parsePdaLabel('1 A → ')).toEqual({ read: '1', pop: 'A', push: '' });
    expect('error' in parsePdaLabel('01,A->B')).toBe(true);
    expect('error' in parsePdaLabel('hello')).toBe(true);
    expect(formatPdaMove({ read: '0', pop: 'ε', push: '' })).toBe('0,ε→ε');
  });
});

describe('PDA simulation', () => {
  it('accepts exactly 0^n 1^n', () => {
    const m = zeroOne();
    for (const [w, ok] of [['', true], ['01', true], ['0011', true], ['001', false], ['10', false], ['0101', false]] as const)
      expect(runPDA(m, w).accepted, w).toBe(ok);
  });
  it('returns the accepting path with stacks', () => {
    const r = runPDA(zeroOne(), '01');
    expect(r.path.map((s) => s.config.stack)).toEqual(['', '$', '0$', '$', '']);
    expect(describePdaPath(zeroOne(), r.path)).toBe('q1[ε] -ε,ε→$-> q2[$] -0,ε→0-> q2[0$] -1,0→ε-> q3[$] -ε,$→ε-> q4[ε]');
  });
  it('survives ε-loops that push forever', () => {
    const loop = buildPDA({ alphabet: B, start: 'a', states: [['a', 'x'], ['b', 'y', true]], edges: [['a', 'ε,ε->X', 'a'], ['a', '1,X->ε', 'b']] });
    expect(runPDA(loop, '1').accepted).toBe(true);
    expect(runPDA(loop, '0').accepted).toBe(false);
  });
  it('handles nondeterminism (even palindromes)', () => {
    const m = buildPDA({
      alphabet: B,
      start: 's',
      states: [['s', 'start'], ['p', 'push first half'], ['q', 'match second half'], ['f', 'done', true]],
      edges: [['s', 'ε,ε->$', 'p'], ['p', '0,ε->0|1,ε->1', 'p'], ['p', 'ε,ε->ε', 'q'], ['q', '0,0->ε|1,1->ε', 'q'], ['q', 'ε,$->ε', 'f']],
    });
    expect(gradePDA(m, (w) => w.length % 2 === 0 && w === [...w].reverse().join(''), 8).status).toBe('correct');
  });
  it('grades with the shortest counterexample', () => {
    const r = gradePDA(zeroOne(), (w) => /^0*1*$/.test(w) && w.length % 2 === 0 && w.indexOf('1') === w.length / 2 && w.length > 0, 6);
    expect(r.status === 'wrong' && r.counterexample).toBe('');
  });
  it('validates labels and input symbols', () => {
    const m = zeroOne();
    m.edges[0].labels = ['bad'];
    m.edges[1].labels = ['a,ε->0'];
    const texts = validatePDA(m).filter((i) => i.level === 'error').map((i) => i.text);
    expect(texts).toHaveLength(2);
    expect(texts[1]).toContain('not in the input alphabet');
  });
});
