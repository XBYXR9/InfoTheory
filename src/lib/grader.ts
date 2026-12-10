// Grading: compare a drawing with a reference predicate on every string up to a length.
import { Machine } from './types';
import { acceptingSet, describeRun, initialSet, stepSet } from './fa';
import { Issue, hasErrors, validateFA } from './validate';
import { equivalent } from './constructions';

export type Predicate = (w: string) => boolean;

/** wrong-output and no-halt come from Turing machines. */
export type Verdict = 'wrongly-accepted' | 'wrongly-rejected' | 'wrong-output' | 'no-halt';

export const VERDICT_LABEL: Record<Verdict, string> = {
  'wrongly-accepted': 'Wrongly ACCEPTED',
  'wrongly-rejected': 'Wrongly REJECTED',
  'wrong-output': 'WRONG OUTPUT',
  'no-halt': 'NEVER STOPS',
};

export type GradeResult =
  | { status: 'invalid'; issues: Issue[] }
  | { status: 'correct'; checked: number; maxLen: number }
  | {
      status: 'wrong';
      checked: number;
      counterexample: string;
      /** wrongly-accepted: your machine says yes, the language says no. */
      verdict: Verdict;
      trace: string;
      /** for machines that compute something */
      expected?: string;
      got?: string;
    };

/**
 * Breadth-first over all strings in shortlex order, sharing prefixes.
 * The first mismatch found is therefore a SHORTEST counterexample.
 */
export function gradeFA(m: Machine, predicate: Predicate, maxLen = 12): GradeResult {
  const issues = validateFA(m).filter((i) => i.level === 'error');
  if (hasErrors(issues)) return { status: 'invalid', issues };
  const acc = acceptingSet(m);
  let level: { w: string; set: Set<string> }[] = [{ w: '', set: initialSet(m) }];
  let checked = 0;
  for (let len = 0; len <= maxLen; len++) {
    for (const { w, set } of level) {
      checked++;
      const mine = [...set].some((q) => acc.has(q));
      const want = predicate(w);
      if (mine !== want) {
        return {
          status: 'wrong',
          checked,
          counterexample: w,
          verdict: mine ? 'wrongly-accepted' : 'wrongly-rejected',
          trace: describeRun(m, w),
        };
      }
    }
    if (len === maxLen) break;
    const next: typeof level = [];
    for (const { w, set } of level) for (const a of m.alphabet) next.push({ w: w + a, set: stepSet(m, set, a) });
    level = next;
  }
  return { status: 'correct', checked, maxLen };
}

export function showString(w: string): string {
  return w === '' ? 'ε (the empty string)' : `"${w}"`;
}

/** A friendly one-paragraph explanation of a wrong grade. */
export function explainWrong(r: Extract<GradeResult, { status: 'wrong' }>): string {
  const s = showString(r.counterexample);
  if (r.verdict === 'wrong-output') return `On input ${s} your machine stops with ${r.got === '' ? 'an empty tape' : `"${r.got}"`} on the tape, but it should leave "${r.expected}".`;
  if (r.verdict === 'no-halt') return `On input ${s} your machine was still running after 5000 steps. It probably walks off into the blanks forever. A decider must always stop.`;
  if (r.verdict === 'wrongly-rejected' && r.expected !== undefined) return `On input ${s} your machine got stuck (no arrow for the symbol under the head) before reaching an accepting state. It should stop in an accepting state with "${r.expected}" on the tape.`;
  return r.verdict === 'wrongly-accepted'
    ? `Your machine ACCEPTS ${s}, but that string is NOT in the language. Something lets it through.`
    : `Your machine REJECTS ${s}, but that string IS in the language. It should end in an accepting state.`;
}

/**
 * Exact grading against a reference machine (used for NFA to DFA conversions).
 * Uses the product of the two subset constructions, so it checks ALL strings, not just short ones,
 * and still returns a shortest counterexample.
 */
export function gradeEquivalence(m: Machine, reference: Machine): GradeResult {
  const issues = validateFA(m).filter((i) => i.level === 'error');
  if (hasErrors(issues)) return { status: 'invalid', issues };
  const r = equivalent(m, reference, reference.alphabet);
  if (r.equal) return { status: 'correct', checked: Infinity, maxLen: Infinity };
  return {
    status: 'wrong',
    checked: 0,
    counterexample: r.counterexample,
    verdict: r.acceptedBy === 'first' ? 'wrongly-accepted' : 'wrongly-rejected',
    trace: describeRun(m, r.counterexample),
  };
}
