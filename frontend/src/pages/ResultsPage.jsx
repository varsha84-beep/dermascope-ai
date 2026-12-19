import React, { useState } from 'react';
import {
  Activity,
  AlertTriangle,
  ArrowLeft,
  Camera,
  CheckCircle2,
  ChevronDown,
  Code2,
  Eye,
  HeartHandshake,
  HelpCircle,
  Info,
  Layers,
  Microscope,
  ShieldAlert,
  ShieldCheck,
  Sparkles,
  Stethoscope,
} from 'lucide-react';
import BiologyDiagram from '../components/BiologyDiagram';
import QualityMetricsPanel from '../components/QualityMetricsPanel';
import { getBiologyTopicById } from '../data/skinBiologyData';

const LEGACY_TECH_SNIPPETS = [
  'top probability',
  'normalized distribution entropy',
  'certainty gate',
  'only recognizes categories present in its training set',
];

function isCleanUserFeature(text) {
  if (!text) return false;
  const lower = String(text).toLowerCase();
  return !LEGACY_TECH_SNIPPETS.some((snippet) => lower.includes(snippet));
}

function getFriendlyConfidenceLabel(score, isTentative) {
  if (typeof score !== 'number') return null;
  if (isTentative) return 'Low / Tentative Match';
  if (score >= 0.65) return 'Strong Visual Match';
  if (score >= 0.4) return 'Moderate Visual Match';
  return 'Tentative Visual Match';
}

function SectionHeader({ icon: Icon, title, subtitle, badge }) {
  return (
    <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', gap: 12, marginBottom: 16, flexWrap: 'wrap' }}>
      <div style={{ display: 'flex', alignItems: 'flex-start', gap: 12 }}>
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
            border: '1px solid var(--border-strong)',
          }}
        >
          {Icon && <Icon size={18} color="#527B69" />}
        </div>
        <div>
          <h2 style={{ fontSize: '1.28rem', margin: 0 }}>{title}</h2>
          {subtitle && (
            <p style={{ fontSize: '0.85rem', color: 'var(--text-muted)', margin: '3px 0 0' }}>
              {subtitle}
            </p>
          )}
        </div>
      </div>
      {badge}
    </div>
  );
}

