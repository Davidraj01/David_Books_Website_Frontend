import React, { memo, useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { Link, useParams } from 'react-router-dom';
import { API_BASE, api, deviceId } from '../api.js';
import ReadGuide from '../components/ReadGuide.jsx';

const PREF_KEY = 'dip_reader';
const DEFAULTS = { theme: 'light', zoom: 100, bright: 100 };
// the page size always starts at 100% (the whole page fits the screen); theme and brightness are remembered
const loadPrefs = () => { try { return { ...DEFAULTS, ...JSON.parse(localStorage.getItem(PREF_KEY) || '{}'), zoom: 100 }; } catch { return DEFAULTS; } };
const THEMES = [['light', 'Light', '☀'], ['sepia', 'Sepia', '📜'], ['dark', 'Dark', '🌙']];
const clamp = (v, a, b) => Math.min(b, Math.max(a, v));
const ease = (p) => (p < 0.5 ? 4 * p * p * p : 1 - ((-2 * p + 2) ** 3) / 2);

// Page images are fetched with the private session and painted on canvases, so there is no file or link to download.
function makeStore(session, onLoad) {
  const bmps = new Map(); const pend = new Set(); const subs = new Map(); let queue = []; let active = 0;
  const emit = (n) => subs.get(n)?.forEach((f) => f());
  const pump = () => {
    while (active < 4 && queue.length) {
      const n = queue.shift(); active += 1;
      fetch(`${API_BASE}/api/read/page/${n}?s=${encodeURIComponent(session)}`)
        .then((r) => { if (!r.ok) throw new Error('x'); return r.blob(); })
        .then((b) => createImageBitmap(b))
        .then((b) => { bmps.set(n, b); onLoad(b); })
        .catch(() => {})
        .finally(() => { active -= 1; pend.delete(n); emit(n); pump(); });
    }
  };
  return {
    get: (n) => bmps.get(n),
    want(n) { if (bmps.has(n) || pend.has(n)) return; pend.add(n); queue.push(n); pump(); },
    window(lo, hi) { queue = queue.filter((n) => { const ok = n >= lo && n <= hi; if (!ok) pend.delete(n); return ok; }); },
    trim(lo, hi) { bmps.forEach((b, n) => { if (n < lo || n > hi) { b.close?.(); bmps.delete(n); } }); },
    sub(n, f) { if (!subs.has(n)) subs.set(n, new Set()); subs.get(n).add(f); return () => subs.get(n).delete(f); },
    failed: (n) => !pend.has(n) && !bmps.has(n),
  };
}

const Face = memo(function Face({ n, store }) {
  const cv = useRef(null);
  const [, tick] = useState(0);
  useEffect(() => (n ? store.sub(n, () => tick((t) => t + 1)) : undefined), [n, store]);
  const bmp = n ? store.get(n) : null;
  useEffect(() => {
    if (bmp && cv.current) { cv.current.width = bmp.width; cv.current.height = bmp.height; cv.current.getContext('2d').drawImage(bmp, 0, 0); }
  });
  if (!n) return null;
  return (
    <>
      <canvas ref={cv} aria-label={`Page ${n}`} style={{ opacity: bmp ? 1 : 0 }} />
      {!bmp && <div className="rd-ph">{store.failed(n) ? 'Could not load this page.' : `Page ${n}…`}</div>}
    </>
  );
});

export default function Read() {
  const { token } = useParams();
  const posKey = `dip_pos_${token.slice(0, 12)}`;
  const [info, setInfo] = useState(null);
  const [err, setErr] = useState('');
  const [prefs, setPrefs] = useState(loadPrefs);
  const [panel, setPanel] = useState(false);
  const [help, setHelp] = useState(false);
  const [cur, setCur] = useState(1);
  const [goto, setGoto] = useState('');
  const [ratio, setRatio] = useState(1.414);
  const [away, setAway] = useState(false); // book is hidden while the window / tab is not in front
  const [size, setSize] = useState({ w: 360, h: 600 });
  const [anim, setAnim] = useState(null); // { dir, lo, hi, angle }
  const stage = useRef(null);
  const drag = useRef(null);
  const raf = useRef(0);
  const ratioSet = useRef(false);
  const setPref = (k, v) => setPrefs((p) => { const n = { ...p, [k]: v }; try { localStorage.setItem(PREF_KEY, JSON.stringify(n)); } catch { /* private mode */ } return n; });

  useEffect(() => {
    api.post('/api/read/session', { token, device: deviceId() }).then((i) => {
      setInfo(i);
      let n = 1;
      try { n = clamp(parseInt(localStorage.getItem(posKey), 10) || 1, 1, i.pages); } catch { /* ignore */ }
      setCur(n);
    }).catch((e) => setErr(e.message));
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
      cancelAnimationFrame(raf.current);
    };
  }, [token, posKey]);

  const store = useMemo(() => (info ? makeStore(info.session, (b) => { if (!ratioSet.current && b.width) { ratioSet.current = true; const r = b.height / b.width; if (r > 0.3 && r < 4) setRatio(r); } }) : null), [info]);

  // size of the reading area
  useEffect(() => {
    if (!info || !stage.current) return undefined;
    const el = stage.current;
    const m = () => setSize({ w: el.clientWidth, h: el.clientHeight });
    m();
    const ro = new ResizeObserver(m); ro.observe(el);
    return () => ro.disconnect();
  }, [info]);

  const N = info?.pages || 1;
  const wide = size.w >= 820 && size.w >= size.h * 0.95;
  const sMax = wide ? Math.floor(N / 2) : N - 1;
  const spreadOf = (c) => (wide ? Math.floor(c / 2) : c - 1);
  const pageOf = (s) => (wide ? Math.max(1, s * 2) : s + 1);
  const s = clamp(spreadOf(cur), 0, sMax);
  const left = (x) => (x * 2 >= 1 && x * 2 <= N ? x * 2 : 0);
  const right = (x) => (x * 2 + 1 <= N ? x * 2 + 1 : 0);
  const one = (x) => (x + 1 <= N ? x + 1 : 0);

  // remember the page, and fetch the pages around it
  useEffect(() => {
    if (!info || !store) return;
    try { localStorage.setItem(posKey, String(cur)); } catch { /* ignore */ }
    const lo = Math.max(1, cur - 4); const hi = Math.min(N, cur + 8);
    store.window(lo, hi);
    const order = [];
    for (let i = 0; i <= 8; i += 1) { order.push(cur + i); if (i && i <= 4) order.push(cur - i); }
    order.filter((n) => n >= 1 && n <= N).forEach((n) => store.want(n));
    store.trim(cur - 14, cur + 18);
  }, [cur, info, store, N, posKey]);

  const zoomed = prefs.zoom > 100;
  const avW = Math.max(120, size.w - 24); const avH = Math.max(160, size.h - 24);
  const ph = wide ? Math.min(avH, (avW / 2) * ratio) : Math.min(avH, avW * ratio);
  const pw = ph / ratio;
  const z = prefs.zoom / 100;
  const bw = (wide ? pw * 2 : pw) * z; const bh = ph * z;

  const tween = useCallback((a, from, to, dur, done) => {
    cancelAnimationFrame(raf.current);
    const t0 = performance.now();
    const step = (t) => {
      const p = clamp((t - t0) / dur, 0, 1);
      setAnim({ ...a, angle: from + (to - from) * ease(p) });
      if (p < 1) raf.current = requestAnimationFrame(step); else done();
    };
    raf.current = requestAnimationFrame(step);
  }, []);
  const spans = (dir) => (dir > 0 ? { lo: s, hi: s + 1 } : { lo: s - 1, hi: s });
  const turn = useCallback((dir) => {
    if (anim || drag.current?.live) return;
    if (dir > 0 ? s >= sMax : s <= 0) return;
    const a = { dir, ...spans(dir) };
    const target = dir > 0 ? a.hi : a.lo;
    tween(a, dir > 0 ? 0 : -180, dir > 0 ? -180 : 0, 620, () => { setCur(pageOf(target)); setAnim(null); });
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [anim, s, sMax, wide, tween]);

  const jumpTo = (n) => { cancelAnimationFrame(raf.current); setAnim(null); setCur(clamp(n, 1, N)); };
  useEffect(() => {
    const onKey = (e) => {
      if (e.target.tagName === 'INPUT' && e.target.type !== 'range') return;
      if (['ArrowRight', 'PageDown', ' '].includes(e.key)) { e.preventDefault(); turn(1); }
      else if (['ArrowLeft', 'PageUp'].includes(e.key)) { e.preventDefault(); turn(-1); }
      else if (e.key === 'Home') jumpTo(1); else if (e.key === 'End') jumpTo(N);
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  });

  // drag a corner to turn, or tap the left / right side
  const onDown = (e) => {
    if (zoomed || anim || panel) return;
    const r = e.currentTarget.getBoundingClientRect();
    const fx = (e.clientX - r.left) / r.width;
    const dir = wide ? (fx >= 0.5 ? 1 : -1) : (fx >= 0.35 ? 1 : -1);
    drag.current = { x: e.clientX, dir, fx, live: false, can: dir > 0 ? s < sMax : s > 0 };
    e.currentTarget.setPointerCapture?.(e.pointerId);
  };
  const onMove = (e) => {
    const d = drag.current; if (!d || !d.can) return;
    const dx = e.clientX - d.x;
    if (!d.live && Math.abs(dx) > 8 && (dx < 0) === (d.dir > 0)) { d.live = true; d.a = { dir: d.dir, ...spans(d.dir) }; }
    if (!d.live) return;
    const prog = clamp(Math.abs(dx) / (pw * 1.05), 0, 1);
    d.prog = (dx < 0) === (d.dir > 0) ? prog : 0;
    setAnim({ ...d.a, angle: d.dir > 0 ? -180 * d.prog : -180 * (1 - d.prog) });
  };
  const onUp = () => {
    const d = drag.current; drag.current = null;
    if (!d || !d.can) return;
    if (!d.live) { turn(d.dir); return; }
    const from = d.dir > 0 ? -180 * d.prog : -180 * (1 - d.prog);
    if (d.prog > 0.3) {
      const target = d.dir > 0 ? d.a.hi : d.a.lo;
      tween(d.a, from, d.dir > 0 ? -180 : 0, 300, () => { setCur(pageOf(target)); setAnim(null); });
    } else tween(d.a, from, d.dir > 0 ? 0 : -180, 220, () => setAnim(null));
  };

  if (err) return <div className="wrap"><h1>Cannot open this e-book</h1><p className="err">{err}</p><p><Link to="/my-orders">My orders</Link> · <Link to="/">Home</Link></p></div>;
  if (!info || !store) return <div className="wrap"><p className="muted">Opening your book…</p></div>;

  const submitGoto = (e) => { e.preventDefault(); const n = parseInt(goto, 10); if (n >= 1 && n <= N) { jumpTo(n); setPanel(false); setGoto(''); } };
  const zoomBy = (d) => setPref('zoom', clamp(prefs.zoom + d, 60, 180));

  // which pages sit where while idle or turning
  let baseL; let baseR; let front; let back; let basePage;
  if (wide) {
    if (anim) { baseL = left(anim.lo); baseR = right(anim.hi); front = right(anim.lo); back = left(anim.hi); } else { baseL = left(s); baseR = right(s); }
  } else if (anim) { basePage = one(anim.hi); front = one(anim.lo); } else basePage = one(s);
  const k = anim ? Math.abs(anim.angle) / 180 : 0;
  const sin = Math.sin(k * Math.PI);
  const shown = wide ? [left(s), right(s)].filter(Boolean) : [one(s)];
  const label = shown.length > 1 ? `${shown[0]}–${shown[1]}` : `${shown[0] || cur}`;
  const hide = !wide && anim && k > 0.78 ? 1 - (k - 0.78) / 0.22 : 1;

  return (
    <div className={`reader bk t-${prefs.theme} ${away ? 'away' : ''}`} style={{ '--br': prefs.bright / 100, '--bw': `${bw}px` }} onDragStart={(e) => e.preventDefault()}>
      {away && <button className="rd-away" onClick={() => setAway(false)}><strong>Reading paused</strong><span>The book is hidden while you are in another window. Tap here to continue.</span></button>}
      <header className="rd-bar">
        <Link to={`/order/${info.orderId}?key=${info.key}`} className="back">← Order</Link>
        <strong className="rd-title">{info.title}</strong>
        <span className="rd-ctl">
          <span className="rd-count">{label} / {N}</span>
          <button className="rd-aa" onClick={() => { setPanel(false); setHelp(true); }} aria-label="How to read, in English and Tamil">? Help</button>
          <button className={`rd-aa ${panel ? 'on' : ''}`} onClick={() => setPanel((p) => !p)} aria-label="Reading settings" aria-expanded={panel}>⚙ Settings</button>
        </span>
      </header>

      {help && (
        <>
          <div className="rd-scrim" onClick={() => setHelp(false)} />
          <div className="rd-help" role="dialog" aria-label="How to read">
            <button className="rd-help-x" onClick={() => setHelp(false)} aria-label="Close">✕ Close</button>
            <ReadGuide compact />
          </div>
        </>
      )}

      {panel && (
        <>
          <div className="rd-scrim" onClick={() => setPanel(false)} />
          <div className="rd-panel" role="dialog" aria-label="Reading settings">
            <div className="rd-row">
              <span className="rd-lbl">Theme</span>
              <div className="rd-seg">{THEMES.map(([kk, l, i]) => <button key={kk} className={prefs.theme === kk ? 'on' : ''} onClick={() => setPref('theme', kk)}><span aria-hidden="true">{i}</span> {l}</button>)}</div>
            </div>
            <div className="rd-row">
              <span className="rd-lbl">Page size <b>{prefs.zoom}%</b></span>
              <div className="rd-size">
                <button onClick={() => zoomBy(-10)} disabled={prefs.zoom <= 60} aria-label="Smaller"><small>A</small>−</button>
                <input type="range" min="60" max="180" step="5" value={prefs.zoom} onChange={(e) => setPref('zoom', Number(e.target.value))} aria-label="Page size" />
                <button onClick={() => zoomBy(10)} disabled={prefs.zoom >= 180} aria-label="Bigger"><big>A</big>+</button>
              </div>
              {zoomed && <span className="rd-lbl">Zoomed in: scroll to move around, use the arrow buttons to turn pages.</span>}
            </div>
            <div className="rd-row">
              <span className="rd-lbl">Brightness <b>{prefs.bright}%</b></span>
              <input className="rd-wide" type="range" min="50" max="110" step="5" value={prefs.bright} onChange={(e) => setPref('bright', Number(e.target.value))} aria-label="Brightness" />
            </div>
            <form className="rd-row rd-go" onSubmit={submitGoto}>
              <span className="rd-lbl">Go to page</span>
              <span><input type="number" inputMode="numeric" min="1" max={N} value={goto} onChange={(e) => setGoto(e.target.value)} placeholder={`1–${N}`} /> <button className="rd-btn">Go</button></span>
            </form>
            <button className="rd-reset" onClick={() => { setPref('theme', DEFAULTS.theme); setPref('zoom', DEFAULTS.zoom); setPref('bright', DEFAULTS.bright); }}>Reset to default</button>
          </div>
        </>
      )}

      <div className="bk-stage" ref={stage}>
        <div className={`bk-book ${wide ? 'wide' : 'one'} ${wide && s === 0 ? 'first' : ''}`} style={{ width: bw, height: bh }}
          onPointerDown={onDown} onPointerMove={onMove} onPointerUp={onUp} onPointerCancel={onUp}>
          {wide ? (
            <>
              <div className="bk-half L" style={{ visibility: baseL ? 'visible' : 'hidden' }}><Face n={baseL} store={store} /></div>
              <div className="bk-half R" style={{ visibility: baseR ? 'visible' : 'hidden' }}><Face n={baseR} store={store} /></div>
              <i className="bk-spine" />
            </>
          ) : <div className="bk-half S"><Face n={basePage} store={store} /></div>}
          {anim && (
            <div className={`bk-leaf ${wide ? 'w' : 's'}`} style={{ transform: `rotateY(${anim.angle}deg)`, opacity: hide, boxShadow: `0 0 ${Math.round(sin * 46)}px rgba(0,0,0,${(sin * 0.4).toFixed(2)})` }}>
              <div className="bk-face front"><Face n={front} store={store} /><i className="bk-shade" style={{ opacity: k * 0.55 }} /></div>
              <div className="bk-face back">{wide && <Face n={back} store={store} />}<i className="bk-shade" style={{ opacity: (1 - k) * 0.55 }} /></div>
            </div>
          )}
        </div>
        {wide && <button className="bk-nav l" onClick={() => turn(-1)} disabled={s <= 0} aria-label="Previous page">‹</button>}
        {wide && <button className="bk-nav r" onClick={() => turn(1)} disabled={s >= sMax} aria-label="Next page">›</button>}
      </div>

      <div className="bk-foot">
        <button className="rd-btn" onClick={() => turn(-1)} disabled={s <= 0} aria-label="Previous page">‹</button>
        <input type="range" min="1" max={N} value={cur} onChange={(e) => jumpTo(Number(e.target.value))} aria-label="Go to page" />
        <button className="rd-btn" onClick={() => turn(1)} disabled={s >= sMax} aria-label="Next page">›</button>
      </div>
      <p className="rd-foot">Licensed to {info.email} · Order #{info.number}. For personal reading only. Copying or sharing is not permitted.</p>
    </div>
  );
}
