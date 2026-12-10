// Thompson Lab: build the NFA of a regex from building blocks. Make symbol blocks, drag blocks into
// the A and B slots, connect them with ·, ∪, * or +. Every block shows its NFA.
import { useMemo, useState } from 'react';
import type { Nav } from '../App';
import { useProgress } from '../store';
import { MachineDemo } from '../components/bits';
import { Regex, regexAlphabet, regexEquivalent, show, thompson, tryParse } from '../lib/regex';
import { combine, describeOp, isPieceOf, nextPiece, postOrder } from '../lib/thompsonLab';

const EXERCISES = ['0* ∪ (01)+', '(((11)*(00)) ∪ 101)*', '(0 ∪ 1)*00(0 ∪ 1)*', '(0 ∪ ε)1*'];

interface Block {
  id: number;
  r: Regex;
}

let nextId = 1;
const mk = (r: Regex): Block => ({ id: nextId++, r });

export default function ThompsonLab({ nav }: { nav: Nav }) {
  const { progress, update } = useProgress();
  const [ex, setEx] = useState(0);
  const [custom, setCustom] = useState('');
  const [targetText, setTargetText] = useState(EXERCISES[0]);
  const parsed = useMemo(() => tryParse(targetText), [targetText]);
  const target = parsed.ok ? parsed.regex : null;
  const alphabet = useMemo(() => {
    const a = target ? [...regexAlphabet(target)].sort() : [];
    return a.length ? a : ['0', '1'];
  }, [target]);

  const [blocks, setBlocks] = useState<Block[]>([]);
  const [history, setHistory] = useState<Block[][]>([]);
  const [slotA, setSlotA] = useState<number | null>(null);
  const [slotB, setSlotB] = useState<number | null>(null);
  const [focus, setFocus] = useState<number | null>(null);
  const [msg, setMsg] = useState<{ kind: 'ok' | 'warn' | 'info'; text: string } | null>(null);
  const [hint, setHint] = useState<string | null>(null);

  const byId = (id: number | null) => blocks.find((b) => b.id === id) ?? null;
  const focused = byId(focus) ?? blocks[blocks.length - 1] ?? null;
  const focusMachine = useMemo(() => (focused ? thompson(focused.r, alphabet) : null), [focused, alphabet]);
  const labKey = `thompson-${targetText}`;
  const done = progress.labs?.[labKey]?.done;

  const reset = (text: string) => {
    setTargetText(text);
    setBlocks([]);
    setHistory([]);
    setSlotA(null);
    setSlotB(null);
    setFocus(null);
    setMsg(null);
    setHint(null);
  };

  const commit = (next: Block[], made?: Block, auto = false) => {
    setHistory((h) => [...h, blocks]);
    setBlocks(next);
    setSlotA(null);
    setSlotB(null);
    setHint(null);
    if (!made) return;
    setFocus(made.id);
    if (!target) return;
    const piece = isPieceOf(made.r, target);
    if (next.length === 1 && regexEquivalent(made.r, target, alphabet).equal) {
      setMsg({ kind: 'ok', text: `🎉 Done! Your block ${show(made.r)} is exactly the NFA Thompson's construction gives for the target.` });
      update((p) => ({ ...p, labs: { ...(p.labs ?? {}), [labKey]: { done: true, autoSolved: auto || !!p.labs?.[labKey]?.autoSolved } } }));
    } else if (piece) setMsg({ kind: 'ok', text: `✅ ${show(made.r)} is a piece of the target. ${describeOp(made.r).how}` });
    else setMsg({ kind: 'warn', text: `⚠️ ${show(made.r)} is not a piece of ${show(target)}. That is allowed, but it will not appear in the final machine. Undo, or split it again.` });
  };

  const addLeaf = (c: string | null) => {
    const b = mk(c === null ? { t: 'eps' } : { t: 'sym', c });
    commit([...blocks, b], b);
  };

  const connect = (op: 'concat' | 'union' | 'star' | 'plus') => {
    const A = byId(slotA);
    const B = byId(slotB);
    if (!A) return setMsg({ kind: 'info', text: 'Put a block into slot A first (drag it, or click it).' });
    if ((op === 'concat' || op === 'union') && !B) return setMsg({ kind: 'info', text: `${op === 'concat' ? '·' : '∪'} needs two blocks: fill slot B too.` });
    const r = op === 'star' || op === 'plus' ? combine(op, A.r) : combine(op, A.r, B!.r);
    const made = mk(r);
    const used = op === 'star' || op === 'plus' ? [A.id] : [A.id, B!.id];
    const next = blocks.filter((b) => !used.includes(b.id));
    const at = blocks.findIndex((b) => b.id === A.id);
    next.splice(Math.min(at, next.length), 0, made);
    commit(next, made);
  };

  const split = (b: Block) => {
    const kids = 'a' in b.r ? ('b' in b.r ? [b.r.a, b.r.b] : [b.r.a]) : [];
    if (!kids.length) return commit(blocks.filter((x) => x.id !== b.id));
    const at = blocks.findIndex((x) => x.id === b.id);
    const next = [...blocks];
    next.splice(at, 1, ...kids.map(mk));
    commit(next);
    setMsg({ kind: 'info', text: `Split ${show(b.r)} back into its parts.` });
  };

  const undo = () => {
    if (!history.length) return;
    setBlocks(history[history.length - 1]);
    setHistory(history.slice(0, -1));
    setSlotA(null);
    setSlotB(null);
    setMsg(null);
  };

  const clickBlock = (b: Block) => {
    setFocus(b.id);
    if (slotA === null) setSlotA(b.id);
    else if (slotA !== b.id && slotB === null) setSlotB(b.id);
  };

  const drop = (slot: 'A' | 'B') => (e: React.DragEvent) => {
    e.preventDefault();
    const id = Number(e.dataTransfer.getData('text/block'));
    if (!byId(id)) return;
    if (slot === 'A') setSlotA(id === slotB ? slotA : id);
    else setSlotB(id === slotA ? slotB : id);
  };

  const showHint = () => {
    if (!target) return;
    const p = nextPiece(target, blocks.map((b) => b.r));
    if (!p) return setHint('You have every piece. Combine them until one block is left.');
    const d = describeOp(p);
    setHint(p.t === 'sym' || p.t === 'eps' ? `Next piece: ${show(p)}. Make a new ${show(p)} block.` : `Next piece: ${show(p)}, using ${d.title}. ${d.how}`);
  };

  const autoBuild = () => {
    if (!target) return;
    // rebuild from scratch, piece by piece, keeping the steps for undo
    const steps: Block[][] = [];
    const stack: Block[] = [];
    for (const p of postOrder(target)) {
      if ('b' in p) {
        const b = stack.pop()!, a = stack.pop()!;
        stack.push(mk(combine(p.t as 'concat' | 'union', a.r, b.r)));
      } else if ('a' in p) stack.push(mk(combine(p.t as 'star' | 'plus', stack.pop()!.r)));
      else stack.push(mk(p));
      steps.push([...stack]);
    }
    setHistory([...history, blocks, ...steps.slice(0, -1)]);
    const last = steps[steps.length - 1];
    setBlocks(last);
    setFocus(last[last.length - 1].id);
    setSlotA(null);
    setSlotB(null);
    setMsg({ kind: 'info', text: `Built in ${steps.length} steps. Press Undo to walk backwards through them.` });
    update((p) => ({ ...p, labs: { ...(p.labs ?? {}), [labKey]: { done: !!p.labs?.[labKey]?.done, autoSolved: true } } }));
  };

  const A = byId(slotA);
  const B = byId(slotB);

  return (
    <div className="challenge-page thompson-lab">
      <aside className="panel left">
        <h2>🧱 Thompson Lab</h2>
        <p className="small muted">Every regex is built from tiny pieces. Thompson's construction gives each piece a mini-NFA with ONE start and ONE end, then glues them with ε-arrows. Build it yourself!</p>
        <div className="card">
          <div className="card-title">🎯 Target regex</div>
          <div className="row wrap">
            {EXERCISES.map((e, i) => (
              <button key={e} className={`chip mono ${targetText === e ? 'on' : ''}`} onClick={() => { setEx(i); reset(e); }}>
                {progress.labs?.[`thompson-${e}`]?.done ? '✅ ' : ''}{e}
              </button>
            ))}
          </div>
          <div className="row">
            <input className="mono" value={custom} placeholder="or type your own" onChange={(e) => setCustom(e.target.value)} onKeyDown={(e) => e.key === 'Enter' && tryParse(custom).ok && reset(custom)} />
            <button disabled={!custom.trim() || !tryParse(custom).ok} onClick={() => reset(custom)}>Use</button>
          </div>
          {!parsed.ok && <div className="msg error small">{parsed.error}</div>}
          {target && <div className="big-regex mono">{show(target)}</div>}
          {done && <div className="msg ok small">Solved ✅</div>}
        </div>
        <div className="card">
          <div className="card-title">🪄 Stuck?</div>
          <div className="row wrap">
            <button onClick={showHint} disabled={!target}>💡 Next piece</button>
            <button onClick={autoBuild} disabled={!target}>🎬 Build it for me</button>
          </div>
          {hint && <div className="msg info small">{hint}</div>}
        </div>
        <div className="card tip">
          <div className="card-title">🎓 In the exam</div>
          <p className="small">Draw the pieces in the same order: symbols first, then the innermost operators. Keep every ε-arrow, do not "simplify": the grader wants Thompson's exact shape. Label each new start/end state.</p>
        </div>
        <button className="link small" onClick={() => nav({ name: 'gnfaLab' })}>The other direction (NFA to regex): GNFA Lab →</button>
        <div className="muted tiny">{EXERCISES.length} exercises · exercise {ex + 1}</div>
      </aside>

      <main className="center">
        {focused && focusMachine ? (
          <div className="thompson-view">
            <div className="row"><strong className="mono">{show(focused.r)}</strong><span className="muted small">{describeOp(focused.r).title}: {describeOp(focused.r).how}</span></div>
            <MachineDemo key={`${focused.id}`} machine={focusMachine} height={420} />
          </div>
        ) : (
          <div className="empty-hint">Make your first block on the right: one block per symbol. 👉</div>
        )}
        <div className="block-tray">
          {blocks.map((b) => (
            <div
              key={b.id}
              className={`block ${focused?.id === b.id ? 'focus' : ''} ${b.id === slotA || b.id === slotB ? 'slotted' : ''} ${target && isPieceOf(b.r, target) ? 'piece' : 'stray'}`}
              draggable
              onDragStart={(e) => e.dataTransfer.setData('text/block', String(b.id))}
              onClick={() => clickBlock(b)}
              title="Click to look at it and put it into the next free slot, or drag it into a slot"
            >
              <span className="mono">{show(b.r)}</span>
              <button className="link tiny" onClick={(e) => { e.stopPropagation(); split(b); }}>{'a' in b.r ? 'split' : '✕'}</button>
            </div>
          ))}
          {!blocks.length && <span className="muted small">Your blocks appear here.</span>}
        </div>
      </main>

      <aside className="panel right">
        <div className="card">
          <div className="card-title">➕ New block</div>
          <div className="row wrap">
            {alphabet.map((c) => <button key={c} className="chip mono" onClick={() => addLeaf(c)}>{c}</button>)}
            <button className="chip mono" onClick={() => addLeaf(null)}>ε</button>
          </div>
        </div>
        <div className="card">
          <div className="card-title">🔌 Connect</div>
          <div className="slots">
            <div className={`slot ${A ? 'full' : ''}`} onDragOver={(e) => e.preventDefault()} onDrop={drop('A')} onClick={() => setSlotA(null)}>
              <span className="muted tiny">A</span> <span className="mono">{A ? show(A.r) : 'drop a block'}</span>
            </div>
            <div className={`slot ${B ? 'full' : ''}`} onDragOver={(e) => e.preventDefault()} onDrop={drop('B')} onClick={() => setSlotB(null)}>
              <span className="muted tiny">B</span> <span className="mono">{B ? show(B.r) : 'drop a block'}</span>
            </div>
          </div>
          <div className="ops">
            <button onClick={() => connect('concat')} title="A then B">A · B</button>
            <button onClick={() => connect('union')} title="A or B">A ∪ B</button>
            <button onClick={() => connect('star')} title="A, zero or more times">A*</button>
            <button onClick={() => connect('plus')} title="A, one or more times">A+</button>
          </div>
          <div className="row">
            <button onClick={undo} disabled={!history.length}>↶ Undo</button>
            <button onClick={() => { setSlotA(null); setSlotB(null); }}>Clear slots</button>
          </div>
          {msg && <div className={`msg ${msg.kind} small`}>{msg.text}</div>}
        </div>
        <div className="card">
          <div className="card-title">📖 The four glue rules</div>
          {(['concat', 'union', 'star', 'plus'] as const).map((t) => {
            const d = describeOp(t === 'star' || t === 'plus' ? { t, a: { t: 'eps' } } : { t, a: { t: 'eps' }, b: { t: 'eps' } });
            return <div key={t} className="small rule"><strong>{d.title}</strong>: {d.how}</div>;
          })}
        </div>
      </aside>
    </div>
  );
}
