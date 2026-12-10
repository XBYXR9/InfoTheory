// Run a Turing machine and step through it: the tape scrolls under a head marker.
import { useEffect, useMemo, useRef, useState } from 'react';
import { Machine } from '../lib/types';
import { BLANK, runTM } from '../lib/tm';
import { Highlight } from './AutomatonEditor';

interface Props {
  machine: Machine;
  onHighlight: (h: Highlight | null) => void;
  request?: { w: string; nonce: number } | null;
  suggestions?: string[];
  /** show the tape content at the end (for machines that compute something) */
  showOutput?: boolean;
}

const SPEEDS = [
  { label: '🐢', ms: 650 },
  { label: '🚶', ms: 250 },
  { label: '🚀', ms: 60 },
];

export default function TmTestPanel({ machine, onHighlight, request, suggestions, showOutput }: Props) {
  const [input, setInput] = useState('');
  const [word, setWord] = useState<string | null>(null);
  const [step, setStep] = useState(0);
  const [playing, setPlaying] = useState(false);
  const [speed, setSpeed] = useState(1);
  const timer = useRef<number | undefined>(undefined);
  const bad = [...input].filter((c) => !machine.alphabet.includes(c));
  const run = useMemo(() => (word === null ? null : runTM(machine, word)), [machine, word]);
  const hist = run?.history ?? [];
  const last = hist.length - 1;
  const cur = hist[Math.min(step, last)];
  const name = (id: string) => machine.states.find((s) => s.id === id)?.name ?? id;

  const start = (w: string) => {
    setWord(w);
    setStep(0);
    setPlaying(true);
  };
  useEffect(() => {
    if (request) {
      setInput(request.w);
      start(request.w);
    }
  }, [request]);
  useEffect(() => {
    if (!cur) return onHighlight(null);
    onHighlight({ active: [cur.state], edges: cur.edgeId ? [cur.edgeId] : [] });
  }, [cur, onHighlight]);
  useEffect(() => {
    window.clearTimeout(timer.current);
    if (playing && step < last) timer.current = window.setTimeout(() => setStep((s) => s + 1), SPEEDS[speed].ms);
    else setPlaying(false);
    return () => window.clearTimeout(timer.current);
  }, [playing, step, last, speed]);
  useEffect(() => () => onHighlight(null), [onHighlight]);

  // a window of cells around the head, so the tape seems to scroll
  const cells: { i: number; c: string }[] = [];
  if (cur) {
    const from = Math.min(cur.left, cur.head - 3) - 1;
    const to = Math.max(cur.left + cur.tape.length - 1, cur.head + 3) + 1;
    for (let i = from; i <= to; i++) cells.push({ i, c: cur.tape[i - cur.left] ?? BLANK });
  }

  return (
    <div className="card test-panel">
      <div className="card-title">▶ Test it</div>
      <div className="row">
        <input className="mono" value={input} placeholder={`input over {${machine.alphabet.join(',')}} (empty = ε)`} onChange={(e) => setInput(e.target.value.replace(/\s/g, ''))} onKeyDown={(e) => e.key === 'Enter' && !bad.length && start(input)} />
        <button className="primary" disabled={bad.length > 0 || !machine.states.some((s) => s.start)} onClick={() => start(input)}>Run</button>
      </div>
      {bad.length > 0 && <div className="msg warn small">"{bad[0]}" is not in the input alphabet.</div>}
      {suggestions && (
        <div className="row">{suggestions.map((s) => <button key={s} className="chip mono" onClick={() => { const w = s === 'ε' ? '' : s; setInput(w); start(w); }}>{s}</button>)}</div>
      )}
      {run && cur && (
        <>
          <div className="row">
            <button onClick={() => { setPlaying(false); setStep(0); }}>⏮</button>
            <button disabled={step === 0} onClick={() => { setPlaying(false); setStep(step - 1); }}>◀</button>
            <button onClick={() => setPlaying(!playing)}>{playing ? '⏸' : '▶ Play'}</button>
            <button disabled={step >= last} onClick={() => { setPlaying(false); setStep(step + 1); }}>▶|</button>
            <button disabled={step >= last} onClick={() => { setPlaying(false); setStep(last); }}>⏭</button>
            {SPEEDS.map((s, i) => <button key={s.label} className={`chip ${speed === i ? 'on' : ''}`} onClick={() => setSpeed(i)}>{s.label}</button>)}
          </div>
          <div className="small muted">step {step} of {run.steps}{run.truncated && ' (the animation shows the first 1500 steps)'}</div>
          <div className="tm-tape mono">
            {cells.map(({ i, c }) => (
              <div key={i} className={`tm-cell ${i === cur.head ? 'head' : ''} ${c === BLANK ? 'blank' : ''}`}>
                {i === cur.head && <div className="tm-head">▼<span>{name(cur.state)}</span></div>}
                {c === BLANK ? '_' : c}
              </div>
            ))}
          </div>
          <div className="small">{cur.label ? <>last move <span className="mono">{cur.label}</span></> : 'start: head on the first input symbol'}</div>
          {step === last && (
            <>
              {run.status === 'accept' && <div className="msg ok">Halted in an accepting state ✅ ({run.steps} steps)</div>}
              {run.status === 'reject' && <div className="msg error">Halted and rejected ❌ state {name(run.final.state)} has no arrow for "{run.final.tape[run.final.head - run.final.left] ?? BLANK}".</div>}
              {run.status === 'timeout' && <div className="msg warn">♾️ Still running after {run.steps} steps, so I stopped it. Is there a loop that never ends?</div>}
              {showOutput && run.status === 'accept' && <div className="small">Tape now holds: <span className="mono">{run.output || '(blank)'}</span></div>}
            </>
          )}
        </>
      )}
    </div>
  );
}
