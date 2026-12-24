import React, { useEffect, useState } from 'react';
import { Link, useParams } from 'react-router-dom';
import { api, useTitle } from '../api.js';
import NotFound from './NotFound.jsx';

const inline = (t) => t.split(/(\*\*[^*]+\*\*)/g).map((p, i) => (/^\*\*[^*]+\*\*$/.test(p) ? <strong key={i}>{p.slice(2, -2)}</strong> : p));

// tiny, safe formatter: "## Heading", "- bullet", **bold**, blank line = new paragraph
function Body({ text }) {
  const out = [];
  let list = [];
  const flush = () => { if (list.length) { out.push(<ul key={`u${out.length}`}>{list.map((l, i) => <li key={i}>{inline(l)}</li>)}</ul>); list = []; } };
  String(text || '').split('\n').forEach((raw) => {
    const line = raw.trim();
    if (/^##\s+/.test(line)) { flush(); out.push(<h2 key={out.length}>{line.replace(/^##\s+/, '')}</h2>); }
    else if (/^[-•]\s+/.test(line)) list.push(line.replace(/^[-•]\s+/, ''));
    else if (!line) flush();
    else { flush(); out.push(<p key={out.length}>{inline(line)}</p>); }
  });
  flush();
  return <>{out}</>;
}

export default function PolicyPage() {
  const { slug } = useParams();
  const [p, setP] = useState(undefined);
  useEffect(() => { setP(undefined); api.get(`/api/pages/${slug}`).then(setP).catch(() => setP(null)); window.scrollTo(0, 0); }, [slug]);
  useTitle(p ? p.title : undefined);
  if (p === null) return <NotFound />;
  if (!p) return <div className="wrap"><p className="muted">Loading…</p></div>;
  return (
    <div className="wrap policy">
      <Link to="/" className="back">← Home</Link>
      <h1>{p.title}</h1>
      <p className="muted small">Last updated {new Date(p.updatedAt).toLocaleDateString('en-IN', { day: 'numeric', month: 'long', year: 'numeric' })}</p>
      <div className="prose"><Body text={p.body} /></div>
    </div>
  );
}
