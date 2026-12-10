// Compact builders for reference machines (solutions, lesson demos, tests).
import { EPS, Machine, MachineKind, parseSymbolList } from './types';
import { autoLayout } from './layout';

/** [name, meaning, accepting?] */
export type StateSpec = [string, string, boolean?];

export interface DFASpec {
  alphabet: string[];
  start: string;
  states: StateSpec[];
  /** delta[state][symbol] = next state */
  delta: Record<string, Record<string, string>>;
}

export interface NFASpec {
  alphabet: string[];
  start: string;
  states: StateSpec[];
  /** [from, "0,1" or "ε", to] */
  edges: [string, string, string][];
}

function baseStates(states: StateSpec[], start: string) {
  return states.map(([name, meaning, acc]) => ({
    id: name,
    name,
    meaning,
    accepting: !!acc,
    start: name === start,
    x: 0,
    y: 0,
  }));
}

/** Groups transitions with the same (from,to) onto one arrow, like you would draw them. */
function groupEdges(list: [string, string, string][]) {
  const map = new Map<string, { from: string; to: string; labels: string[] }>();
  for (const [from, sym, to] of list) {
    const key = `${from}>${to}`;
    if (!map.has(key)) map.set(key, { from, to, labels: [] });
    const e = map.get(key)!;
    for (const s of parseSymbolList(sym)) if (!e.labels.includes(s)) e.labels.push(s);
  }
  return [...map.values()].map((e, i) => ({ id: `e${i}`, ...e }));
}

export function buildDFA(spec: DFASpec): Machine {
  const list: [string, string, string][] = [];
  for (const [q] of spec.states) for (const a of spec.alphabet) {
    const t = spec.delta[q]?.[a];
    if (t === undefined) throw new Error(`buildDFA: missing delta(${q}, ${a})`);
    list.push([q, a, t]);
  }
  return autoLayout({ kind: 'DFA', alphabet: spec.alphabet, states: baseStates(spec.states, spec.start), edges: groupEdges(list) });
}

export function buildNFA(spec: NFASpec, kind: MachineKind = 'NFA'): Machine {
  return autoLayout({
    kind,
    alphabet: spec.alphabet,
    states: baseStates(spec.states, spec.start),
    edges: groupEdges(spec.edges.map(([f, s, t]) => [f, s === 'eps' ? EPS : s, t])),
  });
}
