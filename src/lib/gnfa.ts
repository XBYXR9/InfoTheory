// GNFA state elimination: DFA -> regular expression.
import { EPS, Machine } from './types';
import { concat, EMPTY, EPSILON, Regex, show, star, sym, union, regexEquivalent } from './regex';

export const G_START = '__S';
export const G_ACCEPT = '__A';

export interface GNFA {
  alphabet: string[];
  /** state ids in display order; always contains G_START and G_ACCEPT */
  states: { id: string; name: string; x: number; y: number }[];
  /** label of the arrow from -> to; missing means ∅ */
  label: Record<string, Regex>;
}

const key = (from: string, to: string) => `${from}>${to}`;

export function getLabel(g: GNFA, from: string, to: string): Regex {
  return g.label[key(from, to)] ?? EMPTY;
}

/** Step 1: add a fresh start (ε to the old start) and a fresh accept (ε from every old accepting state). */
export function toGNFA(m: Machine): GNFA {
  const label: Record<string, Regex> = {};
  const add = (from: string, to: string, r: Regex) => {
    label[key(from, to)] = union(label[key(from, to)] ?? EMPTY, r);
  };
  for (const e of m.edges) for (const l of e.labels) add(e.from, e.to, l === EPS ? EPSILON : sym(l));
  const start = m.states.find((s) => s.start)!;
  add(G_START, start.id, EPSILON);
  for (const s of m.states) if (s.accepting) add(s.id, G_ACCEPT, EPSILON);
  const xs = m.states.map((s) => s.x), ys = m.states.map((s) => s.y);
  const minX = Math.min(...xs), maxX = Math.max(...xs), midY = (Math.min(...ys) + Math.max(...ys)) / 2;
  return {
    alphabet: [...m.alphabet],
    states: [
      { id: G_START, name: 'S', x: minX - 150, y: midY },
      ...m.states.map((s) => ({ id: s.id, name: s.name, x: s.x, y: s.y })),
      { id: G_ACCEPT, name: 'A', x: maxX + 150, y: midY },
    ],
    label,
  };
}

export interface PairUpdate {
  from: string;
  to: string;
  /** the label before elimination, R(p,r) */
  old: Regex;
  /** R(p,q), R(q,q), R(q,r) */
  inPart: Regex;
  loop: Regex;
  outPart: Regex;
  /** the new label: R(p,r) ∪ R(p,q) R(q,q)* R(q,r) */
  next: Regex;
}

/** Which arrows change when q is removed, and what their new labels are. */
export function eliminationUpdates(g: GNFA, q: string): PairUpdate[] {
  const out: PairUpdate[] = [];
  const loop = getLabel(g, q, q);
  for (const p of g.states) {
    if (p.id === q || p.id === G_ACCEPT) continue;
    const inPart = getLabel(g, p.id, q);
    if (inPart.t === 'empty') continue;
    for (const r of g.states) {
      if (r.id === q || r.id === G_START) continue;
      const outPart = getLabel(g, q, r.id);
      if (outPart.t === 'empty') continue;
      const old = getLabel(g, p.id, r.id);
      out.push({ from: p.id, to: r.id, old, inPart, loop, outPart, next: union(old, concat(concat(inPart, star(loop)), outPart)) });
    }
  }
  return out;
}

/** Removes q, using the given labels for the changed arrows (defaults to the computed ones). */
export function eliminate(g: GNFA, q: string, chosen?: Record<string, Regex>): GNFA {
  const updates = eliminationUpdates(g, q);
  const label: Record<string, Regex> = {};
  for (const [k, v] of Object.entries(g.label)) {
    const [from, to] = k.split('>');
    if (from !== q && to !== q) label[k] = v;
  }
  for (const u of updates) label[key(u.from, u.to)] = chosen?.[key(u.from, u.to)] ?? u.next;
  return { ...g, states: g.states.filter((s) => s.id !== q), label };
}

export function innerStates(g: GNFA): string[] {
  return g.states.filter((s) => s.id !== G_START && s.id !== G_ACCEPT).map((s) => s.id);
}

/** Eliminates every inner state in the given order and returns the final regex. */
export function dfaToRegex(m: Machine, order?: string[]): { regex: Regex; steps: GNFA[] } {
  let g = toGNFA(m);
  const steps = [g];
  for (const q of order ?? innerStates(g)) {
    g = eliminate(g, q);
    steps.push(g);
  }
  return { regex: getLabel(g, G_START, G_ACCEPT), steps };
}

/** A GNFA drawn as a Machine (labels are regex strings) so the normal editor can display it. */
export function gnfaAsMachine(g: GNFA): Machine {
  return {
    kind: 'NFA',
    alphabet: g.alphabet,
    states: g.states.map((s) => ({
      id: s.id,
      name: s.name,
      x: s.x,
      y: s.y,
      start: s.id === G_START,
      accepting: s.id === G_ACCEPT,
      meaning: s.id === G_START ? 'New start' : s.id === G_ACCEPT ? 'New accept' : '',
    })),
    edges: Object.entries(g.label)
      .filter(([, r]) => r.t !== 'empty')
      .map(([k, r], i) => {
        const [from, to] = k.split('>');
        return { id: `g${i}`, from, to, labels: [show(r)] };
      }),
  };
}

/** Checks a typed label against the correct one by language equivalence. */
export function checkLabel(typed: Regex, correct: Regex, alphabet: string[]): { ok: true } | { ok: false; counterexample: string; typedAccepts: boolean } {
  const r = regexEquivalent(typed, correct, alphabet);
  if (r.equal) return { ok: true };
  return { ok: false, counterexample: r.counterexample, typedAccepts: r.acceptedBy === 'first' };
}

export const pairKey = key;
