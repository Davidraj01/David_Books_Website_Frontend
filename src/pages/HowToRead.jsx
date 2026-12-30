import React, { useEffect } from 'react';
import { Link } from 'react-router-dom';
import { useTitle } from '../api.js';
import ReadGuide from '../components/ReadGuide.jsx';

export default function HowToRead() {
  useTitle('How to read your e-book');
  useEffect(() => { window.scrollTo(0, 0); }, []);
  return (
    <div className="wrap policy">
      <Link to="/" className="back">← Home</Link>
      <ReadGuide open />
      <p><Link className="btn" to="/my-orders">Go to My library →</Link></p>
    </div>
  );
}
