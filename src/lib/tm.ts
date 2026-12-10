// Turing machines: labels "0 -> 1, R" (read -> write, move), a tape infinite in both directions,
// deterministic simulation with a step cap, validation and two kinds of grading:
// deciding a language (accept / reject) and computing a function (what is left on the tape).
//
// Conventions (explained in the lesson):
// - "_" is the blank (□ in the lecture). The input starts at cell 0, the head starts there too.
// - Entering an accepting state halts and accepts. Being in a state with no arrow for the symbol
//   under the head halts and rejects.
import { Machine } from './types';
import { Issue } from './validate';
import { autoLayout } from './layout';

export const BLANK = '_';
export type TmDir = 'L' | 'R' | 'S';

export interface TmMove {
  /** symbols this arrow reacts to (one label may list several: "0,1 -> R") */
  reads: string[];
  /** symbol written; null = write back what was read */
  write: string | null;
  move: TmDir;
}

const normBlank = (s: string) => (s === '␣' || s === '□' || s === '⊔' ? BLANK : s);

/** Parses "0 -> 1, R", "0/1,R", "0,1 -> R", "_ → L". */
export function parseTmLabel(text: string): TmMove | { error: string } {
  const t = text.trim().replace(/→/g, '->');
  const parts = t.split(/->|\//);
  if (parts.length !== 2) return { error: `"${text}" should look like "0 -> 1, R" (read -> write, move)` };
  const reads = parts[0].split(/[,\s]+/).filter(Boolean).map(normBlank);
  const right = parts[1].split(/[,\s]+/).filter(Boolean).map(normBlank);
  if (!reads.length) return { error: `"${text}": say which symbol is read before the arrow` };
  for (const r of reads) if ([...r].length !== 1) return { error: `"${r}": read one symbol at a time (use commas for several: 0,1 -> R)` };
  if (right.length < 1 || right.length > 2) return { error: `"${text}": after the arrow write "symbol, L/R" or just "L/R"` };
  const dir = right[right.length - 1].toUpperCase();
  if (dir !== 'L' && dir !== 'R' && dir !== 'S') return { error: `"${text}": the move must be L, R or S (stay)` };
  const write = right.length === 2 ? right[0] : null;
  if (write !== null && [...write].length !== 1) return { error: `"${write}": write exactly one symbol` };
  return { reads: [...new Set(reads)], write, move: dir as TmDir };
}

export const formatTmMove = (m: TmMove) => `${m.reads.join(',')}→${m.write === null ? '' : m.write + ','}${m.move}`;

export interface TmArrow {
  edgeId: string;
  from: string;
  to: string;
  label: string;
  move: TmMove;
}

export function arrowsOf(m: Machine): TmArrow[] {
  const out: TmArrow[] = [];
  for (const e of m.edges)
    for (const l of e.labels) {
      const p = parseTmLabel(l);
      if (!('error' in p)) out.push({ edgeId: e.id, from: e.from, to: e.to, label: l, move: p });
    }
  return out;
}

export interface TmSnap {
  state: string;
  head: number;
  /** tape cells from index `left` on, blanks included */
  tape: string;
  left: number;
  /** arrow that led here */
  edgeId?: string;
  label?: string;
}

export interface TmRun {
  status: 'accept' | 'reject' | 'timeout';
  steps: number;
  /** snapshots for the animation (the first `recordLimit` steps) */
  history: TmSnap[];
  truncated: boolean;
  /** tape content with blanks trimmed at both ends */
  output: string;
  /** index of the leftmost non-blank cell (0 if the tape is blank) */
  outputStart: number;
  final: TmSnap;
}

export function runTM(m: Machine, w: string, maxSteps = 5000, recordLimit = 1500): TmRun {
  const arrows = arrowsOf(m);
  const accepting = new Set(m.states.filter((s) => s.accepting).map((s) => s.id));
  const start = m.states.find((s) => s.start);
  const cells = new Map<number, string>();
  [...w].forEach((c, i) => cells.set(i, c));
  let lo = 0;
  let hi = Math.max(0, w.length - 1);
  let head = 0;
  let state = start?.id ?? '';
  const snap = (edgeId?: string, label?: string): TmSnap => {
    const a = Math.min(lo, head);
    const b = Math.max(hi, head);
    let tape = '';
    for (let i = a; i <= b; i++) tape += cells.get(i) ?? BLANK;
    return { state, head, tape, left: a, edgeId, label };
  };
  const history: TmSnap[] = [snap()];
  let steps = 0;
  let status: TmRun['status'] = 'reject';
  let last = history[0];
  if (start) {
    for (;;) {
      if (accepting.has(state)) {
        status = 'accept';
        break;
      }
      const sym = cells.get(head) ?? BLANK;
      const a = arrows.find((x) => x.from === state && x.move.reads.includes(sym));
      if (!a) {
        status = 'reject';
        break;
      }
      if (steps >= maxSteps) {
        status = 'timeout';
        break;
      }
      const write = a.move.write ?? sym;
      if (write === BLANK) cells.delete(head);
      else cells.set(head, write);
      head += a.move.move === 'L' ? -1 : a.move.move === 'R' ? 1 : 0;
      lo = Math.min(lo, head);
      hi = Math.max(hi, head);
      state = a.to;
      steps++;
      if (history.length < recordLimit) history.push((last = snap(a.edgeId, a.label)));
      else last = snap(a.edgeId, a.label);
    }
  }
  const used = [...cells.keys()].sort((x, y) => x - y);
  let output = '';
  if (used.length) for (let i = used[0]; i <= used[used.length - 1]; i++) output += cells.get(i) ?? BLANK;
  return { status, steps, history, truncated: steps + 1 > history.length, output, outputStart: used.length ? used[0] : 0, final: last };
}

export function showTape(s: TmSnap, m?: Machine): string {
  const name = m?.states.find((x) => x.id === s.state)?.name ?? s.state;
  const i = s.head - s.left;
  return `${s.tape.slice(0, i)}[${name}]${s.tape.slice(i) || BLANK}`;
}

/** First few configurations as text, e.g. "[q0]011 ⊢ X[q1]11 ⊢ ...". */
export function describeTmRun(m: Machine, r: TmRun, limit = 10): string {
  const shown = r.history.slice(0, limit + 1).map((s) => showTape(s, m));
  const more = r.steps > limit ? ` ⊢ ... (${r.steps} steps in total)` : '';
  const end = r.status === 'accept' ? ' ✅ accept' : r.status === 'reject' ? ' ❌ halt, reject' : ' ♾️ still running';
  return shown.join(' ⊢ ') + more + end;
}

export function validateTM(m: Machine): Issue[] {
  const out: Issue[] = [];
  const starts = m.states.filter((s) => s.start);
  if (m.states.length && !starts.length) out.push({ level: 'error', text: 'No start state yet. Select a state and tick "Start".' });
  if (starts.length > 1) out.push({ level: 'error', text: `More than one start state (${starts.map((s) => s.name).join(', ')}).` });
  const seen = new Map<string, string>();
  for (const e of m.edges)
    for (const l of e.labels) {
      const p = parseTmLabel(l);
      if ('error' in p) {
        out.push({ level: 'error', text: p.error, edgeId: e.id });
        continue;
      }
      const from = m.states.find((s) => s.id === e.from);
      for (const r of p.reads) {
        const k = `${e.from}|${r}`;
        if (seen.has(k) && seen.get(k) !== e.id + l)
          out.push({ level: 'error', text: `State ${from?.name} has two arrows for "${r}". A Turing machine must be deterministic: one arrow per symbol.`, edgeId: e.id });
        seen.set(k, e.id + l);
      }
      if (from?.accepting) out.push({ level: 'warn', text: `${from.name} is accepting, so the machine stops there: its outgoing arrows are never used.`, edgeId: e.id });
    }
  if (m.states.length && !m.states.some((s) => s.accepting)) out.push({ level: 'warn', text: 'No accepting state, so the machine never accepts.' });
  for (const s of m.states) if (!s.meaning.trim()) out.push({ level: 'info', text: `State ${s.name} has no meaning yet (e.g. "walking right to the end").`, stateId: s.id });
  return out;
}

export type TmVerdict = 'wrongly-accepted' | 'wrongly-rejected' | 'wrong-output' | 'no-halt';

export type TmGrade =
  | { status: 'invalid'; issues: Issue[] }
  | { status: 'correct'; checked: number; maxLen: number }
  | { status: 'wrong'; checked: number; counterexample: string; verdict: TmVerdict; trace: string; expected?: string; got?: string };

function* shortlex(alphabet: string[], maxLen: number): Generator<string> {
  let level = [''];
  for (let len = 0; len <= maxLen; len++) {
    yield* level;
    level = level.flatMap((x) => alphabet.map((a) => x + a));
  }
}

export function gradeTMDecide(m: Machine, predicate: (w: string) => boolean, maxLen = 8, maxSteps = 5000): TmGrade {
  const issues = validateTM(m).filter((i) => i.level === 'error');
  if (issues.length) return { status: 'invalid', issues };
  let checked = 0;
  for (const w of shortlex(m.alphabet, maxLen)) {
    checked++;
    const r = runTM(m, w, maxSteps, 40);
    const want = predicate(w);
    if (r.status === 'timeout') return { status: 'wrong', checked, counterexample: w, verdict: 'no-halt', trace: describeTmRun(m, r) };
    if ((r.status === 'accept') !== want)
      return { status: 'wrong', checked, counterexample: w, verdict: want ? 'wrongly-rejected' : 'wrongly-accepted', trace: describeTmRun(m, r) };
  }
  return { status: 'correct', checked, maxLen };
}

/**
 * f(w) = expected tape content (blanks trimmed), or null if w is not a valid input.
 * anchored: the result must start at cell 0, where the input started.
 */
export function gradeTMCompute(m: Machine, f: (w: string) => string | null, maxLen = 8, anchored = false, maxSteps = 5000): TmGrade {
  const issues = validateTM(m).filter((i) => i.level === 'error');
  if (issues.length) return { status: 'invalid', issues };
  let checked = 0;
  for (const w of shortlex(m.alphabet, maxLen)) {
    const want = f(w);
    if (want === null) continue;
    checked++;
    const r = runTM(m, w, maxSteps, 40);
    const trace = describeTmRun(m, r);
    if (r.status === 'timeout') return { status: 'wrong', checked, counterexample: w, verdict: 'no-halt', trace };
    if (r.status === 'reject') return { status: 'wrong', checked, counterexample: w, verdict: 'wrongly-rejected', trace, expected: want };
    const got = r.output;
    const shifted = anchored && got !== '' && r.outputStart !== 0;
    if (got !== want || shifted)
      return {
        status: 'wrong',
        checked,
        counterexample: w,
        verdict: 'wrong-output',
        trace,
        expected: want,
        got: shifted ? `${got} (but it starts at cell ${r.outputStart}, not at cell 0)` : got,
      };
  }
  return { status: 'correct', checked, maxLen };
}

/** Builds a TM from compact specs (challenge solutions and lessons). */
export function buildTM(spec: { alphabet: string[]; start: string; states: [string, string, boolean?][]; edges: [string, string, string][] }): Machine {
  const states = spec.states.map(([id, meaning, acc]) => ({ id, name: id, x: 0, y: 0, start: id === spec.start, accepting: !!acc, meaning }));
  const edges = spec.edges.map(([from, labels, to], i) => ({
    id: `e${i}`,
    from,
    to,
    labels: labels.split('|').map((l) => {
      const p = parseTmLabel(l);
      if ('error' in p) throw new Error(p.error);
      return formatTmMove(p);
    }),
  }));
  return autoLayout({ kind: 'TM', alphabet: spec.alphabet, states, edges }, { colGap: 190, rowGap: 150 });
}
