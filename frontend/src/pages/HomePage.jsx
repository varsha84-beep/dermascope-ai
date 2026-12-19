import React from 'react';
import {
  ArrowRight,
  Cpu,
  Database,
  Eye,
  History,
  Lock,
  Microscope,
  ScanSearch,
  ShieldAlert,
  Sparkles,
} from 'lucide-react';

export default function HomePage({ onNavigate, onOpenReport, recentHistory, modelStatus }) {
  return (
    <div className="animate-in" style={{ display: 'flex', flexDirection: 'column', gap: 36 }}>
      {/* Hero Section */}
      <section className="hero-card">
        <div>
          <span className="badge badge-sage">
            <Sparkles size={13} /> Educational Computer Vision &amp; Cutaneous Biology
          </span>
          <h1 className="hero-title">
            Understand Your Skin Through Science.
          </h1>
          <p className="hero-lead">
            DermaScope AI runs right inside your browser, combining instant photo clarity checks,
            on-device visual pattern analysis, and interactive skin anatomy education to help you
            explore visible skin characteristics privately.
          </p>

          <div style={{ display: 'flex', flexWrap: 'wrap', gap: 12, alignItems: 'center' }}>
            <button
              type="button"
              className="btn btn-primary"
              onClick={() => onNavigate('scanner')}
            >
              <ScanSearch size={18} />
              <span>Start Skin Analysis</span>
              <ArrowRight size={16} />
            </button>
            <button
              type="button"
              className="btn btn-secondary"
              onClick={() => onNavigate('biology')}
            >
              <Microscope size={17} />
              <span>Explore Skin Biology</span>
            </button>
          </div>

          {modelStatus && (
            <div style={{ marginTop: 20, fontSize: '0.84rem', color: 'var(--text-muted)', display: 'flex', alignItems: 'center', gap: 8 }}>
              <span
                style={{
                  width: 8,
                  height: 8,
                  borderRadius: '50%',
                  background: modelStatus.model_trained ? '#2B6249' : '#C58B43',
                  display: 'inline-block',
                }}
              />
              <span>
                {modelStatus.model_trained
                  ? `On-device skin pattern model ready (${modelStatus.class_names.length} visual categories, runs privately in this browser).`
                  : modelStatus.status === 'load_failed'
                    ? 'On-device AI model configuration could not be loaded right now.'
                    : 'Photo quality checks active. Pattern classification model awaits setup.'}
              </span>
            </div>
          )}
        </div>

        {/* Clean Botanical Visual Telemetry Card */}
        <div
          className="card"
          style={{
            background: 'rgba(255, 255, 255, 0.92)',
            border: '1px solid rgba(82, 123, 105, 0.18)',
            padding: 24,
          }}
        >
          <svg viewBox="0 0 320 200" width="100%" style={{ borderRadius: 12, marginBottom: 14, background: '#EEF3EE' }}>
            <defs>
              <radialGradient id="skinGlow" cx="50%" cy="50%" r="50%">
                <stop offset="0%" stopColor="#527B69" stopOpacity="0.34" />
                <stop offset="70%" stopColor="#7C998B" stopOpacity="0.12" />
                <stop offset="100%" stopColor="#EEF3EE" stopOpacity="0" />
              </radialGradient>
            </defs>
            <rect width="320" height="200" fill="#F2F6F2" />
            {/* Subtle botanical grid */}
            {[40, 80, 120, 160].map((y) => (
              <line key={y} x1="0" y1={y} x2="320" y2={y} stroke="#DCE5DE" strokeWidth="1" />
            ))}
            {[64, 128, 192, 256].map((x) => (
              <line key={x} x1={x} y1="0" x2={x} y2="200" stroke="#DCE5DE" strokeWidth="1" />
            ))}
            {/* Simulated Grad-CAM / Optical Focus Reticle */}
            <circle cx="160" cy="100" r="76" fill="url(#skinGlow)" />
            <circle cx="160" cy="100" r="46" fill="none" stroke="#527B69" strokeWidth="1.5" strokeDasharray="5 4" />
            <circle cx="160" cy="100" r="22" fill="rgba(82, 123, 105, 0.16)" stroke="#24342C" strokeWidth="1.4" />
            <path d="M160 40 V54 M160 146 V160 M100 100 H114 M206 100 H220" stroke="#527B69" strokeWidth="1.8" strokeLinecap="round" />
            <text x="16" y="24" fontFamily="JetBrains Mono, monospace" fontSize="10" fill="#527B69">
              224×224 CLAHE + GRAD-CAM
            </text>
            <text x="16" y="184" fontFamily="Plus Jakarta Sans, sans-serif" fontSize="11" fontWeight="600" fill="#24342C">
              Non-Diagnostic Visual Pattern Pipeline
            </text>
          </svg>

          <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 10 }}>
            <div className="soft-panel" style={{ padding: 12 }}>
              <div style={{ fontSize: '0.75rem', color: 'var(--text-muted)' }}>Vision Backbone</div>
              <div style={{ fontWeight: 600, fontSize: '0.88rem' }}>MobileNetV2 + Grad-CAM</div>
            </div>
            <div className="soft-panel" style={{ padding: 12 }}>
              <div style={{ fontSize: '0.75rem', color: 'var(--text-muted)' }}>Privacy Guarantee</div>
              <div style={{ fontWeight: 600, fontSize: '0.88rem' }}>EXIF Stripped &amp; Local</div>
            </div>
          </div>
        </div>
      </section>

      {/* How the Platform Works */}
      <section>
        <div style={{ marginBottom: 16 }}>
          <h2 style={{ fontSize: '1.65rem', marginBottom: 6 }}>How DermaScope AI Works</h2>
          <p style={{ margin: 0 }}>
            A transparent four-stage workflow from photograph quality screening to cellular skin biology.
          </p>
        </div>
        <div className="grid-4">
          {[
            {
              step: '01',
              title: 'Capture & Crop',
              desc: 'Upload a well-lit close-up photo and crop tightly around the visible skin characteristic.',
            },
            {
              step: '02',
              title: 'Quality & Lighting Check',
              desc: 'Verifies focus, brightness, and contrast in your browser before preparing a balanced view.',
            },
            {
              step: '03',
              title: 'Pattern & Focus Highlights',
              desc: 'Runs right in your browser to highlight visual skin patterns and key focus regions.',
            },
            {
              step: '04',
              title: 'Biology & Guidance',
              desc: 'Connect observations directly to epidermal, dermal, pigment, and barrier science.',
            },
          ].map((item) => (
            <div key={item.step} className="card" style={{ padding: 20 }}>
              <span className="mono" style={{ color: 'var(--primary-green)', fontWeight: 600 }}>
                STEP {item.step}
              </span>
              <h3 style={{ fontSize: '1.12rem', margin: '8px 0 8px' }}>{item.title}</h3>
              <p style={{ fontSize: '0.88rem', margin: 0 }}>{item.desc}</p>
            </div>
          ))}
        </div>
      </section>

      {/* Core Feature Cards */}
      <section className="grid-3">
        <div
          className="card card-interactive"
          style={{ display: 'flex', flexDirection: 'column', justifyContent: 'space-between', gap: 16 }}
        >
          <div>
            <div className="badge badge-sage" style={{ marginBottom: 12 }}>
              <ScanSearch size={13} /> Computer Vision
            </div>
            <h3 style={{ fontSize: '1.28rem', marginBottom: 8 }}>AI Skin Scanner</h3>
            <p style={{ fontSize: '0.9rem' }}>
              Drag-and-drop upload with interactive cropping, instant lighting and sharpness checks,
              and clear step-by-step on-device analysis.
            </p>
          </div>
          <button className="btn btn-primary btn-sm" onClick={() => onNavigate('scanner')}>
            Open AI Scanner <ArrowRight size={14} />
          </button>
        </div>

        <div
          className="card card-interactive"
          style={{ display: 'flex', flexDirection: 'column', justifyContent: 'space-between', gap: 16 }}
        >
          <div>
            <div className="badge badge-sage" style={{ marginBottom: 12 }}>
              <Microscope size={13} /> Interactive Anatomy
            </div>
            <h3 style={{ fontSize: '1.28rem', marginBottom: 8 }}>Skin Biology Explorer</h3>
            <p style={{ fontSize: '0.9rem' }}>
              Explore interactive cross-sections covering the epidermis, dermis, melanocytes, melanin,
              sebaceous glands, hair follicles, skin barrier, and inflammation.
            </p>
          </div>
          <button className="btn btn-secondary btn-sm" onClick={() => onNavigate('biology')}>
            Explore Biology <ArrowRight size={14} />
          </button>
        </div>

        <div
          className="card card-interactive"
          style={{ display: 'flex', flexDirection: 'column', justifyContent: 'space-between', gap: 16 }}
        >
          <div>
            <div className="badge badge-sage" style={{ marginBottom: 12 }}>
              <History size={13} /> Local Browser History
            </div>
            <h3 style={{ fontSize: '1.28rem', marginBottom: 8 }}>Analysis History</h3>
            <p style={{ fontSize: '0.9rem' }}>
              Optionally keep reports saved inside this browser (not synced across devices) to
              revisit visual findings or remove records at any time.
            </p>
          </div>
          <button className="btn btn-secondary btn-sm" onClick={() => onNavigate('history')}>
            View History <ArrowRight size={14} />
          </button>
        </div>
      </section>

      {/* Recent Analysis Section + Technology Overview */}
      <section className="grid-2">
        <div className="card">
          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 16 }}>
            <h2 style={{ fontSize: '1.35rem', margin: 0 }}>Recent Analyses</h2>
            <button className="btn btn-ghost btn-sm" onClick={() => onNavigate('history')}>
              View all
            </button>
          </div>

          {recentHistory.length === 0 ? (
            <div className="soft-panel" style={{ textAlign: 'center', padding: 28 }}>
              <p style={{ fontSize: '0.9rem', marginBottom: 14 }}>
                No saved analyses in this browser yet. Reports you choose to keep are stored locally
                here and never synced across devices.
              </p>
              <button className="btn btn-primary btn-sm" onClick={() => onNavigate('scanner')}>
                Run Your First Scan
              </button>
            </div>
          ) : (
            <div style={{ display: 'flex', flexDirection: 'column', gap: 10 }}>
              {recentHistory.slice(0, 3).map((item) => (
                <div
                  key={item.id}
                  className="soft-panel"
                  style={{
                    display: 'flex',
                    alignItems: 'center',
                    justifyContent: 'space-between',
                    gap: 12,
                    padding: 12,
                  }}
                >
                  <div style={{ display: 'flex', alignItems: 'center', gap: 12, minWidth: 0 }}>
                    {item.images?.original_url && (
                      <img
                        src={item.images.original_url}
                        alt="Saved skin scan thumbnail"
                        style={{ width: 46, height: 46, borderRadius: 10, objectFit: 'cover', flexShrink: 0 }}
                      />
                    )}
                    <div style={{ minWidth: 0 }}>
                      <div style={{ fontWeight: 600, fontSize: '0.9rem', whiteSpace: 'nowrap', overflow: 'hidden', textOverflow: 'ellipsis' }}>
                        {item.predicted_display_name || 'Observation Report'}
                      </div>
                      <div style={{ fontSize: '0.78rem', color: 'var(--text-muted)' }}>
                        {new Date(item.created_at).toLocaleString()} · Quality {item.quality?.quality_score}/100
                      </div>
                    </div>
                  </div>
                  <button
                    className="btn btn-secondary btn-sm"
                    onClick={() => onOpenReport(item)}
                    style={{ flexShrink: 0 }}
                  >
                    Open
                  </button>
                </div>
              ))}
            </div>
          )}
        </div>

        <div className="card">
          <h2 style={{ fontSize: '1.35rem', marginBottom: 14 }}>Technology Stack</h2>
          <div style={{ display: 'flex', flexDirection: 'column', gap: 12 }}>
            {[
              {
                icon: Eye,
                title: 'On-Device Photo Quality & Balancing',
                desc: 'Checks image sharpness, lighting balance, resolution, and gentle contrast normalization directly inside your browser.',
              },
              {
                icon: Cpu,
                title: 'Browser AI Pattern & Focus Maps',
                desc: 'Downloads the compact skin pattern model on demand and highlights which surface regions shaped the observation.',
              },
              {
                icon: Database,
                title: 'Browser-Only Private Storage',
                desc: 'Photos are stripped of camera location tags in memory; optional saved history stays solely inside this browser.',
              },
            ].map((tech) => {
              const Icon = tech.icon;
              return (
                <div key={tech.title} style={{ display: 'flex', gap: 12, alignItems: 'flex-start' }}>
                  <div
                    style={{
                      width: 36,
                      height: 36,
                      borderRadius: 10,
                      background: 'var(--bg-botanical-soft)',
                      color: 'var(--primary-green)',
                      display: 'grid',
                      placeItems: 'center',
                      flexShrink: 0,
                    }}
                  >
                    <Icon size={18} />
                  </div>
                  <div>
                    <div style={{ fontWeight: 600, fontSize: '0.92rem' }}>{tech.title}</div>
                    <div style={{ fontSize: '0.84rem', color: 'var(--text-muted)' }}>{tech.desc}</div>
                  </div>
                </div>
              );
            })}
          </div>
        </div>
      </section>

      {/* Privacy & Medical Disclaimer */}
      <section
        className="card"
        style={{
          background: 'linear-gradient(135deg, #F4F7F4 0%, #FFFFFF 100%)',
          borderLeft: '4px solid var(--primary-green)',
        }}
      >
        <div style={{ display: 'flex', gap: 16, alignItems: 'flex-start', flexWrap: 'wrap' }}>
          <div style={{ display: 'flex', alignItems: 'center', gap: 10, flex: '1 1 320px' }}>
            <ShieldAlert size={22} color="#527B69" style={{ flexShrink: 0 }} />
            <div>
              <strong style={{ display: 'block', marginBottom: 4 }}>
                Medical &amp; Privacy Commitment
              </strong>
              <p style={{ fontSize: '0.88rem', margin: 0 }}>
                DermaScope AI is strictly an educational skin-observation and biological learning
                platform. It never diagnoses diseases, never claims clinical certainty from a
                photograph, and marks low-quality or ambiguous inputs as inconclusive.
              </p>
            </div>
          </div>
          <div style={{ display: 'flex', alignItems: 'center', gap: 10, flex: '1 1 280px' }}>
            <Lock size={20} color="#527B69" style={{ flexShrink: 0 }} />
            <p style={{ fontSize: '0.86rem', margin: 0 }}>
              Photos are processed directly on your device with camera metadata automatically
              removed. Saving to History is optional and stays strictly in this browser (never synced
              to other devices or uploaded to an external server).
            </p>
          </div>
        </div>
      </section>
    </div>
  );
}
