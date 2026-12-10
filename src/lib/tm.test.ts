import { describe, expect, it } from 'vitest';
import { buildTM, parseTmLabel, runTM, gradeTMDecide, gradeTMCompute, validateTM, formatTmMove, describeTmRun } from './tm';

const plus1 = () =>
  buildTM({
    alphabet: ['0', '1'],
    start: 'r',
    states: [['r', 'walk right to the end'], ['c', 'carry: add 1 here'], ['h', 'done', true]],
    edges: [['r', '0,1 -> R', 'r'], ['r', '_ -> L', 'c'], ['c', '1 -> 0, L', 'c'], ['c', '0 -> 1, S|_ -> 1, S', 'h']],
  });

describe('TM labels', () => {
  it('parses all spellings', () => {
    expect(parseTmLabel('0 -> 1, R')).toEqual({ reads: ['0'], write: '1', move: 'R' });
    expect(parseTmLabel('0/1,L')).toEqual({ reads: ['0'], write: '1', move: 'L' });
    expect(parseTmLabel('0,1 → R')).toEqual({ reads: ['0', '1'], write: null, move: 'R' });
    expect(parseTmLabel('□ -> 1 S')).toEqual({ reads: ['_'], write: '1', move: 'S' });
    expect('error' in parseTmLabel('0 -> 1, X')).toBe(true);
    expect('error' in parseTmLabel('01 -> R')).toBe(true);
    expect('error' in parseTmLabel('hello')).toBe(true);
    expect(formatTmMove({ reads: ['0', '1'], write: null, move: 'R' })).toBe('0,1→R');
    expect(formatTmMove({ reads: ['_'], write: '1', move: 'S' })).toBe('_→1,S');
  });
});

describe('TM simulation', () => {
  it('binary +1 with carry past the left end (two-way tape)', () => {
    const m = plus1();
    expect(runTM(m, '1011').output).toBe('1100');
    const r = runTM(m, '111');
    expect(r.status).toBe('accept');
    expect(r.output).toBe('1000');
    expect(r.outputStart).toBe(-1);
  });
  it('records the configurations', () => {
    const r = runTM(plus1(), '1');
    expect(describeTmRun(plus1(), r)).toBe('[r]1 ⊢ 1[r]_ ⊢ [c]1_ ⊢ [c]_0_ ⊢ [h]10_ ✅ accept');
  });
  it('stops runaway machines at the step cap', () => {
    const loop = buildTM({ alphabet: ['0'], start: 'a', states: [['a', 'run right forever'], ['b', 'never', true]], edges: [['a', '0,_ -> R', 'a']] });
    const r = runTM(loop, '0', 300);
    expect(r.status).toBe('timeout');
    expect(gradeTMDecide(loop, () => false, 3).status === 'wrong' && (gradeTMDecide(loop, () => false, 3) as { verdict: string }).verdict).toBe('no-halt');
  });
  it('grades computing machines', () => {
    const inc = (w: string) => {
      if (!w) return null;
      const n = (BigInt('0b' + w) + 1n).toString(2);
      return n.padStart(w.length, '0');
    };
    expect(gradeTMCompute(plus1(), inc, 7).status).toBe('correct');
    const r = gradeTMCompute(plus1(), inc, 7, true);
    expect(r.status === 'wrong' && r.counterexample).toBe('1');
    const bad = plus1();
    bad.edges[3].labels = ['0→1,S'];
    const r2 = gradeTMCompute(bad, inc, 7);
    expect(r2.status === 'wrong' && r2.verdict).toBe('wrongly-rejected');
  });
  it('flags nondeterminism', () => {
    const m = plus1();
    m.edges.push({ id: 'x', from: 'r', to: 'h', labels: ['0→R'] });
    expect(validateTM(m).some((i) => i.level === 'error' && i.text.includes('two arrows'))).toBe(true);
  });
});
