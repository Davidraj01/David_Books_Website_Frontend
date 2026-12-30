import React, { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { api, useTitle } from '../api.js';

export default function Faq() {
  useTitle('Frequently asked questions');
  const [list, setList] = useState(null);
  useEffect(() => { api.get('/api/faqs').then(setList).catch(() => setList([])); window.scrollTo(0, 0); }, []);
  return (
    <div className="wrap policy">
      <Link to="/" className="back">← Home</Link>
      <h1>Frequently asked questions</h1>
      {!list && <p className="muted">Loading…</p>}
      <div className="faq">
        {list?.map((f, i) => (
          <details key={i} open={i < 2}>
            <summary>{f.q}</summary>
            <p>{f.a}</p>
          </details>
        ))}
      </div>
    </div>
  );
}
