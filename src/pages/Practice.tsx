// Practice: Leitner flashcards, fill in the definition, decode the formula, write the tuple, quantifier order.
import { useMemo, useState } from 'react';
import type { Nav } from '../App';
import { useProgress } from '../store';
import { MachineDemo } from '../components/bits';
import Cloze from '../components/Cloze';
import { CHALLENGES } from '../content/challenges';
import { EPS } from '../lib/types';
import {
  BOX_DAYS, CARDS, Card, DECODES, DEF_CLOZES, QUANT_PUZZLES, TupleAnswer, dueCards, normName, parseSet, review, sameSet, tupleOf,
} from '../content/drills';

type Tab = 'cards' | 'cloze' | 'decode' | 'tuple' | 'quant';
const TABS: { id: Tab; label: string }[] = [
  { id: 'cards', label: '🃏 Flashcards' },
  { id: 'cloze', label: '✍️ Fill in the definition' },
  { id: 'decode', label: '🔍 Decode the formula' },
  { id: 'tuple', label: '🔢 Write the tuple' },
  { id: 'quant', label: '🎲 Quantifier order' },
];

export default function Practice({ nav }: { nav: Nav }) {
  const [tab, setTab] = useState<Tab>('cards');
  return (
    <div className="page">
      <h1>🏃 Practice drills</h1>
      <p className="lead">Short, repeatable drills for the stuff that has to be automatic in the exam. Five minutes a day beats five hours the night before.</p>
      <div className="row wrap part-tabs-row">
        {TABS.map((t) => <button key={t.id} className={`part-tab ${tab === t.id ? 'on' : ''}`} onClick={() => setTab(t.id)}>{t.label}</button>)}
      </div>
      {tab === 'cards' && <Flashcards />}
      {tab === 'cloze' && <DefCloze />}
      {tab === 'decode' && <DecodeDrill />}
      {tab === 'tuple' && <TupleDrill />}
      {tab === 'quant' && <QuantDrill />}
      <button className="link small" onClick={() => nav({ name: 'definitions' })}>All definitions →</button>
    </div>
  );
}

