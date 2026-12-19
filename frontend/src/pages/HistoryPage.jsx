import React, { useState } from 'react';
import { AlertCircle, Eye, History, Lock, RefreshCw, ScanSearch, Trash2 } from 'lucide-react';

export default function HistoryPage({
  historyItems,
  loading,
  storageError = '',
  onRefresh,
  onViewReport,
  onDeleteReport,
  onClearAll,
  onGoToScanner,
}) {
  const [deletingId, setDeletingId] = useState(null);
  const [confirmClear, setConfirmClear] = useState(false);

  const handleDelete = async (id) => {
    setDeletingId(id);
    try {
      await onDeleteReport(id);
    } finally {
      setDeletingId(null);
    }
  };

  return (
    <div className="animate-in" style={{ display: 'flex', flexDirection: 'column', gap: 24 }}>
      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-end', flexWrap: 'wrap', gap: 14 }}>
        <div>
          <span className="badge badge-sage" style={{ marginBottom: 10 }}>
            <History size={13} /> Saved in This Browser Only
          </span>
          <h1 style={{ fontSize: '2.1rem', marginBottom: 8 }}>Analysis History</h1>
          <p style={{ maxWidth: 660, margin: 0 }}>
            Review reports you chose to keep on this device, inspect photo clarity details, or
            permanently remove any saved scan from this browser at any time.
          </p>
        </div>

        <div style={{ display: 'flex', gap: 10, flexWrap: 'wrap' }}>
          <button type="button" className="btn btn-secondary btn-sm" onClick={onRefresh} disabled={loading}>
            <RefreshCw size={14} /> Refresh
          </button>
          {historyItems.length > 0 && !confirmClear && (
            <button
              type="button"
              className="btn btn-danger btn-sm"
              onClick={() => setConfirmClear(true)}
            >
              <Trash2 size={14} /> Clear All
            </button>
          )}
          {confirmClear && (
            <div style={{ display: 'flex', gap: 6, alignItems: 'center' }}>
              <button
                type="button"
                className="btn btn-danger btn-sm"
                onClick={async () => {
                  await onClearAll();
                  setConfirmClear(false);
                }}
              >
                Confirm Erase All
              </button>
              <button
                type="button"
                className="btn btn-ghost btn-sm"
                onClick={() => setConfirmClear(false)}
              >
                Cancel
              </button>
            </div>
          )}
        </div>
      </div>

      <div
        className="soft-panel"
        style={{ display: 'flex', alignItems: 'center', gap: 10, padding: '12px 16px' }}
      >
        <Lock size={16} color="#527B69" style={{ flexShrink: 0 }} />
        <span style={{ fontSize: '0.85rem', color: 'var(--text-body)' }}>
          Your saved photos and reports stay privately inside this browser&apos;s local storage and are
          never uploaded to an external server or synced across devices. Clearing site data or using a
          different browser starts a separate history.
        </span>
      </div>

      {storageError && (
        <div
          className="card"
          role="alert"
          style={{
            background: 'var(--status-danger-bg)',
            borderColor: 'rgba(180, 35, 24, 0.25)',
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'space-between',
            flexWrap: 'wrap',
            gap: 12,
            padding: '14px 18px',
          }}
        >
          <div style={{ display: 'flex', alignItems: 'center', gap: 10, color: 'var(--status-danger-text)' }}>
            <AlertCircle size={18} style={{ flexShrink: 0 }} />
            <span style={{ fontSize: '0.88rem' }}>{storageError}</span>
          </div>
          <button type="button" className="btn btn-secondary btn-sm" onClick={onRefresh}>
            <RefreshCw size={14} /> Retry
          </button>
        </div>
      )}

      {historyItems.length === 0 ? (
        <div className="card" style={{ textAlign: 'center', padding: 48 }}>
          <h3 style={{ fontSize: '1.35rem', marginBottom: 8 }}>No Saved Reports in This Browser</h3>
          <p style={{ maxWidth: 480, margin: '0 auto 20px' }}>
            {storageError
              ? 'Local browser storage is currently unavailable, so saved reports cannot be listed here. You can still run scans in session-only mode.'
              : 'Upload a photo in the AI Scanner with history saving enabled to keep a private copy in this browser. Saved reports are not synced to other devices.'}
          </p>
          <button type="button" className="btn btn-primary" onClick={onGoToScanner}>
            <ScanSearch size={17} /> Start Skin Analysis
          </button>
        </div>
      ) : (
        <div className="grid-3">
          {historyItems.map((item) => (
            <div
              key={item.id}
              className="card card-interactive"
              style={{ padding: 18, display: 'flex', flexDirection: 'column', gap: 14 }}
            >
              <div
                style={{
                  height: 170,
                  borderRadius: 12,
                  overflow: 'hidden',
                  background: '#EDF2EE',
                  border: '1px solid var(--border-subtle)',
                  display: 'grid',
                  placeItems: 'center',
                }}
              >
                {item.images?.original_url ? (
                  <img
                    src={item.images.original_url}
                    alt="Saved skin observation"
                    style={{ width: '100%', height: '100%', objectFit: 'cover' }}
                  />
                ) : (
                  <span style={{ fontSize: '0.82rem', color: 'var(--text-muted)' }}>No preview</span>
                )}
              </div>

              <div>
                <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: 8, marginBottom: 6 }}>
                  <span
                    className={`badge ${
                      item.analysis_status === 'completed'
                        ? 'badge-success'
                        : 'badge-warning'
                    }`}
                  >
                    {item.analysis_status === 'model_pending'
                      ? 'Setup Pending'
                      : item.inconclusive
                        ? item.predicted_label
                          ? 'Tentative'
                          : 'Photo Check'
                        : 'Observed'}
                  </span>
                  <span className="mono" style={{ fontSize: '0.76rem', color: 'var(--text-muted)' }}>
                    Q: {item.quality?.quality_score}/100
                  </span>
                </div>

                <h3 style={{ fontSize: '1.08rem', marginBottom: 4 }}>
                  {item.predicted_display_name &&
                  !item.predicted_display_name.toLowerCase().startsWith('inconclusive')
                    ? item.predicted_display_name
                    : item.alternatives?.[0]?.display_name || 'Clearer Photo Needed'}
                </h3>
                <div style={{ fontSize: '0.8rem', color: 'var(--text-muted)' }}>
                  {new Date(item.created_at).toLocaleString()}
                </div>

                {typeof item.confidence_score === 'number' && (
                  <div style={{ marginTop: 8, fontSize: '0.84rem' }}>
                    Confidence:{' '}
                    <strong className="mono">{(item.confidence_score * 100).toFixed(1)}%</strong>
                  </div>
                )}
              </div>

              <div style={{ display: 'flex', gap: 8, marginTop: 'auto' }}>
                <button
                  type="button"
                  className="btn btn-primary btn-sm"
                  style={{ flex: 1 }}
                  onClick={() => onViewReport(item)}
                >
                  <Eye size={14} /> View Report
                </button>
                <button
                  type="button"
                  className="btn btn-danger btn-sm"
                  disabled={deletingId === item.id}
                  onClick={() => handleDelete(item.id)}
                  aria-label="Delete report"
                >
                  <Trash2 size={14} />
                </button>
              </div>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}
