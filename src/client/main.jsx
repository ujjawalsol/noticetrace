import { useCallback, useEffect, useState } from 'react';
import { createRoot } from 'react-dom/client';
import {
  ArrowUpRight, BookOpen, CalendarDays, ChevronDown, ChevronRight, CircleHelp,
  Clock3, FileText, FlaskConical, GraduationCap, History, Landmark,
  ListFilter, RefreshCw, Search, Sheet, X,
} from 'lucide-react';
import { maxAge, snapshotPath } from '../domain/registry.js';
import { fetchRegistry, schedule } from './schedule.js';
import Verify from './Verify.jsx';
import './style.css';

function displayDate(value) {
  if (!value) return 'Date unknown';
  return new Date(value).toLocaleDateString('en-GB', {
    day: 'numeric', month: 'short', year: 'numeric', timeZone: 'UTC',
  });
}

function DemoLabel() {
  return <span className="demo"><FlaskConical size={15} />Demo data</span>;
}

function Header({ demo, view, onView, onHelp }) {
  return <header>
    <div className="wrap flex items-center">
      <div className="brand"><img alt="" width="36" height="36" src="/assets/mark.svg" />NoticeTrace</div>
      <nav aria-label="Main">
        {[['Verify a file', FileText], ['Timetable', CalendarDays], ['Notice registry', Sheet]].map(([name, Icon]) => (
          <button key={name} aria-current={name === view ? 'page' : undefined} onClick={() => onView(name)}>
            <Icon />{name}
          </button>
        ))}
      </nav>
      <div className="ml-auto flex items-center gap-5">
        {demo && <DemoLabel />}
        <button className="help" onClick={onHelp} aria-label="How it works"><CircleHelp size={19} />
          <span className="hidden md:inline">How it works</span>
        </button>
      </div>
    </div>
  </header>;
}

function Banner({ registry, onVerify }) {
  const rows = registry.notices.flatMap(notice => notice.rows);
  const programmes = new Set(rows.map(row => row.programme));
  const semesters = new Set(rows.map(row => row.semester));
  return <section className="banner">
    <div className="relative">
      <div className="institution"><Landmark size={18} />{registry.publisher}</div>
      <h1>{registry.series}</h1>
      <div className="context">
        <span><CalendarDays />{registry.session}</span>
        <span><GraduationCap />{programmes.size === 1 ? rows[0].programme : programmes.size + ' programmes'}</span>
        <span><BookOpen />{semesters.size === 1 ? 'Semester ' + rows[0].semester : semesters.size + ' semesters'}</span>
      </div>
      <button className="action mt-5" onClick={onVerify}><FileText size={17} />Verify a file</button>
    </div>
  </section>;
}

function DocumentLink({ href, children }) {
  return <a className="source" href={href} target="_blank" rel="noreferrer">
    <FileText size={16} />{children}<ArrowUpRight size={14} />
  </a>;
}

