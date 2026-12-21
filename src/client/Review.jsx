import { useEffect, useRef, useState } from 'react';
import { ArrowRight, ExternalLink, CircleCheck, CircleHelp, History, TriangleAlert, Pencil } from 'lucide-react';
import { proposedFields } from '../domain/extract.js';
import { verifyRow } from '../domain/verify.js';
import { fetchRegistry } from './schedule.js';

const labels = {
  publisher: 'Institution', session: 'Exam session', programme: 'Programme',
  semester: 'Semester', paperCode: 'Subject code', dateText: 'Exam date', startText: 'Start time',
};
const titles = {
  LATEST: 'Matches the latest indexed row', EARLIER: 'Matches a superseded row',
  DIFFERENT: 'Differs from the indexed row', INSUFFICIENT: 'Insufficient evidence',
};

function Result({ result }) {
  const { scope, outcome, reasons, reviewedFields, effectiveRow, citations, revisionChanges, changedFields } = result;
  const panel = useRef(null);
  useEffect(() => {
    panel.current.focus({ preventScroll: true });
    panel.current.scrollIntoView({ block: 'start' });
  }, [result]);
  const Icon = { LATEST: CircleCheck, INSUFFICIENT: CircleHelp, EARLIER: History, DIFFERENT: TriangleAlert }[outcome];
  const reviewNeeded = reasons.some(r => ['MISSING_FIELD', 'UNCONFIRMED', 'ALIGNMENT_UNCERTAIN', 'AMBIGUOUS_VALUE'].includes(r.code));
  return <section ref={panel} tabIndex={-1} className="panel verdict" data-outcome={outcome} aria-labelledby="outcome">
    <div className="decision">
      <Icon size={28} />
      <div>
        <h2 id="outcome">{titles[outcome]}</h2>
        <p>{scope.mode === 'demo' && 'Demo data · '}{scope.publisher} · {scope.session} · {result.releaseId}</p>
      </div>
      <button className="source" onClick={() => document.getElementById('publisher').focus()}>
        <Pencil size={15} />Edit review
      </button>
    </div>
    <div className="decision-body">
      <div>
        {effectiveRow && <>
          <h3>{effectiveRow.paperCode} · {effectiveRow.subject || effectiveRow.programme}</h3>
          <p>{effectiveRow.programme} · Semester {effectiveRow.semester} · Reviewed transcription</p>
        </>}
        {reasons.map(reason => <p key={reason.field ?? reason.code}>{reason.message}</p>)}
        {!effectiveRow ? <strong>{reviewNeeded
          ? 'Check each visible field and the row alignment. If anything is cropped, request the full page.'
          : 'This result cannot establish whether the row is correct. Check the notice index or contact your exam office.'}</strong> :
          <div className="comparison">
            {[reviewedFields, effectiveRow].map((values, i) => <section key={i}>
              <h4>{i ? 'Indexed · ' + effectiveRow.noticeId : 'Your file'}</h4>
              {['dateText', 'startText'].map(field => <div key={field} className={changedFields.includes(field) ? 'different' : ''}>
                <small>{labels[field]}{changedFields.includes(field) && ' · Differs'}</small>
                <strong>{values[field]}</strong>
              </div>)}
            </section>)}
          </div>}
        <p>This checks one reviewed row. It cannot authenticate the file or rule out newer notices.</p>
      </div>
      <div>
        <h3>{citations.length ? 'Revision history' : 'Source coverage'}</h3>
        {citations.map(c => <article key={c.noticeId} className="trace">
          <strong>{c.revision.kind === 'base' ? 'Original' : 'Revision'} · {c.publishedOn || 'Date unknown'}</strong>
          {revisionChanges.filter(change => change.toNoticeId === c.noticeId).map(change =>
            <p key={change.field}>{labels[change.field]} · {change.before} → {change.after}</p>)}
          {c.revision.basis && <p>Page {c.revision.basis.page} · {c.revision.basis.clause}</p>}
          <a className="source" href={c.snapshotUrl} target="_blank" rel="noreferrer">
            Notice {c.noticeId} · Page {c.page}, {c.locator}<ExternalLink size={14} />
          </a>
          {scope.mode === 'official' && <a className="source" href={c.documentUrl} target="_blank" rel="noreferrer">Publisher PDF</a>}
        </article>)}
        <p>Last index check · {result.lastSuccessAt ?? 'No successful check'}</p>
        <a className="source" href={result.indexUrl} target="_blank" rel="noreferrer">Check the notice index <ExternalLink size={14} /></a>
      </div>
    </div>
  </section>;
}

