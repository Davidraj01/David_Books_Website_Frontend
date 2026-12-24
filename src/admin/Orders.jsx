import React, { useCallback, useEffect, useState } from 'react';
import { api } from '../api.js';

const PAY = { pending: 'Not paid yet', awaiting_verification: 'Verify payment', paid: 'Paid', cod_pending: 'Cash on delivery', failed: 'Rejected' };
const STATUSES = ['new', 'processing', 'shipped', 'delivered', 'cancelled'];
const TABS = [['', 'All'], ['verify', 'To verify'], ['todo', 'To ship'], ['ebook', 'E-books'], ['paperback', 'Paperbacks']];

function OrderCard({ o, reload }) {
  const [f, setF] = useState({ courier: o.courier || '', trackingNo: o.trackingNo || '', trackingUrl: o.trackingUrl || '', adminNote: o.adminNote || '' });
  const [busy, setBusy] = useState(false);
  const [err, setErr] = useState('');
  const act = async (body, ask) => {
    if (ask && !window.confirm(ask)) return;
    setBusy(true); setErr('');
    try { await api.put(`/api/admin/orders/${o._id}`, body); await reload(); } catch (e) { setErr(e.message); } finally { setBusy(false); }
  };
  const addr = o.address && [o.customer.name, [o.address.line1, o.address.line2, o.address.landmark].filter(Boolean).join(', '), `${o.address.city}, ${o.address.state} ${o.address.pincode}`, o.address.country, `Phone: ${o.customer.phone}`].join('\n');
  const copy = () => navigator.clipboard?.writeText(addr).catch(() => window.prompt('Copy the address', addr));
  const set = (k) => (e) => setF({ ...f, [k]: e.target.value });
  return (
    <article className={`msg ord ${o.paymentStatus === 'awaiting_verification' ? 'new' : ''}`}>
      <header>
        <strong>#{o.number} · {o.type === 'ebook' ? 'E-book' : `Paperback × ${o.quantity}`} · {o.bookTitle}</strong>
        <span>{new Date(o.createdAt).toLocaleString()}</span>
      </header>
      <p>
        <strong>{o.currency} {o.total}</strong> · {o.methodName} · <span className={`badge ${o.paymentStatus === 'paid' ? 'good' : o.paymentStatus === 'awaiting_verification' ? 'warnb' : ''}`}>{PAY[o.paymentStatus]}</span>
        {o.paymentRef && <> · Ref: <code>{o.paymentRef}</code></>}
      </p>
      <p>{o.customer.name} · <a href={`mailto:${o.customer.email}`}>{o.customer.email}</a> · <a href={`tel:${o.customer.phone}`}>{o.customer.phone}</a> · <a href={`https://wa.me/${o.customer.phone.replace(/\D/g, '')}`} target="_blank" rel="noopener">WhatsApp</a></p>
      {addr && <p className="pre addr">{addr} <button className="pill" onClick={copy}>Copy address</button></p>}
      {err && <p className="err">{err}</p>}
      <div className="ord-actions">
        {['awaiting_verification', 'pending'].includes(o.paymentStatus) && <button className="btn" disabled={busy} onClick={() => act({ markPaid: true }, 'Confirm that you received this payment?')}>Approve payment</button>}
        {o.paymentStatus === 'awaiting_verification' && <button className="btn ghost" disabled={busy} onClick={() => act({ rejectPayment: true }, 'Reject this payment?')}>Reject</button>}
        {o.type === 'ebook' && o.paymentStatus === 'paid' && <button className="pill" disabled={busy} onClick={() => act({ resetDevices: true }, 'Let the buyer open the e-book on new devices?')}>Reset reading devices ({o.devices?.length || 0})</button>}
        <button className="pill danger" disabled={busy} onClick={async () => { if (window.confirm('Delete this order permanently?')) { await api.del(`/api/admin/orders/${o._id}`); reload(); } }}>Delete</button>
      </div>
      {o.type === 'paperback' && (
        <div className="form ship">
          <div className="two">
            <label>Status
              <select value={o.status} disabled={busy} onChange={(e) => act({ status: e.target.value })}>{STATUSES.map((s) => <option key={s} value={s}>{s}</option>)}</select>
            </label>
            <label>Courier<input value={f.courier} onChange={set('courier')} placeholder="DTDC, India Post…" /></label>
          </div>
          <div className="two">
            <label>Tracking number<input value={f.trackingNo} onChange={set('trackingNo')} /></label>
            <label>Tracking link (optional)<input value={f.trackingUrl} onChange={set('trackingUrl')} placeholder="https://" /></label>
          </div>
          <button className="btn ghost" disabled={busy} onClick={() => act({ ...f, notifyTracking: true })}>Save courier details{o.status === 'shipped' ? ' & notify buyer' : ''}</button>
        </div>
      )}
      <label className="note">Private note<input value={f.adminNote} onChange={set('adminNote')} onBlur={() => f.adminNote !== (o.adminNote || '') && act({ adminNote: f.adminNote })} /></label>
    </article>
  );
}

export default function Orders() {
  const [tab, setTab] = useState('');
  const [data, setData] = useState(null);
  const [err, setErr] = useState('');
  const load = useCallback(() => {
    const q = tab === 'verify' || tab === 'todo' ? `?filter=${tab}` : tab ? `?type=${tab}` : '';
    return api.get(`/api/admin/orders${q}`).then(setData).catch((e) => setErr(e.message));
  }, [tab]);
  useEffect(() => { load(); const t = setInterval(load, 30000); return () => clearInterval(t); }, [load]);
  if (err) return <p className="err">{err}</p>;
  if (!data) return <p>Loading…</p>;
  return (
    <>
      <div className="a-head"><h1>Orders <small>{data.counts.verify} to verify · {data.counts.todo} to ship</small></h1></div>
      <div className="filters">{TABS.map(([k, l]) => <button key={k} className={tab === k ? 'on' : ''} onClick={() => setTab(k)}>{l}</button>)}</div>
      {data.orders.length === 0 && <p className="muted" style={{ marginTop: 24 }}>No orders here yet.</p>}
      <div style={{ marginTop: 20 }}>{data.orders.map((o) => <OrderCard key={o._id + o.updatedAt} o={o} reload={load} />)}</div>
    </>
  );
}
