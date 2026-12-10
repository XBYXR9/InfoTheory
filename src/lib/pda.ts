// Pushdown automata: labels "a, X -> YZ" (read a, pop X, push YZ with Y on top), simulation with
// a stack, validation and grading. Acceptance by final state (Sipser).
import { EPS, Machine, normalizeSymbol } from './types';
import { Issue } from './validate';

export interface PdaMove {
  read: string; // a symbol or ε
  pop: string; // a stack symbol or ε
  push: string; // string pushed, first char ends up on top; '' = nothing
}

/** Parses "a, X -> YZ" (also "a,X/YZ", "a X → YZ"). ε may be written eps. */
export function parsePdaLabel(text: string): PdaMove | { error: string } {
  const t = text.trim().replace(/→/g, '->').replace(/\beps\b|epsilon|λ/gi, EPS);
  const m = t.match(/^(\S+?)\s*[, ]\s*(\S+?)\s*(?:->|\/)\s*(\S*)$/);
  if (!m) return { error: `"${text}" should look like "a, X -> YZ" (read, pop -> push)` };
  const read = normalizeSymbol(m[1]);
  const pop = normalizeSymbol(m[2]);
  const push = m[3] === '' || m[3] === EPS ? '' : m[3].replace(new RegExp(EPS, 'g'), '');
  if ([...read].length !== 1) return { error: `"${m[1]}": read exactly one symbol (or ε)` };
  if ([...pop].length !== 1) return { error: `"${m[2]}": pop exactly one stack symbol (or ε)` };
  return { read, pop, push };
}

export const formatPdaMove = (m: PdaMove) => `${m.read},${m.pop}→${m.push || EPS}`;

export function movesOf(m: Machine): { edgeId: string; from: string; to: string; move: PdaMove }[] {
  const out: { edgeId: string; from: string; to: string; move: PdaMove }[] = [];
  for (const e of m.edges)
    for (const l of e.labels) {
      const p = parsePdaLabel(l);
      if (!('error' in p)) out.push({ edgeId: e.id, from: e.from, to: e.to, move: p });
    }
  return out;
}

export interface PdaConfig {
  state: string;
  pos: number;
  /** top of stack first */
  stack: string;
}

export interface PdaStep {
  config: PdaConfig;
  /** the edge taken to reach this config (none for the first) */
  edgeId?: string;
  move?: PdaMove;
}

export interface PdaRun {
  accepted: boolean;
  /** an accepting computation, or (if rejected) one that read the most input */
  path: PdaStep[];
  /** true if the search hit its limits */
  capped: boolean;
  explored: number;
}

/**
 * Breadth-first search over configurations. Stack height and the number of explored
 * configurations are capped so ε-loops that keep pushing can not run forever.
 */
export function runPDA(m: Machine, w: string, maxConfigs = 20000): PdaRun {
  const moves = movesOf(m);
  const accepting = new Set(m.states.filter((s) => s.accepting).map((s) => s.id));
  const start = m.states.find((s) => s.start);
  if (!start) return { accepted: false, path: [], capped: false, explored: 0 };
  const maxStack = 2 * w.length + 8;
  type Node = { c: PdaConfig; prev: number; edgeId?: string; move?: PdaMove };
  const nodes: Node[] = [{ c: { state: start.id, pos: 0, stack: '' }, prev: -1 }];
  const seen = new Set([`${start.id}|0|`]);
  let capped = false;
  let best = 0;
  const pathTo = (i: number): PdaStep[] => {
    const out: PdaStep[] = [];
    for (let k = i; k >= 0; k = nodes[k].prev) out.unshift({ config: nodes[k].c, edgeId: nodes[k].edgeId, move: nodes[k].move });
    return out;
  };
  for (let i = 0; i < nodes.length; i++) {
    const { c } = nodes[i];
    if (c.pos === w.length && accepting.has(c.state)) return { accepted: true, path: pathTo(i), capped: false, explored: nodes.length };
    if (c.pos > nodes[best].c.pos) best = i;
    if (nodes.length > maxConfigs) {
      capped = true;
      break;
    }
    for (const mv of moves) {
      if (mv.from !== c.state) continue;
      const { read, pop, push } = mv.move;
      if (read !== EPS && w[c.pos] !== read) continue;
      if (pop !== EPS && c.stack[0] !== pop) continue;
      const stack = push + (pop === EPS ? c.stack : c.stack.slice(1));
      if (stack.length > maxStack) {
        capped = true;
        continue;
      }
      const next = { state: mv.to, pos: c.pos + (read === EPS ? 0 : 1), stack };
      const key = `${next.state}|${next.pos}|${next.stack}`;
      if (seen.has(key)) continue;
      seen.add(key);
      nodes.push({ c: next, prev: i, edgeId: mv.edgeId, move: mv.move });
    }
  }
  return { accepted: false, path: pathTo(best), capped, explored: nodes.length };
}

