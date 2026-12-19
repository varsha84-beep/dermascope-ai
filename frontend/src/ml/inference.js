/**
 * Browser TensorFlow.js inference engine for DermaScope AI.
 *
 * Mirrors `ai/inference.py` 1:1:
 * - Loads exported split TFJS LayersModels (`backbone` + `head`), `model_metadata.json`,
 *   and `evaluation_metrics.json`.
 * - Enforces OpenCV-equivalent image quality checks before inference.
 * - Computes 22-class predictions, normalized Shannon entropy, and threshold uncertainty gating.
 * - Generates Grad-CAM spatial attention overlays and educational taxonomy reports.
 */

import { computeGradcamOverlay } from './gradcam.js';
import {
  assessImageQualityFromRgb,
  decodeAndStripExif,
  preprocessForMobileNetFromRgb,
} from './preprocessing.js';
import {
  SYMPTOM_FLAG_LABELS,
  getCharacteristicInfo,
  getSupportedPatternsForClasses,
} from './taxonomy.js';

export const DEFAULT_CONFIDENCE_THRESHOLD = 0.48;
export const DEFAULT_MAX_NORMALIZED_ENTROPY = 0.85;
export const BORDERLINE_CONFIDENCE_MARGIN = 0.04;
export const BORDERLINE_CONFIDENCE_BAND = 0.06;
export const DEFAULT_TFJS_BASE_URL = '/models/tfjs';

let _tfPromise = null;
let _metadataPromise = null;
let _cachedMetadataBundle = null;
let _loadPromise = null;
let _cachedState = null;

async function getTf() {
  if (!_tfPromise) {
    _tfPromise = import('@tensorflow/tfjs');
  }
  return _tfPromise;
}

async function defaultJsonFetcher(url) {
  const res = await fetch(url);
  if (!res.ok) {
    throw new Error(`Failed to fetch ${url} (HTTP ${res.status})`);
  }
  try {
    return await res.json();
  } catch {
    throw new Error(`Failed to parse JSON from ${url} (unexpected server response).`);
  }
}

/**
 * Lightweight metadata loader: fetches only tiny JSON files (~11 KB total)
 * without downloading TensorFlow.js or `.bin` weights on Home/Guidance pages.
 */
export async function loadModelMetadataBundle({
  baseUrl = DEFAULT_TFJS_BASE_URL,
  jsonFetcher = defaultJsonFetcher,
} = {}) {
  if (_cachedMetadataBundle) return _cachedMetadataBundle;
  if (_metadataPromise) return _metadataPromise;

  const cleanBase = baseUrl.replace(/\/+$/, '');
  _metadataPromise = (async () => {
    const [metadata, evaluation] = await Promise.all([
      jsonFetcher(`${cleanBase}/model_metadata.json`),
      jsonFetcher(`${cleanBase}/evaluation_metrics.json`).catch(() => null),
    ]);
    _cachedMetadataBundle = { metadata, evaluation, baseUrl: cleanBase };
    return _cachedMetadataBundle;
  })();

  try {
    return await _metadataPromise;
  } catch (err) {
    _metadataPromise = null;
    throw err;
  }
}

/**
 * Load and cache TFJS runtime + backbone + head + metadata + evaluation metrics.
 * Only downloads `.bin` weights once and caches across navigation.
 */
export async function loadTfjsModelBundle({
  baseUrl = DEFAULT_TFJS_BASE_URL,
  customModelLoaderFactory = null,
  jsonFetcher = defaultJsonFetcher,
} = {}) {
  if (_cachedState) return _cachedState;
  if (_loadPromise) return _loadPromise;

  const cleanBase = baseUrl.replace(/\/+$/, '');

  _loadPromise = (async () => {
    const [tf, metaBundle] = await Promise.all([
      getTf(),
      loadModelMetadataBundle({ baseUrl: cleanBase, jsonFetcher }),
    ]);

    const [backbone, head] = await Promise.all([
      tf.loadLayersModel(
        customModelLoaderFactory
          ? customModelLoaderFactory('backbone')
          : `${cleanBase}/backbone/model.json`
      ),
      tf.loadLayersModel(
        customModelLoaderFactory
          ? customModelLoaderFactory('head')
          : `${cleanBase}/head/model.json`
      ),
    ]);

    _cachedState = {
      tf,
      backbone,
      head,
      metadata: metaBundle.metadata,
      evaluation: metaBundle.evaluation,
      baseUrl: cleanBase,
    };
    return _cachedState;
  })();

  try {
    return await _loadPromise;
  } catch (err) {
    _loadPromise = null;
    throw err;
  }
}

