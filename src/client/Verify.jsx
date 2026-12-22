import { useEffect, useRef, useState } from 'react';
import { LoaderCircle, LockKeyhole, RotateCcw, ZoomIn, ZoomOut } from 'lucide-react';
import { readPage } from './extraction/read.js';
import { DocumentError } from './extraction/files.js';
import Landing from './Landing.jsx';
import Review from './Review.jsx';

function Preview({ canvas, row }) {
  const [zoom, setZoom] = useState(false);
  const holder = useRef(null);
  const pane = useRef(null);
  useEffect(() => {
    canvas.setAttribute('role', 'img');
    canvas.setAttribute('aria-label', 'Selected timetable page. Compare the highlighted row with the review fields.');
    holder.current.replaceChildren(canvas);
    return () => canvas.remove();
  }, [canvas]);
  useEffect(() => {
    if (row) {
      const view = pane.current;
      view.scrollTop = row.y / canvas.height * view.scrollHeight - view.clientHeight / 2;
    }
  }, [row, canvas, zoom]);

  return <>
    <div className="preview" tabIndex={0} role="region" aria-label="Document preview" ref={pane}>
      <div className={zoom ? 'zoomed' : ''}>
        <div ref={holder} />
        {row && <div className="highlight" style={{
          top: (row.y - row.height) / canvas.height * 100 + '%',
          height: 2 * row.height / canvas.height * 100 + '%',
        }} />}
      </div>
    </div>
    <button className="source mt-3" onClick={() => setZoom(!zoom)}>
      {zoom ? <ZoomOut size={16} /> : <ZoomIn size={16} />}{zoom ? 'Fit page' : 'Zoom in'}
    </button>
  </>;
}

function Page({ file, number, forceOcr, restart, reset, onRegistry }) {
  const heading = useRef(null);
  const [progress, setProgress] = useState('Opening document');
  const [preview, setPreview] = useState(null);
  const [count, setCount] = useState(1);
  const [page, setPage] = useState(null);
  const [error, setError] = useState('');
  const [index, setIndex] = useState(0);
  useEffect(() => {
    heading.current?.focus();
    const controller = new AbortController();
    const { signal } = controller;
    function fail(message) {
      setError(message);
      setProgress('');
      setPage({ rows: [], header: {}, method: 'Manual review' });
    }
    const timeout = setTimeout(() => {
      controller.abort();
      fail('Reading stopped after 45 seconds. Try a smaller document or enter the visible fields.');
    }, 45000);
    readPage(file, number, signal, {
      progress: status => { if (!signal.aborted) setProgress(status); },
      preview: setPreview, pageCount: setCount, forceOcr,
    }).then(result => {
      if (signal.aborted) return;
      setPage(result);
      setProgress('');
    }).catch(reason => {
      if (signal.aborted) return;
      fail(reason instanceof DocumentError ? reason.message :
        'Extraction failed. Enter visible fields if a preview is available, retry or choose a clearer file.');
    }).finally(() => clearTimeout(timeout));
    return () => {
      clearTimeout(timeout);
      controller.abort();
    };
  }, [file, number, forceOcr]);

  const row = page?.rows[index];
  return <>
    {progress && <div className="panel work" role="status" ref={heading} tabIndex={-1}><span className="flex items-center gap-3"><LoaderCircle className="motion-safe:animate-spin" size={19} />{progress}…</span>
      <button className="source" onClick={reset}>Cancel</button></div>}
    {error && <div className="alert" role="alert">{error} <button onClick={() => restart(number, forceOcr)}>Retry</button></div>}
    {(preview || count > 1) && <div className="workspace">
      <section className="panel original">
        <div className="flex flex-wrap justify-between items-center gap-3">
          <h2><span className="step">1</span>Original page</h2>
          {count > 1 && <select className="control px-2" aria-label="PDF page" value={number}
            onChange={event => restart(Number(event.target.value), false)}>
            {Array.from({ length: count }, (_, i) =>
              <option key={i} value={i + 1}>Page {i + 1} of {count}</option>)}
          </select>}
        </div>
        {preview && page && <>
          <div className="method">{page.method}
            {page.method === 'PDF text' && <button onClick={() => restart(number, true)}>Try OCR instead</button>}
          </div>
          {page.rows.length > 0 ? <select aria-label="Timetable row" className="control row-picker"
            value={index} onChange={event => setIndex(Number(event.target.value))}>
            {page.rows.map((item, i) => <option key={i} value={i}>Row {i + 1} · {item.text}</option>)}
            <option value={-1}>Enter another visible row manually</option>
          </select> : <p>No rows detected. Check the page or enter a visible row manually.</p>}
          {row && <p className="raw"><strong>Read from the page</strong> {row.text}</p>}
        </>}
        {preview && <Preview canvas={preview} row={row} />}
      </section>
      {preview && page && <Review key={index} page={page} row={row} onRegistry={onRegistry} />}
    </div>}
  </>;
}

export default function Verify({ registry, onRegistry }) {
  const picker = useRef(null);
  const [selection, setSelection] = useState(null);
  function choose(file, number = 1, forceOcr = false) {
    setSelection(prev => ({ file, number, forceOcr, id: (prev?.id ?? 0) + 1 }));
  }
  function reset() {
    setSelection(null);
    requestAnimationFrame(() => document.querySelector('.intro .action')?.focus());
  }
  return <section className="verify">
    {selection && <div className="verify-title">
      <div>
        <div className="institution"><LockKeyhole size={16} />Processed in your browser</div>
        <h1>Check your timetable</h1>
      </div>
      <div className="flex gap-5">
        <button className="source" onClick={reset}><RotateCcw size={15} />Reset</button>
        <button className="action" onClick={() => picker.current.click()}>Change file</button>
      </div>
    </div>}
    <input hidden ref={picker} aria-label="Timetable file" type="file" accept="image/jpeg,image/png,application/pdf"
      onChange={event => {
        const file = event.target.files[0];
        event.target.value = '';
        if (file) choose(file);
      }} />
    {!selection ? <Landing registry={registry} choose={choose} browse={() => picker.current.click()} /> : <Page key={selection.id} {...selection} reset={reset}
      onRegistry={onRegistry} restart={(number, force) => choose(selection.file, number, force)} />}
    {selection && <p className="privacy">Reset or leave this view to clear the document and transcription.</p>}
  </section>;
}
