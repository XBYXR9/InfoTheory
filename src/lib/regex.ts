// Regular expressions: parser, printer, simplifying constructors, Thompson construction.
import { EPS, Machine } from './types';
import { equivalent, EquivalenceResult } from './constructions';
import { autoLayout } from './layout';

export type Regex =
  | { t: 'empty' } // ∅
  | { t: 'eps' } // ε
  | { t: 'sym'; c: string }
  | { t: 'union'; a: Regex; b: Regex }
  | { t: 'concat'; a: Regex; b: Regex }
  | { t: 'star'; a: Regex }
  | { t: 'plus'; a: Regex };

export const EMPTY: Regex = { t: 'empty' };
export const EPSILON: Regex = { t: 'eps' };
export const sym = (c: string): Regex => ({ t: 'sym', c });

// ---- smart constructors (used by GNFA elimination to keep labels readable) ----
export function union(a: Regex, b: Regex): Regex {
  if (a.t === 'empty') return b;
  if (b.t === 'empty') return a;
  if (show(a) === show(b)) return a;
  return { t: 'union', a, b };
}
export function concat(a: Regex, b: Regex): Regex {
  if (a.t === 'empty' || b.t === 'empty') return EMPTY;
  if (a.t === 'eps') return b;
  if (b.t === 'eps') return a;
  return { t: 'concat', a, b };
}
export function star(a: Regex): Regex {
  if (a.t === 'empty' || a.t === 'eps') return EPSILON;
  if (a.t === 'star') return a;
  if (a.t === 'plus') return { t: 'star', a: a.a };
  return { t: 'star', a };
}

// ---- parser ----
export class RegexError extends Error {
  constructor(msg: string, public pos: number) {
    super(msg);
  }
}

/**
 * Syntax: union with ∪ or |, concatenation by juxtaposition, postfix * and +,
 * ε (or "eps"), ∅ (or "empty"), parentheses. Symbols are single characters.
 */
export function parseRegex(input: string): Regex {
  const src = input.replace(/epsilon|eps/gi, 'ε').replace(/empty/gi, '∅').replace(/\s+/g, '');
  let i = 0;
  const peek = () => src[i];
  const fail = (msg: string): never => {
    throw new RegexError(msg, i);
  };
  function parseUnion(): Regex {
    let left = parseConcat();
    while (peek() === '∪' || peek() === '|' || peek() === 'U') {
      i++;
      left = { t: 'union', a: left, b: parseConcat() };
    }
    return left;
  }
  function parseConcat(): Regex {
    let left: Regex | null = null;
    while (i < src.length && peek() !== ')' && peek() !== '∪' && peek() !== '|' && peek() !== 'U') {
      const r = parsePostfix();
      left = left ? { t: 'concat', a: left, b: r } : r;
    }
    if (!left) fail(i >= src.length ? 'Something is missing at the end (an empty side of ∪?)' : `Unexpected "${peek()}"`);
    return left!;
  }
  function parsePostfix(): Regex {
    let r = parseAtom();
    while (peek() === '*' || peek() === '+') {
      r = peek() === '*' ? { t: 'star', a: r } : { t: 'plus', a: r };
      i++;
    }
    return r;
  }
  function parseAtom(): Regex {
    const c = peek();
    if (c === undefined) return fail('The expression ends too early');
    if (c === '(') {
      i++;
      const r = parseUnion();
      if (peek() !== ')') fail('Missing closing parenthesis ")"');
      i++;
      return r;
    }
    if (c === '*' || c === '+') fail(`"${c}" needs something before it`);
    if (c === ')') fail('Unexpected ")"');
    i++;
    if (c === 'ε') return EPSILON;
    if (c === '∅') return EMPTY;
    return sym(c);
  }
  if (!src.length) throw new RegexError('Type a regular expression', 0);
  const r = parseUnion();
  if (i < src.length) fail(`Unexpected "${peek()}"`);
  return r;
}