export function clearTfjsModelCache() {
  if (_cachedState) {
    _cachedState.backbone?.dispose?.();
    _cachedState.head?.dispose?.();
  }
  _cachedState = null;
  _loadPromise = null;
  _cachedMetadataBundle = null;
  _metadataPromise = null;
}

/**
 * Report readiness, class names, evaluation metrics, and supported patterns
 * using lightweight metadata JSONs (does not trigger `.bin` weight downloads).
 */
export async function getModelStatus(options = {}) {
  const { metadata, evaluation } = await loadModelMetadataBundle(options);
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
      limitations: [
        'No trained dermatological model weights are currently loaded.',
      ],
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
    confidence_threshold: metadata.confidence_threshold ?? DEFAULT_CONFIDENCE_THRESHOLD,
    max_normalized_entropy: metadata.max_normalized_entropy ?? DEFAULT_MAX_NORMALIZED_ENTROPY,
    supported_patterns: getSupportedPatternsForClasses(classNames),
    evaluation,
    limitations: evaluation?.limitations || [],
  };
}

export function normalizeSymptomFlags(symptomFlags) {
  if (!Array.isArray(symptomFlags) || symptomFlags.length === 0) return [];
  const out = [];
  const seen = new Set();
  for (const flag of symptomFlags) {
    const key = String(flag || '').trim().toLowerCase();
    if (Object.prototype.hasOwnProperty.call(SYMPTOM_FLAG_LABELS, key) && !seen.has(key)) {
      seen.add(key);
      out.push({ key, label: SYMPTOM_FLAG_LABELS[key] });
    }
  }
  return out;
}

/**
 * Exact mirror of `ai.inference._build_professional_assessment`.
 */
