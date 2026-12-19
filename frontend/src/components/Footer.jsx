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
            DermaScope AI provides educational visual observations and skin biology context directly
            in your browser. It does not diagnose conditions, prescribe medications, or replace
            evaluation by a qualified dermatologist. Camera metadata is stripped on upload, and saved
            history stays strictly in this browser without syncing across devices.
          </p>
        </div>

        <div style={{ display: 'flex', flexWrap: 'wrap', gap: 10, alignItems: 'center' }}>
          <span className="badge badge-sage">
            <Lock size={12} /> Local Browser Storage
          </span>
          <button className="btn btn-ghost btn-sm" onClick={() => onNavigate('guidance')}>
            Medical Disclaimer & Limitations
          </button>
        </div>
      </div>
    </footer>
  );
}
