const USE_BACKEND_API = import.meta.env?.VITE_USE_BACKEND_API === 'true';
const API_ORIGIN = (import.meta.env?.VITE_API_BASE_URL || '').replace(/\/+$/, '');
const API_BASE = API_ORIGIN ? `${API_ORIGIN}/api` : '/api';
const TFJS_BASE_URL = '/models/tfjs';

function resolveBackendUrl(url) {
  if (!url || !API_ORIGIN) return url;
  if (url.startsWith('/api/')) return `${API_ORIGIN}${url}`;
  return url;
}

function normalizeBackendReport(report) {
  if (!report || !report.images || !API_ORIGIN) return report;
  return {
    ...report,
    images: {
      ...report.images,
      original_url: resolveBackendUrl(report.images.original_url),
      preprocessed_url: resolveBackendUrl(report.images.preprocessed_url),
      gradcam_url: resolveBackendUrl(report.images.gradcam_url),
    },
  };
}

async function parseJsonResponse(res) {
  const data = await res.json().catch(() => ({}));
  if (!res.ok) {
    throw new Error(data.error || `Request failed with status ${res.status}`);
  }
  return data;
}

let _metadataCache = null;

async function fetchStaticMetadataOnly() {
  if (_metadataCache) return _metadataCache;
  const metaRes = await fetch(`${TFJS_BASE_URL}/model_metadata.json`);
  if (!metaRes.ok) {
    throw new Error(`Unable to load model metadata (HTTP ${metaRes.status}).`);
  }
  let metadata;
  try {
    metadata = await metaRes.json();
  } catch {
    throw new Error('Model metadata response was not valid JSON.');
  }

  let evaluation = null;
  try {
    const evalRes = await fetch(`${TFJS_BASE_URL}/evaluation_metrics.json`);
    if (evalRes.ok) {
      evaluation = await evalRes.json();
    }
  } catch {
    evaluation = null;
  }

  _metadataCache = { metadata, evaluation };
  return _metadataCache;
}

export async function fetchHealth() {
  if (USE_BACKEND_API) {
    const res = await fetch(`${API_BASE}/health`);
    return parseJsonResponse(res);
  }

  try {
    const { metadata } = await fetchStaticMetadataOnly();
    const ready = Array.isArray(metadata?.class_names) && metadata.class_names.length >= 2;
    return {
      status: 'ok',
      service: 'DermaScope AI (Browser TensorFlow.js)',
      model_trained: ready,
      model_status: ready ? 'ready' : 'training_pending',
    };
  } catch (err) {
    return {
      status: 'degraded',
      service: 'DermaScope AI (Browser TensorFlow.js)',
      model_trained: false,
      model_status: 'load_failed',
      error: err?.message || 'Unable to load model configuration.',
    };
  }
}

export async function fetchModelStatus() {
  if (USE_BACKEND_API) {
    const res = await fetch(`${API_BASE}/model/status`);
    return parseJsonResponse(res);
  }

  try {
    const { metadata, evaluation } = await fetchStaticMetadataOnly();
    const classNames = Array.isArray(metadata?.class_names) ? metadata.class_names : [];
    const isTrained = classNames.length >= 2;

    if (!isTrained) {
      return {
        model_trained: false,
        status: 'training_pending',
        architecture: 'MobileNetV2 Transfer Learning (TensorFlow.js)',
        gradcam_supported: true,
        class_names: [],
        supported_patterns: [],
        evaluation: null,
        limitations: ['No trained model metadata is currently installed.'],
      };
    }

    return {
      model_trained: true,
      status: 'ready',
      architecture: metadata.architecture || 'MobileNetV2 (TensorFlow.js)',
      gradcam_supported: true,
      trained_at_utc: metadata.trained_at_utc,
      dataset_name: metadata.dataset_name,
      class_names: classNames,
      confidence_threshold: metadata.confidence_threshold ?? 0.22,
      max_normalized_entropy: metadata.max_normalized_entropy ?? 0.88,
      evaluation,
      limitations: evaluation?.limitations || [],
    };
  } catch (err) {
    return {
      model_trained: false,
      status: 'load_failed',
      architecture: 'MobileNetV2 Transfer Learning (TensorFlow.js)',
      gradcam_supported: false,
      message:
        err?.message ||
        'Trained TensorFlow.js model assets failed to load. No synthetic predictions will be issued.',
      class_names: [],
      supported_patterns: [],
      evaluation: null,
      limitations: [
        'Trained model files could not be loaded in this browser.',
        'No predictions or synthetic metrics are generated when model loading fails.',
      ],
    };
  }
}

