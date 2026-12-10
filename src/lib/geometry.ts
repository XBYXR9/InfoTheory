// Arrow geometry for drawing automata: straight, curved (two-way pairs) and self-loops.

export const R = 26;

export interface Pt { x: number; y: number }

export interface EdgeShape {
  d: string;
  label: Pt;
}

const unit = (dx: number, dy: number) => {
  const l = Math.hypot(dx, dy) || 1;
  return { x: dx / l, y: dy / l };
};

/** Self-loop sitting on top of the state. */
export function loopShape(c: Pt): EdgeShape {
  const a1 = (-120 * Math.PI) / 180;
  const a2 = (-60 * Math.PI) / 180;
  const p1 = { x: c.x + R * Math.cos(a1), y: c.y + R * Math.sin(a1) };
  const p2 = { x: c.x + (R + 2) * Math.cos(a2), y: c.y + (R + 2) * Math.sin(a2) };
  const d = `M ${p1.x} ${p1.y} C ${c.x - 40} ${c.y - 90}, ${c.x + 40} ${c.y - 90}, ${p2.x} ${p2.y}`;
  return { d, label: { x: c.x, y: c.y - 80 } };
}

/**
 * Arrow from a to b. If `curved`, it bends to its left, so a pair a->b and b->a
 * becomes two separate curves instead of overlapping lines.
 */
export function arrowShape(a: Pt, b: Pt, curved: boolean, bend = 38): EdgeShape {
  const u = unit(b.x - a.x, b.y - a.y);
  const n = { x: u.y, y: -u.x }; // left normal (screen coordinates, y down)
  if (!curved) {
    const p1 = { x: a.x + u.x * R, y: a.y + u.y * R };
    const p2 = { x: b.x - u.x * (R + 2), y: b.y - u.y * (R + 2) };
    const mid = { x: (p1.x + p2.x) / 2, y: (p1.y + p2.y) / 2 };
    return { d: `M ${p1.x} ${p1.y} L ${p2.x} ${p2.y}`, label: { x: mid.x + n.x * 13, y: mid.y + n.y * 13 } };
  }
  const c = { x: (a.x + b.x) / 2 + n.x * bend, y: (a.y + b.y) / 2 + n.y * bend };
  const ua = unit(c.x - a.x, c.y - a.y);
  const ub = unit(c.x - b.x, c.y - b.y);
  const p1 = { x: a.x + ua.x * R, y: a.y + ua.y * R };
  const p2 = { x: b.x + ub.x * (R + 2), y: b.y + ub.y * (R + 2) };
  const mid = { x: 0.25 * p1.x + 0.5 * c.x + 0.25 * p2.x, y: 0.25 * p1.y + 0.5 * c.y + 0.25 * p2.y };
  return { d: `M ${p1.x} ${p1.y} Q ${c.x} ${c.y} ${p2.x} ${p2.y}`, label: { x: mid.x + n.x * 12, y: mid.y + n.y * 12 } };
}

/** Distance from point p to the segment a-b. */
export function distToSegment(p: Pt, a: Pt, b: Pt): number {
  const dx = b.x - a.x, dy = b.y - a.y;
  const len2 = dx * dx + dy * dy || 1;
  const t = Math.max(0, Math.min(1, ((p.x - a.x) * dx + (p.y - a.y) * dy) / len2));
  return Math.hypot(p.x - (a.x + t * dx), p.y - (a.y + t * dy));
}

/** True if a straight arrow a->b would run through some other state. */
export function blockedBy(a: Pt, b: Pt, others: Pt[]): boolean {
  return others.some((c) => distToSegment(c, a, b) < R + 10);
}
