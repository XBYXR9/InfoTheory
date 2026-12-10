// Merge Lab logic: the empty pair grid, and a checker that explains every wrong arrow.
import { Machine, StateNode } from './types';
import { ProductOp, delta, product } from './constructions';

export const pairId = (p: string, q: string) => `${p}|${q}`;

/** All pairs (p,q) laid out as a grid: column = state of A, row = state of B. No arrows yet. */
export function pairGrid(a: Machine, b: Machine): Machine {
  const full = product(a, b, 'and');
  return {
    ...full,
    states: full.states.map((s) => ({ ...s, start: false, accepting: false })),
    edges: [],
  };
}

export type MergeProblem =
  | { kind: 'arrow'; stateId: string; sym: string; expected: string; got: string[]; text: string }
  | { kind: 'start'; text: string }
  | { kind: 'accept'; stateId: string; should: boolean; text: string }
  | { kind: 'missingState'; stateId: string; text: string };

const nm = (m: Machine, id: string) => m.states.find((s) => s.id === id)?.name ?? id;

/** Explains one product arrow: (p,q) on a goes to (δA(p,a), δB(q,a)). */
export function explainPairStep(a: Machine, b: Machine, p: string, q: string, sym: string): string {
  const p2 = delta(a, p, sym), q2 = delta(b, q, sym);
  return `(${nm(a, p)},${nm(b, q)}) on ${sym}: first machine ${nm(a, p)} -${sym}-> ${nm(a, p2)}, second machine ${nm(b, q)} -${sym}-> ${nm(b, q2)}, so go to (${nm(a, p2)},${nm(b, q2)}).`;
}

export function shouldAccept(a: Machine, b: Machine, p: string, q: string, op: ProductOp): boolean {
  const ap = !!a.states.find((s) => s.id === p)?.accepting;
  const bq = !!b.states.find((s) => s.id === q)?.accepting;
  return op === 'and' ? ap && bq : ap || bq;
}

/** Compares a drawn product against the true one, state by state and arrow by arrow. */
export function checkProduct(user: Machine, a: Machine, b: Machine, op: ProductOp): MergeProblem[] {
  const out: MergeProblem[] = [];
  const byId = new Map<string, StateNode>(user.states.map((s) => [s.id, s]));
  for (const p of a.states) for (const q of b.states) {
    const id = pairId(p.id, q.id);
    const s = byId.get(id);
    const label = `(${p.name},${q.name})`;
    if (!s) {
      out.push({ kind: 'missingState', stateId: id, text: `The pair ${label} is missing. Draw ALL pairs, even unreachable ones (or start from the grid).` });
      continue;
    }
    for (const sym of a.alphabet) {
      const expected = pairId(delta(a, p.id, sym), delta(b, q.id, sym));
      const got = user.edges.filter((e) => e.from === id && e.labels.includes(sym)).map((e) => e.to);
      if (got.length !== 1 || got[0] !== expected) {
        const why = explainPairStep(a, b, p.id, q.id, sym);
        // a missing arrow is just reported; a wrong arrow is explained (without spoiling unfinished work)
        const text =
          got.length === 0
            ? `${label} has no arrow for ${sym} yet.`
            : got.length > 1
              ? `${label} has more than one arrow for ${sym}. ${why}`
              : `${label} on ${sym} goes to ${nm(user, got[0])}, but: ${why}`;
        out.push({ kind: 'arrow', stateId: id, sym, expected, got, text });
      }
    }
    const should = shouldAccept(a, b, p.id, q.id, op);
    if (s.accepting !== should) {
      out.push({
        kind: 'accept',
        stateId: id,
        should,
        text: should
          ? `${label} should be accepting: for ${op.toUpperCase()}, ${op === 'and' ? 'both' : 'at least one of'} ${p.name} and ${q.name} accept${op === 'and' ? '' : 's'}.`
          : `${label} should NOT be accepting: for ${op.toUpperCase()}, ${op === 'and' ? 'both parts must accept, but they do not' : 'neither part accepts'}.`,
      });
    }
  }
  const startA = a.states.find((s) => s.start)!, startB = b.states.find((s) => s.start)!;
  const wantStart = pairId(startA.id, startB.id);
  const starts = user.states.filter((s) => s.start).map((s) => s.id);
  if (starts.length !== 1 || starts[0] !== wantStart) {
    out.push({ kind: 'start', text: `The start state must be (${startA.name},${startB.name}): both machines start in their own start states.` });
  }
  return out;
}

/** The arrows of the true product, in the order auto-solve adds them (state by state). */
export function productSteps(a: Machine, b: Machine, op: ProductOp): { stateId: string; machine: Machine }[] {
  const full = product(a, b, op);
  const grid = pairGrid(a, b);
  const steps: { stateId: string; machine: Machine }[] = [];
  let cur: Machine = {
    ...grid,
    states: grid.states.map((s) => ({ ...s, start: full.states.find((f) => f.id === s.id)!.start })),
  };
  for (const s of full.states) {
    cur = {
      ...cur,
      states: cur.states.map((x) => (x.id === s.id ? { ...x, accepting: s.accepting } : x)),
      edges: [...cur.edges, ...full.edges.filter((e) => e.from === s.id)],
    };
    steps.push({ stateId: s.id, machine: cur });
  }
  return steps;
}
