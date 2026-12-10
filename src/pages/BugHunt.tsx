// Bug Hunt: each machine claims a language but has one bug. Type a string that exposes it.
import { useMemo, useState } from 'react';
import type { Nav } from '../App';
import { useProgress } from '../store';
import { MachineDemo } from '../components/bits';
import { BUG_HUNTS } from '../content/bugHunts';
import { accepts } from '../lib/fa';
import { gradeFA, showString } from '../lib/grader';
import { gradePDA, pdaAccepts } from '../lib/pda';

export default function BugHunt({ nav }: { nav: Nav }) {
  const { progress, update } = useProgress();
  const [sel, setSel] = useState(BUG_HUNTS[0].id);
  const hunt = BUG_HUNTS.find((h) => h.id === sel)!;
  const machine = useMemo(() => hunt.machine(), [hunt]);
  const [input, setInput] = useState('');
  const [res, setRes] = useState<{ found: boolean; text: string } | null>(null);
  const [gaveUp, setGaveUp] = useState(false);
  const run = (w: string) => (machine.kind === 'PDA' ? pdaAccepts(machine, w) : accepts(machine, w));
  const solved = progress.labs?.[`bug-${hunt.id}`]?.done;

  const test = () => {
    const w = input;
    const bad = [...w].filter((c) => !machine.alphabet.includes(c));
    if (bad.length) return setRes({ found: false, text: `"${bad[0]}" is not in the alphabet {${machine.alphabet.join(', ')}}.` });
    const says = run(w);
    const truth = hunt.predicate(w);
    if (says !== truth) {
      setRes({ found: true, text: `🐞 Gotcha! The machine ${says ? 'ACCEPTS' : 'REJECTS'} ${showString(w)}, but that string is ${truth ? '' : 'NOT '}in the language.` });
      update((p) => ({ ...p, labs: { ...(p.labs ?? {}), [`bug-${hunt.id}`]: { done: true, autoSolved: false } } }));
    } else setRes({ found: false, text: `The machine is right on ${showString(w)}: it ${says ? 'accepts' : 'rejects'}, and the string is ${truth ? '' : 'not '}in the language. Keep hunting.` });
  };

  const giveUp = () => {
    setGaveUp(true);
    const g = machine.kind === 'PDA' ? gradePDA(machine, hunt.predicate, 8) : gradeFA(machine, hunt.predicate, 10);
    if (g.status === 'wrong') {
      setInput(g.counterexample);
      setRes({ found: true, text: `The shortest string that exposes the bug is ${showString(g.counterexample)}.` });
    }
    update((p) => ({ ...p, labs: { ...(p.labs ?? {}), [`bug-${hunt.id}`]: { done: !!p.labs?.[`bug-${hunt.id}`]?.done, autoSolved: true } } }));
  };

  return (
    <div className="page wide">
      <h1>🐞 Bug Hunt</h1>
      <p className="lead">Each machine below claims a language but has exactly one bug. Your job: find a string where it is wrong. This is how you check your OWN machines in the exam, too.</p>
      <div className="row wrap puzzle-tabs">
        {BUG_HUNTS.map((h) => (
          <button key={h.id} className={`chip ${sel === h.id ? 'on' : ''}`} onClick={() => { setSel(h.id); setInput(''); setRes(null); setGaveUp(false); }}>
            {progress.labs?.[`bug-${h.id}`]?.done ? '✅ ' : ''}{h.title}
          </button>
        ))}
      </div>
      <div className="graph-puzzle">
        <div className="graph-main">
          <MachineDemo key={hunt.id} machine={machine} height={360} />
        </div>
        <div className="graph-side">
          <div className="card">
            <div className="card-title">📣 The claim</div>
            <p>{hunt.claim}</p>
            <p className="small muted">Read the meaning of each state. Does every arrow keep its promise?</p>
            <div className="row">
              <input className="mono" value={input} placeholder="a suspicious string" onChange={(e) => setInput(e.target.value.replace(/\s/g, ''))} onKeyDown={(e) => e.key === 'Enter' && test()} />
              <button className="primary" onClick={test}>Test it</button>
            </div>
            {res && <div className={`msg ${res.found ? 'ok' : 'info'} small`}>{res.text}</div>}
            {(res?.found || gaveUp) ? (
              <div className="small">
                <div><strong>The bug:</strong> {hunt.bug}</div>
                <div><strong>The fix:</strong> <span className="mono">{hunt.fix}</span></div>
              </div>
            ) : (
              <button className="link small" onClick={giveUp}>I give up, show me</button>
            )}
            {solved && <div className="msg ok small">Found ✅</div>}
          </div>
          <div className="card tip">
            <div className="card-title">🔎 Hunting tips</div>
            <ul className="small">
              <li>Try the short strings first: ε, 0, 1, 00, 01, ...</li>
              <li>Follow one arrow at a time and ask: is the meaning of the target state still true?</li>
              <li>Look at accepting states and traps: can you leave them when you should not?</li>
            </ul>
          </div>
        </div>
      </div>
      <button className="link small" onClick={() => nav({ name: 'challenges' })}>Back to the challenges →</button>
    </div>
  );
}
