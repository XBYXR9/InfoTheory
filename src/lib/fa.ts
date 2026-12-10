// Finite automata (DFA + NFA) simulation. Pure functions, no UI.
import { EPS, Machine, stateName } from './types';

export function startStates(m: Machine): string[] {
  return m.states.filter((s) => s.start).map((s) => s.id);
}

export function acceptingSet(m: Machine): Set<string> {
  return new Set(m.states.filter((s) => s.accepting).map((s) => s.id));
}

/** Targets reachable from `from` by one arrow carrying `sym`. */
export function moves(m: Machine, from: string, sym: string): string[] {
  const out: string[] = [];
  for (const e of m.edges) if (e.from === from && e.labels.includes(sym) && !out.includes(e.to)) out.push(e.to);
  return out;
}

/** All states reachable using only epsilon arrows (including the states themselves). */
export function epsClosure(m: Machine, ids: Iterable<string>): Set<string> {
  const seen = new Set<string>(ids);
  const stack = [...seen];
  while (stack.length) {
    const q = stack.pop()!;
    for (const t of moves(m, q, EPS)) {
      if (!seen.has(t)) {
        seen.add(t);
        stack.push(t);
      }
    }
  }
  return seen;
}

/** One step of the "set of current states" simulation: move on sym, then epsilon-close. */
export function stepSet(m: Machine, current: Iterable<string>, sym: string): Set<string> {
  const next = new Set<string>();
  for (const q of current) for (const t of moves(m, q, sym)) next.add(t);
  return epsClosure(m, next);
}

export function initialSet(m: Machine): Set<string> {
  return epsClosure(m, startStates(m));
}

export interface RunStep {
  /** How many symbols have been read so far. */
  pos: number;
  /** The symbol just read (null for the initial configuration). */
  symbol: string | null;
  /** Current states after reading. */
  active: string[];
  /** Arrows used for this step (for highlighting). */
  edges: string[];
}

export interface RunResult {
  steps: RunStep[];
  accepted: boolean;
  /** Set when the machine had no way to continue (empty set of states) at this position. */
  stuckAt: number | null;
}

function edgesUsed(m: Machine, from: Iterable<string>, sym: string): string[] {
  const src = new Set(from);
  return m.edges.filter((e) => src.has(e.from) && e.labels.includes(sym)).map((e) => e.id);
}

/** Runs a DFA or NFA on w, recording every configuration. */
export function runFA(m: Machine, w: string): RunResult {
  let cur = initialSet(m);
  const steps: RunStep[] = [{ pos: 0, symbol: null, active: [...cur], edges: [] }];
  let stuckAt: number | null = cur.size === 0 ? 0 : null;
  for (let i = 0; i < w.length; i++) {
    const sym = w[i];
    const used = edgesUsed(m, cur, sym);
    cur = stepSet(m, cur, sym);
    steps.push({ pos: i + 1, symbol: sym, active: [...cur], edges: used });
    if (cur.size === 0 && stuckAt === null) stuckAt = i;
  }
  const acc = acceptingSet(m);
  const accepted = [...cur].some((q) => acc.has(q));
  return { steps, accepted, stuckAt };
}

export function accepts(m: Machine, w: string): boolean {
  return runFA(m, w).accepted;
}

/** Human readable path, e.g. "q0 -1-> q1 -0-> q1" or "{q0} -1-> {q0,q1}" for NFAs. */
export function describeRun(m: Machine, w: string): string {
  const r = runFA(m, w);
  const fmt = (ids: string[]) => {
    const names = ids.map((id) => stateName(m, id)).sort();
    if (m.kind === 'DFA') return names.length === 1 ? names[0] : names.length === 0 ? '(stuck)' : `{${names.join(',')}}`;
    return `{${names.join(',')}}`;
  };
  let out = fmt(r.steps[0].active);
  for (const s of r.steps.slice(1)) {
    out += ` -${s.symbol}-> ${fmt(s.active)}`;
    if (s.active.length === 0) break;
  }
  return out;
}

/** Every string over the alphabet up to maxLen, shortest first, then alphabetical. */
export function* allStrings(alphabet: string[], maxLen: number): Generator<string> {
  let level = [''];
  for (let len = 0; len <= maxLen; len++) {
    for (const w of level) yield w;
    if (len === maxLen) break;
    const next: string[] = [];
    for (const w of level) for (const a of alphabet) next.push(w + a);
    level = next;
  }
}
