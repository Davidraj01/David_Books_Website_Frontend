import React, { useEffect, useRef, useState } from 'react';
import { Link, useParams } from 'react-router-dom';
import { API_BASE, api, deviceId } from '../api.js';

// One page of the book. The image is fetched with the private session and painted on a canvas,
// so there is no file or link to download.
function Page({ n, session }) {
  const box = useRef(null);
  const cv = useRef(null);
  const [show, setShow] = useState(n <= 2);
  const [state, setState] = useState('idle');
  useEffect(() => {
    if (show || !box.current) return undefined;
    const io = new IntersectionObserver((e) => { if (e[0].isIntersecting) { setShow(true); io.disconnect(); } }, { rootMargin: '1200px 0px' });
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
      })
      .catch(() => !dead && setState('error'));
    return () => { dead = true; };
  }, [show, n, session]);
  return (
    <div ref={box} className="rd-page" data-n={n}>
      <canvas ref={cv} aria-label={`Page ${n}`} style={{ display: state === 'ok' ? 'block' : 'none' }} />
      {state !== 'ok' && <div className="rd-ph">{state === 'error' ? 'Could not load this page. Reload to try again.' : `Page ${n}…`}</div>}
    </div>
  );
}

export default function Read() {
  const { token } = useParams();
  const [info, setInfo] = useState(null);
  const [err, setErr] = useState('');
  const [width, setWidth] = useState(820);
  const [cur, setCur] = useState(1);
  const [away, setAway] = useState(false); // book is hidden while the window / tab is not in front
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
  // which page is on screen (for the counter)
  useEffect(() => {
    if (!info) return undefined;
    const on = () => {
      const mid = window.innerHeight / 3;
      let n = 1;
      document.querySelectorAll('.rd-page').forEach((el) => { if (el.getBoundingClientRect().top <= mid) n = Number(el.dataset.n); });
      setCur(n);
    };
    window.addEventListener('scroll', on, { passive: true });
    return () => window.removeEventListener('scroll', on);
  }, [info]);

  if (err) return <div className="wrap"><h1>Cannot open this e-book</h1><p className="err">{err}</p><p><Link to="/my-orders">My orders</Link> · <Link to="/">Home</Link></p></div>;
  if (!info) return <div className="wrap"><p className="muted">Opening your book…</p></div>;
  return (
    <div className={`reader ${away ? 'away' : ''}`} onDragStart={(e) => e.preventDefault()}>
      {away && <button className="rd-away" onClick={() => setAway(false)}><strong>Reading paused</strong><span>The book is hidden while you are in another window. Tap here to continue.</span></button>}
      <header className="rd-bar">
        <Link to={`/order/${info.orderId}?key=${info.key}`} className="back">← Order</Link>
        <strong className="rd-title">{info.title}</strong>
        <span className="rd-ctl">
          <button onClick={() => setWidth((w) => Math.max(480, w - 120))} aria-label="Smaller">A−</button>
          <span>{cur} / {info.pages}</span>
          <button onClick={() => setWidth((w) => Math.min(1400, w + 120))} aria-label="Larger">A+</button>
        </span>
      </header>
      <div className="rd-body" style={{ maxWidth: width }}>
        {Array.from({ length: info.pages }, (_, i) => <Page key={i} n={i + 1} session={info.session} />)}
      </div>
      <p className="rd-foot">Licensed to {info.email} · Order #{info.number}. For personal reading only. Copying or sharing is not permitted.</p>
    </div>
  );
}