export function buildProfessionalAssessment(
  statusKind,
  info,
  reportedSymptoms,
  topProb = null,
  confThreshold = DEFAULT_CONFIDENCE_THRESHOLD
) {
  const symptomLabels = (reportedSymptoms || []).map((s) => s.label);

  if (symptomLabels.length > 0 && (statusKind === 'completed' || statusKind === 'inconclusive' || statusKind === 'unsuitable')) {
    return {
      level: 'recommended',
      title: 'Prompt Clinical Evaluation Recommended (Reported Symptoms)',
      summary:
        'Because you reported ' +
        symptomLabels.join('; ') +
        ', an in-person evaluation by a dermatologist or primary healthcare clinician is recommended regardless of automated image confidence.',
      trigger_reason: 'User-reported concerning or changing skin symptoms.',
      watch_signs: info?.assessment_profile?.watch_signs || [
        'Rapidly changing size, shape, or color',
        'Spontaneous bleeding, oozing, or non-healing crust',
        'Persistent pain, swelling, or warmth',
      ],
      medical_disclaimer:
        'Educational AI observation only — photographs cannot diagnose or rule out medical conditions.',
    };
  }

  if (statusKind === 'unsuitable') {
    return {
      level: 'retake_recommended',
      title: 'Retake Photo Before Assessing',
      summary:
        'Visual analysis was paused because the uploaded photo was too dim, blurry, glaring, or low-resolution. Please retake a well-lit, focused close-up—or seek an in-person exam if the area is painful, bleeding, or changing.',
      trigger_reason: 'Image quality checks detected low sharpness, lighting, or resolution.',
      watch_signs: [
        'Rapidly changing size, shape, or color',
        'Spontaneous bleeding, oozing, or persistent soreness',
      ],
      medical_disclaimer:
        'Educational AI observation only — photographs cannot diagnose or rule out medical conditions.',
    };
  }

  if (statusKind === 'inconclusive') {
    return {
      level: 'inconclusive_retake',
      title: 'Tentative Observation — Clinical Review or Retake Advised',
      summary:
        'Visual features overlapped across multiple skin characteristics, so this automated match is tentative. Try taking a closer, sharply focused photo in soft natural daylight. If the area is new, evolving, or concerning, have a qualified clinician examine it in person.',
      trigger_reason: 'Overlapping visual cues across trained categories.',
      watch_signs: [
        'New or changing size, border irregularity, or color shifts',
        'Bleeding, crusting, itching, or persistent discomfort',
        'Any persistent spot that feels different from surrounding skin',
      ],
      medical_disclaimer:
        'Educational AI observation only — photographs cannot diagnose or rule out medical conditions.',
    };
  }

  const profile = info?.assessment_profile || {};
  return {
    level: profile.default_level || 'monitor_closely',
    title: profile.title || 'Routine Monitoring Appropriate',
    summary:
      profile.summary ||
      'Observe the area over time and seek clinical evaluation if you notice persistent changes or symptoms.',
    trigger_reason:
      profile.default_level === 'recommended'
        ? 'Visual features matched a category where dermoscopic follow-up is advised.'
        : 'No user-reported warning symptoms and no high-risk visual trigger detected.',
    watch_signs: profile.watch_signs || [],
    medical_disclaimer:
      'Educational AI observation only — photographs cannot diagnose or rule out medical conditions.',
  };
}

function roundTo(val, decimals) {
  const factor = 10 ** decimals;
  return Math.round((val + Number.EPSILON) * factor) / factor;
}

/**
 * Run complete skin inference pipeline (quality check + TFJS MobileNetV2 + Grad-CAM + taxonomy)
 * directly on an RGB uint8 buffer.
 */