// ------------------------------------------------------------------- flashcards
function Flashcards() {
  const { progress, update } = useProgress();
  const states = progress.cards ?? {};
  const [now] = useState(() => Date.now());
  const [extra, setExtra] = useState(false);
  const queue = useMemo(() => {
    const q = dueCards(CARDS, states, now);
    return q.length || !extra ? q : [...CARDS].sort(() => Math.random() - 0.5).slice(0, 10);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [now, extra]);
  const [i, setI] = useState(0);
  const [flipped, setFlipped] = useState(false);
  const [tfPick, setTfPick] = useState<boolean | null>(null);
  const [done, setDone] = useState({ right: 0, total: 0 });
  const card: Card | undefined = queue[i];
  const boxes = BOX_DAYS.slice(1).map((_, b) => CARDS.filter((c) => states[c.id]?.box === b + 1).length);
  const unseen = CARDS.filter((c) => !states[c.id]).length;

  const grade = (right: boolean) => {
    const c = card!;
    update((p) => ({ ...p, cards: { ...(p.cards ?? {}), [c.id]: review(p.cards?.[c.id], right, Date.now()) } }));
    setDone((d) => ({ right: d.right + (right ? 1 : 0), total: d.total + 1 }));
    setI(i + 1);
    setFlipped(false);
    setTfPick(null);
  };

  return (
    <div>
      <div className="leitner small">
        <span className="muted">Boxes:</span>
        <span className="pill">new {unseen}</span>
        {boxes.map((n, b) => <span key={b} className="pill" title={`comes back after ${BOX_DAYS[b + 1]} day${BOX_DAYS[b + 1] > 1 ? 's' : ''}`}>box {b + 1}: {n}</span>)}
      </div>
      {!card ? (
        <div className="card">
          {done.total ? <div className="msg ok">Session done: {done.right} of {done.total} right. 🎉 Cards you knew come back later, the others soon.</div> : <div>Nothing due right now. Come back tomorrow! 🌙</div>}
          <button onClick={() => { setExtra(true); setI(0); }}>Practise 10 random cards anyway</button>
        </div>
      ) : (
        <div className="card flashcard">
          <div className="muted small">Card {i + 1} of {queue.length}{states[card.id] ? ` · box ${states[card.id].box}` : ' · new'}</div>
          {card.kind === 'tf' ? (
            <>
              <div className="card-front">True or false? <br /><strong>{card.front}</strong></div>
              {tfPick === null ? (
                <div className="row"><button onClick={() => setTfPick(true)}>✅ True</button><button onClick={() => setTfPick(false)}>❌ False</button></div>
              ) : (
                <>
                  <div className={`msg ${tfPick === card.answer ? 'ok' : 'warn'}`}>{tfPick === card.answer ? 'Right!' : `No, it is ${card.answer ? 'TRUE' : 'FALSE'}.`} {card.back}</div>
                  <button className="primary" onClick={() => grade(tfPick === card.answer)}>Next →</button>
                </>
              )}
            </>
          ) : (
            <>
              <div className="card-front big">{card.front}</div>
              {!flipped ? (
                <button className="primary" onClick={() => setFlipped(true)}>Show the back</button>
              ) : (
                <>
                  <div className="card-back">{card.back}{card.sub && <div className="small muted">{card.sub}</div>}</div>
                  <div className="row"><button onClick={() => grade(false)}>😵 Did not know</button><button className="primary" onClick={() => grade(true)}>😎 Knew it</button></div>
                </>
              )}
            </>
          )}
        </div>
      )}
    </div>
  );
}

// ------------------------------------------------------------------- definition cloze
function DefCloze() {
  const [k, setK] = useState(0);
  const c = DEF_CLOZES[k];
  return (
    <div className="card">
      <div className="row wrap">
        {DEF_CLOZES.map((d, j) => <button key={d.id} className={`chip ${j === k ? 'on' : ''}`} onClick={() => setK(j)}>{d.title}</button>)}
      </div>
      <Cloze key={c.id} text={c.text} />
    </div>
  );
}

// ------------------------------------------------------------------- decode
function DecodeDrill() {
  const [k, setK] = useState(0);
  const [pick, setPick] = useState<number | null>(null);
  const d = DECODES[k];
  return (
    <div className="card">
      <div className="muted small">Formula {k + 1} of {DECODES.length}: what does it say in plain words?</div>
      <div className="formula-big">{d.formula}</div>
      <div className="quiz-options">
        {d.options.map((o, j) => <button key={j} className={`option ${pick === j ? (j === d.answer ? 'right' : 'wrong') : ''}`} onClick={() => setPick(j)}>{o}</button>)}
      </div>
      {pick !== null && <div className={`msg ${pick === d.answer ? 'ok' : 'warn'} small`}>{pick === d.answer ? '✅ ' : 'Not quite. '}{d.why}</div>}
      <div className="row">
        <button disabled={k === 0} onClick={() => { setK(k - 1); setPick(null); }}>← Back</button>
        <button disabled={k === DECODES.length - 1} onClick={() => { setK(k + 1); setPick(null); }}>Next →</button>
      </div>
    </div>
  );
}

// ------------------------------------------------------------------- write the tuple
const TUPLE_POOL = CHALLENGES.filter((c) => (c.kind === 'DFA' || c.kind === 'NFA' || c.kind === 'TM') && c.solution().states.length <= 6);

function TupleDrill() {
  const [k, setK] = useState(() => Math.floor(Math.random() * TUPLE_POOL.length));
  const ch = TUPLE_POOL[k];
  const m = useMemo(() => ch.solution(), [ch]);
  const ans = useMemo(() => tupleOf(m), [m]);
  const [f, setF] = useState<Record<string, string>>({});
  const [checked, setChecked] = useState(false);
  const isTM = m.kind === 'TM';
  const syms = m.kind === 'NFA' ? [...m.alphabet, EPS] : m.alphabet;

  const ok = (key: string, want: string[] | string) => {
    const got = parseSet(f[key] ?? '');
    return Array.isArray(want) ? sameSet(got, want.map(normName)) : got.length === 1 && got[0] === normName(want);
  };
  const fields: { key: string; label: string; want: string[] | string; hint: string }[] = [
    { key: 'Q', label: 'Q', want: ans.Q, hint: 'all states' },
    { key: 'sigma', label: 'Σ', want: ans.sigma, hint: 'input alphabet' },
    ...(isTM ? [{ key: 'gamma', label: 'Γ', want: ans.gamma!, hint: 'tape alphabet, with _' }] : []),
    { key: 'q0', label: 'q₀', want: ans.q0, hint: 'start state' },
    { key: 'F', label: isTM ? 'q_accept' : 'F', want: ans.F, hint: isTM ? 'accepting state(s)' : 'accepting states' },
  ];
  const cellOk = (s: string, a: string) => ok(`d:${s}:${a}`, (ans as TupleAnswer).delta![s][a]);
  const all = fields.every((x) => ok(x.key, x.want)) && (isTM || ans.Q.every((s) => syms.every((a) => cellOk(s, a))));
  const cls = (good: boolean) => (checked ? (good ? 'right' : 'wrong') : '');
  const reveal = () => {
    const v: Record<string, string> = {};
    for (const x of fields) v[x.key] = Array.isArray(x.want) ? x.want.join(', ') : x.want;
    if (!isTM) for (const s of ans.Q) for (const a of syms) v[`d:${s}:${a}`] = ans.delta![s][a].join(', ') || (m.kind === 'NFA' ? '∅' : '');
    setF(v);
    setChecked(true);
  };

  return (
    <div className="card">
      <div className="row">
        <div className="card-title">Write the formal {isTM ? '7-tuple' : '5-tuple'} of this {m.kind} ({ch.title})</div>
        <div className="spacer" />
        <button className="small" onClick={() => { setK((k + 1 + Math.floor(Math.random() * (TUPLE_POOL.length - 1))) % TUPLE_POOL.length); setF({}); setChecked(false); }}>Another machine 🎲</button>
      </div>
      <MachineDemo key={ch.id} machine={m} height={300} />
      <p className="small muted">Write sets as comma lists, like <span className="mono">q0, q1</span>. {m.kind === 'NFA' ? 'An empty δ cell (or ∅) means "no arrow".' : ''}{isTM ? ' The blank is _.' : ''}</p>
      <div className="tuple-grid">
        {fields.map((x) => (
          <label key={x.key} className="tuple-field">
            <span className="mono">{x.label} =</span>
            <input className={`mono ${cls(ok(x.key, x.want))}`} placeholder={x.hint} value={f[x.key] ?? ''} onChange={(e) => { setF({ ...f, [x.key]: e.target.value }); setChecked(false); }} />
          </label>
        ))}
      </div>
      {!isTM && (
        <table className="delta-table">
          <thead><tr><th>δ</th>{syms.map((a) => <th key={a} className="mono">{a}</th>)}</tr></thead>
          <tbody>
            {ans.Q.map((s) => (
              <tr key={s}>
                <th className="mono">{s}</th>
                {syms.map((a) => (
                  <td key={a}><input className={`mono ${cls(cellOk(s, a))}`} value={f[`d:${s}:${a}`] ?? ''} onChange={(e) => { setF({ ...f, [`d:${s}:${a}`]: e.target.value }); setChecked(false); }} /></td>
                ))}
              </tr>
            ))}
          </tbody>
        </table>
      )}
      {isTM && <p className="small muted">For a TM, δ: Q × Γ → Q × Γ × {'{L, R}'} is the list of arrows in the drawing. Here you only write the sets.</p>}
      <div className="row">
        <button className="primary" onClick={() => setChecked(true)}>Check</button>
        <button onClick={reveal}>Show me</button>
        {checked && <span className={`small ${all ? 'ok-line' : 'bad-line'}`}>{all ? 'All correct! 🎉' : 'Red fields need another look.'}</span>}
      </div>
    </div>
  );
}

// ------------------------------------------------------------------- quantifier order
function shuffled<T>(xs: T[]): T[] {
  const a = [...xs];
  for (let i = a.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [a[i], a[j]] = [a[j], a[i]];
  }
  return a.join('|') === xs.join('|') && xs.length > 1 ? [...a.slice(1), a[0]] : a;
}

function QuantDrill() {
  const [k, setK] = useState(0);
  const pz = QUANT_PUZZLES[k];
  const [pool, setPool] = useState(() => shuffled(pz.pieces.map((p) => p.text)));
  const [order, setOrder] = useState<string[]>([]);
  const [who, setWho] = useState<Record<string, 'you' | 'opponent'>>({});
  const [checked, setChecked] = useState(false);
  const load = (j: number) => {
    setK(j);
    setPool(shuffled(QUANT_PUZZLES[j].pieces.map((p) => p.text)));
    setOrder([]);
    setWho({});
    setChecked(false);
  };
  const orderOk = order.length === pz.pieces.length && order.every((t, i) => t === pz.pieces[i].text);
  const withWho = pz.pieces.some((p) => p.who);
  const whoOk = !withWho || pz.pieces.every((p) => who[p.text] === p.who);

  return (
    <div className="card">
      <div className="row wrap">
        {QUANT_PUZZLES.map((q, j) => <button key={q.id} className={`chip ${j === k ? 'on' : ''}`} onClick={() => load(j)}>{q.title}</button>)}
      </div>
      <p>{pz.intro}</p>
      <div className="small muted">Click the pieces in the right order:</div>
      <div className="quant-pool">
        {pool.filter((t) => !order.includes(t)).map((t) => <button key={t} className="quant-piece" onClick={() => { setOrder((cur) => (cur.includes(t) ? cur : [...cur, t])); setChecked(false); }}>{t}</button>)}
      </div>
      <ol className="quant-order">
        {order.map((t, i) => {
          const piece = pz.pieces.find((p) => p.text === t)!;
          const posOk = pz.pieces[i]?.text === t;
          return (
            <li key={t} className={checked ? (posOk ? 'right' : 'wrong') : ''}>
              <span className="mono">{t}</span>
              {withWho && (
                <span className="who">
                  {(['you', 'opponent'] as const).map((w) => (
                    <button key={w} className={`chip small ${who[t] === w ? 'on' : ''} ${checked && who[t] === w ? (piece.who === w ? 'right' : 'wrong') : ''}`} onClick={() => { setWho((cur) => ({ ...cur, [t]: w })); setChecked(false); }}>{w === 'you' ? '🙋 I choose' : '😈 opponent'}</button>
                  ))}
                </span>
              )}
              <button className="link small" onClick={() => { setOrder(order.filter((x) => x !== t)); setChecked(false); }}>✕</button>
            </li>
          );
        })}
      </ol>
      <div className="row">
        <button className="primary" disabled={order.length < pz.pieces.length} onClick={() => setChecked(true)}>Check</button>
        <button onClick={() => load(k)}>Reset</button>
      </div>
      {checked && (
        <div className={`msg ${orderOk && whoOk ? 'ok' : 'warn'} small`}>
          {orderOk && whoOk ? '✅ Perfect. ' : !orderOk ? 'The order is not right yet (red lines). ' : 'Order right! Some "who chooses" answers are off. '}
          {orderOk && whoOk && pz.why}
        </div>
      )}
    </div>
  );
}
