// Fill in the blanks: a text with drop-down gaps, checked all at once.
import { Fragment, useMemo, useState } from 'react';
import { parseTemplate } from '../content/proofTemplates';

export default function Cloze({ text, onAllRight }: { text: string; onAllRight?: () => void }) {
  const parts = useMemo(() => parseTemplate(text), [text]);
  const blanks = parts.filter((p) => typeof p !== 'string').length;
  const [picked, setPicked] = useState<Record<number, string>>({});
  const [checked, setChecked] = useState(false);
  let b = -1;
  const right = parts.reduce((n, p, i) => (typeof p !== 'string' && picked[i] === p.answer ? n + 1 : n), 0);

  return (
    <div className="cloze">
      <div className="cloze-text">
        {parts.map((p, i) => {
          if (typeof p === 'string')
            return (
              <Fragment key={i}>
                {p.split('\n').map((line, k) => (
                  <Fragment key={k}>
                    {k > 0 && <br />}
                    {line}
                  </Fragment>
                ))}
              </Fragment>
            );
          b++;
          const state = !checked || picked[i] === undefined ? '' : picked[i] === p.answer ? 'right' : 'wrong';
          return (
            <select
              key={i}
              className={`cloze-gap ${state}`}
              value={picked[i] ?? ''}
              onChange={(e) => {
                setPicked({ ...picked, [i]: e.target.value });
                setChecked(false);
              }}
              aria-label={`blank ${b + 1}`}
            >
              <option value="" disabled>
                ...
              </option>
              {p.options.map((o) => <option key={o} value={o}>{o}</option>)}
            </select>
          );
        })}
      </div>
      <div className="row">
        <button
          className="primary"
          onClick={() => {
            setChecked(true);
            if (right === blanks) onAllRight?.();
          }}
        >
          Check
        </button>
        <button onClick={() => { setPicked(Object.fromEntries(parts.map((p, i) => [i, typeof p === 'string' ? '' : p.answer]).filter(([, v]) => v))); setChecked(true); }}>Show answers</button>
        {checked && <span className={`small ${right === blanks ? 'ok-line' : 'bad-line'}`}>{right} of {blanks} right{right === blanks ? ' 🎉' : ''}</span>}
      </div>
    </div>
  );
}
