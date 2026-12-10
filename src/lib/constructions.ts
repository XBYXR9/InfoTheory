// Classic constructions: subset construction, equivalence check, product, complement.
import { Machine } from './types';
import { acceptingSet, initialSet, stepSet } from './fa';
import { autoLayout, gridLayout } from './layout';

const keyOf = (set: Iterable<string>) => [...set].sort().join(',');

export interface SubsetRow {
  /** canonical key of the state set ("" = empty set) */
  key: string;
  ids: string[];
  label: string;
  on: Record<string, string>; // symbol -> key
  accepting: boolean;
  start: boolean;
}

export function setLabel(m: Machine, ids: string[]): string {
  if (ids.length === 0) return '∅';
  const byId = new Map(m.states.map((s) => [s.id, s.name]));
  return `{${ids.map((i) => byId.get(i) ?? i).sort().join(',')}}`;
}

/** Subset construction (with epsilon closures). Only reachable subsets, in discovery order. */
export function subsetConstruction(nfa: Machine): { rows: SubsetRow[]; dfa: Machine } {
  const acc = acceptingSet(nfa);
  const start = initialSet(nfa);
  const rows: SubsetRow[] = [];
  const index = new Map<string, SubsetRow>();
  const queue: Set<string>[] = [start];
  const add = (set: Set<string>, isStart: boolean) => {
    const key = keyOf(set);
    if (index.has(key)) return key;
    const ids = [...set].sort();
    const row: SubsetRow = { key, ids, label: setLabel(nfa, ids), on: {}, accepting: ids.some((i) => acc.has(i)), start: isStart };
    index.set(key, row);
    rows.push(row);
    return key;
  };
  add(start, true);
  for (let i = 0; i < queue.length; i++) {
    const cur = queue[i];
    const row = index.get(keyOf(cur))!;
    for (const a of nfa.alphabet) {
      const nxt = stepSet(nfa, cur, a);
      const k = keyOf(nxt);
      if (!index.has(k)) {
        add(nxt, false);
        queue.push(nxt);
      }
      row.on[a] = k;
    }
  }
  const idOf = (k: string) => `S[${k}]`;
  const edges = new Map<string, { id: string; from: string; to: string; labels: string[] }>();
  for (const r of rows) for (const a of nfa.alphabet) {
    const k = `${r.key}>${r.on[a]}`;
    if (!edges.has(k)) edges.set(k, { id: `e${edges.size}`, from: idOf(r.key), to: idOf(r.on[a]), labels: [] });
    edges.get(k)!.labels.push(a);
  }
  const dfa: Machine = autoLayout({
    kind: 'DFA',
    alphabet: [...nfa.alphabet],
    states: rows.map((r) => ({
      id: idOf(r.key),
      name: r.label,
      meaning: r.ids.length ? `I could be in any of ${r.label}` : 'Dead: no branch is alive',
      start: r.start,
      accepting: r.accepting,
      x: 0,
      y: 0,
    })),
    edges: [...edges.values()],
  });
  return { rows, dfa };
}

export type EquivalenceResult =
  | { equal: true }
  | { equal: false; counterexample: string; acceptedBy: 'first' | 'second' };

/** Exact language equivalence of two finite automata (any mix of DFA/NFA). Shortest counterexample. */
export function equivalent(a: Machine, b: Machine, alphabet: string[] = a.alphabet): EquivalenceResult {
  const accA = acceptingSet(a);
  const accB = acceptingSet(b);
  type Node = { sa: Set<string>; sb: Set<string>; w: string };
  const seen = new Set<string>();
  const queue: Node[] = [{ sa: initialSet(a), sb: initialSet(b), w: '' }];
  for (let i = 0; i < queue.length; i++) {
    const { sa, sb, w } = queue[i];
    const k = keyOf(sa) + '|' + keyOf(sb);
    if (seen.has(k)) continue;
    seen.add(k);
    const inA = [...sa].some((q) => accA.has(q));
    const inB = [...sb].some((q) => accB.has(q));
    if (inA !== inB) return { equal: false, counterexample: w, acceptedBy: inA ? 'first' : 'second' };
    for (const c of alphabet) queue.push({ sa: stepSet(a, sa, c), sb: stepSet(b, sb, c), w: w + c });
  }
  return { equal: true };
}

/** Deterministic transition lookup. Throws if the DFA is incomplete. */
export function delta(m: Machine, q: string, a: string): string {
  const e = m.edges.find((e) => e.from === q && e.labels.includes(a));
  if (!e) throw new Error(`no arrow from ${q} on ${a}`);
  return e.to;
}

export type ProductOp = 'and' | 'or';

/** Product construction of two complete DFAs. Builds ALL pairs (the full grid), like on paper. */
export function product(a: Machine, b: Machine, op: ProductOp): Machine {
  const accA = acceptingSet(a);
  const accB = acceptingSet(b);
  const pid = (p: string, q: string) => `${p}|${q}`;
  const states = [];
  const edgeMap = new Map<string, { id: string; from: string; to: string; labels: string[] }>();
  for (const p of a.states) for (const q of b.states) {
    const acc = op === 'and' ? accA.has(p.id) && accB.has(q.id) : accA.has(p.id) || accB.has(q.id);
    states.push({
      id: pid(p.id, q.id),
      name: `(${p.name},${q.name})`,
      meaning: `${p.meaning || p.name} AND ${q.meaning || q.name}`,
      start: p.start && q.start,
      accepting: acc,
      x: 0,
      y: 0,
    });
    for (const c of a.alphabet) {
      const to = pid(delta(a, p.id, c), delta(b, q.id, c));
      const k = `${pid(p.id, q.id)}>${to}`;
      if (!edgeMap.has(k)) edgeMap.set(k, { id: `e${edgeMap.size}`, from: pid(p.id, q.id), to, labels: [] });
      edgeMap.get(k)!.labels.push(c);
    }
  }
  const colOf = new Map(a.states.map((s, i) => [s.id, i]));
  const rowOf = new Map(b.states.map((s, i) => [s.id, i]));
  return gridLayout({ kind: 'DFA', alphabet: [...a.alphabet], states, edges: [...edgeMap.values()] }, (id) => {
    const [p, q] = id.split('|');
    return [colOf.get(p)!, rowOf.get(q)!];
  });
}

/** Complement of a complete DFA: flip accepting and non-accepting. (Does NOT work for NFAs!) */
export function complement(m: Machine): Machine {
  return { ...m, states: m.states.map((s) => ({ ...s, accepting: !s.accepting })) };
}
