/**
 * Local browser IndexedDB storage for DermaScope AI analysis history.
 *
 * Replaces server-side SQLite + private disk PNG storage when running in
 * client-only static mode. Never uploads images or history to any server.
 */

const DB_NAME = 'dermascope_ai_db';
const DB_VERSION = 1;
const STORE_NAME = 'analyses';

export function generateAnalysisId() {
  if (typeof globalThis.crypto?.randomUUID === 'function') {
    return globalThis.crypto.randomUUID();
  }
  return 'xxxxxxxx-xxxx-4xxx-yxxx-xxxxxxxxxxxx'.replace(/[xy]/g, (ch) => {
    const r = (Math.random() * 16) | 0;
    const v = ch === 'x' ? r : (r & 0x3) | 0x8;
    return v.toString(16);
  });
}

export async function blobToDataUrl(blob) {
  if (!blob) return null;
  if (typeof blob === 'string' && blob.startsWith('data:image/')) {
    return blob;
  }
  if (typeof FileReader !== 'undefined' && blob instanceof Blob) {
    return new Promise((resolve) => {
      const reader = new FileReader();
      reader.onload = () => resolve(typeof reader.result === 'string' ? reader.result : null);
      reader.onerror = () => resolve(null);
      try {
        reader.readAsDataURL(blob);
      } catch {
        resolve(null);
      }
    });
  }
  if (typeof blob.arrayBuffer === 'function') {
    try {
      const buf = await blob.arrayBuffer();
      const bytes = new Uint8Array(buf);
      let binary = '';
      const chunkSize = 0x8000;
      for (let i = 0; i < bytes.length; i += chunkSize) {
        binary += String.fromCharCode(...bytes.subarray(i, i + chunkSize));
      }
      const b64 = typeof btoa === 'function'
        ? btoa(binary)
        : Buffer.from(bytes).toString('base64');
      return `data:image/png;base64,${b64}`;
    } catch {
      return null;
    }
  }
  return null;
}

function getIndexedDb(customIndexedDb = null) {
  const idb = customIndexedDb || globalThis.indexedDB;
  if (!idb) {
    throw new Error('Browser IndexedDB storage is unavailable in this environment.');
  }
  return idb;
}

function openDatabase(customIndexedDb = null) {
  const idb = getIndexedDb(customIndexedDb);
  return new Promise((resolve, reject) => {
    let req;
    try {
      req = idb.open(DB_NAME, DB_VERSION);
    } catch (err) {
      reject(new Error(`Unable to open local history database: ${err?.message || err}`));
      return;
    }

    req.onupgradeneeded = () => {
      const db = req.result;
      if (!db.objectStoreNames.contains(STORE_NAME)) {
        const store = db.createObjectStore(STORE_NAME, { keyPath: 'id' });
        store.createIndex('created_at', 'created_at', { unique: false });
      }
    };
    req.onsuccess = () => resolve(req.result);
    req.onerror = () => reject(req.error || new Error('Failed to open IndexedDB database.'));
  });
}

function txDone(tx) {
  return new Promise((resolve, reject) => {
    tx.oncomplete = () => resolve();
    tx.onabort = () => reject(tx.error || new Error('IndexedDB transaction aborted.'));
    tx.onerror = () => reject(tx.error || new Error('IndexedDB transaction failed.'));
  });
}

async function normalizeImagePayload(blobOrBytes) {
  if (!blobOrBytes) return null;
  if (blobOrBytes instanceof Blob) {
    const buf = await blobOrBytes.arrayBuffer();
    return { mime: blobOrBytes.type || 'image/png', data: new Uint8Array(buf) };
  }
  if (blobOrBytes instanceof Uint8Array) {
    return { mime: 'image/png', data: blobOrBytes };
  }
  if (typeof blobOrBytes === 'string' && blobOrBytes.startsWith('data:image/')) {
    return blobOrBytes;
  }
  return null;
}

async function storedImageToDataUrl(stored) {
  if (!stored) return null;
  if (typeof stored === 'string' && stored.startsWith('data:image/')) {
    return stored;
  }
  if (stored instanceof Blob) {
    return blobToDataUrl(stored);
  }
  if (stored && stored.data) {
    try {
      const bytes = stored.data instanceof Uint8Array ? stored.data : new Uint8Array(stored.data);
      let binary = '';
      const chunkSize = 0x8000;
      for (let i = 0; i < bytes.length; i += chunkSize) {
        binary += String.fromCharCode(...bytes.subarray(i, i + chunkSize));
      }
      const b64 = typeof btoa === 'function'
        ? btoa(binary)
        : Buffer.from(bytes).toString('base64');
      return `data:${stored.mime || 'image/png'};base64,${b64}`;
    } catch {
      return null;
    }
  }
  return null;
}

