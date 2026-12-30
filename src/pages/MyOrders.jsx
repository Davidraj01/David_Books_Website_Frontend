import React, { useCallback, useEffect, useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { api, asset, getCustomer, myOrders, setCustomer, useTitle } from '../api.js';
import ReadGuide from '../components/ReadGuide.jsx';

const STATUS = { paid: 'Paid', pending: 'Payment pending', awaiting_verification: 'Waiting for approval', cod_pending: 'Pay on delivery', failed: 'Payment failed' };

function SignIn({ onDone }) {
  const [email, setEmail] = useState('');
  const [code, setCode] = useState('');
  const [step, setStep] = useState('email');
  const [err, setErr] = useState('');
  const [busy, setBusy] = useState(false);
  const ask = async (e) => {
    e?.preventDefault(); setErr(''); setBusy(true);
    try { await api.post('/api/account/request-code', { email }); setStep('code'); } catch (x) { setErr(x.message); } finally { setBusy(false); }
  };
  const verify = async (e) => {
    e.preventDefault(); setErr(''); setBusy(true);
    try { const r = await api.post('/api/account/verify', { email, code }); setCustomer({ email: r.email, token: r.token }); onDone(); } catch (x) { setErr(x.message); } finally { setBusy(false); }
  };
  return step === 'email' ? (
    <form onSubmit={ask} className="form card narrow">
      <h2>Login</h2>
      <p className="hint">Enter the email you buy with. We will email you a 6-digit code. No password needed. All your books and orders will be here, on any phone or laptop.</p>
      {err && <p className="err">{err}</p>}
      <label>Email<input required type="email" value={email} onChange={(e) => setEmail(e.target.value)} autoComplete="email" /></label>
      <button className="btn" disabled={busy}>{busy ? 'Sending…' : 'Send me a code'}</button>
    </form>
  ) : (
    <form onSubmit={verify} className="form card narrow">
      <h2>Enter your code</h2>
      <p className="hint">We sent a 6-digit code to <b>{email}</b>. It works for 10 minutes. Check your spam folder if you do not see it.</p>
      {err && <p className="err">{err}</p>}
      <label>Code<input required inputMode="numeric" autoComplete="one-time-code" maxLength={6} value={code} onChange={(e) => setCode(e.target.value.replace(/\D/g, ''))} placeholder="123456" /></label>
      <div className="bar"><button className="btn" disabled={busy || code.length !== 6}>{busy ? 'Checking…' : 'Login'}</button>
        <button type="button" className="btn ghost" onClick={ask} disabled={busy}>Send a new code</button></div>
    </form>
  );
}

export default function MyOrders() {
  useTitle('My library');
  const nav = useNavigate();
  const [me, setMe] = useState(getCustomer());
  const [list, setList] = useState(null);
  const [email, setEmail] = useState('');
  const [number, setNumber] = useState('');
  const [err, setErr] = useState('');
  const mine = myOrders();
  const load = useCallback(() => { setList(null); api.get('/api/account/orders').then(setList).catch(() => { setList([]); setMe(getCustomer()); }); }, []);
  useEffect(() => { if (me) load(); }, [me, load]);
  const find = async (e) => {
    e.preventDefault(); setErr('');
    try { const r = await api.post('/api/orders-lookup', { email, number }); nav(`/order/${r.id}?key=${r.key}`); } catch (x) { setErr(x.message); }
  };
  const logout = () => { setCustomer(null); setMe(null); setList(null); };
  const ebooks = (list || []).filter((o) => o.type === 'ebook' && o.paymentStatus === 'paid');
  const rest = (list || []).filter((o) => !ebooks.includes(o));
  return (
    <div className="wrap order">
      {me ? (
        <>
          <div className="a-head"><h1>My library</h1><span className="muted">{me.email} · <button className="linkbtn" onClick={logout}>Logout</button></span></div>
          {list === null && <p className="muted">Loading…</p>}
          {list && !list.length && <p>No orders yet with this email. <Link to="/">Browse the books</Link>.</p>}
          {ebooks.length > 0 && (
            <>
              <h2>My e-books</h2>
              <div className="lib">
                {ebooks.map((o) => (
                  <Link key={o.id} className="lib-item" to={`/order/${o.id}?key=${o.key}`}>
                    {o.cover ? <img src={asset(o.cover)} alt="" /> : <span className="ph">{o.bookTitle}</span>}
                    <strong>{o.bookTitle}</strong><span className="buy solid">Read now →</span>
                  </Link>
                ))}
              </div>
            </>
          )}
          {ebooks.length > 0 && <div className="card"><ReadGuide /></div>}
          {rest.length > 0 && (
            <div className="card">
              <h2>Orders</h2>
              {rest.map((o) => <p key={o.id}><Link to={`/order/${o.id}?key=${o.key}`}>#{o.number} · {o.bookTitle}</Link> <span className="muted">({o.type === 'ebook' ? 'e-book' : 'paperback'} · {STATUS[o.paymentStatus] || o.paymentStatus}{o.type === 'paperback' ? ` · ${o.status}` : ''})</span></p>)}
            </div>
          )}
        </>
      ) : (
        <>
          <h1>Login</h1>
          <SignIn onDone={() => setMe(getCustomer())} />
          {mine.length > 0 && (
            <div className="card">
              <h2>On this device</h2>
              {mine.map((o) => <p key={o._id}><Link to={`/order/${o._id}?key=${o.key}`}>#{o.number} · {o.bookTitle}</Link> <span className="muted">({o.type === 'ebook' ? 'e-book' : 'paperback'})</span></p>)}
            </div>
          )}
          <form onSubmit={find} className="form card narrow">
            <h2>Find an order</h2>
            <p className="hint">Or use the email you ordered with and your order number.</p>
            {err && <p className="err">{err}</p>}
            <label>Email<input required type="email" value={email} onChange={(e) => setEmail(e.target.value)} /></label>
            <label>Order number<input required inputMode="numeric" value={number} onChange={(e) => setNumber(e.target.value)} placeholder="e.g. 1042" /></label>
            <button className="btn">Find my order</button>
          </form>
        </>
      )}
    </div>
  );
}
