// Exam helpers that do not depend on course content: seeded randomness, grade scale, timing.

/** Small deterministic PRNG (mulberry32) so a paper can be rebuilt from its seed. */
export function rng(seed: number): () => number {
  let a = seed >>> 0;
  return () => {
    a = (a + 0x6d2b79f5) >>> 0;
    let t = a;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

export function pick<T>(list: T[], rand: () => number): T {
  return list[Math.floor(rand() * list.length)];
}

/** Picks n distinct items (or all of them if there are fewer). */
export function pickN<T>(list: T[], n: number, rand: () => number): T[] {
  const copy = [...list];
  const out: T[] = [];
  while (copy.length && out.length < n) out.push(copy.splice(Math.floor(rand() * copy.length), 1)[0]);
  return out;
}

/**
 * German university grade from a percentage, in the usual TUM style:
 * 50% passes with 4.0, then roughly every 5% is one step better, 95% and up is 1.0.
 */
export function germanGrade(percent: number): number {
  const steps: [number, number][] = [
    [95, 1.0], [90, 1.3], [85, 1.7], [80, 2.0], [75, 2.3], [70, 2.7], [65, 3.0], [60, 3.3], [55, 3.7], [50, 4.0],
  ];
  for (const [min, g] of steps) if (percent >= min) return g;
  return 5.0;
}

export function gradeLabel(g: number): string {
  if (g <= 1.5) return 'excellent 🏆';
  if (g <= 2.5) return 'good 👍';
  if (g <= 3.5) return 'satisfactory 🙂';
  if (g <= 4.0) return 'passed 😅';
  return 'not passed yet 💪';
}

export function formatClock(ms: number): string {
  const s = Math.max(0, Math.ceil(ms / 1000));
  const m = Math.floor(s / 60);
  return `${m}:${String(s % 60).padStart(2, '0')}`;
}