function ExamList({ registry, onSelect }) {
  const [search, setSearch] = useState('');
  const [status, setStatus] = useState('All statuses');
  const { exams, gaps } = schedule(registry);
  const filtered = exams.filter(({ row, revised }) => {
    const text = [row.subject, row.paperCode, row.programme, row.semester].join(' ');
    return text.toLowerCase().includes(search.trim().toLowerCase()) &&
      (status === 'All statuses' || status === (revised ? 'Revised' : 'Original'));
  });
  const multipleCohorts = new Set(exams.map(({ row }) => JSON.stringify([row.programme, row.semester]))).size > 1;
  return <section>
    <div className="tools">
      <h2>Exam schedule <span className="count" aria-live="polite">{filtered.length}</span></h2>
      <div className="filters">
        <label className="control search">
          <Search />
          <input aria-label="Search subject or code" type="search" value={search}
            placeholder="Search subject or code" onChange={event => setSearch(event.target.value)} />
        </label>
        <label className="control select">
          <ListFilter />
          <select aria-label="Filter by status" value={status} onChange={event => setStatus(event.target.value)}>
            <option>All statuses</option><option>Revised</option><option>Original</option>
          </select>
          <ChevronDown />
        </label>
      </div>
    </div>
    {gaps.map(({ key, row, message }) => <p className="alert" key={key}>{row.programme} · {row.semester} · {row.paperCode} — {message}</p>)}
    <div className="panel">
      {filtered.length ? <table>
        <thead><tr>
          <th>Subject</th><th>Exam date</th><th>Start time</th><th>Status</th><th>Source</th><th aria-label="Details" />
        </tr></thead>
        <tbody>
          {filtered.map(exam => {
            const { key, row, date, revised, citations } = exam;
            return <tr key={key}>
              <td><button className="subject" onClick={() => onSelect(exam)}>
                {row.subject || row.paperCode}
                <small>{row.subject && row.paperCode}{multipleCohorts && ' · ' + row.programme + ' · ' + row.semester}</small>
              </button></td>
              <td><span className="cell"><CalendarDays />{displayDate(date)}</span></td>
              <td><span className="cell"><Clock3 />{row.startText}</span></td>
              <td><span className={revised ? 'badge revised' : 'badge'}>
                {revised ? <><History size={14} /> Revised</> : <><i /> Original</>}
              </span></td>
              <td><DocumentLink href={citations.at(-1).snapshotUrl}>Notice {row.noticeId}</DocumentLink></td>
              <td><ChevronRight className="arrow" size={18} /></td>
            </tr>;
          })}
        </tbody>
      </table> : <div className="empty">
        <p>{exams.length ? 'No exams match these filters.' : 'No schedule can be resolved.'}</p>
        {exams.length > 0 && <button onClick={() => { setSearch(''); setStatus('All statuses'); }}>Clear filters</button>}
      </div>}
    </div>
  </section>;
}

function Notices({ registry }) {
  return <section>
    <div className="tools"><h2>Notice registry <span className="count">{registry.notices.length}</span></h2></div>
    <div className="panel divide-y divide-slate-200">
      {registry.notices.map(notice => {
        const { id, title, publishedOn, retrievedAt, snapshot, revision, review } = notice;
        return <article className="p-6" key={id}>
          <div className="flex flex-wrap items-center justify-between gap-3">
            <h3>Notice {id} · {title}</h3>
            {review.documentState === 'reviewed' ?
              <DocumentLink href={snapshotPath(registry.releaseId, snapshot.id)}>Open PDF</DocumentLink>
              : <span>Document unavailable</span>}
          </div>
          <p className="mt-2">Published {displayDate(publishedOn)} · Retrieved {retrievedAt}</p>
          {revision.basis && <p className="mt-2">{revision.basis.clause} (page {revision.basis.page})</p>}
          <details className="mt-4">
            <summary>Source details</summary>
            <p className="mt-2">Release {registry.releaseId} · {notice.rows.length} indexed rows</p>
            <p>Index link {review.indexLinked ? 'checked' : 'pending'} · Row review {review.rowsChecked ? 'complete' : 'pending'}</p>
            <p className="break-all">SHA-256 · <code>{snapshot.sha256}</code></p>
            {registry.mode === 'official' && <DocumentLink href={notice.documentUrl}>Publisher PDF</DocumentLink>}
          </details>
        </article>;
      })}
    </div>
  </section>;
}

