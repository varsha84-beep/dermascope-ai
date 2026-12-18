const API_BASE = '/api';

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
          finalReport = payload.report;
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
  return parseJsonResponse(res);
}

export async function fetchReportById(id) {
  const res = await fetch(`${API_BASE}/history/${encodeURIComponent(id)}`);
  return parseJsonResponse(res);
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