/**
 * Lazily load and cache the TFJS inference model only when entering/using the scanner.
 */
export async function warmupBrowserModel() {
  if (USE_BACKEND_API) return { ready: true };
  const { loadTfjsModelBundle } = await import('../ml/inference.js');
  await loadTfjsModelBundle({ baseUrl: TFJS_BASE_URL });
  return { ready: true };
}

export async function checkImageQuality(imageBlob, filename = 'capture.png') {
  if (USE_BACKEND_API) {
    const form = new FormData();
    form.append('image', imageBlob, filename);
    const res = await fetch(`${API_BASE}/quality-check`, {
      method: 'POST',
      body: form,
    });
    return parseJsonResponse(res);
  }

  const { decodeAndStripExif, assessImageQualityFromRgb } = await import('../ml/preprocessing.js');
  const { rgb, width, height } = await decodeAndStripExif(imageBlob, filename);
  const quality = assessImageQualityFromRgb(rgb, width, height);
  return { quality };
}

/**
 * Run the full image-analysis pipeline locally via dynamically loaded TensorFlow.js,
 * or via Flask SSE when `VITE_USE_BACKEND_API=true`.
 */
export async function analyzeImageStream(
  imageBlob,
  { saveToHistory = true, filename = 'capture.png', symptomFlags = [], onEvent } = {}
) {
  if (USE_BACKEND_API) {
    const form = new FormData();
    form.append('image', imageBlob, filename);
    form.append('save_to_history', saveToHistory ? 'true' : 'false');
    if (Array.isArray(symptomFlags) && symptomFlags.length > 0) {
      form.append('symptom_flags', JSON.stringify(symptomFlags));
    }

    const res = await fetch(`${API_BASE}/analyze/stream`, {
      method: 'POST',
      body: form,
    });

    if (!res.ok) {
      const errData = await res.json().catch(() => ({}));
      throw new Error(errData.error || `Analysis failed with status ${res.status}`);
    }

    const reader = res.body.getReader();
    const decoder = new TextDecoder();
    let buffer = '';
    let finalReport = null;

    while (true) {
      const { done, value } = await reader.read();
      if (done) break;
      buffer += decoder.decode(value, { stream: true });

      const chunks = buffer.split('\n\n');
      buffer = chunks.pop() || '';

      for (const chunk of chunks) {
        const lines = chunk.split('\n');
        for (const line of lines) {
          if (!line.startsWith('data: ')) continue;
          const payload = JSON.parse(line.slice(6));
          if (onEvent) onEvent(payload);
          if (payload.type === 'complete') {
            finalReport = normalizeBackendReport(payload.report);
          }
        }
      }
    }

    if (!finalReport) {
      throw new Error('Stream ended before analysis report was received.');
    }
    return finalReport;
  }

  const [{ runSkinInferenceFromFile }, storageMod] = await Promise.all([
    import('../ml/inference.js'),
    import('../ml/storage.js'),
  ]);

  let inference;
  try {
    inference = await runSkinInferenceFromFile({
      fileOrBlob: imageBlob,
      filename,
      symptomFlags,
      onStage: onEvent,
      bundleOptions: { baseUrl: TFJS_BASE_URL },
    });
  } catch (err) {
    throw new Error(
      err?.message ||
        'Unable to run on-device image analysis. Check your connection if the model has not finished downloading.'
    );
  }

  const analysisId = storageMod.generateAnalysisId();
  const createdAt = new Date().toISOString();

  const [origDataUrl, prepDataUrl, gradcamDataUrl] = await Promise.all([
    storageMod.blobToDataUrl(inference.original_png_blob),
    storageMod.blobToDataUrl(inference.preprocessed_png_blob),
    inference.gradcam_png_blob
      ? storageMod.blobToDataUrl(inference.gradcam_png_blob)
      : Promise.resolve(null),
  ]);

  const report = {
    id: analysisId,
    created_at: createdAt,
    saved_to_history: Boolean(saveToHistory),
    analysis_status: inference.analysis_status,
    model_trained: inference.model_trained,
    predicted_label: inference.predicted_label,
    predicted_display_name: inference.predicted_display_name,
    category_group: inference.category_group,
    confidence_score: inference.confidence_score,
    confidence_threshold: inference.confidence_threshold,
    normalized_entropy: inference.normalized_entropy,
    inconclusive: inference.inconclusive,
    inconclusive_reason: inference.inconclusive_reason,
    quality: inference.quality,
    alternatives: inference.alternatives,
    supported_categories: inference.supported_categories,
    reported_symptoms: inference.reported_symptoms,
    pattern_explanation: inference.pattern_explanation,
    what_is_happening: inference.what_is_happening,
    contributing_factors: inference.contributing_factors,
    recommended_care_measures: inference.recommended_care_measures,
    biological_explanation: inference.biological_explanation,
    professional_assessment: inference.professional_assessment,
    biology_topics: inference.biology_topics,
    next_step_guidance: inference.next_step_guidance,
    gradcam_supported: inference.gradcam_supported,
    gradcam_layer: inference.gradcam_layer,
    images: {
      original_url: origDataUrl,
      preprocessed_url: prepDataUrl,
      gradcam_url: gradcamDataUrl,
    },
  };

  if (saveToHistory) {
    let persisted = false;
    try {
      await storageMod.saveAnalysisRecord(report, {
        originalImage: inference.original_png_blob || origDataUrl,
        preprocessedImage: inference.preprocessed_png_blob || prepDataUrl,
        gradcamImage: inference.gradcam_png_blob || gradcamDataUrl,
      });
      persisted = true;
    } catch {
      persisted = false;
      report.storage_warning =
        'Analysis completed, but this browser could not save it to local storage.';
    }
    report.saved_to_history = persisted;
  }

  if (onEvent) {
    onEvent({ type: 'complete', report });
  }
  return report;
}

