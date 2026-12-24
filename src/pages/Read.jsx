import React, { useCallback, useEffect, useRef, useState } from 'react';
import { Link, useParams } from 'react-router-dom';
import { API_BASE, api, deviceId } from '../api.js';

const PREF_KEY = 'dip_reader';
const DEFAULTS = { theme: 'light', zoom: 100, bright: 100 };
const loadPrefs = () => { try { return { ...DEFAULTS, ...JSON.parse(localStorage.getItem(PREF_KEY) || '{}') }; } catch { return DEFAULTS; } };
const THEMES = [['light', 'Light', '☀'], ['sepia', 'Sepia', '📜'], ['dark', 'Dark', '🌙']];

// One page of the book. The image is fetched with the private session and painted on a canvas,
// so there is no file or link to download.
function Page({ n, session, onRatio }) {
  const box = useRef(null);
  const cv = useRef(null);
  const [show, setShow] = useState(n <= 2);
  const [state, setState] = useState('idle');
  useEffect(() => {
    if (show || !box.current) return undefined;
    const io = new IntersectionObserver((e) => { if (e[0].isIntersecting) { setShow(true); io.disconnect(); } }, { rootMargin: '1500px 0px' });
    io.observe(box.current);
    return () => io.disconnect();
  }, [show]);
  useEffect(() => {
    if (!show) return undefined;
    let dead = false;
    setState('loading');
    fetch(`${API_BASE}/api/read/page/${n}?s=${encodeURIComponent(session)}`)
      .then((r) => { if (!r.ok) throw new Error(); return r.blob(); })
      .then((b) => createImageBitmap(b))
      .then((bmp) => {
        if (dead || !cv.current) return;
        cv.current.width = bmp.width; cv.current.height = bmp.height;
        cv.current.getContext('2d').drawImage(bmp, 0, 0);
        setState('ok');
        if (n === 1 || n === 2) onRatio(bmp.height / bmp.width);
      })
      .catch(() => !dead && setState('error'));
    return () => { dead = true; };
  }, [show, n, session, onRatio]);
  return (
    <div ref={box} className="rd-page" data-n={n}>
      <canvas ref={cv} aria-label={`Page ${n}`} style={{ display: state === 'ok' ? 'block' : 'none' }} />
      {state !== 'ok' && <div className="rd-ph">{state === 'error' ? 'Could not load this page. Reload to try again.' : `Page ${n}…`}</div>}
    </div>
  );
}

