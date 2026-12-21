import { useEffect, useRef, useState } from 'react';
import { ArrowUpRight, CalendarDays, CalendarClock, CloudUpload, FileText, LockKeyhole, ScanLine, X } from 'lucide-react';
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

  return <div className="landing">
    <section className="intro">
      <div className="institution"><ScanLine size={19} /> Exam timetable verification</div>
      <h1>Is your timetable<br />still <em>current?</em></h1>
      <p>Forwarded screenshots can miss last-minute changes. Compare your exam date and time with the latest notice indexed for your paper.</p>
    </section>
    <section className="desk">
      <div className={'drop' + (dragging ? ' hovering' : '')}
        onDragOver={event => { event.preventDefault(); setDragging(true); }}
        onDragLeave={event => { if (!event.currentTarget.contains(event.relatedTarget)) setDragging(false); }}
        onDrop={event => {
          event.preventDefault();
          setDragging(false);
          const files = event.dataTransfer.files;
          if (files.length !== 1) setError('Drop one timetable file at a time.');
          else choose(files[0]);
        }}>
        <div className="papers" aria-hidden="true"><FileText /><CloudUpload /></div>
        <h2>{dragging ? 'Drop to open your file' : 'Drop your timetable here'}</h2>
        <p>PNG, JPEG or PDF · Up to 8 MiB · 10 pages</p>
        <button className="action" onClick={browse}><CloudUpload size={18} />Choose file</button>
      </div>
      <div className="samples">
        <h2>{demo ? 'Try a demo' : 'Indexed notices'}</h2>
        <p>{demo ? 'Use a fictional timetable to see how a revision affects one paper.' : registry.publisher + ' · ' + registry.session}</p>
        {demo ? samples.map(n => {
          const base = n.revision.kind === 'base';
          const Icon = base ? CalendarDays : CalendarClock;
          return <button key={n.id} className="sample" disabled={!!loading} onClick={() => sample(n)}>
            <Icon className={base ? 'base' : 'revision'} size={22} />
            <span>{base ? 'Original timetable' : 'Revised timetable'}
              <small>{loading === n.id ? 'Opening sample…' : 'Notice ' + n.id + ' · PDF · Page ' + n.rows[0].page}</small>
            </span>
            <ArrowUpRight size={18} />
          </button>;
        }) : <a className="source" target="_blank" rel="noreferrer" href={registry.indexUrl}>Open publisher index <ArrowUpRight size={15} /></a>}
        {demo && !samples.length && <p role="alert">No sample documents are currently available.</p>}
        {loading && <button className="source mt-3" onClick={() => { request.current.abort(); setLoading(null); }}><X size={15} />Cancel</button>}
        {error && <p role="alert">{error}</p>}
      </div>
    </section>
    <div className="under"><span><LockKeyhole size={15} />Your document stays in this browser</span>
      <span>{demo ? 'Demo registry only' : 'Indexed coverage'} · {registry.publisher} · {registry.session}</span>
    </div>
  </div>;
}
