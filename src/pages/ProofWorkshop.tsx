// Proof Workshop: closure proofs as templates with blanks.
import { useState } from 'react';
import type { Nav } from '../App';
import { useProgress } from '../store';
import Cloze from '../components/Cloze';
import { CLOSURE_PROOFS } from '../content/proofTemplates';

export default function ProofWorkshop({ nav }: { nav: Nav }) {
  const { progress, update } = useProgress();
  const [sel, setSel] = useState(CLOSURE_PROOFS[0].id);
  const pr = CLOSURE_PROOFS.find((p) => p.id === sel)!;
  return (
    <div className="page">
      <h1>📝 Proof Workshop</h1>
      <p className="lead">Closure proofs always follow the same pattern: take machines (or grammars) for the parts, build one for the combination, say why it works. Fill in the gaps.</p>
      <div className="row wrap puzzle-tabs">
        {CLOSURE_PROOFS.map((p) => (
          <button key={p.id} className={`chip ${sel === p.id ? 'on' : ''}`} onClick={() => setSel(p.id)}>
            {progress.labs?.[`proof-${p.id}`]?.done ? '✅ ' : ''}{p.title}
          </button>
        ))}
      </div>
      <div className="card">
        <div className="card-title">📌 Claim</div>
        <p>{pr.claim}</p>
        <div className="card-title">✍️ Proof</div>
        <Cloze key={pr.id} text={pr.text} onAllRight={() => update((p) => ({ ...p, labs: { ...(p.labs ?? {}), [`proof-${pr.id}`]: { done: true, autoSolved: false } } }))} />
      </div>
      <div className="card tip">
        <div className="card-title">💡 Good to know</div>
        <p className="small">{pr.note}</p>
      </div>
      <div className="row">
        <button className="link small" onClick={() => nav({ name: 'mergeLab' })}>See the product construction in action: Merge Lab →</button>
        <button className="link small" onClick={() => nav({ name: 'pumping' })}>Non-regularity the long way: Pumping Game →</button>
      </div>
    </div>
  );
}