export default function Read() {
  const { token } = useParams();
  const posKey = `dip_pos_${token.slice(0, 12)}`;
  const [info, setInfo] = useState(null);
  const [err, setErr] = useState('');
  const [prefs, setPrefs] = useState(loadPrefs);
  const [panel, setPanel] = useState(false);
  const [cur, setCur] = useState(1);
  const [goto, setGoto] = useState('');
  const [ratio, setRatio] = useState(1.414);
  const [away, setAway] = useState(false); // book is hidden while the window / tab is not in front
  const restored = useRef(false);
  const setPref = (k, v) => setPrefs((p) => { const n = { ...p, [k]: v }; try { localStorage.setItem(PREF_KEY, JSON.stringify(n)); } catch { /* private mode */ } return n; });
  const gotRatio = useCallback((r) => { if (r > 0.3 && r < 4) setRatio(r); }, []);

  useEffect(() => {
    api.post('/api/read/session', { token, device: deviceId() }).then(setInfo).catch((e) => setErr(e.message));
    document.title = 'Reading';
    const block = (e) => e.preventDefault();
    const keys = (e) => { if ((e.ctrlKey || e.metaKey) && ['s', 'p', 'c', 'u', 'a'].includes(e.key.toLowerCase())) e.preventDefault(); };
    const leave = () => setAway(true);
    const hidden = () => { if (document.hidden) setAway(true); };
    document.addEventListener('contextmenu', block);
    document.addEventListener('keydown', keys);
    window.addEventListener('blur', leave);
    document.addEventListener('visibilitychange', hidden);
    return () => {
      document.removeEventListener('contextmenu', block); document.removeEventListener('keydown', keys);
      window.removeEventListener('blur', leave); document.removeEventListener('visibilitychange', hidden);
    };
  }, [token]);

  // which page is on screen (counter) and remember it, so the buyer can carry on where they stopped
  useEffect(() => {
    if (!info) return undefined;
    const on = () => {
      const mid = window.innerHeight / 3;
      let n = 1;
      document.querySelectorAll('.rd-page').forEach((el) => { if (el.getBoundingClientRect().top <= mid) n = Number(el.dataset.n); });
      setCur(n);
      if (restored.current) { try { localStorage.setItem(posKey, String(n)); } catch { /* ignore */ } }
    };
    window.addEventListener('scroll', on, { passive: true });
    return () => window.removeEventListener('scroll', on);
  }, [info, posKey]);

  const jump = useCallback((n) => {
    const el = document.querySelector(`.rd-page[data-n="${n}"]`);
    if (el) window.scrollTo({ top: el.getBoundingClientRect().top + window.scrollY - 64, behavior: 'auto' });
  }, []);
  // go back to the saved page once the first page has set the real page height
  useEffect(() => {
    if (!info || restored.current) return;
    const t = setTimeout(() => {
      let n = 1;
      try { n = Math.min(info.pages, Math.max(1, parseInt(localStorage.getItem(posKey), 10) || 1)); } catch { /* ignore */ }
      if (n > 1) jump(n);
      restored.current = true;
    }, 900);
    return () => clearTimeout(t);
  }, [info, posKey, jump]);
  // keep the same page in view when the text size changes
  const keepPage = (fn) => { const n = cur; fn(); setTimeout(() => jump(n), 60); };

  if (err) return <div className="wrap"><h1>Cannot open this e-book</h1><p className="err">{err}</p><p><Link to="/my-orders">My orders</Link> · <Link to="/">Home</Link></p></div>;
  if (!info) return <div className="wrap"><p className="muted">Opening your book…</p></div>;

  const zoomBy = (d) => keepPage(() => setPref('zoom', Math.min(180, Math.max(60, prefs.zoom + d))));
  const submitGoto = (e) => { e.preventDefault(); const n = parseInt(goto, 10); if (n >= 1 && n <= info.pages) { jump(n); setPanel(false); setGoto(''); } };
  return (
    <div className={`reader t-${prefs.theme} ${away ? 'away' : ''}`} style={{ '--zoom': prefs.zoom / 100, '--br': prefs.bright / 100, '--ratio': ratio }} onDragStart={(e) => e.preventDefault()}>
      {away && <button className="rd-away" onClick={() => setAway(false)}><strong>Reading paused</strong><span>The book is hidden while you are in another window. Tap here to continue.</span></button>}
      <header className="rd-bar">
        <Link to={`/order/${info.orderId}?key=${info.key}`} className="back">← Order</Link>
        <strong className="rd-title">{info.title}</strong>
        <span className="rd-ctl">
          <span className="rd-count">{cur} / {info.pages}</span>
          <button className={`rd-aa ${panel ? 'on' : ''}`} onClick={() => setPanel((p) => !p)} aria-label="Reading settings" aria-expanded={panel}>Aa</button>
        </span>
      </header>

      {panel && (
        <>
          <div className="rd-scrim" onClick={() => setPanel(false)} />
          <div className="rd-panel" role="dialog" aria-label="Reading settings">
            <div className="rd-row">
              <span className="rd-lbl">Theme</span>
              <div className="rd-seg">{THEMES.map(([k, l, i]) => <button key={k} className={prefs.theme === k ? 'on' : ''} onClick={() => setPref('theme', k)}><span aria-hidden="true">{i}</span> {l}</button>)}</div>
            </div>
            <div className="rd-row">
              <span className="rd-lbl">Text size <b>{prefs.zoom}%</b></span>
              <div className="rd-size">
                <button onClick={() => zoomBy(-10)} disabled={prefs.zoom <= 60} aria-label="Smaller text"><small>A</small>−</button>
                <input type="range" min="60" max="180" step="5" value={prefs.zoom} onChange={(e) => keepPage(() => setPref('zoom', Number(e.target.value)))} aria-label="Text size" />
                <button onClick={() => zoomBy(10)} disabled={prefs.zoom >= 180} aria-label="Bigger text"><big>A</big>+</button>
              </div>
            </div>
            <div className="rd-row">
              <span className="rd-lbl">Brightness <b>{prefs.bright}%</b></span>
              <input className="rd-wide" type="range" min="50" max="110" step="5" value={prefs.bright} onChange={(e) => setPref('bright', Number(e.target.value))} aria-label="Brightness" />
            </div>
            <form className="rd-row rd-go" onSubmit={submitGoto}>
              <span className="rd-lbl">Go to page</span>
              <span><input type="number" inputMode="numeric" min="1" max={info.pages} value={goto} onChange={(e) => setGoto(e.target.value)} placeholder={`1–${info.pages}`} /> <button className="rd-btn">Go</button></span>
            </form>
            <button className="rd-reset" onClick={() => keepPage(() => { setPref('theme', DEFAULTS.theme); setPref('zoom', DEFAULTS.zoom); setPref('bright', DEFAULTS.bright); })}>Reset to default</button>
          </div>
        </>
      )}

      <div className="rd-scroll">
        <div className="rd-body">
          {Array.from({ length: info.pages }, (_, i) => <Page key={i} n={i + 1} session={info.session} onRatio={gotRatio} />)}
        </div>
      </div>
      <p className="rd-foot">Licensed to {info.email} · Order #{info.number}. For personal reading only. Copying or sharing is not permitted.</p>
    </div>
  );
}
