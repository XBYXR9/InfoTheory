import { describe, expect, it } from 'vitest';
import { parseGrammar, showGrammar, cnfSteps, toCNF, cnfViolations, cykAccepts, makeRecognizer, parseTrees, treeYield, leftmostDerivation, findAmbiguity, gradeGrammar, nullableSet, tokenizeRhs } from './cfg';
import { allStrings } from './fa';

const count = (w: string, c: string) => [...w].filter((x) => x === c).length;
const balanced = (w: string) => {
  let d = 0;
  for (const c of w) { d += c === '(' ? 1 : -1; if (d < 0) return false; }
  return d === 0;
};

const cases: [string, string, string[], (w: string) => boolean][] = [
  ['0n1n', 'S -> 0S1 | ε', ['0', '1'], (w) => /^0*1*$/.test(w) && count(w, '0') === count(w, '1')],
  ['palindromes', 'S -> 0S0 | 1S1 | 0 | 1 | ε', ['0', '1'], (w) => w === [...w].reverse().join('')],
  ['equal', 'S -> 0S1S | 1S0S | ε', ['0', '1'], (w) => count(w, '0') === count(w, '1')],
  ['brackets', 'S -> (S) | SS | ε', ['(', ')'], balanced],
  ['aibjck', 'S -> XC | AY\nX -> aXb | ε\nC -> cC | ε\nA -> aA | ε\nY -> bYc | ε', ['a', 'b', 'c'], (w) => {
    const m = w.match(/^(a*)(b*)(c*)$/);
    return !!m && (m[1].length === m[2].length || m[2].length === m[3].length);
  }],
  ['units', 'S -> A | 1\nA -> B | 0A\nB -> S | 11', ['0', '1'], (w) => /^0*(1|11)$/.test(w)],
];

describe('grammar parsing', () => {
  it('reads rules, variables and ε', () => {
    const g = parseGrammar('S -> 0S1 | ε\n# comment\nS -> 01');
    expect(g.start).toBe('S');
    expect(g.rules.S).toHaveLength(3);
    expect(showGrammar(g)).toBe('S -> 0S1 | ε | 01');
  });
  it('knows S_0 and primes are variables', () => {
    expect(tokenizeRhs('S_0 0 A\'1').map((s) => `${s.k}:${s.s}`)).toEqual(['v:S_0', 't:0', "v:A'", 't:1']);
  });
  it('gives friendly errors', () => {
    expect(() => parseGrammar('S -> A')).toThrow('Variable A is used but has no rules.');
    expect(() => parseGrammar('s -> 0')).toThrow('must be one variable');
    expect(() => parseGrammar('S -> 0 |')).toThrow('Write ε');
  });
  it('finds nullable variables', () => {
    expect([...nullableSet(parseGrammar('S -> AB\nA -> ε | 0\nB -> A | 1'))].sort()).toEqual(['A', 'B', 'S']);
  });
});

describe('CNF and CYK', () => {
  for (const [name, text, alpha, pred] of cases) {
    it(`${name}: CNF is valid and CYK matches the language up to length 8`, () => {
      const g = parseGrammar(text);
      const cnf = toCNF(g);
      expect(cnfViolations(cnf)).toEqual([]);
      for (const w of allStrings(alpha, alpha.length > 2 ? 6 : 8)) expect(cykAccepts(cnf, w), JSON.stringify(w)).toBe(pred(w));
    });
  }
  it('has the five Sipser steps', () => {
    expect(cnfSteps(parseGrammar('S -> ASA | aB\nA -> B | S\nB -> b | ε')).map((s) => s.id)).toEqual(['start', 'eps', 'unit', 'term', 'bin']);
  });
  it('a CNF derivation of a length-n string has 2n - 1 steps', () => {
    const cnf = toCNF(parseGrammar('S -> 0S1 | 01'));
    const t = parseTrees(cnf, '000111', 1)[0];
    expect(leftmostDerivation(t)).toHaveLength(2 * 6 - 1 + 1); // + 1 for the start form
  });
});

describe('parse trees, derivations, ambiguity', () => {
  it('builds a tree and its leftmost derivation', () => {
    const g = parseGrammar('S -> 0S1 | ε');
    const [t] = parseTrees(g, '0011');
    expect(treeYield(t)).toBe('0011');
    expect(leftmostDerivation(t)).toEqual(['S', '0S1', '00S11', '0011']);
  });
  it('finds no tree for strings outside the language', () => {
    expect(parseTrees(parseGrammar('S -> 0S1 | ε'), '001')).toEqual([]);
  });
  it('handles left recursion and cycles', () => {
    const g = parseGrammar('E -> E+T | T\nT -> a | (E)');
    expect(parseTrees(g, 'a+(a+a)').length).toBe(1);
    const cyc = parseGrammar('S -> SS | a | ε');
    expect(parseTrees(cyc, 'aa', 2).length).toBeGreaterThanOrEqual(1);
    expect(findAmbiguity(parseGrammar('S -> SS | a'), ['a'])?.w).toBe('aaa');
  });
  it('finds the classic ambiguity of E -> E+E | a', () => {
    const r = findAmbiguity(parseGrammar('E -> E+E | a'), ['a', '+']);
    expect(r?.w).toBe('a+a+a');
    expect(treeYield(r!.trees[0])).toBe('a+a+a');
  });
  it('0^n 1^n is not ambiguous', () => expect(findAmbiguity(parseGrammar('S -> 0S1 | ε'), ['0', '1'], 8)).toBeNull());
  it('grades a grammar against a predicate', () => {
    const r = gradeGrammar(parseGrammar('S -> 0S1 | 01'), (w) => /^0*1*$/.test(w) && count(w, '0') === count(w, '1'), ['0', '1']);
    expect(r).toEqual({ ok: false, counterexample: '', generates: false });
    expect(gradeGrammar(parseGrammar('S -> 0S1 | ε'), (w) => /^(0*)(1*)$/.test(w) && count(w, '0') === count(w, '1'), ['0', '1'], 10).ok).toBe(true);
    expect(makeRecognizer(parseGrammar('S -> 0S1 | ε'))('0011')).toBe(true);
  });
});

describe('CNF output is tidy', () => {
  it('reuses helper variables for equal tails and lists no ε copies', () => {
    const steps = cnfSteps(parseGrammar('S -> ASA | aB\nA -> B | S\nB -> b | ε'));
    expect(steps[1].changes.some((c) => c.includes('A -> ε (copy'))).toBe(false);
    const g = steps[4].grammar;
    expect(g.vars.filter((v) => v.startsWith('A_'))).toHaveLength(1);
    expect(cnfViolations(g)).toEqual([]);
  });
});
