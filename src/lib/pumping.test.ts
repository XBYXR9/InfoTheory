import { describe, expect, it } from 'vitest';
import { allSplits, judgeS, pump, PUMP_LANGUAGES, pumpLanguage, adversarySplit, breakingI, expandShorthand } from './pumping';
import { allStrings } from './fa';

describe('pumping game', () => {
  it('lists every legal split', () => {
    const s = allSplits('0011', 2);
    expect(s.map((x) => `${x.x}|${x.y}|${x.z}`)).toEqual(['|0|011', '|00|11', '0|0|11']);
    expect(pump({ x: 'a', y: 'b', z: 'c' }, 3)).toBe('abbbc');
  });
  it('rejects bad choices of s', () => {
    const L = pumpLanguage('0n1n');
    expect(judgeS('01', 3, L.member)).toEqual({ ok: false, reason: 'too-short' });
    expect(judgeS('0011100', 3, L.member)).toEqual({ ok: false, reason: 'not-in-L' });
  });
  it('(01)^p does not win for equal 0s and 1s, 0^p1^p does', () => {
    const L = pumpLanguage('equal01');
    const bad = judgeS('010101', 3, L.member);
    expect(bad.ok && !bad.wins && bad.survivor.y).toBe('01');
    const good = judgeS(L.goodS!(3), 3, L.member);
    expect(good.ok && good.wins).toBe(true);
  });
  for (const L of PUMP_LANGUAGES.filter((l) => !l.regular)) {
    it(`the model s wins for ${L.id}, for every p from 1 to 6`, () => {
      for (let p = 1; p <= 6; p++) {
        const r = judgeS(L.goodS!(p), p, L.member, L.maxI ?? 6);
        expect(r.ok && r.wins, `p=${p}`).toBe(true);
      }
    });
  }
  it('every non-regular language has an exam proof', () => {
    for (const L of PUMP_LANGUAGES.filter((l) => !l.regular)) expect(L.proof, L.id).toBeDefined();
  });
  for (const L of PUMP_LANGUAGES.filter((l) => l.regular)) {
    it(`no s wins for the regular language ${L.id}`, () => {
      for (let p = 3; p <= 4; p++)
        for (const s of allStrings(L.alphabet, 8)) {
          const r = judgeS(s, p, L.member);
          if (r.ok) expect(r.wins).toBe(false);
        }
    });
  }
  it('the adversary picks a surviving split when there is one', () => {
    const L = pumpLanguage('equal01');
    const sp = adversarySplit('010101', 3, L.member);
    expect(breakingI(sp, L.member, 6)).toBeNull();
  });
  it('primes need a big i', () => {
    const L = pumpLanguage('primes');
    // 11 zeros, y = 6 zeros: lengths 5, 17, 23, 29 are all prime, 35 is not
    expect(breakingI({ x: '', y: '000000', z: '00000' }, L.member, 40)).toBe(5);
    expect(breakingI({ x: '', y: '00', z: '00000' }, L.member, 40)).toBe(2);
  });
  it('expands shorthand', () => {
    expect(expandShorthand('0^3 1^2')).toBe('00011');
    expect(expandShorthand('(01)^2 0')).toBe('01010');
    expect(expandShorthand('0110')).toBe('0110');
    expect(expandShorthand('0^{3}1^{2}')).toBe('00011');
  });
});
