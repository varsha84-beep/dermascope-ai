/**
 * Educational visual-characteristic taxonomy for DermaScope AI (browser module).
 *
 * Mirrors `ai/taxonomy.py` 1:1 using exported static metadata in `taxonomyData.json`.
 */

import taxonomyData from './taxonomyData.json' with { type: 'json' };

export const CHARACTERISTIC_CATALOG = taxonomyData.characteristic_catalog;
export const DATASET_LABEL_ALIASES = taxonomyData.dataset_label_aliases;
export const SYMPTOM_FLAG_LABELS = taxonomyData.symptom_flag_labels;

/**
 * Return structured educational visual metadata and biology links for a trained class label.
 * Exact mirror of `ai.taxonomy.get_characteristic_info`.
 */
export function getCharacteristicInfo(classLabel) {
  const normalized = String(classLabel || '')
    .trim()
    .toLowerCase()
    .replaceAll(' ', '_')
    .replaceAll('-', '_');
  const canonicalKey = DATASET_LABEL_ALIASES[normalized] || normalized;

  if (Object.prototype.hasOwnProperty.call(CHARACTERISTIC_CATALOG, canonicalKey)) {
    const entry = structuredClone(CHARACTERISTIC_CATALOG[canonicalKey]);
    entry.canonical_key = canonicalKey;
    entry.raw_label = classLabel;
    return entry;
  }

  const prettyName = String(classLabel || '')
    .replaceAll('_', ' ')
    .replaceAll('-', ' ')
    .replace(/\b\w/g, (ch) => ch.toUpperCase());

  return {
    canonical_key: normalized,
    raw_label: classLabel,
    display_name: `${prettyName} (Visual Pattern)`,
    category_group: 'Custom Dataset Pattern',
    visual_summary: `Visual surface characteristics matching the '${prettyName}' reference category in the trained dataset.`,
    what_is_happening: {
      overview: `The trained model matched this image most closely to the '${prettyName}' visual category from its training dataset.`,
      observed_features: [
        `Surface tone and texture cues aligned with '${prettyName}' reference examples`,
      ],
      biological_process:
        'Visible skin surface appearances arise from interactions among epidermal keratinocytes, melanin pigment distribution, barrier lipids, and underlying dermal capillaries.',
    },
    contributing_factors: {
      distinction_note:
        'A single photograph cannot establish internal triggers or medical causes; the points below describe general skin biology factors.',
      factors: [
        {
          factor: 'Skin Barrier & Epidermal Turnover',
          mechanism: 'Stratum corneum hydration and keratinocyte renewal govern surface smoothness.',
        },
        {
          factor: 'Pigment & Microvascular Contrast',
          mechanism: 'Melanin depth and papillary dermal blood flow shape visible color patterns.',
        },
      ],
    },
    recommended_care_measures: [
      {
        title: 'Gentle Daily Skincare & Hygiene',
        detail: 'Cleanse gently with mild, fragrance-free products and avoid picking or abrasive scrubbing.',
      },
      {
        title: 'Daily Sun Protection',
        detail: 'Protect exposed skin with broad-spectrum SPF 30+ to reduce UV-related barrier stress.',
      },
    ],
    biological_explanation_summary:
      'Explore how the epidermis, dermis, and protective skin barrier coordinate surface structure and appearance.',
    biology_topics: ['epidermis', 'dermis', 'skin-barrier'],
    assessment_profile: {
      default_level: 'monitor_closely',
      title: 'Observe Changes & Seek Care When Warranted',
      summary:
        'Monitor the area for stability over time; consult a qualified healthcare professional if you notice rapid change, bleeding, pain, or persistent concern.',
      watch_signs: [
        'Rapid change in size, color, or shape',
        'Bleeding, oozing, or non-healing crusting',
        'Persistent pain, warmth, or worsening symptoms',
      ],
    },
    next_steps: [
      'Review the related skin biology modules to understand the anatomical structures involved.',
      'Consult a qualified clinician or dermatologist if you notice persistent or worsening changes.',
    ],
  };
}

/**
 * Return ONLY the visual categories genuinely supported by the active model's classes.
 * Exact mirror of `ai.taxonomy.get_supported_patterns_for_classes`.
 */
export function getSupportedPatternsForClasses(classNames) {
  const seenKeys = new Set();
  const supported = [];
  for (const rawCls of classNames || []) {
    const info = getCharacteristicInfo(rawCls);
    const ckey = info.canonical_key;
    if (seenKeys.has(ckey)) continue;
    seenKeys.add(ckey);
    supported.push({
      key: ckey,
      raw_label: rawCls,
      display_name: info.display_name,
      category_group: info.category_group,
      visual_summary: info.visual_summary,
      biology_topics: info.biology_topics,
    });
  }
  return supported;
}
