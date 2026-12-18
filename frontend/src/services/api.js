const API_ORIGIN = (import.meta.env.VITE_API_BASE_URL || '').replace(/\/+$/, '');
const API_BASE = API_ORIGIN ? `${API_ORIGIN}/api` : '/api';

function resolveBackendUrl(url) {
  if (!url || !API_ORIGIN) return url;
  if (url.startsWith('/api/')) return `${API_ORIGIN}${url}`;
  return url;
}

function normalizeReport(report) {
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

export async function fetchHealth() {
  const res = await fetch(`${API_BASE}/health`);
  return parseJsonResponse(res);
}

export async function fetchModelStatus() {
  const res = await fetch(`${API_BASE}/model/status`);
  return parseJsonResponse(res);
}

export async function checkImageQuality(imageBlob, filename = 'capture.png') {
  const form = new FormData();
  form.append('image', imageBlob, filename);
  const res = await fetch(`${API_BASE}/quality-check`, {
    method: 'POST',
    body: form,
  });
  return parseJsonResponse(res);
}

/**
 * Stream real stage events from Flask `/api/analyze/stream` via SSE-over-fetch.
 * Calls `onEvent(eventObj)` as each backend stage completes.
 */
export async function analyzeImageStream(
  imageBlob,
  { saveToHistory = true, filename = 'capture.png', symptomFlags = [], onEvent } = {}
) {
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
          finalReport = normalizeReport(payload.report);
        }
      }
    }
  }

  if (!finalReport) {
    throw new Error('Stream ended before analysis report was received.');
  }
  return finalReport;
}

export async function fetchHistory(limit = 50) {
  const res = await fetch(`${API_BASE}/history?limit=${limit}`);
  const data = await parseJsonResponse(res);
  return {
    ...data,
    items: Array.isArray(data.items) ? data.items.map(normalizeReport) : [],
  };
}

export async function fetchReportById(id) {
  const res = await fetch(`${API_BASE}/history/${encodeURIComponent(id)}`);
  const data = await parseJsonResponse(res);
  return {
    ...data,
    report: normalizeReport(data.report),
  };
}

export async function deleteReportById(id) {
  const res = await fetch(`${API_BASE}/history/${encodeURIComponent(id)}`, {
    method: 'DELETE',
  });
  return parseJsonResponse(res);
}

export async function clearAllHistory() {
  const res = await fetch(`${API_BASE}/history`, {
    method: 'DELETE',
  });
  return parseJsonResponse(res);
}
