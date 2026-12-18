export const SKIN_BIOLOGY_TOPICS = [
  {
    id: 'epidermis',
    name: 'Epidermis',
    layerTag: 'Outermost Stratified Layer',
    depthRange: '0.05 – 1.5 mm thick',
    definition:
      'The epidermis is the avascular, stratified squamous epithelium forming the body’s outermost cellular interface with the external environment.',
    biologicalFunction:
      'Provides the primary physical, chemical, and immunological shield against ultraviolet radiation, microbial invasion, mechanical abrasion, and transepidermal water loss.',
    howItWorks:
      'Proliferating basal keratinocytes in the stratum basale divide continuously and migrate upward through the stratum spinosum, granulosum, and corneum over roughly 28–40 days, flattening and cross-linking keratin filaments while releasing lamellar lipids before shedding as corneocytes.',
    relatedCharacteristics: [
      'Surface scaling, roughness, or hyperkeratotic plaques',
      'Superficial pigment distribution and UV-induced mottling',
      'Fine textural changes and flaking from altered desquamation',
    ],
    scientificExplanation:
      'Because the epidermis lacks blood vessels, keratinocytes depend on diffusion across the dermo-epidermal junction (basement membrane). Specialized resident cells—melanocytes (pigment synthesis), Langerhans cells (antigen presentation), and Merkel cells (mechanoreception)—integrate protective signaling throughout the epidermal strata.',
  },
  {
    id: 'dermis',
    name: 'Dermis',
    layerTag: 'Structural Vascular Core',
    depthRange: '0.6 – 3.0 mm thick',
    definition:
      'The dermis is the dense, collagen- and elastin-rich connective tissue layer positioned directly beneath the epidermal basement membrane.',
    biologicalFunction:
      'Delivers tensile strength, elastic recoil, thermoregulation, sensory innervation, and microvascular nutrient delivery to both dermal cells and the overlying epidermis.',
    howItWorks:
      'Dermal fibroblasts synthesize Type I and Type III collagen fibrils interwoven with elastic fibers inside a glycosaminoglycan-rich extracellular matrix (hyaluronic acid). Superficial papillary capillary loops regulate heat exchange and deliver immune cells during tissue stress.',
    relatedCharacteristics: [
      'Visible erythema (redness) from papillary capillary dilation',
      'Pinpoint or clustered vascular patterns near the upper plexus',
      'Dermal firmness, scar remodeling, and deeper pigment hues',
    ],
    scientificExplanation:
      'Histologically divided into the loose upper papillary dermis—interdigitating with epidermal rete ridges to resist shear forces—and the dense reticular dermis housing thicker collagen bundles, sebaceous units, hair bulbs, and eccrine sweat glands.',
  },
  {
    id: 'hypodermis',
    name: 'Hypodermis',
    layerTag: 'Subcutaneous Cushion',
    depthRange: 'Variable (millimeters to centimeters)',
    definition:
      'Also called subcutaneous tissue or subcutis, the hypodermis is the deepest fibro-adipose layer anchoring the dermis to underlying fascia and muscle.',
    biologicalFunction:
      'Serves as a thermal insulator, mechanical shock absorber, long-term lipid energy reservoir, and conduit for larger blood vessels and peripheral nerves.',
    howItWorks:
      'Lobules of adipocytes (fat cells) are partitioned by fibrous connective septa containing larger arterioles, venules, and lymphatic trunks that branch upward into the reticular dermis.',
    relatedCharacteristics: [
      'Deep contour changes or soft subcutaneous nodules',
      'Supportive vascular perfusion beneath cutaneous surfaces',
      'Tissue mobility and mechanical resilience under pressure',
    ],
    scientificExplanation:
      'Adipocytes in the hypodermis also act as endocrine and paracrine regulators, secreting adipokines and growth factors that influence dermal wound healing, thermogenic balance, and local immune signaling.',
  },
  {
    id: 'melanocytes',
    name: 'Melanocytes',
    layerTag: 'Neural Crest Pigment Cells',
    depthRange: 'Stratum basale (~1:10 basal cell ratio)',
    definition:
      'Melanocytes are specialized dendritic pigment-producing cells derived from the embryonic neural crest and anchored along the epidermal basal layer.',
    biologicalFunction:
      'Synthesize melanin polymers and distribute pigment granules to surrounding keratinocytes to shield nuclear DNA from ultraviolet-induced photochemical damage.',
    howItWorks:
      'Inside specialized lysosome-like organelles called melanosomes, the copper-dependent enzyme tyrosinase oxidizes L-tyrosine into melanin precursors. Mature melanosomes travel along dendritic projections and are transferred to roughly 30–40 neighboring keratinocytes (the epidermal-melanin unit).',
    relatedCharacteristics: [
      'Uniform pigmented macules or clustered pigment patterns',
      'Asymmetric or multi-tonal pigment distributions',
      'Post-inflammatory pigment changes following epidermal stress',
    ],
    scientificExplanation:
      'Human skin tone diversity reflects differences in melanosome size, density, distribution, and eumelanin-to-pheomelanin ratio rather than major differences in absolute melanocyte count per unit area.',
  },
  {
    id: 'melanin',
    name: 'Melanin',
    layerTag: 'Photoprotective Biopolymer',
    depthRange: 'Supranuclear keratinocyte caps',
    definition:
      'Melanin is a family of complex, light-absorbing biopolymers synthesized from tyrosine that govern visible skin, hair, and iris coloration.',
    biologicalFunction:
      'Absorbs broad-spectrum UV and visible photons, scavenges reactive oxygen species (ROS), and positions as protective supranuclear "umbrellas" above keratinocyte nuclei.',
    howItWorks:
      'Melanogenesis diverges into two main pathways: brown-black eumelanin (highly photoprotective and efficient at free-radical quenching) and yellow-red pheomelanin (cysteine-rich and less UV-protective). UV exposure triggers p53 and alpha-MSH signaling to upregulate tyrosinase activity.',
    relatedCharacteristics: [
      'Tan, dark brown, or slate-blue hues depending on pigment depth',
      'Localized hyperpigmentation (freckles, solar lentigines)',
      'Tyndall effect where deeper dermal melanin appears bluish-gray',
    ],
    scientificExplanation:
      'Optical scattering explains why identical melanin molecules appear tan/brown when residing in the superficial epidermis, yet take on a cooler gray or blue-slate hue when situated deeper in the dermis.',
  },
  {
    id: 'sebaceous-glands',
    name: 'Sebaceous Glands',
    layerTag: 'Lipid-Secreting Holocrine Glands',
    depthRange: 'Mid-dermis (pilosebaceous unit)',
    definition:
      'Sebaceous glands are microscopic, lobulated holocrine glands typically connected to hair follicles, concentrated heavily on the face, scalp, and upper trunk.',
    biologicalFunction:
      'Produce sebum—a complex lipid mixture that lubricates hair shafts, reinforces surface waterproofing, delivers vitamin E, and maintains an acidic antimicrobial skin surface.',
    howItWorks:
      'Sebocytes proliferate at the gland periphery, accumulate lipid droplets (triglycerides, wax esters, squalene) as they mature toward the center, and undergo holocrine rupture to release sebum through the sebaceous duct into the follicular canal.',
    relatedCharacteristics: [
      'Oily surface sheen and visible follicular pore prominence',
      'Comedonal or papular elevations around follicular openings',
      'Localized sebaceous hyperplasia or follicular congestion',
    ],
    scientificExplanation:
      'Sebaceous activity is tightly modulated by androgen receptors, local neuroendocrine cues, and sebocyte differentiation pathways. When sebum mixes with desquamating follicular corneocytes, follicular plugging can occur.',
  },
  {
    id: 'hair-follicles',
    name: 'Hair Follicles',
    layerTag: 'Pilosebaceous Mini-Organs',
    depthRange: 'Epidermal invagination into dermis/subcutis',
    definition:
      'A hair follicle is a dynamic tubular invagination of the epidermis extending into the dermis or hypodermis that anchors and regenerates a keratinized hair shaft.',
    biologicalFunction:
      'Produces protective hair fibers, provides tactile mechanosensation via perifollicular nerve endings, houses stem-cell niches for epidermal repair, and channels sebum to the surface.',
    howItWorks:
      'Each follicle cycles through anagen (active matrix proliferation), catagen (controlled regression), and telogen (resting phase), driven by reciprocal signaling between dermal papilla fibroblasts and epithelial stem cells in the follicular bulge.',
    relatedCharacteristics: [
      'Follicle-centered bumps, perifollicular erythema, or central hairs',
      'Ingrown hair inflammation and follicular hyperkeratosis',
      'Pore architecture and perifollicular pigment halos',
    ],
    scientificExplanation:
      'Follicular bulge stem cells do more than regrow hair—after superficial epidermal abrasion, bulge progenitors migrate upward to accelerate re-epithelialization of the surrounding skin surface.',
  },
  {
    id: 'skin-barrier',
    name: 'Skin Barrier',
    layerTag: 'Stratum Corneum & Acid Mantle',
    depthRange: 'Top 10–20 µm of epidermis',
    definition:
      'The skin barrier is the functional "brick-and-mortar" defensive shield formed by corneocytes, intercellular lipid lamellae, natural moisturizing factor (NMF), and the surface acid mantle.',
    biologicalFunction:
      'Prevents excessive transepidermal water loss (TEWL), blocks allergens, irritants, and pathogens, and sustains an acidic pH (~4.5–5.5) favorable to beneficial commensal flora.',
    howItWorks:
      'Anucleate corneocytes ("bricks") filled with cross-linked keratin and hygroscopic NMF amino acids sit embedded in an organized extracellular matrix ("mortar") composed roughly of 50% ceramides, 25% cholesterol, and 15% free fatty acids.',
    relatedCharacteristics: [
      'Dryness, fine scaling, cracking, or dull surface texture',
      'Heightened surface sensitivity and diffuse mild redness',
      'Impaired barrier recovery after harsh detergents or UV stress',
    ],
    scientificExplanation:
      'Acidic pH (~4.7) is essential for lipid-processing enzymes like beta-glucocerebrosidase and acid sphingomyelinase to assemble ceramide bilayers; alkaline soaps elevate surface pH and disrupt this enzymatic assembly.',
  },
  {
    id: 'inflammation',
    name: 'Inflammation',
    layerTag: 'Cutaneous Immune Response',
    depthRange: 'Epidermal–dermal immune axis',
    definition:
      'Cutaneous inflammation is a coordinated vascular, cellular, and biochemical defense cascade triggered when skin encounters tissue injury, barrier breach, allergens, or microbes.',
    biologicalFunction:
      'Recruits immune effectors to neutralize threats, clears damaged cellular debris, and initiates keratinocyte and fibroblast tissue-repair signaling.',
    howItWorks:
      'Damaged keratinocytes release alarmins and cytokines (such as IL-1, TNF-alpha) while dermal mast cells release histamine. Adjacent papillary arterioles dilate (producing visible redness and warmth) and increase microvascular permeability, allowing neutrophils, macrophages, and T-lymphocytes to infiltrate.',
    relatedCharacteristics: [
      'Visible erythema (pink to deep red hue across skin tones, or violaceous/hyperpigmented tones in darker skin)',
      'Edema (localized swelling), warmth, or raised papular borders',
      'Post-inflammatory hyperpigmentation (PIH) after resolution',
    ],
    scientificExplanation:
      'Crucially, inflammation presents visually differently across skin tones: on lighter skin it typically reads as bright pink or red, whereas on richly melanized skin erythema may appear subtle, plum-toned, violaceous, or quickly accompanied by post-inflammatory darkening.',
  },
];

export function getBiologyTopicById(id) {
  return SKIN_BIOLOGY_TOPICS.find((t) => t.id === id) || SKIN_BIOLOGY_TOPICS[0];
}
