import { describe, expect, it } from 'vitest';
import { parseRegex, show, regexEquivalent } from './regex';
import { combine, isPieceOf, nextPiece, postOrder, describeOp } from './thompsonLab';

const sym = (c: string) => ({ t: 'sym' as const, c });

describe('Thompson Lab', () => {
  const target = parseRegex('0* ∪ (01)+');
  it('lists pieces children first', () => {
    expect(postOrder(target).map(show)).toEqual(['0', '0*', '0', '1', '01', '(01)+', '0* ∪ (01)+']);
  });
  it('recognizes pieces of the target', () => {
    expect(isPieceOf(combine('concat', sym('0'), sym('1')), target)).toBe(true);
    expect(isPieceOf(combine('concat', sym('1'), sym('0')), target)).toBe(false);
  });
  it('suggests the next piece, counting repeated leaves', () => {
    expect(show(nextPiece(target, [])!)).toBe('0');
    expect(show(nextPiece(target, [sym('0')])!)).toBe('0*');
    const star = combine('star', sym('0'));
    expect(show(nextPiece(target, [star])!)).toBe('0');
    expect(show(nextPiece(target, [star, sym('0')])!)).toBe('1');
    const full = combine('union', star, combine('plus', combine('concat', sym('0'), sym('1'))));
    expect(nextPiece(target, [full])).toBeNull();
    expect(regexEquivalent(full, target, ['0', '1']).equal).toBe(true);
  });
  it('explains every construction', () => {
    for (const p of postOrder(parseRegex('(0 ∪ ε)1*0+'))) expect(describeOp(p).how.length).toBeGreaterThan(10);
  });
  it('parses the three exercise regexes', () => {
    for (const r of ['0* ∪ (01)+', '(((11)*(00)) ∪ 101)*', '(0 ∪ 1)*00(0 ∪ 1)*']) expect(postOrder(parseRegex(r)).length).toBeGreaterThan(5);
  });
});
