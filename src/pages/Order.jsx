import React, { useCallback, useEffect, useState } from 'react';
import { Link, useParams, useSearchParams } from 'react-router-dom';
import { api, asset, enablePush, money, pushEnabled, pushSupported, rememberOrder, useTitle } from '../api.js';
import ReadGuide from '../components/ReadGuide.jsx';

const PAY = { pending: 'Waiting for payment', awaiting_verification: 'Payment being checked', paid: 'Paid', cod_pending: 'Pay on delivery', failed: 'Payment failed' };
const SHIP = { new: 'Order received', processing: 'Being packed', shipped: 'Shipped', delivered: 'Delivered', cancelled: 'Cancelled' };

function UpiQr({ info, total, number }) {
  const [src, setSrc] = useState('');
  const link = `upi://pay?${new URLSearchParams({ pa: info.upiId, pn: info.upiName || 'Payment', am: Number(total).toFixed(2), cu: 'INR', tn: `Order ${number || ''}`.trim() }).toString().replace(/\+/g, '%20')}`;
  useEffect(() => { import('qrcode').then((Q) => Q.toDataURL(link, { width: 280, margin: 2 })).then(setSrc).catch(() => {}); }, [link]);
  return (
    <div className="upiqr">
      {src && <img className="qr" src={src} alt={`UPI QR code for ${total} rupees`} />}
      <p className="small muted">Scan with any UPI app. The amount ₹{Number(total).toLocaleString('en-IN')} is already filled in.</p>
      <a className="btn ghost upi-open" href={link}>Pay with UPI app</a>
      <p className="small muted">UPI ID: <b>{info.upiId}</b></p>
    </div>
  );
}