async function hydrateRecord(raw) {
  if (!raw || typeof raw !== 'object' || typeof raw.id !== 'string' || !raw.created_at) {
    return null;
  }

  try {
    const [originalUrl, preprocessedUrl, gradcamUrl] = await Promise.all([
      storedImageToDataUrl(raw._original_image),
      storedImageToDataUrl(raw._preprocessed_image),
      storedImageToDataUrl(raw._gradcam_image),
    ]);

    const quality = raw.quality && typeof raw.quality === 'object'
      ? raw.quality
      : { quality_score: 0, quality_status: 'unknown', issues: [], recommendations: [] };

    return {
      id: raw.id,
      created_at: raw.created_at,
      saved_to_history: true,
      analysis_status: raw.analysis_status || 'inconclusive',
      model_trained: Boolean(raw.model_trained),
      predicted_label: raw.predicted_label ?? null,
      predicted_display_name: raw.predicted_display_name || 'Observation Report',
      category_group: raw.category_group ?? null,
      confidence_score: typeof raw.confidence_score === 'number' ? raw.confidence_score : null,
      confidence_threshold: typeof raw.confidence_threshold === 'number' ? raw.confidence_threshold : null,
      normalized_entropy: typeof raw.normalized_entropy === 'number' ? raw.normalized_entropy : null,
      inconclusive: Boolean(raw.inconclusive),
      inconclusive_reason: raw.inconclusive_reason ?? null,
      quality,
      alternatives: Array.isArray(raw.alternatives) ? raw.alternatives : [],
      supported_categories: Array.isArray(raw.supported_categories) ? raw.supported_categories : [],
      reported_symptoms: Array.isArray(raw.reported_symptoms) ? raw.reported_symptoms : [],
      pattern_explanation: raw.pattern_explanation ?? null,
      what_is_happening: raw.what_is_happening ?? null,
      contributing_factors: raw.contributing_factors ?? null,
      recommended_care_measures: Array.isArray(raw.recommended_care_measures) ? raw.recommended_care_measures : [],
      biological_explanation: raw.biological_explanation ?? null,
      professional_assessment: raw.professional_assessment ?? null,
      biology_topics: Array.isArray(raw.biology_topics) ? raw.biology_topics : [],
      next_step_guidance: Array.isArray(raw.next_step_guidance) ? raw.next_step_guidance : [],
      gradcam_supported: Boolean(raw.gradcam_supported && gradcamUrl),
      gradcam_layer: raw.gradcam_layer ?? null,
      images: {
        original_url: originalUrl,
        preprocessed_url: preprocessedUrl,
        gradcam_url: gradcamUrl,
      },
    };
  } catch {
    return null;
  }
}

/**
 * Save a complete analysis report and its PNG image payloads to IndexedDB.
 */
export async function saveAnalysisRecord(
  report,
  { originalImage = null, preprocessedImage = null, gradcamImage = null } = {},
  customIndexedDb = null
) {
  if (!report || !report.id) {
    throw new Error('Cannot save analysis record without an ID.');
  }

  const [origPayload, prepPayload, gcamPayload] = await Promise.all([
    normalizeImagePayload(originalImage || report.images?.original_url),
    normalizeImagePayload(preprocessedImage || report.images?.preprocessed_url),
    normalizeImagePayload(gradcamImage || report.images?.gradcam_url),
  ]);

  const recordToStore = {
    ...report,
    saved_to_history: true,
    _original_image: origPayload,
    _preprocessed_image: prepPayload,
    _gradcam_image: gcamPayload,
  };
  delete recordToStore.images;

  const db = await openDatabase(customIndexedDb);
  try {
    const tx = db.transaction(STORE_NAME, 'readwrite');
    tx.objectStore(STORE_NAME).put(recordToStore);
    await txDone(tx);
  } finally {
    db.close();
  }
}

/**
 * List saved analysis reports sorted newest-first, skipping any corrupted records.
 */
export async function listAnalysisRecords(limit = 50, customIndexedDb = null) {
  const safeLimit = Math.max(1, Math.min(Number(limit) || 50, 200));
  let db;
  try {
    db = await openDatabase(customIndexedDb);
  } catch {
    return [];
  }

  try {
    const rawRows = await new Promise((resolve, reject) => {
      const tx = db.transaction(STORE_NAME, 'readonly');
      const req = tx.objectStore(STORE_NAME).getAll();
      req.onsuccess = () => resolve(Array.isArray(req.result) ? req.result : []);
      req.onerror = () => reject(req.error || new Error('Failed to read history records.'));
    });

    rawRows.sort((a, b) => String(b?.created_at || '').localeCompare(String(a?.created_at || '')));
    const hydrated = [];
    for (const row of rawRows.slice(0, safeLimit)) {
      const item = await hydrateRecord(row);
      if (item) hydrated.push(item);
    }
    return hydrated;
  } catch {
    return [];
  } finally {
    db.close();
  }
}

/**
 * Fetch a single saved report by ID; returns null if missing or corrupted.
 */
export async function getAnalysisRecord(id, customIndexedDb = null) {
  if (!id) return null;
  let db;
  try {
    db = await openDatabase(customIndexedDb);
  } catch {
    return null;
  }

  try {
    const raw = await new Promise((resolve, reject) => {
      const tx = db.transaction(STORE_NAME, 'readonly');
      const req = tx.objectStore(STORE_NAME).get(id);
      req.onsuccess = () => resolve(req.result || null);
      req.onerror = () => reject(req.error || new Error('Failed to read analysis record.'));
    });
    return await hydrateRecord(raw);
  } catch {
    return null;
  } finally {
    db.close();
  }
}

/**
 * Delete a single saved report by ID. Returns true if deleted, false if not found.
 */
export async function deleteAnalysisRecord(id, customIndexedDb = null) {
  if (!id) return false;
  const db = await openDatabase(customIndexedDb);
  try {
    const existing = await new Promise((resolve, reject) => {
      const tx = db.transaction(STORE_NAME, 'readonly');
      const req = tx.objectStore(STORE_NAME).get(id);
      req.onsuccess = () => resolve(req.result || null);
      req.onerror = () => reject(req.error);
    });
    if (!existing) return false;

    const tx = db.transaction(STORE_NAME, 'readwrite');
    tx.objectStore(STORE_NAME).delete(id);
    await txDone(tx);
    return true;
  } finally {
    db.close();
  }
}

/**
 * Delete all saved analysis records from IndexedDB.
 */
export async function clearAllAnalysisRecords(customIndexedDb = null) {
  const db = await openDatabase(customIndexedDb);
  try {
    const tx = db.transaction(STORE_NAME, 'readwrite');
    tx.objectStore(STORE_NAME).clear();
    await txDone(tx);
    return true;
  } finally {
    db.close();
  }
}
