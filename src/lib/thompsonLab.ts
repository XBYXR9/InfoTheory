// Logic for the Thompson Lab: build an NFA for a regex bottom-up from building blocks.
import { Regex, show } from './regex';

export type BlockOp = 'sym' | 'eps' | 'concat' | 'union' | 'star' | 'plus';

/** Raw constructors: unlike the smart ones in regex.ts they never simplify, so the structure stays visible. */
export function combine(op: 'concat' | 'union', a: Regex, b: Regex): Regex;
export function combine(op: 'star' | 'plus', a: Regex): Regex;
export function combine(op: 'concat' | 'union' | 'star' | 'plus', a: Regex, b?: Regex): Regex {
  if (op === 'star' || op === 'plus') return { t: op, a };
  return { t: op, a, b: b! };
}

/** All subexpressions of r, children before parents (the order Thompson's construction builds them). */
export function postOrder(r: Regex, out: Regex[] = []): Regex[] {
  if ('a' in r) postOrder(r.a, out);
  if ('b' in r) postOrder(r.b, out);
  out.push(r);
  return out;
}

export const pieceKey = (r: Regex) => show(r);

export function piecesOf(r: Regex): Set<string> {
  return new Set(postOrder(r).map(pieceKey));
}

/** Is r literally one of the pieces of the target? */
export function isPieceOf(r: Regex, target: Regex): boolean {
  return piecesOf(target).has(pieceKey(r));
}

/** The next piece to build: the first piece of the target (children first) that the blocks do not cover yet. */
export function nextPiece(target: Regex, blocks: Regex[]): Regex | null {
  // pieces may be needed several times (0 in 0*(01)+): use up what the blocks contain, children first
  const avail = new Map<string, number>();
  for (const b of blocks) for (const p of postOrder(b)) avail.set(pieceKey(p), (avail.get(pieceKey(p)) ?? 0) + 1);
  for (const p of postOrder(target)) {
    const k = pieceKey(p);
    const n = avail.get(k) ?? 0;
    if (n === 0) return p;
    avail.set(k, n - 1);
  }
  return null;
}

export function describeOp(r: Regex): { title: string; how: string } {
  switch (r.t) {
    case 'sym':
      return { title: `Symbol ${r.c}`, how: `Two states and one arrow labeled ${r.c}.` };
    case 'eps':
      return { title: 'ε', how: 'Two states and one ε-arrow.' };
    case 'empty':
      return { title: '∅', how: 'Two states and no arrow at all.' };
    case 'concat':
      return { title: 'A · B (concatenation)', how: "An ε-arrow from A's accepting end to B's start. Start = A's start, end = B's end." };
    case 'union':
      return { title: 'A ∪ B (union)', how: 'A new start with ε-arrows into A and into B, and ε-arrows from both ends into a new end.' };
    case 'star':
      return { title: 'A* (star)', how: "A new start and a new end. ε: new start → A, A's end → new end, A's end → A's start (repeat), and new start → new end (zero times)." };
    case 'plus':
      return { title: 'A+ (plus)', how: "Like A*, but without the ε-arrow that skips A: at least once." };
  }
}

/** Builds the target from scratch, one step per piece (for "Watch it build"). */
export function buildSteps(target: Regex): Regex[] {
  return postOrder(target);
}
