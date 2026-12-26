import React, { useEffect, useState } from 'react';
import { Link, useNavigate, useParams, useSearchParams } from 'react-router-dom';
import { api, asset, money, getCustomer, rememberOrder, useTitle } from '../api.js';
import NotFound from './NotFound.jsx';

const STATES = ['Andhra Pradesh', 'Karnataka', 'Kerala', 'Tamil Nadu', 'Telangana', 'Maharashtra', 'Delhi', 'Gujarat', 'West Bengal', 'Uttar Pradesh', 'Rajasthan', 'Madhya Pradesh', 'Other'];

function loadRazorpay() {
  return new Promise((resolve, reject) => {
    if (window.Razorpay) return resolve();
    const s = document.createElement('script');
    s.src = 'https://checkout.razorpay.com/v1/checkout.js';
    s.onload = resolve; s.onerror = () => reject(new Error('Could not load the payment window. Check your internet connection.'));
    document.body.appendChild(s);
  });
}

export default function Checkout() {
  const { slug } = useParams();
  const [sp] = useSearchParams();
  const nav = useNavigate();
  const type = sp.get('type') === 'paperback' ? 'paperback' : 'ebook';
  const [book, setBook] = useState(undefined);
  const [cfg, setCfg] = useState(null);
  const [f, setF] = useState({ name: '', email: getCustomer()?.email || '', phone: '', line1: '', line2: '', landmark: '', city: '', state: 'Tamil Nadu', pincode: '', country: 'India', quantity: 1, methodId: '' });
  const [err, setErr] = useState('');
  const [busy, setBusy] = useState(false);
  useTitle(book ? `Buy ${type === 'ebook' ? 'e-book' : 'paperback'}: ${book.title}` : undefined);
  useEffect(() => {
    api.get(`/api/books/${slug}`).then((b) => setBook(b.redirectTo ? null : b)).catch(() => setBook(null));
    api.get('/api/store/config').then(setCfg).catch((e) => setErr(e.message));
    window.scrollTo(0, 0);
  }, [slug]);
  if (book === null) return <NotFound />;
  if (!book || !cfg) return <div className="wrap"><p className="muted">{err || 'Loading…'}</p></div>;
  if (type === 'paperback' && !cfg.paperbackOpen) return <div className="wrap checkout"><Link to={`/books/${book.slug}`} className="back">← Back to the book</Link><h1>Paperback coming soon</h1><p>Paperback orders are not open yet. Please check back soon. The e-book is available now.</p><p><Link className="buy solid" to={`/checkout/${book.slug}?type=ebook`}>Buy e-book instead →</Link></p></div>;
  const price = type === 'ebook' ? book.ebookPrice : book.paperbackPrice;
  const methods = type === 'ebook' ? cfg.ebookMethods : cfg.paperbackMethods;
  const qty = type === 'paperback' ? Math.max(1, Math.min(20, Number(f.quantity) || 1)) : 1;
  const subtotal = price * qty;
  const shipping = type === 'paperback' ? (cfg.freeShippingAbove > 0 && subtotal >= cfg.freeShippingAbove ? 0 : cfg.shippingFee) : 0;
  const total = subtotal + shipping;
  const set = (k) => (e) => setF({ ...f, [k]: e.target.value });
  const methodId = f.methodId || methods[0]?._id || '';
  const method = methods.find((m) => m._id === methodId);
  if (!price) return <div className="wrap"><p>This format is not available on the website. <Link to={`/books/${book.slug}`}>Back to the book</Link></p></div>;

  const submit = async (e) => {
    e.preventDefault(); setErr(''); setBusy(true);
    try {
      const body = {
        bookId: book._id, type, quantity: qty, methodId,
        customer: { name: f.name, email: f.email, phone: f.phone },
        address: type === 'paperback' ? { line1: f.line1, line2: f.line2, landmark: f.landmark, city: f.city, state: f.state, pincode: f.pincode, country: f.country } : undefined,
      };
      const { order, razorpay } = await api.post('/api/orders', body);
      rememberOrder(order);
      const go = () => nav(`/order/${order._id}?key=${order.key}`);
      if (!razorpay) return go();
      await loadRazorpay();
      const rz = new window.Razorpay({
        key: razorpay.keyId, amount: razorpay.amount, currency: razorpay.currency, order_id: razorpay.orderId,
        name: 'Davidraj International Publications', description: book.title,
        prefill: { name: f.name, email: f.email, contact: f.phone },
        theme: { color: '#dcb75e' },
        handler: async (r) => {
          try { await api.post(`/api/orders/${order._id}/verify`, { key: order.key, paymentId: r.razorpay_payment_id, signature: r.razorpay_signature }); } catch { /* order page will keep checking */ }
          go();
        },
        modal: { ondismiss: go },
      });
      rz.open();
    } catch (x) { setErr(x.message); window.scrollTo(0, 0); } finally { setBusy(false); }
  };

  return (
    <div className="wrap checkout">
      <Link to={`/books/${book.slug}`} className="back">← Back to the book</Link>
      <h1>Buy {type === 'ebook' ? 'e-book' : 'paperback'}</h1>
      {!cfg.open && <p className="err">The store is closed for the moment. Please come back soon.</p>}
      <div className="co-grid">
        <form onSubmit={submit} className="form co-form">
          {err && <p className="err">{err}</p>}
          <fieldset className="card">
            <legend>Your details</legend>
            <label>Full name *<input required autoComplete="name" value={f.name} onChange={set('name')} /></label>
            <div className="two">
              <label>Email *<input required type="email" autoComplete="email" value={f.email} onChange={set('email')} /></label>
              <label>Phone / WhatsApp *<input required type="tel" autoComplete="tel" inputMode="tel" value={f.phone} onChange={set('phone')} /></label>
            </div>
            {type === 'ebook' && <p className="hint">Use the email you will remember. You need it to find your e-book later.</p>}
          </fieldset>
          {type === 'paperback' && (
            <fieldset className="card">
              <legend>Delivery address</legend>
              <p className="hint">We send the book by courier to this address.</p>
              <label>House no., street, area *<input required autoComplete="address-line1" value={f.line1} onChange={set('line1')} /></label>
              <label>Address line 2<input autoComplete="address-line2" value={f.line2} onChange={set('line2')} /></label>
              <label>Landmark<input value={f.landmark} onChange={set('landmark')} /></label>
              <div className="two">
                <label>City / town *<input required autoComplete="address-level2" value={f.city} onChange={set('city')} /></label>
                <label>Pincode *<input required inputMode="numeric" autoComplete="postal-code" value={f.pincode} onChange={set('pincode')} /></label>
              </div>
              <div className="two">
                <label>State *<input required list="states" autoComplete="address-level1" value={f.state} onChange={set('state')} /><datalist id="states">{STATES.map((s) => <option key={s} value={s} />)}</datalist></label>
                <label>Country<input autoComplete="country-name" value={f.country} onChange={set('country')} /></label>
              </div>
              <label>Copies<input type="number" min="1" max="20" value={f.quantity} onChange={set('quantity')} style={{ maxWidth: 100 }} /></label>
            </fieldset>
          )}
          <fieldset className="card">
            <legend>Payment method</legend>
            {methods.length === 0 && <p className="err">No payment method is available right now. Please contact us.</p>}
            {methods.map((m) => (
              <label key={m._id} className={`radio ${methodId === m._id ? 'on' : ''}`}>
                <input type="radio" name="pay" checked={methodId === m._id} onChange={() => setF({ ...f, methodId: m._id })} />
                <span><strong>{m.name}</strong><small>{m.type === 'razorpay' ? 'Pay online now. Confirmed instantly.' : m.type === 'cod' ? 'Pay in cash when the book is delivered.' : 'Pay by UPI / bank transfer, then confirm with your transaction number.'}</small></span>
              </label>
            ))}
          </fieldset>
          <p className="hint">By placing this order you agree to our <Link to="/page/terms-and-conditions" target="_blank">Terms</Link>, <Link to="/page/refund-and-cancellation" target="_blank">Refund policy</Link> and <Link to="/page/privacy-policy" target="_blank">Privacy policy</Link>.</p>
          <button className="btn big" disabled={busy || !cfg.open || !methods.length}>{busy ? 'Please wait…' : method?.type === 'razorpay' ? `Pay ${money(cfg, total)}` : `Place order · ${money(cfg, total)}`}</button>
        </form>
        <aside className="card summary">
          {book.cover && <img src={asset(book.cover)} alt="" />}
          <h2>{book.title}</h2>
          <p className="muted">{type === 'ebook' ? 'E-book · read online on this website' : 'Paperback · delivered by courier'}</p>
          <dl>
            <div><dt>{type === 'ebook' ? 'E-book' : `Paperback × ${qty}`}</dt><dd>{money(cfg, subtotal)}</dd></div>
            {type === 'paperback' && <div><dt>Courier charges</dt><dd>{shipping ? money(cfg, shipping) : 'Free'}</dd></div>}
            <div className="tot"><dt>Total</dt><dd>{money(cfg, total)}</dd></div>
          </dl>
          {type === 'ebook' && <p className="hint">Read-only e-book. It opens inside this website after payment and cannot be downloaded or shared.</p>}
        </aside>
      </div>
    </div>
  );
}
