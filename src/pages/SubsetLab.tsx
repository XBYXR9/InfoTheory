// Subset Construction Lab: fill in the NFA to DFA table row by row, with checks and hints.
import { useEffect, useMemo, useRef, useState } from 'react';
import { NFA_LIBRARY, libraryNFA } from '../content/nfaLibrary';
import { challengeById } from '../content/challenges';
import { Machine } from '../lib/types';
import { subsetConstruction } from '../lib/constructions';
import { compareSets, explainStart, explainStep, fmtSet, setAccepting, setKey, SetDiff } from '../lib/subsetLab';
import AutomatonEditor from '../components/AutomatonEditor';
import { MachineDemo, Rich } from '../components/bits';
import { useProgress } from '../store';
import { Nav } from '../App';

interface Row {
  ids: string[];
  cells: Record<string, string[]>;
  acc: boolean | null;
  done: boolean;
  diffs: Record<string, SetDiff> | null;
  accWrong: boolean;
}

const newRow = (ids: string[], alphabet: string[]): Row => ({
  ids,
  cells: Object.fromEntries(alphabet.map((a) => [a, []])),
  acc: null,
  done: false,
  diffs: null,
  accWrong: false,
});

function SetPicker({ nfa, value, onChange, disabled, bad }: { nfa: Machine; value: string[]; onChange: (v: string[]) => void; disabled?: boolean; bad?: boolean }) {
  return (
    <div className={`set-picker ${bad ? 'bad' : ''}`}>
      <div className="set-value mono">{fmtSet(nfa, value)}</div>
      {!disabled && (
        <div className="chips">
          {nfa.states.map((s) => (
            <button
              key={s.id}
              className={value.includes(s.id) ? 'chip on' : 'chip'}
              onClick={() => onChange(value.includes(s.id) ? value.filter((x) => x !== s.id) : [...value, s.id])}
            >
              {s.name}
            </button>
          ))}
        </div>
      )}
    </div>
  );
}

function diffText(nfa: Machine, d: SetDiff): string {
  const name = (ids: string[]) => ids.map((i) => nfa.states.find((s) => s.id === i)?.name ?? i).join(', ');
  const parts = [];
  if (d.missing.length) parts.push(`missing ${name(d.missing)}`);
  if (d.extra.length) parts.push(`${name(d.extra)} should not be there`);
  return parts.join('; ');
}

