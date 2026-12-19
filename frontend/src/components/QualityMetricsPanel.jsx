import React from 'react';
import { AlertTriangle, CheckCircle2, Eye, Sun, XCircle } from 'lucide-react';

export default function QualityMetricsPanel({ quality }) {
  if (!quality) return null;

  const badgeClass =
    quality.quality_status === 'suitable'
      ? 'badge-success'
      : quality.quality_status === 'marginal'
        ? 'badge-warning'
        : 'badge-danger';

  const StatusIcon =
    quality.quality_status === 'suitable'
      ? CheckCircle2
      : quality.quality_status === 'marginal'
        ? AlertTriangle
        : XCircle;

  return (
    <div className="soft-panel">
      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: 10, marginBottom: 14 }}>
        <div>
          <strong style={{ fontSize: '0.95rem', display: 'block' }}>
            Photo Clarity &amp; Lighting Check
          </strong>
          <span style={{ fontSize: '0.8rem', color: 'var(--text-muted)' }}>
            Sharpness, exposure, contrast, and resolution checks run in your browser
          </span>
        </div>
        <span className={`badge ${badgeClass}`}>
          <StatusIcon size={14} />
          <span style={{ textTransform: 'capitalize' }}>
            {quality.quality_status} ({quality.quality_score}/100)
          </span>
        </span>
      </div>

      <div className="grid-4" style={{ gap: 10, marginBottom: 14 }}>
        <div style={{ background: '#fff', padding: '10px 12px', borderRadius: 10, border: '1px solid var(--border-subtle)' }}>
          <div style={{ fontSize: '0.74rem', color: 'var(--text-muted)' }}>Resolution</div>
          <div className="mono" style={{ fontWeight: 600 }}>{quality.width}×{quality.height}</div>
        </div>
        <div style={{ background: '#fff', padding: '10px 12px', borderRadius: 10, border: '1px solid var(--border-subtle)' }}>
          <div style={{ fontSize: '0.74rem', color: 'var(--text-muted)', display: 'flex', alignItems: 'center', gap: 4 }}>
            <Eye size={12} /> Sharpness (Laplacian)
          </div>
          <div className="mono" style={{ fontWeight: 600 }}>{quality.blur_variance}</div>
        </div>
        <div style={{ background: '#fff', padding: '10px 12px', borderRadius: 10, border: '1px solid var(--border-subtle)' }}>
          <div style={{ fontSize: '0.74rem', color: 'var(--text-muted)', display: 'flex', alignItems: 'center', gap: 4 }}>
            <Sun size={12} /> Mean Luminance L*
          </div>
          <div className="mono" style={{ fontWeight: 600 }}>{quality.mean_luminance}</div>
        </div>
        <div style={{ background: '#fff', padding: '10px 12px', borderRadius: 10, border: '1px solid var(--border-subtle)' }}>
          <div style={{ fontSize: '0.74rem', color: 'var(--text-muted)' }}>Contrast StdDev</div>
          <div className="mono" style={{ fontWeight: 600 }}>{quality.contrast_std}</div>
        </div>
      </div>

      {quality.issues && quality.issues.length > 0 && (
        <div style={{ marginBottom: 10 }}>
          <div style={{ fontSize: '0.8rem', fontWeight: 600, color: 'var(--status-danger-text)', marginBottom: 4 }}>
            Detected Quality Flags
          </div>
          <ul style={{ margin: 0, paddingLeft: 18, fontSize: '0.83rem', color: 'var(--text-body)' }}>
            {quality.issues.map((issue, idx) => (
              <li key={idx}>{issue}</li>
            ))}
          </ul>
        </div>
      )}

      {quality.recommendations && quality.recommendations.length > 0 && (
        <div>
          <div style={{ fontSize: '0.8rem', fontWeight: 600, color: 'var(--primary-green)', marginBottom: 4 }}>
            Guidance
          </div>
          <ul style={{ margin: 0, paddingLeft: 18, fontSize: '0.83rem', color: 'var(--text-body)' }}>
            {quality.recommendations.map((rec, idx) => (
              <li key={idx}>{rec}</li>
            ))}
          </ul>
        </div>
      )}
    </div>
  );
}