export async function fetchHistory(limit = 50) {
  if (USE_BACKEND_API) {
    const res = await fetch(`${API_BASE}/history?limit=${limit}`);
    const data = await parseJsonResponse(res);
    return {
      ...data,
      items: Array.isArray(data.items) ? data.items.map(normalizeBackendReport) : [],
    };
  }

  if (typeof globalThis.indexedDB === 'undefined') {
    return {
      items: [],
      count: 0,
      storageError:
        'Local browser history is unavailable in this browsing mode. Scans can still be run in memory.',
    };
  }

  try {
    const { listAnalysisRecords } = await import('../ml/storage.js');
    const items = await listAnalysisRecords(limit);
    return { items, count: items.length, storageError: null };
  } catch {
    return {
      items: [],
      count: 0,
      storageError: 'Unable to read saved reports from local browser storage.',
    };
  }
}

export async function fetchReportById(id) {
  if (USE_BACKEND_API) {
    const res = await fetch(`${API_BASE}/history/${encodeURIComponent(id)}`);
    const data = await parseJsonResponse(res);
    return {
      ...data,
      report: normalizeBackendReport(data.report),
    };
  }

  const { getAnalysisRecord } = await import('../ml/storage.js');
  const report = await getAnalysisRecord(id);
  if (!report) {
    throw new Error('Analysis report not found in local browser history.');
  }
  return { report };
}

export async function deleteReportById(id) {
  if (USE_BACKEND_API) {
    const res = await fetch(`${API_BASE}/history/${encodeURIComponent(id)}`, {
      method: 'DELETE',
    });
    return parseJsonResponse(res);
  }

  const { deleteAnalysisRecord } = await import('../ml/storage.js');
  const deleted = await deleteAnalysisRecord(id);
  if (!deleted) {
    throw new Error('Analysis report not found.');
  }
  return { deleted: true, id };
}

export async function clearAllHistory() {
  if (USE_BACKEND_API) {
    const res = await fetch(`${API_BASE}/history`, {
      method: 'DELETE',
    });
    return parseJsonResponse(res);
  }

  const { clearAllAnalysisRecords } = await import('../ml/storage.js');
  await clearAllAnalysisRecords();
  return { deleted: true };
}
