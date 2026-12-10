import { validatePDA } from '../lib/pda';
import { describe, expect, it } from 'vitest';
import { LESSONS } from './lessons';
import { challengeById } from './challenges';
import { validateFA } from '../lib/validate';
import { libraryNFA } from './nfaLibrary';

describe('lessons', () => {
  for (const l of LESSONS) {
    it(`${l.id} is well formed`, () => {
      expect(l.steps.length).toBeGreaterThan(0);
      for (const s of l.steps) for (const b of s.blocks) {
        if (b.t === 'quiz') {
          expect(b.answer).toBeGreaterThanOrEqual(0);
          expect(b.answer).toBeLessThan(b.options.length);
        }
        if (b.t === 'yourTurn') expect(challengeById(b.challengeId)).toBeDefined();
        if (b.t === 'subsetTable' || b.t === 'lab') expect(libraryNFA(b.nfaId)).toBeDefined();
        if (b.t === 'demo' && !b.broken) expect((b.machine().kind === 'PDA' ? validatePDA : validateFA)(b.machine()).filter((i) => i.level === 'error')).toEqual([]);
        // short paragraphs only: no walls of text
        if ('text' in b) expect(b.text.length).toBeLessThan(400);
      }
    });
  }
});
