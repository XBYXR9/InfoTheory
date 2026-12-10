// Grammar Lab: any grammar -> parse trees, leftmost derivations, ambiguity search, guided CNF conversion.
import { useMemo, useState } from 'react';
import { cnfSteps, findAmbiguity, leftmostDerivation, parseTrees, showGrammar, terminalsOf, toCNF } from '../lib/cfg';
import { GrammarBox, ParseTreeView, useGrammar } from '../components/grammar';
import { Rich } from '../components/bits';
import { useProgress } from '../store';
import { Nav } from '../App';

const EXAMPLES: { title: string; text: string }[] = [
  { title: 'Arithmetic (ambiguous)', text: 'E → E+E | E*E | (E) | a' },
  { title: 'Arithmetic (unambiguous)', text: 'E → E+T | T\nT → T*F | F\nF → (E) | a' },
  { title: '0ⁿ1ⁿ', text: 'S → 0S1 | ε' },
  { title: 'Sipser CNF example', text: 'S → ASA | aB\nA → B | S\nB → b | ε' },
  { title: 'aⁱbʲcᵏ, i = j or j = k', text: 'S → XC | AY\nX → aXb | ε\nC → cC | ε\nA → aA | ε\nY → bYc | ε' },
];

type Tab = 'test' | 'ambiguity' | 'cnf';

export default function GrammarLab({ nav }: { nav: Nav }) {
  const { update } = useProgress();
  const [text, setText] = useState(EXAMPLES[0].text);
  const [tab, setTab] = useState<Tab>('test');
  const [probe, setProbe] = useState('a+a*a');
  const [amb, setAmb] = useState<ReturnType<typeof findAmbiguity> | 'none' | null>(null);
  const [shown, setShown] = useState(1);
  const { g } = useGrammar(text);
  const trees = useMemo(() => (g ? parseTrees(g, probe, 2) : []), [g, probe]);
  const steps = useMemo(() => (g ? cnfSteps(g) : []), [g]);
  const cnfTree = useMemo(() => (g && probe ? parseTrees(toCNF(g), probe, 1)[0] : undefined), [g, probe]);

  const change = (t: string) => {
    setText(t);
    setAmb(null);
    setShown(1);
  };
  const search = () => {
    if (!g) return;
    const r = findAmbiguity(g, terminalsOf(g), 6);
    setAmb(r ?? 'none');
    if (r) update((pr) => ({ ...pr, labs: { ...(pr.labs ?? {}), 'grammar-ambiguity': { done: true, autoSolved: false } } }));
  };

  return (
    <div className="page grammar-lab">
      <h1>🌳 Grammar Lab</h1>
      <p className="muted">Type any context-free grammar. Draw parse trees, hunt for ambiguity, and watch the conversion to Chomsky normal form step by step.</p>
      <div className="row">
        {EXAMPLES.map((e) => <button key={e.title} className="chip" onClick={() => change(e.text)}>{e.title}</button>)}
      </div>
      <div className="card"><GrammarBox value={text} onChange={change} rows={5} /></div>
      <div className="row">
        {(['test', 'ambiguity', 'cnf'] as Tab[]).map((t) => (
          <button key={t} className={`part-tab ${tab === t ? 'on' : ''}`} onClick={() => setTab(t)}>
            {t === 'test' ? '🔍 Parse a string' : t === 'ambiguity' ? '🔀 Ambiguity' : '🧱 Chomsky normal form'}
          </button>
        ))}
      </div>

      {g && tab === 'test' && (
        <div className="card">
          <div className="row">
            <input className="mono" value={probe} onChange={(e) => setProbe(e.target.value.replace(/\s/g, ''))} placeholder="string (empty = ε)" />
            {trees.length ? <span className="pill ok">generated</span> : <span className="pill bad">not generated</span>}
            {trees.length > 1 && <span className="pill warn">2 different parse trees: ambiguous!</span>}
          </div>
          <div className="trees">
            {trees.map((t, i) => (
              <div key={i} className="tree-box">
                <div className="small muted">Parse tree {trees.length > 1 ? i + 1 : ''}</div>
                <ParseTreeView tree={t} />
                <div className="small mono derivation">Leftmost: {leftmostDerivation(t).join(' ⇒ ')}</div>
              </div>
            ))}
          </div>
        </div>
      )}

      {g && tab === 'ambiguity' && (
        <div className="card">
          <p className="small"><Rich text={'A grammar is **ambiguous** if some string has two different parse trees (equivalently: two different leftmost derivations).'} /></p>
          <button className="primary" onClick={search}>Search for the shortest ambiguous string</button>
          {amb === 'none' && <div className="msg ok">No string up to length 6 has two parse trees. (That is evidence, not a proof: ambiguity is undecidable in general!)</div>}
          {amb && amb !== 'none' && (
            <>
              <div className="msg warn">"{amb.w}" has two different parse trees:</div>
              <div className="trees">
                {amb.trees.map((t, i) => (
                  <div key={i} className="tree-box">
                    <ParseTreeView tree={t} />
                    <div className="small mono derivation">{leftmostDerivation(t).join(' ⇒ ')}</div>
                  </div>
                ))}
              </div>
              <div className="card tip small">Exam answer: give the string, then both leftmost derivations (or both trees). That is all it takes to prove ambiguity.</div>
            </>
          )}
        </div>
      )}

      {g && tab === 'cnf' && (
        <div className="card">
          <p className="small"><Rich text={'**Chomsky normal form**: every rule is A → BC (two variables) or A → a (one terminal). Only the start may have S → ε, and then the start never appears on a right side.'} /></p>
          {steps.slice(0, shown).map((s) => (
            <div key={s.id} className="cnf-step">
              <div className="card-title">{s.title}</div>
              <div className="small">{s.explain.replace(/->/g, '→')}</div>
              <ul className="small">{s.changes.slice(0, 12).map((c, i) => <li key={i}>{c.replace(/->/g, '→')}</li>)}{s.changes.length > 12 && <li>...and {s.changes.length - 12} more</li>}</ul>
              <pre className="mono small grammar-out">{showGrammar(s.grammar).replace(/->/g, '→')}</pre>
            </div>
          ))}
          {shown < steps.length ? (
            <button className="primary" onClick={() => setShown(shown + 1)}>Next step →</button>
          ) : (
            <>
              <div className="msg ok">Done: the grammar is in Chomsky normal form.</div>
              {cnfTree && probe.length > 0 && (
                <div className="small">
                  Fun fact: in CNF, a string of length n always takes exactly <strong>2n - 1</strong> steps. For "{probe}" (n = {probe.length}): {leftmostDerivation(cnfTree).length - 1} steps = 2·{probe.length} - 1. ✅
                </div>
              )}
            </>
          )}
        </div>
      )}
      <button className="link small" onClick={() => nav({ name: 'challenges' })}>Grammar challenges are in the Challenges list →</button>
    </div>
  );
}