export default function ResultsPage({ report, onBackToScanner, onOpenBiologyTopic }) {
  const [imageView, setImageView] = useState('original'); // 'original' | 'focus'
  const [devImageView, setDevImageView] = useState('preprocessed'); // 'original' | 'preprocessed' | 'gradcam'

  if (!report) {
    return (
      <div className="card" style={{ textAlign: 'center', padding: 44 }}>
        <h2>No Analysis Selected</h2>
        <p>Upload a skin photograph in the AI Scanner or open a saved report from History.</p>
        <button type="button" className="btn btn-primary" onClick={onBackToScanner}>
          Go to AI Scanner
        </button>
      </div>
    );
  }

  const isPending = report.analysis_status === 'model_pending';
  const isUnsuitable =
    !isPending &&
    (report.quality?.quality_status === 'unsuitable' ||
      (!report.predicted_label && report.inconclusive) ||
      report.predicted_display_name === 'Inconclusive — Image Quality Unsuitable');
  const isTentative = !isPending && !isUnsuitable && Boolean(report.inconclusive);

  const alternatives = Array.isArray(report.alternatives) ? report.alternatives : [];
  const topAlt = alternatives[0] || null;

  // Derive a clean user-facing heading even for older history records
  const rawHeading = report.predicted_display_name || '';
  const isLegacyInconclusiveTitle = rawHeading.toLowerCase().startsWith('inconclusive');
  const primaryDisplayTitle = isPending
    ? 'Analysis Setup Pending'
    : isUnsuitable
      ? 'Clearer Photo Needed'
      : isTentative
        ? topAlt?.display_name || (!isLegacyInconclusiveTitle && rawHeading) || 'Mixed Visual Characteristics'
        : rawHeading || 'Skin Characteristic Observation';

  const primaryCategoryGroup =
    report.category_group && report.category_group !== 'Inconclusive'
      ? report.category_group
      : topAlt?.category_group || null;

  const secondaryAlternatives = alternatives.filter((alt, idx) => {
    if (idx === 0 && (alt.display_name === primaryDisplayTitle || alt.raw_label === report.predicted_label)) {
      return false;
    }
    return true;
  }).slice(0, 3);

  const confidenceLabel = getFriendlyConfidenceLabel(report.confidence_score, isTentative);

  const activeUserImageSrc =
    imageView === 'focus' && report.images?.gradcam_url
      ? report.images.gradcam_url
      : report.images?.original_url;

  const activeDevImageSrc =
    devImageView === 'gradcam' && report.images?.gradcam_url
      ? report.images.gradcam_url
      : devImageView === 'preprocessed' && report.images?.preprocessed_url
        ? report.images.preprocessed_url
        : report.images?.original_url;

  // Clean user-facing "What We Observed" bullets
  const rawObservedFeatures = (report.what_is_happening?.observed_features || []).filter(isCleanUserFeature);
  const observedFeatures =
    rawObservedFeatures.length > 0
      ? rawObservedFeatures
      : isUnsuitable
        ? report.quality?.issues || ['The uploaded photograph lacked enough clarity or lighting balance for reliable pattern inspection.']
        : isTentative && topAlt
          ? [`Visual cues partially resemble ${topAlt.display_name}, alongside overlapping surface traits.`]
          : report.pattern_explanation
            ? [report.pattern_explanation]
            : [];

  const whatIsHappening = {
    overview: isPending
      ? 'Image quality checks completed, and pattern observations will appear once the trained model is active.'
      : isUnsuitable
        ? 'The photo could not be analyzed reliably because lighting, focus, or resolution made surface details hard to distinguish.'
        : isTentative
          ? `This image shows overlapping visual features. The closest visual resemblance is ${primaryDisplayTitle}, presented here tentatively for educational context rather than as a firm match.`
          : report.what_is_happening?.overview ||
            report.pattern_explanation ||
            'Visual surface patterns were evaluated to highlight potential skin characteristics.',
    biological_process:
      report.what_is_happening?.biological_process ||
      'Skin appearance reflects interactions across the outer epidermis, melanin pigment distribution, barrier lipids, and tiny blood vessels in the upper dermis.',
  };

  const contributingFactors = report.contributing_factors || {
    distinction_note:
      'A single photograph cannot determine internal triggers or confirm a diagnosis; the factors below describe general skin biology.',
    factors: [],
  };

  const careMeasures =
    report.recommended_care_measures && report.recommended_care_measures.length > 0
      ? report.recommended_care_measures
      : (report.next_step_guidance || []).map((step, idx) => ({
          title: `General Care Tip ${idx + 1}`,
          detail: step,
        }));

  const biologyTopicIds =
    report.biological_explanation?.topics || report.biology_topics || ['epidermis', 'dermis', 'skin-barrier'];

  const assessment = report.professional_assessment || {
    level: isTentative || isUnsuitable ? 'inconclusive_retake' : 'monitor_closely',
    title: isUnsuitable
      ? 'Retake Photo or Consult a Clinician'
      : isTentative
        ? 'Tentative Observation — Clinical Review or Retake Advised'
        : 'Observe & Monitor Changes',
    summary:
      'Monitor this skin area over time under natural lighting and consult a qualified healthcare professional if you notice persistent change or symptoms.',
    watch_signs: [],
    medical_disclaimer:
      'Educational visual observation only — photographs cannot diagnose or rule out medical conditions.',
  };

  const assessmentStyles = (() => {
    switch (assessment.level) {
      case 'recommended':
        return {
          bg: 'var(--status-warning-bg)',
          border: 'rgba(141, 91, 28, 0.28)',
          badgeClass: 'badge-warning',
          badgeLabel: 'Professional Review Recommended',
          textColor: '#6E4918',
        };
      case 'routine_observation':
        return {
          bg: '#F4F8F5',
          border: 'var(--border-strong)',
          badgeClass: 'badge-success',
          badgeLabel: 'Routine Observation',
          textColor: 'var(--text-body)',
        };
      case 'inconclusive_retake':
      case 'retake_recommended':
        return {
          bg: 'var(--status-warning-bg)',
          border: 'rgba(141, 91, 28, 0.24)',
          badgeClass: 'badge-warning',
          badgeLabel: isUnsuitable ? 'Clearer Photo Needed' : 'Tentative — Review Recommended',
          textColor: '#6E4918',
        };
      default:
        return {
          bg: 'var(--status-info-bg)',
          border: 'rgba(44, 85, 107, 0.22)',
          badgeClass: 'badge-info',
          badgeLabel: 'Supportive Care & Monitoring',
          textColor: 'var(--status-info-text)',
        };
    }
  })();

  return (
    <div className="animate-in" style={{ display: 'flex', flexDirection: 'column', gap: 22 }}>
      {/* Top Navigation & Session Pill */}
      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: 12 }}>
        <button type="button" className="btn btn-ghost btn-sm" onClick={onBackToScanner}>
          <ArrowLeft size={16} /> Back to AI Scanner
        </button>
        <div style={{ display: 'flex', gap: 8, alignItems: 'center', flexWrap: 'wrap' }}>
          <span className="mono" style={{ fontSize: '0.78rem', color: 'var(--text-muted)' }}>
            {new Date(report.created_at).toLocaleString()}
          </span>
          <span
            className={`badge ${report.saved_to_history ? 'badge-sage' : 'badge-info'}`}
            title={
              report.saved_to_history
                ? 'Stored locally in this browser only (not synced across devices)'
                : 'Not saved to browser history'
            }
          >
            {report.saved_to_history ? 'Saved in This Browser' : 'Session Only'}
          </span>
        </div>
      </div>

      {report.storage_warning && (
        <div
          className="soft-panel"
          style={{
            display: 'flex',
            alignItems: 'center',
            gap: 10,
            background: 'var(--status-warning-bg)',
            borderColor: 'rgba(141, 91, 28, 0.25)',
            color: 'var(--status-warning-text)',
            fontSize: '0.86rem',
          }}
        >
          <AlertTriangle size={16} style={{ flexShrink: 0 }} />
          <span>{report.storage_warning}</span>
        </div>
      )}

      {/* 1. Primary Summary Card */}
      <section
        className="card"
        style={{
          borderLeft: `4px solid ${isUnsuitable || isTentative ? '#C58B43' : 'var(--primary-green)'}`,
          background: 'linear-gradient(135deg, #FFFFFF 0%, #F8FBF8 100%)',
        }}
      >
        <div className="grid-2" style={{ gap: 26, alignItems: 'start' }}>
          {/* Left: Primary Finding, Confidence, Alternatives */}
          <div style={{ display: 'flex', flexDirection: 'column', gap: 14 }}>
            <div style={{ display: 'flex', flexWrap: 'wrap', alignItems: 'center', gap: 8 }}>
              {isPending ? (
                <span className="badge badge-warning">
                  <AlertTriangle size={13} /> Model Setup Pending
                </span>
              ) : isUnsuitable ? (
                <span className="badge badge-warning">
                  <Camera size={13} /> Photo Quality Check
                </span>
              ) : isTentative ? (
                <span className="badge badge-warning">
                  <Info size={13} /> Tentative Observation (Uncertain)
                </span>
              ) : (
                <span className="badge badge-success">
                  <CheckCircle2 size={13} /> Supported Characteristic Identified
                </span>
              )}

              {primaryCategoryGroup && !isUnsuitable && !isPending && (
                <span className="badge badge-sage">{primaryCategoryGroup}</span>
              )}
            </div>

            <div>
              {isTentative && (
                <span
                  style={{
                    fontSize: '0.8rem',
                    fontWeight: 600,
                    color: '#8D5B1C',
                    textTransform: 'uppercase',
                    letterSpacing: '0.04em',
                    display: 'block',
                    marginBottom: 4,
                  }}
                >
                  Closest Visual Pattern (Tentative)
                </span>
              )}
              <h1 style={{ fontSize: 'clamp(1.6rem, 2.5vw, 2.05rem)', margin: 0 }}>
                {primaryDisplayTitle}
              </h1>
            </div>

            {isUnsuitable ? (
              <div
                className="soft-panel"
                style={{
                  background: 'var(--status-warning-bg)',
                  borderColor: 'rgba(141, 91, 28, 0.24)',
                }}
              >
                <p style={{ margin: '0 0 10px', fontSize: '0.92rem', color: '#6E4918' }}>
                  We paused automated analysis so you are not shown unreliable results. Please retake a crisp, well-lit close-up in natural daylight.
                </p>
                <button type="button" className="btn btn-primary btn-sm" onClick={onBackToScanner}>
                  <Camera size={15} /> Upload a Clearer Photo
                </button>
              </div>
            ) : (
              <p style={{ fontSize: '0.96rem', margin: 0 }}>
                {isTentative
                  ? 'Surface features overlapped across more than one skin characteristic, so this result should be treated as tentative rather than a firm match.'
                  : report.pattern_explanation}
              </p>
            )}

            {/* Simple Confidence Indicator */}
            {typeof report.confidence_score === 'number' && !isUnsuitable && (
              <div className="soft-panel" style={{ padding: '14px 16px' }}>
                <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 8, gap: 10 }}>
                  <span style={{ fontSize: '0.86rem', fontWeight: 600, color: 'var(--text-dark)' }}>
                    {confidenceLabel}
                  </span>
                  <span className="badge badge-sage mono" style={{ fontSize: '0.78rem' }}>
                    {Math.round(report.confidence_score * 100)}%
                  </span>
                </div>
                <div className="bar-track" style={{ height: 8 }}>
                  <div
                    className="bar-fill"
                    style={{
                      width: `${Math.min(100, Math.max(4, Math.round(report.confidence_score * 100)))}%`,
                      background: isTentative
                        ? 'linear-gradient(90deg, #C58B43, #DDB074)'
                        : undefined,
                    }}
                  />
                </div>
                {isTentative && (
                  <p style={{ fontSize: '0.8rem', color: 'var(--text-muted)', margin: '8px 0 0' }}>
                    For a stronger read, try a sharp close-up in soft natural daylight or consult a clinician for an in-person look.
                  </p>
                )}
              </div>
            )}

            {/* Alternative Predictions */}
            {secondaryAlternatives.length > 0 && !isUnsuitable && (
              <div>
                <span
                  style={{
                    fontSize: '0.82rem',
                    fontWeight: 600,
                    color: 'var(--text-muted)',
                    display: 'block',
                    marginBottom: 8,
                  }}
                >
                  Other Possible Characteristics
                </span>
                <div style={{ display: 'flex', flexDirection: 'column', gap: 8 }}>
                  {secondaryAlternatives.map((alt) => (
                    <div
                      key={alt.raw_label}
                      style={{
                        display: 'flex',
                        justifyContent: 'space-between',
                        alignItems: 'center',
                        gap: 12,
                        padding: '9px 12px',
                        borderRadius: 10,
                        background: '#F4F7F4',
                        border: '1px solid var(--border-subtle)',
                      }}
                    >
                      <div>
                        <div style={{ fontSize: '0.88rem', fontWeight: 600, color: 'var(--text-dark)' }}>
                          {alt.display_name}
                        </div>
                        <div style={{ fontSize: '0.75rem', color: 'var(--text-muted)' }}>
                          {alt.category_group}
                        </div>
                      </div>
                      <span className="mono" style={{ fontSize: '0.8rem', color: 'var(--primary-green)', fontWeight: 600 }}>
                        {Math.round(alt.confidence * 100)}%
                      </span>
                    </div>
                  ))}
                </div>
              </div>
            )}

            {/* User-Reported Symptoms */}
            {report.reported_symptoms && report.reported_symptoms.length > 0 && (
              <div>
                <span style={{ fontSize: '0.8rem', fontWeight: 600, color: 'var(--text-muted)', display: 'block', marginBottom: 6 }}>
                  Symptoms You Noted
                </span>
                <div style={{ display: 'flex', flexWrap: 'wrap', gap: 6 }}>
                  {report.reported_symptoms.map((sym) => (
                    <span key={sym.key} className="badge badge-warning">
                      {sym.label}
                    </span>
                  ))}
                </div>
              </div>
            )}
          </div>

          {/* Right: Clean Photo Preview */}
          <div className="soft-panel" style={{ padding: 16 }}>
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 12, flexWrap: 'wrap', gap: 8 }}>
              <strong style={{ fontSize: '0.92rem' }}>Uploaded Photo</strong>
              {report.gradcam_supported && report.images?.gradcam_url && (
                <div style={{ display: 'flex', gap: 6 }}>
                  <button
                    type="button"
                    className={`btn btn-sm ${imageView === 'original' ? 'btn-primary' : 'btn-secondary'}`}
                    onClick={() => setImageView('original')}
                  >
                    <Eye size={13} /> Photo
                  </button>
                  <button
                    type="button"
                    className={`btn btn-sm ${imageView === 'focus' ? 'btn-primary' : 'btn-secondary'}`}
                    onClick={() => setImageView('focus')}
                  >
                    <Sparkles size={13} /> Focus Area
                  </button>
                </div>
              )}
            </div>

            <div
              style={{
                background: '#EBF0EC',
                borderRadius: 12,
                overflow: 'hidden',
                border: '1px solid var(--border-subtle)',
                minHeight: 240,
                display: 'grid',
                placeItems: 'center',
              }}
            >
              {activeUserImageSrc ? (
                <img
                  src={activeUserImageSrc}
                  alt={imageView === 'focus' ? 'Highlighted skin focus region' : 'Uploaded skin photo'}
                  style={{ maxHeight: 320, maxWidth: '100%', objectFit: 'contain', display: 'block' }}
                />
              ) : (
                <span style={{ color: 'var(--text-muted)' }}>Photo preview unavailable</span>
              )}
            </div>

            <p style={{ margin: '10px 0 0', fontSize: '0.8rem', color: 'var(--text-muted)' }}>
              {imageView === 'focus'
                ? 'Warm highlights show which areas of the image most influenced the visual observation.'
                : 'Location and device metadata were stripped automatically for privacy.'}
            </p>
          </div>
        </div>
      </section>

      {/* 2. What We Observed & 3. What Could Be Happening? */}
      <div className="grid-2" style={{ alignItems: 'start' }}>
        <section className="card">
          <SectionHeader
            icon={Eye}
            title="What We Observed"
            subtitle="Visible color, texture, and pattern cues seen in your photograph"
          />

          {observedFeatures.length > 0 ? (
            <ul
              style={{
                margin: 0,
                paddingLeft: 18,
                display: 'flex',
                flexDirection: 'column',
                gap: 10,
                fontSize: '0.91rem',
                color: 'var(--text-body)',
              }}
            >
              {observedFeatures.map((feat, idx) => (
                <li key={idx}>{feat}</li>
              ))}
            </ul>
          ) : (
            <p style={{ fontSize: '0.9rem', color: 'var(--text-muted)', margin: 0 }}>
              Detailed visual cues will appear once a clear, focused close-up is analyzed.
            </p>
          )}

          {isUnsuitable && report.quality?.recommendations?.length > 0 && (
            <div className="soft-panel" style={{ marginTop: 14, padding: '12px 14px' }}>
              <strong style={{ fontSize: '0.85rem', color: 'var(--primary-green)', display: 'block', marginBottom: 6 }}>
                Tips for a Clearer Photo
              </strong>
              <ul style={{ margin: 0, paddingLeft: 18, fontSize: '0.85rem', color: 'var(--text-body)', display: 'flex', flexDirection: 'column', gap: 4 }}>
                {report.quality.recommendations.map((rec, idx) => (
                  <li key={idx}>{rec}</li>
                ))}
              </ul>
            </div>
          )}
        </section>

        <section className="card">
          <SectionHeader
            icon={HelpCircle}
            title="What Could Be Happening?"
            subtitle="Plain-language biological mechanisms behind this visual pattern"
          />

          <p style={{ fontSize: '0.93rem', marginBottom: 14 }}>{whatIsHappening.overview}</p>

          <div
            style={{
              background: '#F4F7F4',
              borderLeft: '3px solid var(--primary-green)',
              borderRadius: '0 10px 10px 0',
              padding: '12px 14px',
            }}
          >
            <strong style={{ fontSize: '0.85rem', display: 'block', marginBottom: 4 }}>
              Biological Mechanism
            </strong>
            <p style={{ fontSize: '0.88rem', margin: 0 }}>{whatIsHappening.biological_process}</p>
          </div>
        </section>
      </div>

      {/* 4. Possible Contributing Factors */}
      <section className="card">
        <SectionHeader
          icon={Activity}
          title="Possible Contributing Factors"
          subtitle="Scientifically supported mechanisms — a photograph alone cannot confirm a root cause"
        />

        {contributingFactors.distinction_note && (
          <div
            className="soft-panel"
            style={{
              background: 'var(--status-info-bg)',
              borderColor: 'rgba(44, 85, 107, 0.2)',
              marginBottom: 14,
              padding: '11px 15px',
            }}
          >
            <p style={{ margin: 0, fontSize: '0.86rem', color: 'var(--status-info-text)' }}>
              <strong>Helpful Context:</strong> {contributingFactors.distinction_note}
            </p>
          </div>
        )}

        {contributingFactors.factors && contributingFactors.factors.length > 0 ? (
          <div className="grid-2" style={{ gap: 12 }}>
            {contributingFactors.factors.map((item, idx) => (
              <div key={idx} className="soft-panel" style={{ padding: '14px 16px' }}>
                <strong style={{ fontSize: '0.92rem', display: 'block', marginBottom: 4 }}>
                  {item.factor}
                </strong>
                <p style={{ fontSize: '0.86rem', margin: 0 }}>{item.mechanism}</p>
              </div>
            ))}
          </div>
        ) : (
          <p style={{ fontSize: '0.88rem', color: 'var(--text-muted)', margin: 0 }}>
            Contributing factors are displayed once an image passes photo clarity checks.
          </p>
        )}
      </section>

      {/* 5. Recommended Care Measures */}
      <section className="card">
        <SectionHeader
          icon={HeartHandshake}
          title="Recommended Care Measures"
          subtitle="Safe, general educational skin hygiene and barrier-supportive habits"
        />

        <div className="grid-2" style={{ gap: 12 }}>
          {careMeasures.map((measure, idx) => (
            <div key={idx} className="soft-panel" style={{ padding: '14px 16px' }}>
              <div style={{ display: 'flex', alignItems: 'center', gap: 8, marginBottom: 5 }}>
                <ShieldCheck size={16} color="#527B69" style={{ flexShrink: 0 }} />
                <strong style={{ fontSize: '0.93rem' }}>{measure.title}</strong>
              </div>
              <p style={{ fontSize: '0.86rem', margin: 0 }}>{measure.detail}</p>
            </div>
          ))}
        </div>
      </section>

      {/* 6. Understand Your Skin (Biology Explorer Connection) */}
      <section className="card" style={{ display: 'flex', flexDirection: 'column', gap: 18 }}>
        <SectionHeader
          icon={Microscope}
          title="Understand Your Skin"
          subtitle="Explore the skin layers and cellular structures connected to this observation"
        />

        {report.biological_explanation?.summary && (
          <p style={{ fontSize: '0.94rem', margin: 0 }}>{report.biological_explanation.summary}</p>
        )}

        <div className="grid-2" style={{ gap: 14, alignItems: 'start' }}>
          <div style={{ display: 'flex', flexDirection: 'column', gap: 10 }}>
            {biologyTopicIds.map((topicId) => {
              const topic = getBiologyTopicById(topicId);
              return (
                <div
                  key={topic.id}
                  className="soft-panel"
                  style={{ display: 'flex', flexDirection: 'column', gap: 8 }}
                >
                  <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: 10 }}>
                    <div>
                      <strong style={{ fontSize: '0.96rem', display: 'block' }}>{topic.name}</strong>
                      <span style={{ fontSize: '0.78rem', color: 'var(--text-muted)' }}>
                        {topic.layerTag} · {topic.depthRange}
                      </span>
                    </div>
                    <button
                      type="button"
                      className="btn btn-secondary btn-sm"
                      onClick={() => onOpenBiologyTopic(topic.id)}
                    >
                      Open in Biology Explorer
                    </button>
                  </div>
                  <p style={{ fontSize: '0.84rem', margin: 0 }}>{topic.definition}</p>
                </div>
              );
            })}
          </div>

          <BiologyDiagram
            highlightedTopicIds={biologyTopicIds}
            onSelectTopic={onOpenBiologyTopic}
            title="Skin Structures Involved"
            subtitle="Click any highlighted structure to explore it in the Biology Explorer"
          />
        </div>
      </section>

      {/* 7. When Professional Assessment Is Recommended */}
      <section
        className="card"
        style={{
          background: assessmentStyles.bg,
          borderColor: assessmentStyles.border,
        }}
      >
        <SectionHeader
          icon={Stethoscope}
          title="When to See a Healthcare Professional"
          subtitle="Guidance tailored to your observation and any symptoms you noted"
          badge={<span className={`badge ${assessmentStyles.badgeClass}`}>{assessmentStyles.badgeLabel}</span>}
        />

        <strong style={{ fontSize: '1.02rem', display: 'block', marginBottom: 6 }}>
          {assessment.title}
        </strong>
        <p style={{ fontSize: '0.93rem', color: assessmentStyles.textColor, marginBottom: 14 }}>
          {assessment.summary}
        </p>

        {assessment.watch_signs && assessment.watch_signs.length > 0 && (
          <div className="soft-panel" style={{ background: '#FFFFFF', marginBottom: 14 }}>
            <strong style={{ fontSize: '0.86rem', display: 'block', marginBottom: 6 }}>
              Signs That Warrant an In-Person Exam
            </strong>
            <ul style={{ margin: 0, paddingLeft: 18, display: 'flex', flexDirection: 'column', gap: 5, fontSize: '0.86rem', color: 'var(--text-body)' }}>
              {assessment.watch_signs.map((sign, idx) => (
                <li key={idx}>{sign}</li>
              ))}
            </ul>
          </div>
        )}

        <div
          style={{
            padding: '10px 14px',
            borderRadius: 10,
            background: 'rgba(255, 255, 255, 0.78)',
            border: '1px solid var(--border-subtle)',
            display: 'flex',
            gap: 9,
            alignItems: 'center',
          }}
        >
          <ShieldAlert size={16} color="#527B69" style={{ flexShrink: 0 }} />
          <span style={{ fontSize: '0.82rem', color: 'var(--text-body)' }}>
            {assessment.medical_disclaimer}
          </span>
        </div>
      </section>

      {/* Optional Developer-Only Section (Collapsed by Default) */}
      <details
        className="card"
        style={{
          padding: '18px 22px',
          background: '#F9FBF9',
          borderStyle: 'dashed',
        }}
      >
        <summary
          style={{
            cursor: 'pointer',
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'space-between',
            gap: 12,
            fontWeight: 600,
            color: 'var(--text-muted)',
            fontSize: '0.92rem',
            listStyle: 'none',
          }}
        >
          <span style={{ display: 'inline-flex', alignItems: 'center', gap: 8 }}>
            <Code2 size={16} color="#527B69" />
            <span>Model Information (Developer Details)</span>
          </span>
          <span style={{ display: 'inline-flex', alignItems: 'center', gap: 4, fontSize: '0.8rem' }}>
            Expand technical telemetry <ChevronDown size={15} />
          </span>
        </summary>

        <div style={{ marginTop: 20, display: 'flex', flexDirection: 'column', gap: 20 }}>
          {/* Technical Telemetry Summary */}
          <div className="grid-4" style={{ gap: 12 }}>
            <div className="soft-panel" style={{ padding: '12px 14px' }}>
              <div style={{ fontSize: '0.74rem', color: 'var(--text-muted)' }}>Pipeline Status</div>
              <div className="mono" style={{ fontWeight: 600 }}>{report.analysis_status}</div>
            </div>
            <div className="soft-panel" style={{ padding: '12px 14px' }}>
              <div style={{ fontSize: '0.74rem', color: 'var(--text-muted)' }}>Top Probability</div>
              <div className="mono" style={{ fontWeight: 600 }}>
                {typeof report.confidence_score === 'number'
                  ? `${(report.confidence_score * 100).toFixed(2)}%`
                  : 'N/A'}
              </div>
            </div>
            <div className="soft-panel" style={{ padding: '12px 14px' }}>
              <div style={{ fontSize: '0.74rem', color: 'var(--text-muted)' }}>Normalized Entropy</div>
              <div className="mono" style={{ fontWeight: 600 }}>
                {typeof report.normalized_entropy === 'number'
                  ? report.normalized_entropy.toFixed(4)
                  : 'N/A'}
              </div>
            </div>
            <div className="soft-panel" style={{ padding: '12px 14px' }}>
              <div style={{ fontSize: '0.74rem', color: 'var(--text-muted)' }}>Certainty Gate</div>
              <div className="mono" style={{ fontWeight: 600 }}>
                {typeof report.confidence_threshold === 'number'
                  ? `${(report.confidence_threshold * 100).toFixed(0)}%`
                  : 'Configured in metadata'}
              </div>
            </div>
          </div>

          {report.inconclusive_reason && (
            <div className="soft-panel" style={{ padding: '12px 14px' }}>
              <div style={{ fontSize: '0.76rem', color: 'var(--text-muted)', marginBottom: 4 }}>
                Decision / Gate Reason
              </div>
              <div className="mono" style={{ fontSize: '0.82rem' }}>{report.inconclusive_reason}</div>
            </div>
          )}

          {/* Grad-CAM & CLAHE Preprocessing + Class Probability Breakdown */}
          <div className="grid-2" style={{ alignItems: 'start' }}>
            <div className="soft-panel">
              <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 12, flexWrap: 'wrap', gap: 8 }}>
                <strong style={{ fontSize: '0.9rem' }}>Preprocessing &amp; Grad-CAM Debug</strong>
                <div style={{ display: 'flex', gap: 6, flexWrap: 'wrap' }}>
                  <button
                    type="button"
                    className={`btn btn-sm ${devImageView === 'original' ? 'btn-primary' : 'btn-secondary'}`}
                    onClick={() => setDevImageView('original')}
                  >
                    Original
                  </button>
                  <button
                    type="button"
                    className={`btn btn-sm ${devImageView === 'preprocessed' ? 'btn-primary' : 'btn-secondary'}`}
                    onClick={() => setDevImageView('preprocessed')}
                    disabled={!report.images?.preprocessed_url}
                  >
                    <Layers size={13} /> 224×224 CLAHE
                  </button>
                  <button
                    type="button"
                    className={`btn btn-sm ${devImageView === 'gradcam' ? 'btn-primary' : 'btn-secondary'}`}
                    onClick={() => setDevImageView('gradcam')}
                    disabled={!report.gradcam_supported || !report.images?.gradcam_url}
                  >
                    Grad-CAM Map
                  </button>
                </div>
              </div>

              <div
                style={{
                  background: '#EEF2EE',
                  borderRadius: 10,
                  overflow: 'hidden',
                  border: '1px solid var(--border-subtle)',
                  minHeight: 200,
                  display: 'grid',
                  placeItems: 'center',
                }}
              >
                {activeDevImageSrc ? (
                  <img
                    src={activeDevImageSrc}
                    alt={`Developer ${devImageView} view`}
                    style={{ maxHeight: 260, maxWidth: '100%', objectFit: 'contain', display: 'block' }}
                  />
                ) : (
                  <span style={{ color: 'var(--text-muted)' }}>Preview unavailable</span>
                )}
              </div>

              <div className="mono" style={{ marginTop: 10, fontSize: '0.76rem', color: 'var(--text-muted)' }}>
                {report.gradcam_layer
                  ? `Target layer: ${report.gradcam_layer}`
                  : 'Grad-CAM layer unavailable for this entry.'}
              </div>
            </div>

            <div className="soft-panel">
              <strong style={{ fontSize: '0.9rem', display: 'block', marginBottom: 10 }}>
                Raw Softmax Class Probabilities
              </strong>
              {alternatives.length > 0 ? (
                <div style={{ display: 'flex', flexDirection: 'column', gap: 10 }}>
                  {alternatives.map((alt) => (
                    <div key={alt.raw_label}>
                      <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: '0.82rem', marginBottom: 4, gap: 8 }}>
                        <span>
                          {alt.display_name}{' '}
                          <code className="mono" style={{ fontSize: '0.74rem', color: 'var(--text-muted)' }}>
                            ({alt.raw_label})
                          </code>
                        </span>
                        <span className="mono">{(alt.confidence * 100).toFixed(2)}%</span>
                      </div>
                      <div className="bar-track" style={{ height: 7 }}>
                        <div className="bar-fill" style={{ width: `${Math.round(alt.confidence * 100)}%` }} />
                      </div>
                    </div>
                  ))}
                </div>
              ) : (
                <p style={{ fontSize: '0.84rem', color: 'var(--text-muted)', margin: 0 }}>
                  No softmax class probabilities were computed.
                </p>
              )}
            </div>
          </div>

          <QualityMetricsPanel quality={report.quality} />

          {report.supported_categories && report.supported_categories.length > 0 && (
            <div className="soft-panel">
              <div style={{ fontSize: '0.82rem', fontWeight: 600, color: 'var(--text-muted)', marginBottom: 8 }}>
                Active Model Scope ({report.supported_categories.length} trained classes)
              </div>
              <div style={{ display: 'flex', flexWrap: 'wrap', gap: 6 }}>
                {report.supported_categories.map((cat) => (
                  <span key={cat.key} className="badge badge-sage" style={{ fontSize: '0.74rem' }}>
                    {cat.display_name} ({cat.raw_label})
                  </span>
                ))}
              </div>
            </div>
          )}
        </div>
      </details>
    </div>
  );
}
