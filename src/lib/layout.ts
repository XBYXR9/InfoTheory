// Auto layout: columns by distance from the start state (breadth-first layers).
import { Machine } from './types';
import { startStates } from './fa';

export interface LayoutOptions {
  originX?: number;
  originY?: number;
  colGap?: number;
  rowGap?: number;
}

export function autoLayout(m: Machine, opts: LayoutOptions = {}): Machine {
  const { originX = 110, originY = 110, colGap = 170, rowGap = 130 } = opts;
  const depth = new Map<string, number>();
  const queue = startStates(m);
  if (queue.length === 0 && m.states.length) queue.push(m.states[0].id);
  for (const q of queue) depth.set(q, 0);
  // stable order: follow edges in drawing order
  for (let i = 0; i < queue.length; i++) {
    const q = queue[i];
    for (const e of m.edges) {
      if (e.from === q && !depth.has(e.to)) {
        depth.set(e.to, depth.get(q)! + 1);
        queue.push(e.to);
      }
    }
  }
  let maxDepth = Math.max(0, ...depth.values());
  for (const s of m.states) if (!depth.has(s.id)) depth.set(s.id, ++maxDepth);

  const cols = new Map<number, string[]>();
  for (const s of m.states) {
    const d = depth.get(s.id)!;
    if (!cols.has(d)) cols.set(d, []);
    cols.get(d)!.push(s.id);
  }
  const tallest = Math.max(1, ...[...cols.values()].map((c) => c.length));
  const pos = new Map<string, { x: number; y: number }>();
  for (const [d, ids] of cols) {
    const offset = ((tallest - ids.length) * rowGap) / 2;
    ids.forEach((id, i) => pos.set(id, { x: originX + d * colGap, y: originY + offset + i * rowGap }));
  }
  return { ...m, states: m.states.map((s) => ({ ...s, ...pos.get(s.id)! })) };
}

/** Lays states out on a grid given explicit (col,row) cells. Used for product constructions. */
export function gridLayout(m: Machine, cell: (id: string) => [number, number], gap = 180, origin = 110): Machine {
  return {
    ...m,
    states: m.states.map((s) => {
      const [c, r] = cell(s.id);
      return { ...s, x: origin + c * gap, y: origin + r * gap };
    }),
  };
}
