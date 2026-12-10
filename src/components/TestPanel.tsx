// "Test it" panel: type a string, watch the machine run step by step.
import { useEffect, useMemo, useRef, useState } from 'react';
import { Machine, stateName } from '../lib/types';
import { acceptingSet, runFA } from '../lib/fa';
import { Highlight } from './AutomatonEditor';

interface Props {
  machine: Machine;
  onHighlight: (h: Highlight | null) => void;
  /** Ask the panel to load and play a string (e.g. a counterexample). Change nonce to retrigger. */
  request?: { w: string; nonce: number } | null;
  suggestions?: string[];
  compact?: boolean;
}

export default function TestPanel({ machine, onHighlight, request, suggestions, compact }: Props) {
  const [input, setInput] = useState('');
  const [word, setWord] = useState<string | null>(null);
  const [pos, setPos] = useState(0);
  const [playing, setPlaying] = useState(false);
  const [speed, setSpeed] = useState(650);
  const timer = useRef<number | undefined>(undefined);

  const bad = [...input].filter((c) => !machine.alphabet.includes(c));
  const hasStart = machine.states.some((s) => s.start);
  const run = useMemo(() => (word === null ? null : runFA(machine, word)), [machine, word]);

  const start = (w: string, autoplay: boolean) => {
    setWord(w);
    setPos(0);
    setPlaying(autoplay);
  };

  useEffect(() => {
    if (request) {
      setInput(request.w);
      start(request.w, true);
    }
  }, [request?.nonce]); // eslint-disable-line react-hooks/exhaustive-deps

  useEffect(() => {
    if (!run) {
      onHighlight(null);
      return;
    }
    const step = run.steps[Math.min(pos, run.steps.length - 1)];
    onHighlight({ active: step.active, edges: step.edges });
  }, [run, pos]); // eslint-disable-line react-hooks/exhaustive-deps

  useEffect(() => {
    window.clearTimeout(timer.current);
    if (!playing || !run) return;
    if (pos >= run.steps.length - 1) {
      setPlaying(false);
      return;
    }
    timer.current = window.setTimeout(() => setPos((p) => p + 1), speed);
    return () => window.clearTimeout(timer.current);
  }, [playing, pos, run, speed]);

  // stop the animation if the drawing changes underneath
  useEffect(() => () => onHighlight(null), []); // eslint-disable-line react-hooks/exhaustive-deps

  const finished = run && pos >= run.steps.length - 1;
  const cur = run?.steps[Math.min(pos, run.steps.length - 1)];
  const acc = acceptingSet(machine);
  const names = (ids: string[]) => ids.map((i) => stateName(machine, i)).sort();
  const isNFA = machine.kind !== 'DFA';

  let verdict: { ok: boolean; text: string } | null = null;
  if (finished && run && cur) {
    if (run.accepted) {
      verdict = { ok: true, text: isNFA ? 'Accepted ✅ at least one branch ended in an accepting state.' : `Accepted ✅ ended in ${names(cur.active)[0]}, which is accepting.` };
    } else if (run.stuckAt !== null) {
      verdict = {
        ok: false,
        text: isNFA
          ? `Rejected ❌ every branch died at symbol #${run.stuckAt + 1} (no arrow to follow).`
          : `Rejected ❌ got stuck at symbol #${run.stuckAt + 1}: no arrow for "${word![run.stuckAt]}".`,
      };
    } else {
      verdict = { ok: false, text: `Rejected ❌ ended in ${isNFA ? '{' + names(cur.active).join(',') + '}' : names(cur.active)[0]}, ${isNFA ? 'none of them accepting' : 'which is not accepting'}.` };
    }
  }

  return (
    <div className={`card test-panel ${compact ? 'compact' : ''}`}>
      {!compact && <div className="card-title">🧪 Test it</div>}
      <div className="row">
        <input
          className="mono grow"
          value={input}
          placeholder={`a string over {${machine.alphabet.join(',')}} (empty = ε)`}
          onChange={(e) => setInput(e.target.value.replace(/\s/g, ''))}
          onKeyDown={(e) => e.key === 'Enter' && !bad.length && hasStart && start(input, true)}
        />
        <button className="primary" disabled={!!bad.length || !hasStart} onClick={() => start(input, true)}>
          ▶ Run
        </button>
      </div>
      {suggestions && suggestions.length > 0 && (
        <div className="chips small-chips">
          {suggestions.map((s) => (
            <button key={s} className="chip" onClick={() => { const w = s === 'ε' ? '' : s; setInput(w); start(w, true); }}>
              {s}
            </button>
          ))}
        </div>
      )}
      {bad.length > 0 && <div className="msg error">"{bad[0]}" is not in the alphabet.</div>}
      {!hasStart && machine.states.length > 0 && <div className="msg warn">Mark a start state first.</div>}
      {run && word !== null && (
        <>
          <div className="tape">
            {word.length === 0 && <span className="tape-cell eps">ε</span>}
            {[...word].map((c, i) => (
              <span key={i} className={`tape-cell ${i < pos ? 'read' : ''} ${i === pos - 1 ? 'just' : ''}`}>
                {c}
              </span>
            ))}
          </div>
          <div className="row small">
            <button onClick={() => { setPlaying(false); setPos(0); }} title="Back to start">⏮</button>
            <button onClick={() => { setPlaying(false); setPos((p) => Math.max(0, p - 1)); }} title="Step back">◀</button>
            <button onClick={() => setPlaying((p) => !p)} disabled={!!finished}>{playing ? '⏸ Pause' : '▶ Play'}</button>
            <button onClick={() => { setPlaying(false); setPos((p) => Math.min(run.steps.length - 1, p + 1)); }} disabled={!!finished} title="Step">▶|</button>
            <select value={speed} onChange={(e) => setSpeed(Number(e.target.value))} title="Speed">
              <option value={1100}>🐢 slow</option>
              <option value={650}>normal</option>
              <option value={250}>🐇 fast</option>
            </select>
          </div>
          <div className="small">
            Read {pos} of {word.length} · {isNFA ? 'current set' : 'current state'}:{' '}
            <span className="mono">
              {cur && cur.active.length === 0
                ? isNFA ? '∅ (all branches dead)' : '(stuck)'
                : isNFA
                  ? `{${names(cur!.active).join(', ')}}`
                  : names(cur!.active).join(', ')}
            </span>
            {cur && cur.active.some((a) => acc.has(a)) && <span className="pill ok">accepting</span>}
          </div>
          {verdict && <div className={`msg ${verdict.ok ? 'ok' : 'error'}`}>{verdict.text}</div>}
        </>
      )}
    </div>
  );
}