export function tryParse(input: string): { ok: true; regex: Regex } | { ok: false; error: string } {
  try {
    return { ok: true, regex: parseRegex(input) };
  } catch (e) {
    return { ok: false, error: e instanceof Error ? e.message : String(e) };
  }
}

// ---- printer (minimal parentheses) ----
const PREC = { union: 1, concat: 2, star: 3, plus: 3, sym: 4, eps: 4, empty: 4 } as const;

export function show(r: Regex): string {
  const wrap = (x: Regex, min: number) => (PREC[x.t] < min ? `(${show(x)})` : show(x));
  switch (r.t) {
    case 'empty': return '∅';
    case 'eps': return 'ε';
    case 'sym': return r.c;
    case 'union': return `${wrap(r.a, 1)} ∪ ${wrap(r.b, 1)}`;
    case 'concat': return `${wrap(r.a, 2)}${wrap(r.b, 2)}`;
    case 'star': return `${wrap(r.a, 4)}*`;
    case 'plus': return `${wrap(r.a, 4)}+`;
  }
}

// ---- Thompson construction ----
/** Builds an ε-NFA for the regex, with the classic building blocks. */
export function thompson(r: Regex, alphabet: string[]): Machine {
  let n = 0;
  const states: Machine['states'] = [];
  const edges: Machine['edges'] = [];
  const newState = (meaning: string) => {
    const id = `t${n++}`;
    states.push({ id, name: id, x: 0, y: 0, start: false, accepting: false, meaning });
    return id;
  };
  const edge = (from: string, to: string, label: string) => edges.push({ id: `e${edges.length}`, from, to, labels: [label] });
  const build = (x: Regex): { s: string; f: string } => {
    switch (x.t) {
      case 'empty': {
        return { s: newState('∅ block: start'), f: newState('∅ block: never reached') };
      }
      case 'eps': {
        const s = newState('ε block'), f = newState('ε block: end');
        edge(s, f, EPS);
        return { s, f };
      }
      case 'sym': {
        const s = newState(`reads ${x.c}`), f = newState(`read ${x.c}`);
        edge(s, f, x.c);
        return { s, f };
      }
      case 'concat': {
        const A = build(x.a), Bb = build(x.b);
        edge(A.f, Bb.s, EPS);
        return { s: A.s, f: Bb.f };
      }
      case 'union': {
        const s = newState('∪: choose a side'), A = build(x.a), Bb = build(x.b), f = newState('∪: done');
        edge(s, A.s, EPS); edge(s, Bb.s, EPS); edge(A.f, f, EPS); edge(Bb.f, f, EPS);
        return { s, f };
      }
      case 'star':
      case 'plus': {
        const s = newState(x.t === 'star' ? '*: loop entry' : '+: loop entry'), A = build(x.a), f = newState(x.t === 'star' ? '*: done' : '+: done');
        edge(s, A.s, EPS); edge(A.f, f, EPS); edge(A.f, A.s, EPS);
        if (x.t === 'star') edge(s, f, EPS);
        return { s, f };
      }
    }
  };
  const { s, f } = build(r);
  states.find((q) => q.id === s)!.start = true;
  states.find((q) => q.id === f)!.accepting = true;
  return autoLayout({ kind: 'NFA', alphabet, states, edges });
}

export function regexAlphabet(r: Regex, acc = new Set<string>()): Set<string> {
  if (r.t === 'sym') acc.add(r.c);
  if ('a' in r) regexAlphabet(r.a, acc);
  if ('b' in r) regexAlphabet(r.b, acc);
  return acc;
}

export function regexEquivalent(a: Regex, b: Regex, alphabet: string[]): EquivalenceResult {
  return equivalent(thompson(a, alphabet), thompson(b, alphabet), alphabet);
}

/** Does the regex use only symbols from the alphabet? Returns the first stranger. */
export function foreignSymbol(r: Regex, alphabet: string[]): string | null {
  for (const c of regexAlphabet(r)) if (!alphabet.includes(c)) return c;
  return null;
}
