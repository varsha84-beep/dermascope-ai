import React, { useRef, useState } from 'react';
import {
  AlertCircle,
  Camera,
  CheckCircle2,
  Crop,
  ImagePlus,
  RefreshCw,
  ScanSearch,
  ShieldCheck,
  Trash2,
  Upload,
} from 'lucide-react';
import ImageCropper from '../components/ImageCropper';
import ProcessingPipeline from '../components/ProcessingPipeline';
import QualityMetricsPanel from '../components/QualityMetricsPanel';
import { analyzeImageStream, checkImageQuality, warmupBrowserModel } from '../services/api';

const MAX_MB = 10;
const ALLOWED_TYPES = ['image/jpeg', 'image/png', 'image/webp'];
const CONTEXT_SYMPTOM_OPTIONS = [
  { key: 'rapid_change', label: 'Rapidly changing size, shape, or color' },
  { key: 'bleeding_crusting', label: 'Bleeding, oozing, or non-healing crusting' },
  { key: 'pain_worsening', label: 'Persistent pain, warmth, or worsening symptoms' },
  { key: 'new_or_persistent', label: 'New spot or lasting > 4 weeks' },
];

export default function ScannerPage({ onAnalysisComplete, modelStatus }) {
  const fileInputRef = useRef(null);
  const [dragging, setDragging] = useState(false);
  const [imageBlob, setImageBlob] = useState(null);
  const [previewUrl, setPreviewUrl] = useState(null);
  const [filename, setFilename] = useState('skin_sample.png');
  const [fileSizeKb, setFileSizeKb] = useState(0);
  const [isCropping, setIsCropping] = useState(false);

  const [saveToHistory, setSaveToHistory] = useState(true);
  const [symptomFlags, setSymptomFlags] = useState([]);
  const [qualityReport, setQualityReport] = useState(null);
  const [checkingQuality, setCheckingQuality] = useState(false);
  const [modelLoadState, setModelLoadState] = useState('idle'); // idle | loading | ready | error
  const [modelLoadError, setModelLoadError] = useState('');
  const [error, setError] = useState('');

  const [isAnalyzing, setIsAnalyzing] = useState(false);
  const [currentStage, setCurrentStage] = useState(null);
  const [completedStages, setCompletedStages] = useState([]);
  const [stageMessage, setStageMessage] = useState('');

  const clearSelection = () => {
    if (previewUrl) URL.revokeObjectURL(previewUrl);
    setImageBlob(null);
    setPreviewUrl(null);
    setQualityReport(null);
    setIsCropping(false);
    setError('');
    setCompletedStages([]);
    setCurrentStage(null);
    setStageMessage('');
    setSymptomFlags([]);
    if (fileInputRef.current) fileInputRef.current.value = '';
  };

  const triggerModelWarmup = async () => {
    if (modelLoadState === 'ready' || modelLoadState === 'loading') return;
    setModelLoadState('loading');
    setModelLoadError('');
    try {
      await warmupBrowserModel();
      setModelLoadState('ready');
    } catch (err) {
      setModelLoadState('error');
      setModelLoadError(
        err?.message ||
          'Unable to download the on-device skin pattern model. Check your connection and try again.'
      );
    }
  };

  const toggleSymptomFlag = (key) => {
    setSymptomFlags((prev) =>
      prev.includes(key) ? prev.filter((item) => item !== key) : [...prev, key]
    );
  };

  const handleFileSelected = async (file) => {
    setError('');
    if (!file) return;

    if (!ALLOWED_TYPES.includes(file.type)) {
      setError('Unsupported file format. Please upload a JPEG, PNG, or WEBP image.');
      return;
    }
    if (file.size > MAX_MB * 1024 * 1024) {
      setError(`Image exceeds the ${MAX_MB} MB upload limit. Please select a smaller file.`);
      return;
    }

    if (previewUrl) URL.revokeObjectURL(previewUrl);
    const objectUrl = URL.createObjectURL(file);
    setImageBlob(file);
    setPreviewUrl(objectUrl);
    setFilename(file.name || 'skin_sample.png');
    setFileSizeKb(Math.round(file.size / 1024));
    setIsCropping(false);
    setQualityReport(null);

    // Run on-device image quality check and lazily start caching the ML model
    triggerModelWarmup();
    await runQualityCheck(file, file.name);
  };

  const runQualityCheck = async (blobToCheck, name = filename) => {
    setCheckingQuality(true);
    setError('');
    try {
      const res = await checkImageQuality(blobToCheck, name);
      setQualityReport(res.quality);
    } catch (err) {
      setError(err.message || 'Could not assess image quality.');
    } finally {
      setCheckingQuality(false);
    }
  };

  const handleApplyCrop = async (croppedBlob, croppedUrl) => {
    if (previewUrl) URL.revokeObjectURL(previewUrl);
    setImageBlob(croppedBlob);
    setPreviewUrl(croppedUrl);
    setFileSizeKb(Math.round(croppedBlob.size / 1024));
    setFilename('cropped_sample.png');
    setIsCropping(false);
    await runQualityCheck(croppedBlob, 'cropped_sample.png');
  };

  const handleAnalyze = async () => {
    if (!imageBlob || isAnalyzing) return;
    setError('');
    setIsAnalyzing(true);
    setCurrentStage('received');
    setCompletedStages([]);
    setStageMessage('Preparing image locally in your browser...');

    try {
      const report = await analyzeImageStream(imageBlob, {
        saveToHistory,
        filename,
        symptomFlags,
        onEvent: (evt) => {
          if (evt.type === 'stage') {
            setCurrentStage(evt.stage);
            setStageMessage(evt.message || '');
            setCompletedStages((prev) => (prev.includes(evt.stage) ? prev : [...prev, evt.stage]));
            if (evt.quality) setQualityReport(evt.quality);
          }
        },
      });
      setModelLoadState('ready');
      onAnalysisComplete(report);
    } catch (err) {
      const msg =
        err?.message ||
        'Unable to complete on-device image analysis. Please check that model files finished loading and try again.';
      if (msg.toLowerCase().includes('model') || msg.toLowerCase().includes('fetch')) {
        setModelLoadState('error');
        setModelLoadError(msg);
      }
      setError(msg);
    } finally {
      setIsAnalyzing(false);
    }
  };

  return (
    <div className="animate-in" style={{ display: 'flex', flexDirection: 'column', gap: 24 }}>
      <div>
        <span className="badge badge-sage" style={{ marginBottom: 10 }}>
          <ScanSearch size={13} /> Private On-Device AI Scanner
        </span>
        <h1 style={{ fontSize: '2.1rem', marginBottom: 8 }}>AI Skin Observation Scanner</h1>
        <p style={{ maxWidth: 680, margin: 0 }}>
          Select a clear, evenly lit close-up photograph. DermaScope AI checks image sharpness and
          lighting directly in your browser before analyzing visible skin patterns on your device.
        </p>
      </div>

      {modelStatus && !modelStatus.model_trained && (
        <div
          className="card"
          style={{
            background: modelStatus.status === 'load_failed' ? 'var(--status-danger-bg)' : 'var(--status-warning-bg)',
            borderColor:
              modelStatus.status === 'load_failed'
                ? 'rgba(180, 35, 24, 0.25)'
                : 'rgba(141, 91, 28, 0.22)',
            padding: '16px 20px',
          }}
        >
          <strong
            style={{
              color:
                modelStatus.status === 'load_failed'
                  ? 'var(--status-danger-text)'
                  : 'var(--status-warning-text)',
              display: 'block',
              marginBottom: 4,
            }}
          >
            {modelStatus.status === 'load_failed'
              ? 'Unable to Load On-Device AI Model Configuration'
              : 'Model Training Pending — Quality & Preprocessing Active'}
          </strong>
          <p
            style={{
              fontSize: '0.87rem',
              margin: 0,
              color: modelStatus.status === 'load_failed' ? 'var(--status-danger-text)' : '#6E4918',
            }}
          >
            {modelStatus.status === 'load_failed'
              ? modelStatus.message ||
                'Model metadata could not be reached. Please refresh the page and ensure network access is available for the initial model download.'
              : 'Fine-tuned dermatological weights are not yet loaded. Scanning still runs real image quality diagnostics and returns an honest pending status instead of fabricated predictions.'}
          </p>
        </div>
      )}

      {modelLoadState === 'loading' && !isAnalyzing && (
        <div
          className="soft-panel"
          style={{
            display: 'flex',
            alignItems: 'center',
            gap: 10,
            background: 'var(--surface-sage-tint)',
            borderColor: 'var(--border-accent)',
          }}
        >
          <div className="pulse-dot" />
          <span style={{ fontSize: '0.87rem', color: 'var(--text-body)' }}>
            Loading on-device AI model into browser memory (cached automatically after the first load)...
          </span>
        </div>
      )}

      {modelLoadState === 'error' && (
        <div
          className="card"
          style={{
            background: 'var(--status-danger-bg)',
            borderColor: 'rgba(180, 35, 24, 0.25)',
            padding: '14px 18px',
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'space-between',
            flexWrap: 'wrap',
            gap: 12,
          }}
        >
          <div style={{ display: 'flex', alignItems: 'center', gap: 10, color: 'var(--status-danger-text)' }}>
            <AlertCircle size={18} style={{ flexShrink: 0 }} />
            <span style={{ fontSize: '0.87rem' }}>
              {modelLoadError || 'Failed to download the on-device AI model. Please retry.'}
            </span>
          </div>
          <button type="button" className="btn btn-secondary btn-sm" onClick={triggerModelWarmup}>
            <RefreshCw size={14} /> Retry Model Download
          </button>
        </div>
      )}

      {error && (
        <div
          className="card"
          style={{
            background: 'var(--status-danger-bg)',
            borderColor: 'rgba(148, 57, 49, 0.25)',
            color: 'var(--status-danger-text)',
            padding: '14px 18px',
            display: 'flex',
            alignItems: 'center',
            gap: 10,
          }}
        >
          <AlertCircle size={18} />
          <span style={{ fontSize: '0.9rem', fontWeight: 500 }}>{error}</span>
        </div>
      )}

      <div className="grid-2" style={{ alignItems: 'start' }}>
        {/* Left: Upload / Preview / Crop Card */}
        <div className="card">
          {!previewUrl ? (
            <div
              className={`dropzone ${dragging ? 'dragging' : ''}`}
              onDragOver={(e) => {
                e.preventDefault();
                setDragging(true);
              }}
              onDragLeave={() => setDragging(false)}
              onDrop={(e) => {
                e.preventDefault();
                setDragging(false);
                handleFileSelected(e.dataTransfer.files?.[0]);
              }}
              onClick={() => fileInputRef.current?.click()}
              role="button"
              tabIndex={0}
              onKeyDown={(e) => {
                if (e.key === 'Enter' || e.key === ' ') fileInputRef.current?.click();
              }}
            >
              <div
                style={{
                  width: 56,
                  height: 56,
                  borderRadius: 16,
                  background: '#FFFFFF',
                  color: 'var(--primary-green)',
                  display: 'grid',
                  placeItems: 'center',
                  margin: '0 auto 14px',
                  boxShadow: 'var(--shadow-card)',
                }}
              >
                <Upload size={24} />
              </div>
              <h3 style={{ fontSize: '1.2rem', marginBottom: 6 }}>
                Drop skin photograph here
              </h3>
              <p style={{ fontSize: '0.88rem', marginBottom: 18 }}>
                Supports JPEG, PNG, or WEBP up to {MAX_MB} MB. EXIF metadata is stripped automatically.
              </p>
              <button type="button" className="btn btn-primary btn-sm">
                <ImagePlus size={15} /> Browse Image
              </button>
            </div>
          ) : isCropping ? (
            <ImageCropper
              imageSrc={previewUrl}
              onApplyCrop={handleApplyCrop}
              onCancel={() => setIsCropping(false)}
            />
          ) : (
            <div>
              <div
                style={{
                  display: 'flex',
                  justifyContent: 'space-between',
                  alignItems: 'center',
                  marginBottom: 12,
                  flexWrap: 'wrap',
                  gap: 8,
                }}
              >
                <div>
                  <strong style={{ fontSize: '0.94rem' }}>{filename}</strong>
                  <span className="mono" style={{ marginLeft: 10, color: 'var(--text-muted)', fontSize: '0.78rem' }}>
                    {fileSizeKb} KB
                  </span>
                </div>
                <div style={{ display: 'flex', gap: 8, flexWrap: 'wrap' }}>
                  <button
                    type="button"
                    className="btn btn-secondary btn-sm"
                    onClick={() => setIsCropping(true)}
                    disabled={isAnalyzing}
                  >
                    <Crop size={14} /> Crop
                  </button>
                  <button
                    type="button"
                    className="btn btn-secondary btn-sm"
                    onClick={() => fileInputRef.current?.click()}
                    disabled={isAnalyzing}
                  >
                    <RefreshCw size={14} /> Replace
                  </button>
                  <button
                    type="button"
                    className="btn btn-danger btn-sm"
                    onClick={clearSelection}
                    disabled={isAnalyzing}
                  >
                    <Trash2 size={14} /> Remove
                  </button>
                </div>
              </div>

              <div
                style={{
                  background: '#F1F5F1',
                  borderRadius: 14,
                  overflow: 'hidden',
                  border: '1px solid var(--border-subtle)',
                  textAlign: 'center',
                  marginBottom: 16,
                }}
              >
                <img
                  src={previewUrl}
                  alt="Uploaded skin preview"
                  style={{ maxHeight: 340, maxWidth: '100%', objectFit: 'contain', display: 'block', margin: '0 auto' }}
                />
              </div>

              {/* Optional Observation Context for Smart Safety Guidance */}
              <div className="soft-panel" style={{ marginBottom: 14 }}>
                <div style={{ fontSize: '0.84rem', fontWeight: 600, marginBottom: 4 }}>
                  Optional Symptom &amp; Change Context
                </div>
                <p style={{ fontSize: '0.78rem', color: 'var(--text-muted)', marginBottom: 10 }}>
                  Helps tailor safety guidance without altering image classification. Leave unchecked if none apply.
                </p>
                <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(210px, 1fr))', gap: 8 }}>
                  {CONTEXT_SYMPTOM_OPTIONS.map((opt) => (
                    <label
                      key={opt.key}
                      style={{
                        display: 'flex',
                        alignItems: 'center',
                        gap: 8,
                        fontSize: '0.8rem',
                        color: 'var(--text-body)',
                        cursor: 'pointer',
                        background: '#FFFFFF',
                        padding: '7px 10px',
                        borderRadius: 9,
                        border: '1px solid var(--border-subtle)',
                      }}
                    >
                      <input
                        type="checkbox"
                        checked={symptomFlags.includes(opt.key)}
                        onChange={() => toggleSymptomFlag(opt.key)}
                        disabled={isAnalyzing}
                        style={{ accentColor: '#527B69', width: 15, height: 15, flexShrink: 0 }}
                      />
                      <span>{opt.label}</span>
                    </label>
                  ))}
                </div>
              </div>

              {/* Privacy Opt-In & Analyze Action */}
              <div
                className="soft-panel"
                style={{
                  display: 'flex',
                  justifyContent: 'space-between',
                  alignItems: 'center',
                  flexWrap: 'wrap',
                  gap: 12,
                }}
              >
                <label style={{ display: 'flex', alignItems: 'center', gap: 9, cursor: 'pointer', fontSize: '0.88rem' }}>
                  <input
                    type="checkbox"
                    checked={saveToHistory}
                    onChange={(e) => setSaveToHistory(e.target.checked)}
                    disabled={isAnalyzing}
                    style={{ accentColor: '#527B69', width: 16, height: 16 }}
                  />
                  <span>Save report to this browser&apos;s local history</span>
                </label>

                <button
                  type="button"
                  className="btn btn-primary"
                  onClick={handleAnalyze}
                  disabled={isAnalyzing || checkingQuality}
                >
                  <ScanSearch size={17} />
                  <span>{isAnalyzing ? 'Analyzing...' : 'Analyze Image'}</span>
                </button>
              </div>
            </div>
          )}

          <input
            ref={fileInputRef}
            type="file"
            accept="image/jpeg,image/png,image/webp"
            style={{ display: 'none' }}
            onChange={(e) => handleFileSelected(e.target.files?.[0])}
          />
        </div>

        {/* Right: Capture Guide + Live Quality Metrics */}
        <div style={{ display: 'flex', flexDirection: 'column', gap: 18 }}>
          {checkingQuality ? (
            <div className="card">
              <div style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
                <div className="pulse-dot" />
                <span>Checking image sharpness, exposure, and contrast in your browser...</span>
              </div>
            </div>
          ) : (
            qualityReport && <QualityMetricsPanel quality={qualityReport} />
          )}

          <div className="card">
            <div style={{ display: 'flex', alignItems: 'center', gap: 9, marginBottom: 12 }}>
              <Camera size={18} color="#527B69" />
              <h3 style={{ fontSize: '1.15rem', margin: 0 }}>Photo Capture Guidelines</h3>
            </div>
            <ul style={{ margin: 0, paddingLeft: 18, display: 'flex', flexDirection: 'column', gap: 8, fontSize: '0.88rem', color: 'var(--text-body)' }}>
              <li>
                <strong>Soft, even natural daylight:</strong> Avoid harsh direct flash, colored indoor bulbs, or heavy shadows across the skin.
              </li>
              <li>
                <strong>Crisp macro focus:</strong> Hold the camera 15–20 cm away and tap the screen to lock focus on the surface texture.
              </li>
              <li>
                <strong>Center and crop:</strong> Use the Crop button so the visible characteristic occupies most of the frame without background clutter.
              </li>
              <li>
                <strong>Avoid obstructions:</strong> Keep hair, heavy topical creams, or reflective ointments clear of the target area.
              </li>
            </ul>

            <div
              style={{
                marginTop: 14,
                paddingTop: 12,
                borderTop: '1px solid var(--border-subtle)',
                display: 'flex',
                alignItems: 'center',
                gap: 8,
                fontSize: '0.8rem',
                color: 'var(--text-muted)',
              }}
            >
              <ShieldCheck size={15} color="#527B69" />
              <span>Photos stay in this browser; unchecking &quot;Save report&quot; keeps scans in memory only.</span>
            </div>
          </div>
        </div>
      </div>

      {isAnalyzing && (
        <ProcessingPipeline
          currentStage={currentStage}
          completedStages={completedStages}
          stageMessage={stageMessage}
        />
      )}
    </div>
  );
}