export default function Review({ page, row }) {
  const [fields, setFields] = useState(() => proposedFields(page, row));
  const [aligned, setAligned] = useState(false);
  const [comparison, setComparison] = useState({});
  const request = useRef(null);
  useEffect(() => () => request.current?.abort(), []);

  function clear() {
    request.current?.abort();
    setComparison({});
  }

  function change(name, update) {
    clear();
    if ('value' in update) setAligned(false);
    setFields({ ...fields, [name]: { ...fields[name], ...update } });
  }

  async function compare() {
    clear();
    const controller = new AbortController();
    request.current = controller;
    setComparison({ pending: true });
    const timeout = setTimeout(() => {
      controller.abort();
      setComparison({ failed: true });
    }, 12000);
    controller.signal.addEventListener('abort', () => clearTimeout(timeout));
    try {
      const response = await fetchRegistry(controller.signal);
      if (controller.signal.aborted) return;
      const result = verifyRow({ fields, alignment: aligned ? 'confirmed' : 'uncertain' }, response);
      setComparison({ result });
    } catch {
      if (!controller.signal.aborted) setComparison({ failed: true });
    } finally {
      clearTimeout(timeout);
    }
  }

  return <>
    <div className="panel review">
      <div className="flex items-center justify-between gap-2 flex-wrap">
        <h2>Review the row</h2>
        <span className="badge revised" role="status">{Object.values(fields).filter(f => f.review === 'confirmed').length} of 7 confirmed</span>
      </div>
      <p>Check each field against the preview. Correct mistakes and tick only values you can see. Leave missing fields blank.</p>
      {row?.ambiguous && <p className="alert">Some cells are missing or ambiguous. Check the original line before continuing.</p>}
      {Object.entries(fields).map(([name, field]) => {
        const changed = field.value !== field.proposal;
        const low = field.confidence !== null && field.confidence < 80;
        return <div key={name} className="field">
          <label htmlFor={name}>{labels[name]}</label>
          <input type="text" id={name} autoComplete="off" spellCheck={false} maxLength={140} value={field.value}
            placeholder="Missing" onChange={event => change(name, { value: event.target.value, review: 'pending' })} />
          <input type="checkbox" aria-label={'Confirm ' + labels[name]} disabled={!field.value.trim()}
            checked={field.review === 'confirmed'}
            onChange={event => change(name, { review: event.target.checked ? 'confirmed' : 'pending' })} />
          {(changed || low) && <small className={low ? 'caution' : ''}>
            {changed && (field.proposal ? 'Edited · Original ' + page.method + ' — ' + field.proposal : 'Entered manually')}
            {changed && low && ' · '}{low && 'Low OCR confidence (' + Math.round(field.confidence) + '/100)'}
          </small>}
        </div>;
      })}
      <p>Use YYYY-MM-DD or day, month name and year. Include AM/PM or a visible 24h cue. Never guess an ambiguous date or time.</p>
      <label className="alignment"><input type="checkbox" checked={aligned}
        onChange={event => { clear(); setAligned(event.target.checked); }} />
        The code, date and time share one row and the context above applies to it.
      </label>
      <button className="action" disabled={comparison.pending} onClick={compare}>
        {comparison.pending ? 'Checking the index…' : 'Verify row'}<ArrowRight size={17} />
      </button>
      {comparison.failed && <p role="alert">Could not refresh the registry. Check your connection and retry verification.</p>}
    </div>
    {comparison.result && <Result result={comparison.result} />}
  </>;
}
