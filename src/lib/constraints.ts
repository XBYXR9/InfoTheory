// Extra rules a challenge can impose on the drawing ("at most 3 states", "must really guess").
import { EPS, Machine } from './types';
import { Issue } from './validate';

export interface Constraints {
  maxStates?: number;
  /** The drawing must use nondeterminism: a state with two arrows on one symbol, or an ε-arrow. */
  mustBeNondeterministic?: boolean;
  mustUseEpsilon?: boolean;
}

export function usesEpsilon(m: Machine): boolean {
  return m.edges.some((e) => e.labels.includes(EPS));
}

export function isNondeterministic(m: Machine): boolean {
  if (usesEpsilon(m)) return true;
  return m.states.some((s) =>
    m.alphabet.some((a) => new Set(m.edges.filter((e) => e.from === s.id && e.labels.includes(a)).map((e) => e.to)).size > 1),
  );
}

/** Returns warnings while drawing; the grader treats them as blocking. */
export function checkConstraints(m: Machine, c: Constraints | undefined): Issue[] {
  if (!c) return [];
  const out: Issue[] = [];
  if (c.maxStates !== undefined && m.states.length > c.maxStates) {
    out.push({ level: 'warn', text: `Use at most ${c.maxStates} states (you have ${m.states.length}).` });
  }
  if (c.mustBeNondeterministic && m.states.length > 0 && !isNondeterministic(m)) {
    out.push({ level: 'warn', text: 'This must be a real NFA: let some state guess (two arrows with the same symbol, or an ε-arrow).' });
  }
  if (c.mustUseEpsilon && m.states.length > 0 && !usesEpsilon(m)) {
    out.push({ level: 'warn', text: 'Use at least one ε-arrow in this one.' });
  }
  return out;
}