function Dialog({ selected, demo, close }) {
  const help = selected === 'help';
  return <dialog ref={dialog => { if (dialog && !dialog.open) dialog.showModal(); }}
    aria-labelledby="dialog-title" onClose={close} onClick={event => {
      if (event.target === event.currentTarget) event.currentTarget.close();
    }}>
    <div className="p-7">
      <div className="flex items-center justify-between gap-4">
        {demo && <DemoLabel />}
        <button className="ml-auto p-1" aria-label="Close" onClick={event => event.currentTarget.closest('dialog').close()}><X size={20} /></button>
      </div>
      <h2 id="dialog-title" className="mt-5">{help ? 'How it works' : selected.row.subject || selected.row.paperCode}</h2>
      {help ? <div className="mt-4 space-y-4">
        {demo && <p>These fictional exams and notices demonstrate how a change to one paper affects a timetable.</p>}
        <p>Choose Verify a file to read a screenshot or PDF locally. Select one row, correct the proposed fields and confirm them against the preview before comparing.</p>
        <p>Search for a subject or paper code. Select the subject to see its schedule history, or open a notice to check the exact PDF page.</p>
        <p>Original means the row comes from the base timetable. Revised means a linked notice supplies the row. A newer notice may exist after the last index check.</p>
      </div> : <>
        <p className="mt-1">{selected.row.paperCode} · {selected.row.programme} · Semester {selected.row.semester}</p>
        {selected.citations.map(citation => {
          const row = selected.versions.find(version => version.noticeId === citation.noticeId);
          return <div key={citation.noticeId} className="mt-5 border-t border-slate-200 pt-5">
            {row ? <strong>{citation.revision.kind === 'base' ? 'Original' : 'Revised'} · {row.dateText} at {row.startText}</strong>
              : <strong>Intervening notice · No change to this paper</strong>}
            {citation.revision.basis && <p className="mt-2">{citation.revision.basis.clause}</p>}
            <div className="mt-3"><DocumentLink href={citation.snapshotUrl}>Notice {citation.noticeId}, page {citation.page}{row && ', ' + row.locator}</DocumentLink></div>
          </div>;
        })}
      </>}
    </div>
  </dialog>;
}

function App() {
  const [data, setData] = useState(null);
  const [attempt, setAttempt] = useState(0);
  const [selected, setSelected] = useState(null);
  const [view, setView] = useState('Verify a file');
  useEffect(() => {
    document.title = view === 'Verify a file'
      ? 'NoticeTrace · Exam timetable checker for students'
      : view + ' · NoticeTrace';
  }, [view]);
  useEffect(() => {
    const controller = new AbortController();
    fetchRegistry(controller.signal).then(result => {
      if (!controller.signal.aborted) setData(result);
    }).catch(() => {
      if (!controller.signal.aborted) setData({ failed: true });
    });
    return () => controller.abort();
  }, [attempt]);

  const { registry, issue } = data ?? {};
  const demo = registry?.mode === 'demo';
  const refresh = useCallback(() => {
    setSelected(null);
    setData(null);
    setAttempt(value => value + 1);
  }, []);
  useEffect(() => {
    if (view !== 'Timetable' || registry?.mode !== 'official' || issue) return;
    // Ask the server to reevaluate an open timetable when the inclusive
    // freshness window ends. Never use the student's local clock as authority.
    const age = Date.parse(data.evaluatedAt) - Date.parse(registry.check.lastSuccessAt);
    const timer = setTimeout(refresh, maxAge - age + 1);
    return () => clearTimeout(timer);
  }, [data, registry, issue, view, refresh]);
  function navigate(next) {
    if (next === view) return;
    // Never expose an earlier release while rechecking a browsing view.
    if (next !== 'Verify a file') refresh();
    setView(next);
  }
  return <>
    <Header demo={demo} view={view} onView={navigate} onHelp={() => setSelected('help')} />
    <main className="wrap" id="main" tabIndex={-1}>
      {!data && <p role="status" className="empty loading"><RefreshCw className="motion-safe:animate-spin" />Loading notice registry…</p>}
      {data?.failed && <div role="alert" className="panel empty">
        <p>The notice registry could not be loaded. Check your connection and try again.</p><button onClick={refresh}>Try again</button>
      </div>}
      {registry && <>
        {view === 'Verify a file' ? <Verify registry={registry} onRegistry={setData} /> : <>
          <Banner registry={registry} onVerify={() => navigate('Verify a file')} />
          {issue && <div className="alert" role="alert">{issue.message} <button onClick={refresh}>Retry</button></div>}
          {view === 'Notice registry' ? <Notices registry={registry} /> :
            !issue && <ExamList registry={registry} onSelect={setSelected} />}
          <footer>
            <span>Last index check · {registry.check.lastSuccessAt?.replace('T', ' ') ?? 'No successful check'}</span>
            <button onClick={refresh}><RefreshCw size={14} /> Refresh</button>
            <a href={registry.indexUrl} target="_blank" rel="noreferrer">Notice index <ArrowUpRight size={14} /></a>
          </footer>
        </>}
      </>}
    </main>
    {selected && <Dialog selected={selected} demo={demo} close={() => setSelected(null)} />}
  </>;
}

createRoot(document.getElementById('root')).render(<App />);
