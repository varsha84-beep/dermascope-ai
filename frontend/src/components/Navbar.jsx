import React, { useState } from 'react';
import {
  Activity,
  BookOpen,
  History,
  Home,
  Menu,
  Microscope,
  ScanSearch,
  ShieldCheck,
  X,
} from 'lucide-react';

const NAV_ITEMS = [
  { id: 'home', label: 'Home', icon: Home },
  { id: 'scanner', label: 'AI Scanner', icon: ScanSearch },
  { id: 'biology', label: 'Biology Explorer', icon: Microscope },
  { id: 'history', label: 'History', icon: History },
  { id: 'guidance', label: 'Guidance & Model', icon: BookOpen },
];

export default function Navbar({ currentPage, onNavigate, modelStatus }) {
  const [menuOpen, setMenuOpen] = useState(false);

  const handleSelect = (id) => {
    onNavigate(id);
    setMenuOpen(false);
  };

  return (
    <header className="navbar">
      <div className="navbar-inner">
        <button className="brand-btn" onClick={() => handleSelect('home')} aria-label="DermaScope AI Home">
          <div className="brand-mark">
            <Activity size={20} strokeWidth={2.2} />
          </div>
          <div>
            <span className="brand-title">DermaScope AI</span>
            <span className="brand-subtitle">Understand Your Skin Through Science</span>
          </div>
        </button>

        <nav className={`nav-links ${menuOpen ? 'open' : ''}`} aria-label="Primary Navigation">
          {NAV_ITEMS.map((item) => {
            const Icon = item.icon;
            const isActive =
              currentPage === item.id || (currentPage === 'results' && item.id === 'scanner');
            return (
              <button
                key={item.id}
                className={`nav-link ${isActive ? 'active' : ''}`}
                onClick={() => handleSelect(item.id)}
              >
                <Icon size={16} />
                <span>{item.label}</span>
              </button>
            );
          })}
        </nav>

        <div style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
          {modelStatus && (
            <span
              className={`badge ${
                modelStatus.model_trained
                  ? 'badge-success'
                  : modelStatus.status === 'load_failed'
                    ? 'badge-danger'
                    : 'badge-warning'
              }`}
              title={
                modelStatus.model_trained
                  ? 'On-device skin pattern model ready'
                  : modelStatus.status === 'load_failed'
                    ? 'Model files failed to load'
                    : 'On-device AI model training pending'
              }
              style={{ display: 'inline-flex' }}
            >
              <ShieldCheck size={13} />
              <span className="hide-xs">
                {modelStatus.model_trained
                  ? 'Model Ready'
                  : modelStatus.status === 'load_failed'
                    ? 'Model Unavailable'
                    : 'Training Pending'}
              </span>
            </span>
          )}

          <button
            className="mobile-menu-btn"
            onClick={() => setMenuOpen((o) => !o)}
            aria-label="Toggle navigation menu"
          >
            {menuOpen ? <X size={20} /> : <Menu size={20} />}
          </button>
        </div>
      </div>
    </header>
  );
}