export async function runSkinInferenceFromRgb({
  rgb,
  width,
  height,
  symptomFlags = [],
  applyClahe = true,
  computeGradcam = true,
  bundleOptions = {},
}) {
  const { tf, backbone, head, metadata } = await loadTfjsModelBundle(bundleOptions);
  const classNames = metadata.class_names;
  const confThreshold = Number(metadata.confidence_threshold ?? DEFAULT_CONFIDENCE_THRESHOLD);
  const maxNormEntropy = Number(metadata.max_normalized_entropy ?? DEFAULT_MAX_NORMALIZED_ENTROPY);

  const quality = assessImageQualityFromRgb(rgb, width, height);
  const { modelInput, rgbPreview } = preprocessForMobileNetFromRgb(rgb, width, height, applyClahe);
  const reportedSymptoms = normalizeSymptomFlags(symptomFlags);
  const supportedCategories = getSupportedPatternsForClasses(classNames);

  if (quality.quality_status === 'unsuitable') {
    return {
      analysis_status: 'inconclusive',
      model_trained: true,
      inconclusive: true,
      inconclusive_reason:
        'Image quality was assessed as unsuitable for reliable visual classification: ' +
        quality.issues.join(' '),
      predicted_label: null,
      predicted_display_name: 'Inconclusive — Image Quality Unsuitable',
      category_group: null,
      confidence_score: null,
      confidence_threshold: roundTo(confThreshold, 4),
      normalized_entropy: null,
      quality,
      alternatives: [],
      supported_categories: supportedCategories,
      reported_symptoms: reportedSymptoms,
      pattern_explanation:
        'Automated skin pattern models require adequate resolution, focus, and balanced lighting. Analyzing severely blurred, dim, or washed-out photos risks misleading results.',
      what_is_happening: {
        overview:
          'Automated visual classification was withheld because the uploaded image failed OpenCV quality validation.',
        observed_features: quality.issues,
        biological_process:
          'Clear surface lighting and focus are necessary to distinguish pigment patterns, redness, and surface texture.',
      },
      contributing_factors: {
        distinction_note:
          'No skin characteristic factors are listed because the photo could not be reliably analyzed.',
        factors: [],
      },
      recommended_care_measures: [
        {
          title: 'Retake in Soft Natural Daylight',
          detail: 'Hold the camera steady 15–20 cm away, tap to lock focus, and avoid harsh flash glare.',
        },
        {
          title: 'Crop Around the Area of Interest',
          detail: 'Use the built-in Crop tool before submitting so background clutter does not skew lighting checks.',
        },
      ],
      biological_explanation: {
        summary: 'While recapturing your image, you can inspect core skin layers in the Skin Biology Explorer.',
        topics: ['skin-barrier', 'epidermis'],
      },
      professional_assessment: buildProfessionalAssessment('unsuitable', null, reportedSymptoms),
      biology_topics: ['skin-barrier', 'epidermis'],
      next_step_guidance: quality.recommendations,
      gradcam_supported: false,
      gradcam_layer: null,
      gradcam_rgb: null,
      preprocessed_rgb: rgbPreview,
    };
  }

  let convFeatures = null;
  let probs = null;

  try {
    const inputTensor = tf.tensor4d(modelInput, [1, 224, 224, 3]);
    convFeatures = backbone.predict(inputTensor);
    inputTensor.dispose();

    const probsTensor = head.predict(convFeatures);
    probs = Array.from(await probsTensor.data());
    probsTensor.dispose();

    const sortedIndices = probs
      .map((p, idx) => ({ p, idx }))
      .sort((a, b) => b.p - a.p)
      .map((x) => x.idx);

    const topIdx = sortedIndices[0];
    const topProb = probs[topIdx];
    const numClasses = classNames.length;
    const eps = 1e-12;
    const entropy = -probs.reduce((acc, p) => acc + p * Math.log(Math.max(p, eps)), 0);
    const normEntropy = numClasses > 1 ? entropy / Math.log(numClasses) : 0.0;

    let gradcamRgb = null;
    let gradcamLayer = null;
    let heatmap7x7 = null;

    if (computeGradcam) {
      const gcam = computeGradcamOverlay({
        tf,
        headModel: head,
        convFeatures,
        rgbPreview,
        classIndex: topIdx,
      });
      gradcamRgb = gcam.overlayRgb;
      gradcamLayer = gcam.layerName;
      heatmap7x7 = gcam.heatmap7x7;
    }

    const alternatives = sortedIndices.slice(0, Math.min(4, numClasses)).map((idx) => {
      const rawLbl = classNames[idx];
      const info = getCharacteristicInfo(rawLbl);
      return {
        raw_label: rawLbl,
        display_name: info.display_name,
        category_group: info.category_group,
        confidence: roundTo(probs[idx], 4),
        biology_topics: info.biology_topics,
      };
    });

    const secondProb = sortedIndices.length > 1 ? probs[sortedIndices[1]] : 0;
    const topMargin = topProb - secondProb;
    const isBorderlineMargin =
      numClasses > 2 &&
      topProb < confThreshold + BORDERLINE_CONFIDENCE_BAND &&
      topMargin < BORDERLINE_CONFIDENCE_MARGIN;
    const isUncertain =
      topProb < confThreshold || normEntropy > maxNormEntropy || isBorderlineMargin;
    const topLabel = classNames[topIdx];
    const topInfo = getCharacteristicInfo(topLabel);

    if (isUncertain) {
      const closestNames = alternatives
        .slice(0, 2)
        .map((a) => a.display_name)
        .join(', ');
      const topWhat = topInfo.what_is_happening || {};
      const topFactors = topInfo.contributing_factors || {};
      const topCare = topInfo.recommended_care_measures || [];
      const uncertaintyReason =
        topProb < confThreshold || normEntropy > maxNormEntropy
          ? `Model confidence (${(topProb * 100).toFixed(1)}%) is below the ${(confThreshold * 100).toFixed(0)}% certainty threshold or visual features overlapped across supported categories (entropy ${normEntropy.toFixed(2)}).`
          : `Top match (${(topProb * 100).toFixed(1)}%) is close to the ${(confThreshold * 100).toFixed(0)}% threshold with a narrow ${(topMargin * 100).toFixed(1)}% margin over the second candidate (${(secondProb * 100).toFixed(1)}%).`;

      return {
        analysis_status: 'inconclusive',
        model_trained: true,
        inconclusive: true,
        inconclusive_reason: uncertaintyReason,
        predicted_label: topLabel,
        predicted_display_name: topInfo.display_name,
        category_group: topInfo.category_group,
        confidence_score: roundTo(topProb, 4),
        confidence_threshold: roundTo(confThreshold, 4),
        normalized_entropy: roundTo(normEntropy, 4),
        quality,
        alternatives,
        supported_categories: supportedCategories,
        reported_symptoms: reportedSymptoms,
        pattern_explanation: `Tentative visual similarity to ${topInfo.display_name}, though surface features overlapped with other skin patterns (${closestNames}).`,
        what_is_happening: {
          overview: `The visual pattern most closely resembles ${topInfo.display_name}, though the match is tentative because similar color or texture cues appeared across multiple categories. ${topWhat.overview || ''}`,
          observed_features: [
            ...(topWhat.observed_features || []),
            'Visual cues overlapped across more than one skin characteristic, so this match is tentative',
          ],
          biological_process:
            topWhat.biological_process ||
            'Overlapping pigment, redness, or texture cues—or lighting and framing variations—can cause multiple cutaneous features to look similar in a standard photograph.',
        },
        contributing_factors: {
          distinction_note:
            'Because this automated observation is tentative, these general skin mechanisms describe the closest visual match for educational context only and do not confirm a cause.',
          factors: [
            ...(topFactors.factors || []),
            {
              factor: 'Lighting, Focus, or Surface Overlap',
              mechanism:
                'Shadows, glare, soft focus, or overlapping redness and scale can blend visual cues between conditions.',
            },
          ],
        },
        recommended_care_measures:
          topCare.length > 0
            ? topCare
            : [
                {
                  title: 'Retake in Even Natural Daylight',
                  detail: 'Capture a sharp close-up at 15–20 cm without flash glare and crop tightly around the area.',
                },
                {
                  title: 'Gentle Baseline Skin Care',
                  detail: 'Keep skin care mild and fragrance-free, avoid picking or harsh scrubbing, and use daily SPF 30+.',
                },
              ],
        biological_explanation: {
          summary:
            topInfo.biological_explanation_summary ||
            'Explore how epidermal structure, melanin pigment, dermal capillaries, and the protective skin barrier shape visible appearance in the Skin Biology Explorer.',
          topics: topInfo.biology_topics,
        },
        professional_assessment: buildProfessionalAssessment(
          'inconclusive',
          topInfo,
          reportedSymptoms,
          topProb,
          confThreshold
        ),
        biology_topics: topInfo.biology_topics,
        next_step_guidance: [
          'Try retaking a sharp close-up in soft natural daylight at 15–20 cm distance.',
          'Consult a healthcare professional or dermatologist if the area is changing, persistent, or symptomatic.',
        ],
        gradcam_supported: gradcamRgb !== null,
        gradcam_layer: gradcamLayer,
        gradcam_rgb: gradcamRgb,
        gradcam_heatmap_7x7: heatmap7x7,
        preprocessed_rgb: rgbPreview,
        raw_probs: probs,
      };
    }

    return {
      analysis_status: 'completed',
      model_trained: true,
      inconclusive: false,
      inconclusive_reason: null,
      predicted_label: topLabel,
      predicted_display_name: topInfo.display_name,
      category_group: topInfo.category_group,
      confidence_score: roundTo(topProb, 4),
      confidence_threshold: roundTo(confThreshold, 4),
      normalized_entropy: roundTo(normEntropy, 4),
      quality,
      alternatives,
      supported_categories: supportedCategories,
      reported_symptoms: reportedSymptoms,
      pattern_explanation: topInfo.visual_summary,
      what_is_happening: topInfo.what_is_happening,
      contributing_factors: topInfo.contributing_factors,
      recommended_care_measures: topInfo.recommended_care_measures,
      biological_explanation: {
        summary: topInfo.biological_explanation_summary,
        topics: topInfo.biology_topics,
      },
      professional_assessment: buildProfessionalAssessment(
        'completed',
        topInfo,
        reportedSymptoms,
        topProb,
        confThreshold
      ),
      biology_topics: topInfo.biology_topics,
      next_step_guidance: topInfo.next_steps,
      gradcam_supported: gradcamRgb !== null,
      gradcam_layer: gradcamLayer,
      gradcam_rgb: gradcamRgb,
      gradcam_heatmap_7x7: heatmap7x7,
      preprocessed_rgb: rgbPreview,
      raw_probs: probs,
    };
  } finally {
    convFeatures?.dispose?.();
  }
}

