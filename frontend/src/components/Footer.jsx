import React from 'react';
import { Lock, ShieldAlert } from 'lucide-react';

export default function Footer({ onNavigate }) {
  return (
    <footer className="footer">
      <div className="footer-inner">
        <div style={{ maxWidth: 680 }}>
          <div style={{ display: 'flex', alignItems: 'center', gap: 8, marginBottom: 6 }}>
            <ShieldAlert size={16} color="#527B69" />
            <strong style={{ fontSize: '0.9rem', color: 'var(--text-dark)' }}>
              Educational Observation Platform — Not a Medical Diagnostic Device
            </strong>
          </div>
          <p style={{ fontSize: '0.82rem', margin: 0, color: 'var(--text-muted)' }}>
            DermaScope AI provides educational computer-vision observations and skin biology context.
            It does not diagnose conditions, prescribe medications, or replace evaluation by a
            qualified dermatologist. Uploaded photos have EXIF metadata stripped and are stored
            privately only when you opt in to History.
          </p>
        </div>

        <div style={{ display: 'flex', flexWrap: 'wrap', gap: 10, alignItems: 'center' }}>
          <span className="badge badge-sage">
            <Lock size={12} /> Local Private SQLite Storage
          </span>
          <button className="btn btn-ghost btn-sm" onClick={() => onNavigate('guidance')}>
            Medical Disclaimer & Limitations
          </button>
        </div>
      </div>
    </footer>
  );
}
