import { useEffect, useRef, useState } from 'react';
import { ArrowRight, ArrowUpRight, CalendarDays, CalendarClock, FileUp, LockKeyhole, ScanLine, X, Play } from 'lucide-react';
import { snapshotPath } from '../domain/registry.js';

export default function Landing({ registry, browse, choose }) {
  const [dragging, setDragging] = useState(false);
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(null);
  const request = useRef(null);
  useEffect(() => () => request.current?.abort(), []);
  const demo = registry.mode === 'demo';
  const samples = registry.notices.filter(n => n.rows.length && n.review.documentState === 'reviewed');

  async function sample(notice) {
    const controller = new AbortController();
    request.current = controller;
    setLoading(notice.id);
    setError('');
    try {
      const url = snapshotPath(registry.releaseId, notice.snapshot.id);
      const response = await fetch(url, { signal: AbortSignal.any([controller.signal, AbortSignal.timeout(15000)]) });
      if (!response.ok) throw new Error();
      const pdf = await response.blob();
      if (!controller.signal.aborted) choose(pdf, notice.rows[0].page);
    } catch {
      if (!controller.signal.aborted) {
        setLoading(null);
        setError('Unable to load this sample. Retry or choose a local file.');
      }
    }
  }

  const example = demo && samples[0];
  return <div className="landing">
    <section className={'hero drop' + (dragging ? ' hovering' : '')}
      aria-labelledby="headline"
      onDragOver={event => { event.preventDefault(); setDragging(true); }}
      onDragLeave={event => { if (!event.currentTarget.contains(event.relatedTarget)) setDragging(false); }}
      onDrop={event => {
        event.preventDefault();
        setDragging(false);
        const files = event.dataTransfer.files;
        if (files.length !== 1) setError('Drop one timetable file at a time.');
        else choose(files[0]);
      }}>
      <div className="intro">
        <div className="institution"><ScanLine size={18} /> Exam timetable checker</div>
        <h1 id="headline">Is your exam<br />timetable still<br /><em>up to date?</em></h1>
        <p>Compare a forwarded screenshot or PDF with reviewed exam schedules. See which dates and times changed.</p>
        <div className="actions">
          <button className="action" onClick={browse} aria-describedby="formats"><FileUp size={20} />Choose file</button>
          {example && <button className="try" disabled={!!loading} onClick={() => sample(example)}><Play size={16} />Try the demo</button>}
        </div>
        <p id="formats">Or drop a PNG, JPEG or PDF here · 8 MiB max · 10 pages</p>
        <p className="local"><LockKeyhole size={15} />Your file stays in this browser</p>
        {demo && <p className="demo-limit">Demo only · No real university records</p>}
        {error && <div role="alert" className="alert">{error}</div>}
      </div>
      <div className="example">
        <div className="paper">
          <svg className="clip" aria-hidden="true" viewBox="0 0 24 49" fill="none">
            <path d="M2 18V12a10 10 0 0 1 20 0v26a7 7 0 0 1-14 0V14a4 4 0 0 1 8 0v20"
              stroke="currentColor" strokeWidth="3" strokeLinecap="round" />
          </svg>
          <div className="sheet-title">
            <h2>{demo ? 'See what changed' : 'Indexed notices'}</h2>
            <span>{demo ? 'Demo' : registry.releaseId}</span>
          </div>
          <p>{registry.publisher} · {registry.session}</p>
          {demo ? samples.map(n => {
            const base = n.revision.kind === 'base';
            const Icon = base ? CalendarDays : CalendarClock;
            const row = n.rows[0];
            return <button key={n.id} className={'sample ' + (base ? 'base' : 'revision')} disabled={!!loading} onClick={() => sample(n)}>
              <Icon size={22} />
              <span>
                <span className="sample-label">{base ? 'Original timetable' : 'Revised timetable'}</span>
                <strong>{row.dateText} · {row.startText}</strong>
                <small>{row.paperCode} · Notice {n.id} · PDF page {row.page}</small>
              </span>
              <ArrowRight size={18} />
            </button>;
          }) : <a className="source" target="_blank" rel="noreferrer" href={registry.indexUrl}>Open publisher index <ArrowUpRight size={15} /></a>}
          {demo && !samples.length && <p role="alert">No sample documents are currently available.</p>}
          {loading ? <div className="sample-progress"><span role="status">Opening notice {loading}…</span>
            <button className="source" onClick={() => { request.current.abort(); setLoading(null); }}><X size={15} />Cancel</button></div>
            : demo && <p className="sample-note">Choose a notice to check a row.</p>}
        </div>
      </div>
      {dragging && <div className="drop-hint">Drop to open your timetable</div>}
    </section>
    <div className="scope-note">
      <span>{demo ? <><strong>Demo data only.</strong> Notices B and M are fictional examples. Check your university’s site before making plans.</>
        : <>Only notices indexed for {registry.publisher} · {registry.session} are covered.</>}</span>
      <a href={registry.indexUrl} target="_blank" rel="noreferrer">View notice index <ArrowUpRight size={16}/></a>
    </div>
  </div>;
}