export default function Order() {
  const { id } = useParams();
  const [sp] = useSearchParams();
  const key = sp.get('key');
  const [o, setO] = useState(undefined);
  const [cfg, setCfg] = useState(null);
  const [ref, setRef] = useState('');
  const [err, setErr] = useState('');
  const [note, setNote] = useState('');
  const [pushOn, setPushOn] = useState(false);
  useTitle(o ? `Order #${o.number}` : 'Your order');
  const load = useCallback(() => api.get(`/api/orders/${id}?key=${key}`).then((x) => { setO(x); rememberOrder(x); }).catch(() => setO(null)), [id, key]);
  useEffect(() => { load(); api.get('/api/store/config').then(setCfg).catch(() => {}); pushEnabled().then(setPushOn); }, [load]);
  // keeps checking while money is on its way, so the page flips to "Paid" by itself
  useEffect(() => {
    if (!o || !['pending', 'awaiting_verification'].includes(o.paymentStatus)) return undefined;
    const t = setInterval(load, 12000);
    return () => clearInterval(t);
  }, [o, load]);
  if (o === null) return <div className="wrap"><h1>Order not found</h1><p>The link looks incomplete. Use <Link to="/my-orders">My orders</Link> with your email and order number.</p></div>;
  if (!o) return <div className="wrap"><p className="muted">Loading…</p></div>;

  const sendProof = async (e) => {
    e.preventDefault(); setErr('');
    try { setO(await api.post(`/api/orders/${id}/proof`, { key, reference: ref })); setNote('Thank you. We will confirm your payment shortly.'); } catch (x) { setErr(x.message); }
  };
  const notify = async () => {
    setErr('');
    try { await enablePush(`/api/orders/${id}/push`, { key }); setPushOn(true); } catch (x) { setErr(x.message); }
  };
  const paid = o.paymentStatus === 'paid';
  return (
    <div className="wrap order">
      <p className="eyebrow">Order #{o.number}</p>
      <h1>{paid ? (o.type === 'ebook' ? 'Your e-book is ready' : 'Thank you for your order') : o.paymentStatus === 'failed' ? 'Payment was not confirmed' : 'Almost done'}</h1>
      {err && <p className="err">{err}</p>}{note && <p className="ok">{note}</p>}

      <div className="card ord-book">
        {o.bookCover && <img src={asset(o.bookCover)} alt="" />}
        <div>
          <h2>{o.bookTitle}</h2>
          <p className="muted">{o.type === 'ebook' ? 'E-book (read online)' : `Paperback × ${o.quantity}`} · {money(cfg, o.total)} · {o.methodName}</p>
          <p><span className={`badge ${paid ? 'good' : ''}`}>{PAY[o.paymentStatus]}</span>{o.type === 'paperback' && <span className="badge">{SHIP[o.status]}</span>}</p>
          {o.readToken && <Link className="btn big" to={`/read/${o.readToken}`}>Read now →</Link>}
        </div>
      </div>

      {paid && o.type === 'ebook' && <div className="card"><ReadGuide /></div>}

      {o.payInstructions && (
        <div className="card">
          <h2>How to pay {money(cfg, o.total)}</h2>
          {o.payInstructions.text && <p className="pre">{o.payInstructions.text}</p>}
          {o.payInstructions.upiId && <UpiQr info={o.payInstructions} total={o.total} number={o.number} />}
          {!o.payInstructions.upiId && o.payInstructions.qrImage && <img className="qr" src={asset(o.payInstructions.qrImage)} alt="Payment QR code" />}
          {o.paymentStatus === 'pending' && (
            <form onSubmit={sendProof} className="form">
              <div className="utr-help">
                <h3>After you pay, tell us your payment number</h3>
                <ol>
                  <li>Pay {money(cfg, o.total)} using the QR code or UPI ID above.</li>
                  <li>When the payment succeeds, your app shows a <b>12-digit number</b>. It is called <b>UTR</b>, <b>UPI Ref No</b> or <b>Transaction ID</b>.</li>
                  <li>Type that number in the box below and press <b>I have paid</b>.</li>
                </ol>
                <p className="small muted"><b>Where to find it:</b> Google Pay: open the payment, look for “UPI transaction ID”. PhonePe: “UTR” on the payment details. Paytm: “UPI Ref No.” in the payment details. It is <u>not</u> your phone number or your order number.</p>
              </div>
              <label>Payment number (UTR / UPI Ref No, 12 digits)<input required inputMode="numeric" minLength={8} placeholder="e.g. 412345678901" value={ref} onChange={(e) => setRef(e.target.value.replace(/\s+/g, ''))} /></label>
              <button className="btn">I have paid</button>
            </form>
          )}
          {o.paymentStatus === 'awaiting_verification' && <p className="ok">We received your reference ({o.paymentRef}). We will confirm it soon. This page updates by itself.</p>}
        </div>
      )}
      {o.methodType === 'razorpay' && o.paymentStatus === 'pending' && <p className="muted">Payment not completed yet. If money was deducted it will be confirmed automatically in a few minutes. Otherwise <Link to={`/books/${o.bookSlug}`}>start again</Link>.</p>}
      {o.methodType === 'cod' && o.status !== 'delivered' && o.status !== 'cancelled' && <p className="muted">You will pay {money(cfg, o.total)} in cash to the courier on delivery.</p>}

      {o.type === 'paperback' && (
        <div className="card">
          <h2>Delivery</h2>
          <p className="pre">{o.customer.name}{'\n'}{[o.address?.line1, o.address?.line2, o.address?.landmark].filter(Boolean).join(', ')}{'\n'}{o.address?.city}, {o.address?.state} {o.address?.pincode}{'\n'}{o.address?.country}{'\n'}Phone: {o.customer.phone}</p>
          {(o.courier || o.trackingNo) && <p><strong>Courier:</strong> {o.courier || '—'} {o.trackingNo && <>· <strong>Tracking:</strong> {o.trackingUrl ? <a href={o.trackingUrl} target="_blank" rel="noopener">{o.trackingNo}</a> : o.trackingNo}</>}</p>}
        </div>
      )}

      {pushSupported() && !pushOn && <button className="btn ghost" onClick={notify}>🔔 Notify me about this order</button>}
      {pushOn && <p className="muted">🔔 Notifications are on for this order.</p>}
      <p className="muted small">Save this page: <code>{typeof window !== 'undefined' ? window.location.href : ''}</code><br />Lost it? Use <Link to="/my-orders">My orders</Link> with your email and order number #{o.number}.{cfg?.supportPhone && <> Need help? Call / WhatsApp {cfg.supportPhone}.</>}</p>
    </div>
  );
}
