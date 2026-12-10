// "Pens": how arrow labels are typed, shown and checked for each kind of drawing.
// Finite automata use symbol lists. PDA ("a, ε -> A") and TM ("0 -> 1, R") pens plug in here later.
import { EPS, MachineKind, parseSymbolList } from './types';
import { formatPdaMove, parsePdaLabel } from './pda';
import { formatTmMove, parseTmLabel } from './tm';

export interface LabelPen {
  /** Short help shown in the label picker. */
  syntaxHelp: string;
  placeholder: string;
  /** Text box contents -> list of labels. */
  parse(text: string): string[];
  /** Labels -> text written on the arrow. */
  format(labels: string[]): string;
  /** Clickable chips for quick entry. */
  quickPicks(alphabet: string[]): string[];
  /** Lines drawn on the arrow (defaults to one line: format). */
  lines?(labels: string[]): string[];
}

const faPen = (allowEps: boolean): LabelPen => ({
  syntaxHelp: allowEps ? 'Symbols separated by commas, like 0,1. Type eps for ε.' : 'Symbols separated by commas, like 0,1.',
  placeholder: '0,1',
  parse: parseSymbolList,
  format: (labels) => labels.join(','),
  quickPicks: (alphabet) => (allowEps ? [...alphabet, EPS] : [...alphabet]),
});

export function penFor(kind: MachineKind): LabelPen {
  switch (kind) {
    case 'DFA':
      return faPen(false);
    case 'NFA':
      return faPen(true);
    case 'TM':
      return {
        syntaxHelp: 'read → write, move. Example: 0 → X, R reads 0, writes X, moves right. "0,1 → R" means: on 0 or 1, keep it and move right. _ is the blank (□). Moves: L, R, S (stay). Several: separate with ;',
        placeholder: '0 -> X, R',
        parse: (t) =>
          t
            .split(/[;\n]/)
            .map((x) => x.trim())
            .filter(Boolean)
            .map((x) => {
              const p = parseTmLabel(x);
              return 'error' in p ? x : formatTmMove(p);
            }),
        format: (l) => l.join('; '),
        lines: (l) => l,
        quickPicks: (alphabet) => [...alphabet.map((a) => `${a}→R`), '_→L', '_→R', ...alphabet.map((a) => `${a}→L`), '_→S'],
      };
    case 'PDA':
      return {
        syntaxHelp: 'read, pop → push. Example: 0, ε → A reads 0 and pushes A. ε means "nothing". Pushing AB puts A on top. Several moves: separate with ;',
        placeholder: '0, ε -> A',
        parse: (t) =>
          t
            .split(/[;\n]/)
            .map((x) => x.trim())
            .filter(Boolean)
            .map((x) => {
              const p = parsePdaLabel(x);
              return 'error' in p ? x : formatPdaMove(p);
            }),
        format: (l) => l.join('; '),
        lines: (l) => l,
        quickPicks: (alphabet) => [EPS + ',' + EPS + '→$', ...alphabet.flatMap((a) => [`${a},${EPS}→${a}`, `${a},${a}→${EPS}`]), `${EPS},$→${EPS}`, `${EPS},${EPS}→${EPS}`],
      };
    default:
      // PDA and TM pens arrive in their own modules; until then accept raw label lines.
      return {
        syntaxHelp: 'One label per line.',
        placeholder: '',
        parse: (t) => t.split('\n').map((s) => s.trim()).filter(Boolean),
        format: (l) => l.join('\n'),
        quickPicks: () => [],
      };
  }
}
