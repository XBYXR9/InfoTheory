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

/**
 * DFA reading a binary number (most significant bit first) that accepts when value mod n is in `targets`.
 * State r means "the bits so far are a number with remainder r". Reading b: r -> (2r + b) mod n.
 * ε counts as the number 0.
 */
export function binaryModDFA(n: number, targets: number[] = [0]): Machine {
  const states: StateSpec[] = [];
  const delta: Record<string, Record<string, string>> = {};
  for (let r = 0; r < n; r++) {
    states.push([`r${r}`, `Number so far has remainder ${r} when divided by ${n}`, targets.includes(r)]);
    delta[`r${r}`] = { 0: `r${(2 * r) % n}`, 1: `r${(2 * r + 1) % n}` };
  }
  return buildDFA({ alphabet: ['0', '1'], start: 'r0', states, delta });
}

export const binaryValueMod = (w: string, n: number) => [...w].reduce((r, b) => (2 * r + Number(b)) % n, 0);

/**
 * Prefix balance: d = (#1 - #0) of the prefix read so far must stay within [lo, hi] for EVERY prefix.
 * If `end` is given, the final balance must also equal it.
 */
export function balanceDFA(lo: number, hi: number, end?: number): Machine {
  const name = (d: number) => (d < 0 ? `m${-d}` : `b${d}`);
  const states: StateSpec[] = [];
  const delta: Record<string, Record<string, string>> = {};
  for (let d = lo; d <= hi; d++) {
    states.push([name(d), `Every prefix so far is fine; #1 - #0 = ${d}`, end === undefined ? true : d === end]);
    delta[name(d)] = { 0: d - 1 < lo ? 'dead' : name(d - 1), 1: d + 1 > hi ? 'dead' : name(d + 1) };
  }
  states.push(['dead', 'Some prefix broke the rule: reject forever', false]);
  delta.dead = { 0: 'dead', 1: 'dead' };
  return buildDFA({ alphabet: ['0', '1'], start: name(0), states, delta });
}

export function balanceOK(w: string, lo: number, hi: number, end?: number): boolean {
  let d = 0;
  for (const c of w) {
    d += c === '1' ? 1 : -1;
    if (d < lo || d > hi) return false;
  }
  return end === undefined || d === end;
}
