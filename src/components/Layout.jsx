import React, { useEffect, useState } from 'react';
import { Link, NavLink, Outlet, useLocation } from 'react-router-dom';
import { api } from '../api.js';

export default function Layout() {
  const [s, setS] = useState(null);
  const [pages, setPages] = useState([]);
  const { pathname } = useLocation();
  useEffect(() => { api.get('/api/settings').then(setS).catch(() => {}); api.get('/api/pages').then(setPages).catch(() => {}); }, []);
  return (
    <div className="site">
      <div className="topwrap"><header className="topbar wrap">
        <Link to="/" className="brand">{s?.siteName || 'Davidraj International Publications'}</Link>
        <nav>
          <NavLink to="/" end>Books</NavLink>
          <NavLink to="/about">About the Author</NavLink>
          <NavLink to="/my-orders">My orders</NavLink>
        </nav>
      </header></div>
      <main key={pathname} className="page-in"><Outlet context={{ settings: s }} /></main>
      <footer className="wrap foot">
        <span>{s?.footerText || s?.siteName}</span>
        <nav className="foot-links" aria-label="Policies">
          {pages.map((p) => <Link key={p.slug} to={`/page/${p.slug}`}>{p.title}</Link>)}
          {s?.authorAmazonUrl && <a href={s.authorAmazonUrl} target="_blank" rel="noopener">Amazon author page</a>}
        </nav>
      </footer>
    </div>
  );
}
