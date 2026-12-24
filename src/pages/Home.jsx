import React, { useEffect, useState } from 'react';
import { Link, useOutletContext } from 'react-router-dom';
import { api, useTitle } from '../api.js';
import BookCard from '../components/BookCard.jsx';
import Book3D from '../components/Book3D.jsx';

const LANGS = { en: 'English', ta: 'தமிழ்' };

export default function Home() {
  const { settings } = useOutletContext();
  const [books, setBooks] = useState(null);
  const [lang, setLang] = useState('all');
  const [q, setQ] = useState('');
  useEffect(() => { api.get('/api/books').then(setBooks).catch(() => setBooks([])); }, []);
  useTitle(settings ? settings.homeSeo?.metaTitle || `${settings.siteName} – ${settings.homeHeading}` : undefined);

  const langs = books ? [...new Set(books.map((b) => b.language))] : [];
  const needle = q.trim().toLowerCase();
  const shown = books
    ? books.filter((b) => (lang === 'all' || b.language === lang) && (!needle || `${b.title} ${b.subtitle}`.toLowerCase().includes(needle)))
    : [];
  // the three newest covers float in the hero
  const withCover = books ? books.filter((b) => b.cover) : [];
  const picks = withCover.length >= 3 ? withCover.slice(-3) : [];
  return (
    <div className="wrap">
      <header className="hero hero-grid">
        <div className="hero-text">
          <p className="eyebrow">{settings?.siteName || 'Davidraj International Publications'}</p>
          <h1>{settings?.homeHeading}</h1>
          <p className="lede">{settings?.homeSubheading}</p>
          <div className="hero-cta">
            <a className="buy big solid" href="#books">Browse {books ? books.length : ''} books ↓</a>
            <Link className="buy big" to="/about">Meet the author</Link>
          </div>
        </div>
        {picks.length === 3 && (
          <div className="hero-books" aria-hidden="true">
            {picks.map((b, i) => <div key={b._id} className={`hb hb${i}`}><Book3D src={b.cover} depth={i === 2 ? 22 : 16} tilt={false} idle loading="eager" /></div>)}
            {[...Array(9)].map((_, i) => <span key={i} className={`dust d${i}`} />)}
          </div>
        )}
      </header>
      <section id="books" className="shelf">
        <div className="tools">
          {langs.length > 1 && (
            <div className="filters">
              <button className={lang === 'all' ? 'on' : ''} onClick={() => setLang('all')}>All <small>{books.length}</small></button>
              {langs.map((l) => (
                <button key={l} className={lang === l ? 'on' : ''} onClick={() => setLang(l)}>
                  {LANGS[l] || l.toUpperCase()} <small>{books.filter((b) => b.language === l).length}</small>
                </button>
              ))}
            </div>
          )}
          {books && books.length > 8 && (
            <input className="search" type="search" placeholder="Search books…" aria-label="Search books" value={q} onChange={(e) => setQ(e.target.value)} />
          )}
        </div>
      </section>
      {!books ? <p className="muted">Loading…</p> : shown.length ? <div className="grid">{shown.map((b, i) => <BookCard key={b._id} book={b} index={i} />)}</div> : <p className="muted">No books match your search.</p>}
    </div>
  );
}
