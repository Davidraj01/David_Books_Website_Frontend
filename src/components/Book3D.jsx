import React, { useRef } from 'react';
import { asset } from '../api.js';

// A real 3D book (cover, spine, page edge) that turns towards the pointer.
export default function Book3D({ src, alt = '', title = '', depth = 14, tilt = true, idle = false, className = '', loading = 'lazy' }) {
  const ref = useRef(null);
  const move = (e) => {
    if (!tilt || e.pointerType === 'touch' || !ref.current) return;
    const r = ref.current.getBoundingClientRect();
    const x = (e.clientX - r.left) / r.width - 0.5;
    const y = (e.clientY - r.top) / r.height - 0.5;
    const st = ref.current.style;
    st.setProperty('--ry', `${-8 + x * 30}deg`);
    st.setProperty('--rx', `${-y * 18}deg`);
    st.setProperty('--gx', `${(1 - (x + 0.5)) * 100}%`);
  };
  const leave = () => {
    const st = ref.current?.style;
    if (st) ['--ry', '--rx', '--gx'].forEach((k) => st.removeProperty(k));
  };
  return (
    <div ref={ref} className={`b3d ${idle ? 'idle' : ''} ${className}`} style={{ '--d': `${depth}px` }} onPointerMove={move} onPointerLeave={leave}>
      <div className="b3d-in">
        <div className="b3d-front">
          {src ? <img src={asset(src)} alt={alt} loading={loading} draggable="false" /> : <span className="nocover">{title}</span>}
          <i className="b3d-gloss" />
        </div>
        <span className="b3d-spine" />
        <span className="b3d-pages" />
        <span className="b3d-back" />
      </div>
    </div>
  );
}