function LabRun({ nfa, nfaId, nav }: { nfa: Machine; nfaId: string; nav: Nav }) {
  const { update } = useProgress();
  const truth = useMemo(() => subsetConstruction(nfa), [nfa]);
  const start = useMemo(() => explainStart(nfa), [nfa]);
  const [startPick, setStartPick] = useState<string[]>([]);
  const [startDiff, setStartDiff] = useState<SetDiff | null>(null);
  const [rows, setRows] = useState<Row[]>([]);
  const [hover, setHover] = useState<string[] | null>(null);
  const [explain, setExplain] = useState<{ title: string; lines: string[]; highlight: string[] } | null>(null);
  const [autoSolved, setAutoSolved] = useState(false);
  const timers = useRef<number[]>([]);
  useEffect(() => () => timers.current.forEach((t) => window.clearTimeout(t)), []);

  const startDone = rows.length > 0;
  const finished = startDone && rows.every((r) => r.done);

  useEffect(() => {
    if (finished) update((p) => ({ ...p, labs: { ...(p.labs ?? {}), [`subset-${nfaId}`]: { done: true, autoSolved } } }));
  }, [finished]); // eslint-disable-line react-hooks/exhaustive-deps

  const checkStart = () => {
    const d = compareSets(start.result, startPick);
    setStartDiff(d);
    if (d.ok) setRows([newRow(start.result, nfa.alphabet)]);
  };

  const patchRow = (i: number, patch: Partial<Row>) => setRows((rs) => rs.map((r, k) => (k === i ? { ...r, ...patch } : r)));

  const checkRow = (i: number) => {
    const r = rows[i];
    const diffs: Record<string, SetDiff> = {};
    let ok = true;
    for (const a of nfa.alphabet) {
      diffs[a] = compareSets(explainStep(nfa, r.ids, a).result, r.cells[a]);
      if (!diffs[a].ok) ok = false;
    }
    const accWrong = r.acc === null || r.acc !== setAccepting(nfa, r.ids);
    if (accWrong) ok = false;
    if (!ok) {
      patchRow(i, { diffs, accWrong });
      return;
    }
    setRows((rs) => {
      const next = rs.map((x, k) => (k === i ? { ...x, done: true, diffs: null, accWrong: false } : x));
      const keys = new Set(next.map((x) => setKey(x.ids)));
      for (const a of nfa.alphabet) {
        const ids = explainStep(nfa, r.ids, a).result;
        if (!keys.has(setKey(ids))) {
          keys.add(setKey(ids));
          next.push(newRow(ids, nfa.alphabet));
        }
      }
      return next;
    });
  };

  const autoSolve = () => {
    setAutoSolved(true);
    setStartPick(start.result);
    setStartDiff({ ok: true, missing: [], extra: [] });
    const full: Row[] = truth.rows.map((tr) => ({
      ids: tr.ids,
      cells: Object.fromEntries(nfa.alphabet.map((a) => [a, explainStep(nfa, tr.ids, a).result])),
      acc: tr.accepting,
      done: true,
      diffs: null,
      accWrong: false,
    }));
    setRows([]);
    full.forEach((r, i) => {
      timers.current.push(
        window.setTimeout(() => {
          setRows((rs) => [...rs, r]);
          setHover(r.ids);
        }, 450 * (i + 1)),
      );
    });
    timers.current.push(window.setTimeout(() => setHover(null), 450 * (full.length + 1)));
  };

  const challenge = challengeById(`convert-${nfaId}`);

  return (
    <div className="lab-grid">
      <div className="lab-left">
        <div className="card lab-nfa">
          <div className="card-title">🔮 The NFA</div>
          <div style={{ height: 260, display: 'flex' }}>
            <AutomatonEditor value={nfa} readOnly highlight={{ active: explain?.highlight ?? hover ?? [], edges: [] }} />
          </div>
          <div className="muted small">Glowing = the set you are looking at.</div>
        </div>
        {explain && (
          <div className="card explain">
            <div className="card-title">🔍 {explain.title}</div>
            {explain.lines.map((l, i) => <div key={i} className="small mono">{l}</div>)}
            <button className="link small" onClick={() => setExplain(null)}>close</button>
          </div>
        )}
        <div className="card think">
          <div className="card-title">🧠 How a cell is computed</div>
          <div className="small">
            <Rich text={'**1. Move:** from every state in the set, follow the arrows with that symbol.'} /><br />
            <Rich text={'**2. ε-close:** add every state reachable by ε-arrows only (repeat until nothing new).'} /><br />
            <Rich text={'Nothing reachable? The answer is **∅**, the dead state. And ∅ goes to ∅ on everything.'} />
          </div>
        </div>
      </div>

      <div className="lab-right">
        <div className="card">
          <div className="card-title">Step 1: the DFA start state</div>
          <p className="small">Which NFA states can you be in <strong>before reading anything</strong>? That is E(start): the start state plus its ε-closure.</p>
          <div className="row">
            <SetPicker nfa={nfa} value={startPick} onChange={(v) => { setStartPick(v); setStartDiff(null); }} disabled={startDone} bad={!!startDiff && !startDiff.ok} />
            {!startDone && <button className="primary" onClick={checkStart}>Check</button>}
            {startDone && <span className="pill ok">✓ start = {fmtSet(nfa, start.result)}</span>}
          </div>
          {startDiff && !startDiff.ok && (
            <div className="msg warn">
              Not quite: {diffText(nfa, startDiff)}.{' '}
              <button className="link small" onClick={() => setExplain({ title: 'The start state', lines: start.lines, highlight: start.result })}>Show me how</button>
            </div>
          )}
        </div>

        {startDone && (
          <div className="card">
            <div className="card-title">Step 2: fill the table, row by row</div>
            <p className="small muted">New sets you discover are added as new rows automatically. Keep going until no new set appears.</p>
            <table className="subset-table">
              <thead>
                <tr>
                  <th>DFA state (set)</th>
                  {nfa.alphabet.map((a) => <th key={a}>on {a}</th>)}
                  <th>accepting?</th>
                  <th></th>
                </tr>
              </thead>
              <tbody>
                {rows.map((r, i) => (
                  <tr key={setKey(r.ids) + i} className={r.done ? 'done' : ''} onMouseEnter={() => setHover(r.ids)} onMouseLeave={() => setHover(null)}>
                    <td className="mono set-head">{i === 0 && '→ '}{fmtSet(nfa, r.ids)}</td>
                    {nfa.alphabet.map((a) => {
                      const d = r.diffs?.[a];
                      return (
                        <td key={a}>
                          <SetPicker nfa={nfa} value={r.cells[a]} disabled={r.done} bad={!!d && !d.ok} onChange={(v) => patchRow(i, { cells: { ...r.cells, [a]: v }, diffs: null })} />
                          {d && !d.ok && (
                            <div className="small cell-err">
                              {diffText(nfa, d)}{' '}
                              <button className="link small" onClick={() => {
                                const e = explainStep(nfa, r.ids, a);
                                setExplain({ title: `${fmtSet(nfa, r.ids)} on ${a}`, lines: e.lines, highlight: e.result });
                              }}>Show me how</button>
                            </div>
                          )}
                        </td>
                      );
                    })}
                    <td>
                      {r.done ? (
                        <span>{r.acc ? '✅ yes' : 'no'}</span>
                      ) : (
                        <div className="row">
                          <button className={r.acc === true ? 'chip on' : 'chip'} onClick={() => patchRow(i, { acc: true, accWrong: false })}>yes</button>
                          <button className={r.acc === false ? 'chip on' : 'chip'} onClick={() => patchRow(i, { acc: false, accWrong: false })}>no</button>
                        </div>
                      )}
                      {r.accWrong && (
                        <div className="small cell-err">
                          {r.acc === null ? 'Pick yes or no.' : `Accepting means: the set contains an accepting NFA state (${nfa.states.filter((s) => s.accepting).map((s) => s.name).join(', ')}).`}
                        </div>
                      )}
                    </td>
                    <td>{!r.done && <button className="primary" onClick={() => checkRow(i)}>Check row</button>}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}

        {!finished && (
          <div className="row">
            <button onClick={autoSolve}>🤖 Auto-solve and animate</button>
            <span className="muted small">(no shame, but try first: this is a guaranteed exam question)</span>
          </div>
        )}

        {finished && (
          <div className="card">
            <div className="card-title">🎉 Done! Here is your DFA ({truth.rows.length} states)</div>
            <p className="small">Every row became a state. The arrow from set S on symbol a goes to the set in its "on a" column. The first row is the start state.</p>
            <MachineDemo machine={truth.dfa} height={320} caption="Try strings: it accepts exactly what the NFA accepts." />
            <div className="msg ok">This DFA accepts exactly the same language as the NFA. That is why NFAs are not more powerful than DFAs: every NFA can be turned into a DFA like this.</div>
            {challenge && (
              <button className="primary" onClick={() => nav({ name: 'challenge', id: challenge.id })}>Now draw it yourself: "{challenge.title}" →</button>
            )}
          </div>
        )}
      </div>
    </div>
  );
}

export default function SubsetLab({ nav, initialId }: { nav: Nav; initialId?: string }) {
  const { progress } = useProgress();
  const [id, setId] = useState(initialId && libraryNFA(initialId) ? initialId : NFA_LIBRARY[0].id);
  const entry = libraryNFA(id)!;
  const nfa = useMemo(() => entry.machine(), [entry]);
  return (
    <div className="page wide">
      <h1>🧩 Subset Construction Lab</h1>
      <p className="muted">Turn an NFA into a DFA by hand. Each DFA state answers one question: "which NFA states could I be in right now?"</p>
      <div className="nfa-picker">
        {NFA_LIBRARY.map((n) => (
          <button key={n.id} className={`nfa-pick ${n.id === id ? 'on' : ''}`} onClick={() => setId(n.id)}>
            <div className="tile-title">{progress.labs?.[`subset-${n.id}`]?.done ? '✅ ' : ''}{n.title}</div>
            <div className="muted small">{n.blurb}</div>
          </button>
        ))}
      </div>
      <LabRun key={id} nfa={nfa} nfaId={id} nav={nav} />
    </div>
  );
}
