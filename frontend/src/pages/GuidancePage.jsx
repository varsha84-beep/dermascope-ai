import React from 'react';
import {
  AlertCircle,
  BookOpen,
  CheckCircle2,
  Cpu,
  ShieldAlert,
  Stethoscope,
  Terminal,
} from 'lucide-react';
import {
  GENERAL_SKIN_HEALTH_CARDS,
  SEEK_PROFESSIONAL_CRITERIA,
  VISIBLE_CHARACTERISTIC_GUIDE,
} from '../data/guidanceData';

export default function GuidancePage({ modelStatus, onOpenBiologyTopic }) {
  const evaluation = modelStatus?.evaluation;

  return (
    <div className="animate-in" style={{ display: 'flex', flexDirection: 'column', gap: 30 }}>
      <div>
        <span className="badge badge-sage" style={{ marginBottom: 10 }}>
          <BookOpen size={13} /> Evidence-Based Skin Education &amp; Model Transparency
        </span>
        <h1 style={{ fontSize: '2.1rem', marginBottom: 8 }}>
          Educational Guidance &amp; AI Model Evaluation
        </h1>
        <p style={{ maxWidth: 740, margin: 0 }}>
          Practical foundations for daily skin barrier care, recognizing common visible skin
          characteristics, knowing when to seek clinical evaluation, and inspecting authentic
          MobileNetV2 model metrics and limitations.
        </p>
      </div>

      {/* General Skin Health, Hygiene & Barrier Care */}
      <section>
        <h2 style={{ fontSize: '1.55rem', marginBottom: 14 }}>
          General Skin Health, Hygiene &amp; Barrier Care
        </h2>
        <div className="grid-3">
          {GENERAL_SKIN_HEALTH_CARDS.map((card) => (
            <div key={card.title} className="card">
              <h3 style={{ fontSize: '1.16rem', marginBottom: 8 }}>{card.title}</h3>
              <p style={{ fontSize: '0.88rem', marginBottom: 12 }}>{card.summary}</p>
              <ul style={{ margin: 0, paddingLeft: 18, display: 'flex', flexDirection: 'column', gap: 6, fontSize: '0.85rem', color: 'var(--text-body)' }}>
                {card.points.map((pt, idx) => (
                  <li key={idx}>{pt}</li>
                ))}
              </ul>
            </div>
          ))}
        </div>
      </section>

      {/* Common Visible Skin Characteristics */}
      <section className="card">
        <h2 style={{ fontSize: '1.45rem', marginBottom: 14 }}>
          Common Visible Skin Characteristics
        </h2>
        <div className="grid-2" style={{ gap: 16 }}>
          {VISIBLE_CHARACTERISTIC_GUIDE.map((item) => (
            <div key={item.pattern} className="soft-panel">
              <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: 8, marginBottom: 6 }}>
                <strong style={{ fontSize: '0.96rem' }}>{item.pattern}</strong>
                <button
                  type="button"
                  className="btn btn-secondary btn-sm"
                  onClick={() => onOpenBiologyTopic(item.biologyLink)}
                >
                  Biology Link
                </button>
              </div>
              <p style={{ fontSize: '0.86rem', marginBottom: 6 }}>
                <strong>Appearance:</strong> {item.appearance}
              </p>
              <p style={{ fontSize: '0.84rem', margin: 0, color: 'var(--text-muted)' }}>
                {item.notes}
              </p>
            </div>
          ))}
        </div>
      </section>

      {/* When to Seek Professional Assessment */}
      <section className="card" style={{ borderLeft: '4px solid var(--primary-green)' }}>
        <div style={{ display: 'flex', alignItems: 'center', gap: 10, marginBottom: 12 }}>
          <Stethoscope size={20} color="#527B69" />
          <h2 style={{ fontSize: '1.45rem', margin: 0 }}>
            When to Seek Professional Dermatological Assessment
          </h2>
        </div>
        <p style={{ fontSize: '0.9rem', marginBottom: 16 }}>
          Clinicians commonly recommend watching pigmented or persistent skin changes using the
          ABCDE framework. Promptly schedule an in-person exam if you notice any of these signs, or
          any spot that bleeds, crusts, hurts, or looks noticeably different from surrounding skin:
        </p>

        <div className="grid-3" style={{ gap: 12 }}>
          {SEEK_PROFESSIONAL_CRITERIA.map((item) => (
            <div key={item.code} className="soft-panel">
              <strong style={{ fontSize: '0.9rem', color: 'var(--primary-green)', display: 'block', marginBottom: 4 }}>
                {item.code}
              </strong>
              <span style={{ fontSize: '0.85rem', color: 'var(--text-body)' }}>{item.detail}</span>
            </div>
          ))}
        </div>
      </section>

      {/* AI Model Evaluation & Limitations (Strictly Authentic) */}
      <section className="card">
        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: 10, marginBottom: 16 }}>
          <div style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
            <Cpu size={20} color="#527B69" />
            <h2 style={{ fontSize: '1.45rem', margin: 0 }}>
              MobileNetV2 Training &amp; Evaluation Status
            </h2>
          </div>
            <span
              className={`badge ${
                modelStatus?.model_trained
                  ? 'badge-success'
                  : modelStatus?.status === 'load_failed'
                    ? 'badge-danger'
                    : 'badge-warning'
              }`}
            >
              {modelStatus?.model_trained ? (
                <>
                  <CheckCircle2 size={13} /> Trained &amp; Evaluated
                </>
              ) : modelStatus?.status === 'load_failed' ? (
                <>
                  <AlertCircle size={13} /> Model Load Failed
                </>
              ) : (
                <>
                  <AlertCircle size={13} /> Training Pending
                </>
              )}
            </span>
          </div>

          {!modelStatus?.model_trained ? (
            <div style={{ display: 'flex', flexDirection: 'column', gap: 16 }}>
              <div
                className="soft-panel"
                style={{
                  background:
                    modelStatus?.status === 'load_failed'
                      ? 'var(--status-danger-bg)'
                      : 'var(--status-warning-bg)',
                }}
              >
                <strong
                  style={{
                    color:
                      modelStatus?.status === 'load_failed'
                        ? 'var(--status-danger-text)'
                        : 'var(--status-warning-text)',
                    display: 'block',
                    marginBottom: 4,
                  }}
                >
                  {modelStatus?.status === 'load_failed'
                    ? 'Unable to Load Model Assets'
                    : 'No Trained Model Weights Present Yet'}
                </strong>
                <p
                  style={{
                    margin: 0,
                    fontSize: '0.88rem',
                    color:
                      modelStatus?.status === 'load_failed' ? 'var(--status-danger-text)' : '#6E4918',
                  }}
                >
                  {modelStatus?.message ||
                    'No fabricated accuracy numbers or synthetic test metrics are displayed. Run the leakage-free MobileNetV2 pipeline on a documented dataset (such as HAM10000, ISIC, or Fitzpatrick17k) to generate held-out test metrics.'}
                </p>
              </div>

            <div className="soft-panel">
              <div style={{ display: 'flex', alignItems: 'center', gap: 8, marginBottom: 8 }}>
                <Terminal size={16} color="#527B69" />
                <strong style={{ fontSize: '0.9rem' }}>Leakage-Free Training &amp; Evaluation Command</strong>
              </div>
              <pre
                className="mono"
                style={{
                  margin: 0,
                  padding: 12,
                  borderRadius: 10,
                  background: '#24342C',
                  color: '#EAF2ED',
                  overflowX: 'auto',
                  fontSize: '0.8rem',
                }}
              >
                {modelStatus?.training_command ||
                  'python -m ai.train --dataset-dir dataset/raw --dataset-name HAM10000 --metadata-csv dataset/raw/HAM10000_metadata.csv'}
              </pre>
            </div>
          </div>
        ) : (
          evaluation && (
            <div style={{ display: 'flex', flexDirection: 'column', gap: 18 }}>
              <div className="grid-4" style={{ gap: 12 }}>
                {[
                  ['Held-out Accuracy', `${(evaluation.overall_metrics.accuracy * 100).toFixed(1)}%`],
                  ['Balanced Accuracy', `${(evaluation.overall_metrics.balanced_accuracy * 100).toFixed(1)}%`],
                  ['Macro F1-Score', `${(evaluation.overall_metrics.macro_f1 * 100).toFixed(1)}%`],
                  ['Test Samples', evaluation.splits.test_samples],
                ].map(([label, val]) => (
                  <div key={label} className="soft-panel">
                    <div style={{ fontSize: '0.76rem', color: 'var(--text-muted)' }}>{label}</div>
                    <div className="mono" style={{ fontSize: '1.15rem', fontWeight: 700 }}>{val}</div>
                  </div>
                ))}
              </div>

              {evaluation.subgroup_fairness?.by_ita_skin_tone && (
                <div>
                  <strong style={{ fontSize: '0.94rem', display: 'block', marginBottom: 8 }}>
                    Subgroup Fairness Across ITA Skin Tone Bands (Held-Out Test Split)
                  </strong>
                  <div className="grid-3" style={{ gap: 10 }}>
                    {Object.entries(evaluation.subgroup_fairness.by_ita_skin_tone).map(([band, stats]) => (
                      <div key={band} className="soft-panel">
                        <div style={{ fontWeight: 600, fontSize: '0.84rem' }}>{band}</div>
                        <div className="mono" style={{ fontSize: '0.8rem', color: 'var(--text-muted)', marginTop: 4 }}>
                          n={stats.sample_count} · Acc {(stats.accuracy * 100).toFixed(1)}% · F1 {(stats.macro_f1 * 100).toFixed(1)}%
                        </div>
                      </div>
                    ))}
                  </div>
                </div>
              )}
            </div>
          )
        )}

        <div style={{ marginTop: 18, paddingTop: 16, borderTop: '1px solid var(--border-subtle)' }}>
          <div style={{ display: 'flex', alignItems: 'center', gap: 8, marginBottom: 8 }}>
            <ShieldAlert size={16} color="#527B69" />
            <strong style={{ fontSize: '0.94rem' }}>Documented Model Limitations &amp; Safety Scope</strong>
          </div>
          <ul style={{ margin: 0, paddingLeft: 18, display: 'flex', flexDirection: 'column', gap: 6, fontSize: '0.86rem', color: 'var(--text-body)' }}>
            {(modelStatus?.limitations || []).map((lim, idx) => (
              <li key={idx}>{lim}</li>
            ))}
          </ul>
        </div>
      </section>
    </div>
  );
}
