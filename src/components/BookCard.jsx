import React from 'react';
import { Link } from 'react-router-dom';
import { trackBuy } from '../api.js';
import Book3D from './Book3D.jsx';
import useReveal from './useReveal.js';

export default function BookCard({ book, index = 0 }) {
  const ref = useReveal();
  return (
    <article ref={ref} className="book reveal" lang={book.language} style={{ '--i': index % 6 }}>
      <Link to={`/books/${book.slug}`} className="cover3d" aria-label={book.title}>
        <Book3D src={book.cover} alt={`Front cover of ${book.title}`} title={book.title} depth={12} />
      </Link>
      <div className="meta">
        <Link to={`/books/${book.slug}`} className="title">{book.title}</Link>
        {book.subtitle && <p className="sub">{book.subtitle}</p>}
        {book.amazonUrl
          ? <a className="buy" href={book.amazonUrl} target="_blank" rel="noopener" onClick={() => trackBuy(book._id)}>Buy on Amazon →</a>
          : <Link className="buy" to={`/books/${book.slug}`}>View book →</Link>}
      </div>
    </article>
  );
}
