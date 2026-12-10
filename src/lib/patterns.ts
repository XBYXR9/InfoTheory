// "How much of the pattern have I matched?" DFAs (the KMP idea, with fall-back arrows).
import { Machine } from './types';
import { buildDFA, StateSpec } from './build';

/** Length of the longest suffix of s that is a prefix of p. */
export function overlap(s: string, p: string): number {
  for (let k = Math.min(s.length, p.length); k > 0; k--) if (s.endsWith(p.slice(0, k))) return k;
  return 0;
}

/**
 * DFA for "contains p as a substring" (mode 'contains') or "does NOT contain p" ('avoid').
 * State i means "the last i symbols I read are the first i symbols of p".
 */
export function substringDFA(p: string, alphabet: string[], mode: 'contains' | 'avoid' = 'contains'): Machine {
  const name = (i: number) => (i === 0 ? 'm0' : `m${i}`);
  const states: StateSpec[] = [];
  const delta: Record<string, Record<string, string>> = {};
  for (let i = 0; i <= p.length; i++) {
    const done = i === p.length;
    const meaning = done
      ? mode === 'contains'
        ? `Found "${p}"! Happy forever`
        : `Saw "${p}": dead, no way back`
      : i === 0
        ? 'Matched nothing of the pattern yet'
        : `The last symbols read are "${p.slice(0, i)}"`;
    states.push([name(i), meaning, mode === 'contains' ? done : !done]);
    delta[name(i)] = {};
    for (const a of alphabet) {
      delta[name(i)][a] = done ? name(i) : name(overlap(p.slice(0, i) + a, p));
    }
  }
  return buildDFA({ alphabet, start: name(0), states, delta });
}

/** DFA for "ends with p": like substringDFA, but the full-match state keeps falling back. */
export function endsWithDFA(p: string, alphabet: string[]): Machine {
  const name = (i: number) => `m${i}`;
  const states: StateSpec[] = [];
  const delta: Record<string, Record<string, string>> = {};
  for (let i = 0; i <= p.length; i++) {
    const meaning = i === p.length ? `Just read "${p}" at the end` : i === 0 ? 'The end matches nothing of the pattern' : `The last symbols read are "${p.slice(0, i)}"`;
    states.push([name(i), meaning, i === p.length]);
    delta[name(i)] = {};
    for (const a of alphabet) delta[name(i)][a] = name(overlap(p.slice(0, i) + a, p));
  }
  return buildDFA({ alphabet, start: name(0), states, delta });
}
