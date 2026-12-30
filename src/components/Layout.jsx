import React, { useEffect, useState } from 'react';
import { Link, NavLink, Outlet, useLocation } from 'react-router-dom';
import { api, getCustomer } from '../api.js';

const FLAKES = Array.from({ length: 28 }, (_, i) => ({ x: `${(i * 37) % 100}%`, s: `${4 + (i * 7) % 7}px`, t: `${9 + (i * 5) % 9}s`, d: `-${(i * 3) % 12}s`, dx: `${((i % 5) - 2) * 30}px` }));

export default function Layout() {
  const [s, setS] = useState(null);
  const [pages, setPages] = useState([]);
  const { pathname } = useLocation();
  const [me, setMe] = useState(getCustomer());
  useEffect(() => { const f = () => setMe(getCustomer()); window.addEventListener('dip-auth', f); return () => window.removeEventListener('dip-auth', f); }, []);
  useEffect(() => { api.get('/api/settings').then(setS).catch(() => {}); api.get('/api/pages').then(setPages).catch(() => {}); }, []);
  return (
    <div className="site">
      <div className="snow" aria-hidden="true">{FLAKES.map((f, i) => <i key={i} style={{ '--x': f.x, '--s': f.s, '--t': f.t, '--d': f.d, '--dx': f.dx }} />)}</div>
      <div className="fest-bar">🎄 Merry Christmas &amp; <b>Happy New Year 2027</b> ✨</div>
      <div className="topwrap"><header className="topbar wrap">
        <Link to="/" className="brand">{s?.siteName || 'Davidraj International Publications'}</Link>
        <nav>
          <NavLink to="/" end>Books</NavLink>
          <NavLink to="/blog">Blog</NavLink>
          <NavLink to="/about">About the Author</NavLink>
          <NavLink to="/my-orders">{me ? 'My library' : 'Login'}</NavLink>
        </nav>
      </header><div className="fest-lights" aria-hidden="true" /></div>
      <main key={pathname} className="page-in"><Outlet context={{ settings: s }} /></main>
      <footer className="wrap foot">
        <span>{s?.footerText || s?.siteName}</span>
        <nav className="foot-links" aria-label="Policies">
          <Link to="/faq">FAQ</Link>
          <Link to="/how-to-read">How to read · படிப்பது எப்படி</Link>
          {pages.map((p) => <Link key={p.slug} to={`/page/${p.slug}`}>{p.title}</Link>)}
          {s?.authorAmazonUrl && <a href={s.authorAmazonUrl} target="_blank" rel="noopener">Amazon author page</a>}
        </nav>
      </footer>
    </div>
  );
}
