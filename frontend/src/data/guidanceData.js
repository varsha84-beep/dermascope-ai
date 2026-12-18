export const GENERAL_SKIN_HEALTH_CARDS = [
  {
    title: 'Daily Photoprotection',
    summary:
      'Broad-spectrum UV protection (SPF 30+) shields melanocytes and dermal collagen from cumulative UVA/UVB DNA and extracellular matrix damage.',
    points: [
      'Apply generously to exposed areas 15 minutes before prolonged outdoor daylight.',
      'Reapply every 2 hours during outdoor activity, swimming, or perspiration.',
      'Combine sunscreen with wide-brimmed hats and shade during peak UV hours.',
    ],
  },
  {
    title: 'Gentle Skin Hygiene',
    summary:
      'Cleansing should remove excess sebum, particulate pollutants, and microbes without stripping intercellular ceramides or raising skin pH.',
    points: [
      'Use lukewarm water rather than hot water, which accelerates lipid washout.',
      'Choose mild, fragrance-free, pH-balanced (~5.0) syndet cleansers over harsh alkaline bar soaps.',
      'Pat skin gently with a clean towel instead of vigorous rubbing.',
    ],
  },
  {
    title: 'Supporting the Skin Barrier',
    summary:
      'Healthy stratum corneum hydration relies on balanced humectants, emollients, and physiological lipids.',
    points: [
      'Apply moisturizer within 2–3 minutes of bathing to trap surface hydration.',
      'Look for barrier-supportive lipids such as ceramides, cholesterol, squalane, or petrolatum.',
      'Avoid layering multiple strong exfoliating acids or retinoids simultaneously if stinging occurs.',
    ],
  },
];

export const VISIBLE_CHARACTERISTIC_GUIDE = [
  {
    pattern: 'Localized Pigmented Spots',
    appearance: 'Flat or slightly raised tan, brown, or dark areas driven by concentrated melanin.',
    biologyLink: 'melanocytes',
    notes:
      'Can reflect benign lentigines or nevi, or evolving lesions that merit dermoscopic evaluation if asymmetric or changing.',
  },
  {
    pattern: 'Erythematous / Reactive Patches',
    appearance: 'Pink, red, or violaceous areas reflecting papillary microvascular dilation and immune signaling.',
    biologyLink: 'inflammation',
    notes:
      'In deeper skin tones, inflammation may appear muted purple, dark brown, or gray rather than bright red.',
  },
  {
    pattern: 'Dryness & Surface Scaling',
    appearance: 'Flaky, rough, or dull patches caused by disrupted corneocyte shedding and barrier lipid depletion.',
    biologyLink: 'skin-barrier',
    notes:
      'Persistent rough, crusted, or non-healing plaques on sun-exposed sites should always be inspected by a clinician.',
  },
  {
    pattern: 'Follicular & Sebaceous Bumps',
    appearance: 'Pore-centered papules, comedones, or small cysts clustered along hair-bearing or oily regions.',
    biologyLink: 'sebaceous-glands',
    notes:
      'Gentle cleansing helps prevent secondary irritation; avoid squeezing, which risks dermal scarring.',
  },
];

export const SEEK_PROFESSIONAL_CRITERIA = [
  {
    code: 'A — Asymmetry',
    detail: 'One half of a pigmented spot does not match the visual shape or contour of the other half.',
  },
  {
    code: 'B — Border Irregularity',
    detail: 'Edges appear notched, scalloped, blurred, or poorly demarcated rather than smooth.',
  },
  {
    code: 'C — Color Variation',
    detail: 'Multiple shades within one lesion (tan, dark brown, black, red, white, or blue-gray).',
  },
  {
    code: 'D — Diameter & Growth',
    detail: 'Spots larger than 6 mm (roughly a pencil eraser) or visibly expanding over weeks to months.',
  },
  {
    code: 'E — Evolving or Symptomatic',
    detail: 'Any spot changing in size, shape, or color, or developing bleeding, oozing, crusting, or persistent itching/pain.',
  },
];
