// Pumping Game: prove a language is not regular by beating the adversary.
import { useMemo, useState } from 'react';
import { adversarySplit, expandShorthand, judgeS, pump, PUMP_LANGUAGES, pumpLanguage, PumpLanguage, Split } from '../lib/pumping';
import { Rich } from '../components/bits';
import { useProgress } from '../store';
import { Nav } from '../App';

function SplitView({ split, i }: { split: Split; i?: number }) {
  const y = i === undefined ? split.y : split.y.repeat(i);
  return (
    <span className="mono split">
      {split.x && <span className="sx">{split.x}</span>}
      {y ? <span className="sy">{y}</span> : <span className="muted">(y removed)</span>}
      {split.z && <span className="sz">{split.z}</span>}
    </span>
  );
}

type Round =
  | { stage: 'chooseS' }
  | { stage: 'lostS'; s: string; split: Split }
  | { stage: 'chooseI'; s: string; split: Split }
  | { stage: 'result'; s: string; split: Split; i: number; won: boolean };

function Game({ L, nav }: { L: PumpLanguage; nav: Nav }) {
  const { progress, update } = useProgress();
  const done = progress.labs?.[`pump-${L.id}`]?.done;
  const [p, setP] = useState(() => 2 + Math.floor(Math.random() * (L.id === 'primes' ? 3 : 4)));
  const [round, setRound] = useState<Round>({ stage: 'chooseS' });
  const [text, setText] = useState('');
  const [msg, setMsg] = useState<string | null>(null);
  const [iText, setIText] = useState('');
  const [hints, setHints] = useState(0);
  const [verdict, setVerdict] = useState<string | null>(null);
  const s = expandShorthand(text);
  const maxI = L.maxI ?? 6;
  const fullJudge = useMemo(() => (round.stage === 'result' ? judgeS(round.s, p, L.member, maxI) : null), [round, p, L, maxI]);

  const markDone = () => update((pr) => ({ ...pr, labs: { ...(pr.labs ?? {}), [`pump-${L.id}`]: { done: true, autoSolved: hints >= 3 } } }));

  const submitS = () => {
    if ([...s].some((c) => !L.alphabet.includes(c))) return setMsg(`Only symbols from {${L.alphabet.join(',')}} please.`);
    const j = judgeS(s, p, L.member, maxI);
    if (!j.ok) return setMsg(j.reason === 'too-short' ? `s must have length at least p = ${p} (yours has ${s.length}).` : `s must be IN the language. "${s || 'ε'}" is not in ${L.set}.`);
    setMsg(null);
    if (!j.wins) setRound({ stage: 'lostS', s, split: j.survivor });
    else setRound({ stage: 'chooseI', s, split: adversarySplit(s, p, L.member, maxI) });
  };
  const playI = (i: number) => {
    if (round.stage !== 'chooseI') return;
    const won = !L.member(pump(round.split, i));
    setRound({ ...round, stage: 'result', i, won });
    if (won) markDone();
  };
  const again = () => {
    setRound({ stage: 'chooseS' });
    setP(2 + Math.floor(Math.random() * (L.id === 'primes' ? 3 : 4)));
    setIText('');
  };
  const sayRegular = (claim: boolean) => {
    if (claim === L.regular) {
      setVerdict(claim ? '✅ Right: it is regular, so no s can ever win. To show regularity, give a DFA, NFA or regex instead.' : '');
      if (claim) markDone();
    } else setVerdict(claim ? '❌ Not quite: this language is NOT regular. Keep playing, a clever s wins.' : '');
  };

  return (
    <div className="page pump-page">
      <button className="link small" onClick={() => nav({ name: 'pumping' })}>← All languages</button>
      <h1>🎈 {L.title} {done && <span className="pill ok">done</span>}</h1>
      <div className="card">
        <div className="mono big">L = {L.set}</div>
        <p className="small"><Rich text={L.think} /></p>
        <div className="row">
          <button onClick={() => sayRegular(true)}>I think L is regular</button>
          <span className="muted small">or play below to prove it is not.</span>
        </div>
        {verdict && <div className={`msg ${verdict.startsWith('✅') ? 'ok' : 'warn'}`}>{verdict}</div>}
      </div>

      <div className="card game">
        <div className="adversary">😈 Adversary: "My pumping length is <strong>p = {p}</strong>. Give me a string s in L with |s| ≥ {p}."</div>
        {round.stage === 'chooseS' && (
          <>
            <div className="row">
              <input className="mono" value={text} onChange={(e) => { setText(e.target.value); setMsg(null); }} onKeyDown={(e) => e.key === 'Enter' && submitS()} placeholder="type s, e.g. 0011 or with shorthand" spellCheck={false} />
              <button className="primary" onClick={submitS} disabled={!text.trim()}>This is my s</button>
            </div>
            {text && <div className="small muted">s = <span className="mono">{s || 'ε'}</span> (length {s.length}). Shorthand: 0^4 means 0000, (01)^3 means 010101.</div>}
            {msg && <div className="msg warn">{msg}</div>}
          </>
        )}
        {round.stage !== 'chooseS' && (
          <div className="small">🙂 You: s = <span className="mono">{round.s}</span></div>
        )}
        {round.stage === 'lostS' && (
          <>
            <div className="adversary">😈 Adversary: "I split it as <SplitView split={round.split} /> (x, <span className="sy-text">y</span>, z). Pump it all you like:"</div>
            <div className="pump-list">
              {[0, 1, 2, 3].map((i) => (
                <div key={i} className="small">i = {i}: <SplitView split={round.split} i={i} /> <span className="pill ok">still in L</span></div>
              ))}
            </div>
            <div className="msg error">This s does not win: the adversary found a split that stays in L for every i. Pick an s where EVERY split breaks.</div>
            <button onClick={() => setRound({ stage: 'chooseS' })}>Try another s</button>
          </>
        )}
        {(round.stage === 'chooseI' || round.stage === 'result') && (
          <div className="adversary">
            😈 Adversary: "I split it as <SplitView split={round.split} />: x = <span className="mono">{round.split.x || 'ε'}</span>, y = <span className="mono sy-text">{round.split.y}</span>, z = <span className="mono">{round.split.z || 'ε'}</span>. (|xy| ≤ {p}, |y| ≥ 1.) Now pick i."
          </div>
        )}
        {round.stage === 'chooseI' && (
          <div className="row">
            {[0, 2, 3, 4].map((i) => <button key={i} onClick={() => playI(i)}>i = {i}</button>)}
            <input className="mono small-input" value={iText} onChange={(e) => setIText(e.target.value.replace(/\D/g, ''))} placeholder="other i" />
            <button disabled={!iText} onClick={() => playI(Number(iText))}>Pump</button>
          </div>
        )}
        {round.stage === 'result' && (
          <>
            <div className="small">x y<sup>{round.i}</sup> z = <SplitView split={round.split} i={round.i} /> {round.won ? <span className="pill bad">NOT in L</span> : <span className="pill ok">still in L</span>}</div>
            {round.won ? (
              <div className="msg ok">🎉 You win this round: x y<sup>{round.i}</sup> z is not in L, which the lemma said could not happen if L were regular.</div>
            ) : (
              <div className="msg warn">That i keeps the string in L. Try a different i for this split.</div>
            )}
            {!round.won && <button onClick={() => setRound({ ...round, stage: 'chooseI' })}>Pick another i</button>}
            {round.won && fullJudge?.ok && (
              <div className="card all-splits">
                <div className="card-title">But in the exam you must beat EVERY split, not just this one:</div>
                {fullJudge.table.map((t, k) => (
                  <div key={k} className="small">
                    <SplitView split={t.split} /> → {t.i === null ? <span className="pill ok">survives</span> : <>i = {t.i} gives <span className="mono">{pump(t.split, t.i!) || 'ε'}</span> ∉ L</>}
                  </div>
                ))}
                {fullJudge.wins ? (
                  <div className="msg ok small">Your s beats all {fullJudge.table.length} splits. In the proof you argue this for a general p: "since |xy| ≤ p, y consists only of ..."</div>
                ) : (
                  <div className="msg warn small">Some split survives, so this s would not give a valid proof.</div>
                )}
              </div>
            )}
            <button onClick={again}>Play again with a new p</button>
          </>
        )}
      </div>

      <div className="card">
        <div className="card-title">🪜 Hints</div>
        {L.hints.slice(0, hints).map((h, i) => <div key={i} className="hint"><span className="hint-n">{i + 1}</span><Rich text={h} /></div>)}
        {hints < 3 ? <button onClick={() => setHints(hints + 1)}>Show hint {hints + 1} of 3</button> : <div className="muted small">That was the last hint.</div>}
      </div>

      {!L.regular && L.proof && !(done || hints >= 3) && <div className="muted small">🎓 Win a round (or open all hints) to unlock the exam proof template.</div>}
      {!L.regular && L.proof && (done || hints >= 3) && (
        <div className="card tip">
          <div className="card-title">🎓 The proof as you write it in the exam</div>
          <div className="small proof">
            <p>Assume L is regular. Let p be its pumping length.</p>
            <p>Choose s = <span className="mono">{L.proof.s}</span>. Then s ∈ L and |s| ≥ p.</p>
            <p>Let s = xyz be any split with |xy| ≤ p and |y| ≥ 1. {L.proof.y}</p>
            <p>{L.proof.pump}</p>
            <p>This contradicts the pumping lemma, so L is not regular. ∎</p>
          </div>
        </div>
      )}
    </div>
  );
}

export default function PumpingGame({ nav, id }: { nav: Nav; id?: string }) {
  const { progress } = useProgress();
  if (id) return <Game key={id} L={pumpLanguage(id)} nav={nav} />;
  return (
    <div className="page">
      <h1>🎈 Pumping Game</h1>
      <p className="muted">You against the adversary. The adversary picks p, you pick s, the adversary splits s = xyz, you pick i. If x yⁱ z leaves the language, you win. Two of these languages are secretly regular: spot them!</p>
      <div className="tiles">
        {PUMP_LANGUAGES.map((L) => {
          const done = progress.labs?.[`pump-${L.id}`]?.done;
          return (
            <button key={L.id} className={`tile ${done ? 'done' : ''}`} onClick={() => nav({ name: 'pumping', id: L.id })}>
              <div className="tile-title">{L.title}</div>
              <div className="mono small">{L.set}</div>
              {done && <span className="pill ok">done</span>}
            </button>
          );
        })}
      </div>
    </div>
  );
}