function rgbUint8ToPngBlob(rgb, width, height) {
  const canvas = document.createElement('canvas');
  canvas.width = width;
  canvas.height = height;
  const ctx = canvas.getContext('2d');
  const imgData = ctx.createImageData(width, height);
  const rgba = imgData.data;
  for (let i = 0, j = 0; i < width * height; i++, j += 3) {
    const k = i * 4;
    rgba[k] = rgb[j];
    rgba[k + 1] = rgb[j + 1];
    rgba[k + 2] = rgb[j + 2];
    rgba[k + 3] = 255;
  }
  ctx.putImageData(imgData, 0, 0);
  return new Promise((resolve) => canvas.toBlob((blob) => resolve(blob), 'image/png'));
}

/**
 * Browser File/Blob entrypoint combining EXIF stripping, quality assessment,
 * TFJS MobileNetV2 inference, Grad-CAM PNG generation, and stage callbacks.
 */
export async function runSkinInferenceFromFile({
  fileOrBlob,
  filename = '',
  symptomFlags = [],
  onStage = null,
  bundleOptions = {},
}) {
  const { rgb, width, height, strippedPngBlob } = await decodeAndStripExif(fileOrBlob, filename);
  if (onStage) {
    onStage({
      type: 'stage',
      stage: 'received',
      message: 'Photo validated and location/device metadata removed.',
    });
  }

  const quality = assessImageQualityFromRgb(rgb, width, height);
  if (onStage) {
    onStage({
      type: 'stage',
      stage: 'preprocessing',
      message: 'Photo clarity, lighting, and contrast checks complete.',
      quality,
    });
  }

  if (onStage && !_cachedState && quality.quality_status !== 'unsuitable') {
    onStage({
      type: 'stage',
      stage: 'pattern_analysis',
      message: 'Loading on-device skin pattern model (cached after first run)...',
    });
  }

  const result = await runSkinInferenceFromRgb({
    rgb,
    width,
    height,
    symptomFlags,
    applyClahe: true,
    computeGradcam: true,
    bundleOptions,
  });

  if (onStage) {
    onStage({
      type: 'stage',
      stage: 'pattern_analysis',
      message: 'Visual pattern analysis and focus map complete.',
    });
  }

  const [preprocessedPngBlob, gradcamPngBlob] = await Promise.all([
    rgbUint8ToPngBlob(result.preprocessed_rgb, 224, 224),
    result.gradcam_rgb ? rgbUint8ToPngBlob(result.gradcam_rgb, 224, 224) : Promise.resolve(null),
  ]);

  if (onStage) {
    onStage({
      type: 'stage',
      stage: 'generating_observations',
      message: 'Biological context and next-step guidance assembled.',
    });
  }

  return {
    ...result,
    original_png_blob: strippedPngBlob,
    preprocessed_png_blob: preprocessedPngBlob,
    gradcam_png_blob: gradcamPngBlob,
  };
}