export const pdaAccepts = (m: Machine, w: string) => runPDA(m, w).accepted;

export function describePdaPath(m: Machine, path: PdaStep[]): string {
  const name = (id: string) => m.states.find((s) => s.id === id)?.name ?? id;
  return path
    .map((s, i) => `${i ? ` -${formatPdaMove(s.move!)}-> ` : ''}${name(s.config.state)}[${s.config.stack || EPS}]`)
    .join('');
}

export function validatePDA(m: Machine): Issue[] {
  const out: Issue[] = [];
  const starts = m.states.filter((s) => s.start);
  if (m.states.length && !starts.length) out.push({ level: 'error', text: 'No start state yet. Select a state and tick "Start".' });
  if (starts.length > 1) out.push({ level: 'error', text: `More than one start state (${starts.map((s) => s.name).join(', ')}).` });
  for (const e of m.edges)
    for (const l of e.labels) {
      const p = parsePdaLabel(l);
      if ('error' in p) out.push({ level: 'error', text: p.error, edgeId: e.id });
      else if (p.read !== EPS && !m.alphabet.includes(p.read))
        out.push({ level: 'error', text: `"${p.read}" is not in the input alphabet {${m.alphabet.join(',')}}. Stack symbols go in the pop/push part.`, edgeId: e.id });
    }
  if (m.states.length && !m.states.some((s) => s.accepting)) out.push({ level: 'warn', text: 'No accepting state, so this PDA accepts nothing.' });
  for (const s of m.states) if (!s.meaning.trim()) out.push({ level: 'info', text: `State ${s.name} has no meaning yet. Write what it is doing (e.g. "pushing 0s").`, stateId: s.id });
  return out;
}

export type PdaGrade =
  | { status: 'invalid'; issues: Issue[] }
  | { status: 'correct'; checked: number; maxLen: number }
  | { status: 'wrong'; checked: number; counterexample: string; verdict: 'wrongly-accepted' | 'wrongly-rejected'; trace: string; capped: boolean };

export function gradePDA(m: Machine, predicate: (w: string) => boolean, maxLen = 10): PdaGrade {
  const issues = validatePDA(m).filter((i) => i.level === 'error');
  if (issues.length) return { status: 'invalid', issues };
  let level = [''];
  let checked = 0;
  for (let len = 0; len <= maxLen; len++) {
    for (const w of level) {
      checked++;
      const r = runPDA(m, w);
      if (r.accepted !== predicate(w))
        return { status: 'wrong', checked, counterexample: w, verdict: r.accepted ? 'wrongly-accepted' : 'wrongly-rejected', trace: describePdaPath(m, r.path), capped: r.capped };
    }
    level = level.flatMap((x) => m.alphabet.map((a) => x + a));
  }
  return { status: 'correct', checked, maxLen };
}

/** Builds a PDA from compact specs (used by challenge solutions and lessons). */
export function buildPDA(spec: {
  alphabet: string[];
  start: string;
  states: [string, string, boolean?][];
  edges: [string, string, string][]; // from, "label | label", to
}): Machine {
  const states = spec.states.map(([id, meaning, acc], i) => ({ id, name: id, x: 120 + i * 170, y: 220, start: id === spec.start, accepting: !!acc, meaning }));
  const edges = spec.edges.map(([from, labels, to], i) => ({
    id: `e${i}`,
    from,
    to,
    labels: labels.split('|').map((l) => {
      const p = parsePdaLabel(l);
      if ('error' in p) throw new Error(p.error);
      return formatPdaMove(p);
    }),
  }));
  return { kind: 'PDA', alphabet: spec.alphabet, states, edges };
}
