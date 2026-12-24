import React, { useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { api, myOrders, useTitle } from '../api.js';

export default function MyOrders() {
  useTitle('My orders');
  const nav = useNavigate();
  const [email, setEmail] = useState('');
  const [number, setNumber] = useState('');
  const [err, setErr] = useState('');
  const mine = myOrders();
  const find = async (e) => {
    e.preventDefault(); setErr('');
    try { const r = await api.post('/api/orders-lookup', { email, number }); nav(`/order/${r.id}?key=${r.key}`); } catch (x) { setErr(x.message); }
  };
  return (
    <div className="wrap order">
      <h1>My orders</h1>
      {mine.length > 0 && (
        <div className="card">
          <h2>On this device</h2>
          {mine.map((o) => <p key={o._id}><Link to={`/order/${o._id}?key=${o.key}`}>#{o.number} · {o.bookTitle}</Link> <span className="muted">({o.type === 'ebook' ? 'e-book' : 'paperback'})</span></p>)}
        </div>
      )}
      <form onSubmit={find} className="form card narrow">
        <h2>Find an order</h2>
        <p className="hint">Use the email you ordered with and your order number. This is how you open your e-book on a new phone or laptop.</p>
        {err && <p className="err">{err}</p>}
        <label>Email<input required type="email" value={email} onChange={(e) => setEmail(e.target.value)} /></label>
        <label>Order number<input required inputMode="numeric" value={number} onChange={(e) => setNumber(e.target.value)} placeholder="e.g. 1042" /></label>
        <button className="btn">Find my order</button>
      </form>
    </div>
  );
}
