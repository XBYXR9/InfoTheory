// Step-by-step explanations for the subset construction, used by the lab and its hints.
import { EPS, Machine, stateName } from './types';
import { epsClosure, moves, startStates } from './fa';

const sortIds = (m: Machine, ids: Iterable<string>) => {
  const order = new Map(m.states.map((s, i) => [s.id, i]));
  return [...new Set(ids)].sort((a, b) => (order.get(a) ?? 0) - (order.get(b) ?? 0));
};

export function fmtSet(m: Machine, ids: string[]): string {
  if (ids.length === 0) return '∅';
  return `{${sortIds(m, ids).map((i) => stateName(m, i)).join(',')}}`;
}

export interface Explanation {
  result: string[];
  lines: string[];
}

/** E(S): S plus everything reachable using only ε-arrows, with the reasons. */
export function explainClosure(m: Machine, ids: string[]): Explanation {
  const lines: string[] = [];
  const seen = new Set(ids);
  const stack = [...ids];
  while (stack.length) {
    const q = stack.pop()!;
    for (const t of moves(m, q, EPS)) {
      if (!seen.has(t)) {
        seen.add(t);
        stack.push(t);
        lines.push(`${stateName(m, q)} -ε-> ${stateName(m, t)}, so add ${stateName(m, t)}`);
      }
    }
  }
  if (!lines.length) lines.push(`No ε-arrows lead anywhere new, so E(${fmtSet(m, ids)}) = ${fmtSet(m, ids)}.`);
  return { result: sortIds(m, seen), lines };
}

/** The DFA start state: E({q0}). */
export function explainStart(m: Machine): Explanation {
  const s = startStates(m);
  const c = explainClosure(m, s);
  return { result: c.result, lines: [`Start with the NFA start state ${fmtSet(m, s)}.`, ...c.lines, `Start state of the DFA: ${fmtSet(m, c.result)}.`] };
}

/** One table cell: from the set S on symbol a. First follow a-arrows, then take the ε-closure. */
export function explainStep(m: Machine, from: string[], sym: string): Explanation & { moved: string[] } {
  const lines: string[] = [];
  const moved = new Set<string>();
  for (const q of sortIds(m, from)) {
    const ts = moves(m, q, sym);
    if (ts.length) {
      ts.forEach((t) => moved.add(t));
      lines.push(`${stateName(m, q)} -${sym}-> ${ts.map((t) => stateName(m, t)).join(', ')}`);
    } else {
      lines.push(`${stateName(m, q)} has no ${sym}-arrow (that branch dies)`);
    }
  }
  const movedIds = sortIds(m, moved);
  lines.push(`After reading ${sym}: ${fmtSet(m, movedIds)}.`);
  const closure = epsClosure(m, movedIds);
  const result = sortIds(m, closure);
  if (result.length !== movedIds.length) {
    lines.push(...explainClosure(m, movedIds).lines);
    lines.push(`Close under ε: ${fmtSet(m, result)}.`);
  } else {
    lines.push('No ε-arrows add anything.');
  }
  return { moved: movedIds, result, lines };
}

export interface SetDiff {
  ok: boolean;
  missing: string[];
  extra: string[];
}

export function compareSets(expected: string[], got: string[]): SetDiff {
  const e = new Set(expected), g = new Set(got);
  const missing = [...e].filter((x) => !g.has(x));
  const extra = [...g].filter((x) => !e.has(x));
  return { ok: !missing.length && !extra.length, missing, extra };
}

export const setKey = (ids: string[]) => [...ids].sort().join(',');

/** A DFA state (a set of NFA states) is accepting if it contains at least one NFA accepting state. */
export function setAccepting(m: Machine, ids: string[]): boolean {
  const acc = new Set(m.states.filter((s) => s.accepting).map((s) => s.id));
  return ids.some((i) => acc.has(i));
}
