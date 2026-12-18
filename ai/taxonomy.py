"""Educational visual-characteristic taxonomy for DermaScope AI.

Maps trained class labels (including HAM10000 / ISIC / Fitzpatrick17k keys
and custom visual pattern classes) to structured, non-diagnostic educational
observations, biological explanations, contributing factors, safe care measures,
Skin Biology Explorer links, and context-aware safety assessment profiles.

DermaScope AI never diagnoses medical conditions or prescribes treatments.
"""

from __future__ import annotations

from typing import Any, Dict, List


CHARACTERISTIC_CATALOG: Dict[str, Dict[str, Any]] = {
    "uniform_pigmented_pattern": {
        "display_name": "Uniform Pigmentation Variation",
        "category_group": "Pigmentation Variations",
        "visual_summary": (
            "A relatively well-demarcated pigmented area showing even tan-to-brown "
            "color distribution and regular outer border contours."
        ),
        "what_is_happening": {
            "overview": (
                "The model identified visual characteristics consistent with a localized, "
                "uniformly pigmented skin spot. Common examples in dermatological reference "
                "datasets include benign melanocytic nevi (moles) or localized lentigines."
            ),
            "observed_features": [
                "Consistent pigment tone (tan, light brown, or medium brown) without abrupt color patches",
                "Smooth, predictable border transition against surrounding skin",
                "Symmetrical overall pigment distribution across the region of interest",
            ],
            "biological_process": (
                "Melanocytes along the epidermal basal layer or upper dermo-epidermal junction "
                "cluster and transfer melanin-filled melanosomes evenly to neighboring keratinocytes, "
                "producing a steady localized brown hue."
            ),
        },
        "contributing_factors": {
            "distinction_note": (
                "A photograph alone cannot determine genetic background, UV exposure history, or "
                "cellular histology. The factors below summarize general cutaneous mechanisms "
                "associated with localized melanin clustering."
            ),
            "factors": [
                {
                    "factor": "Melanin Distribution & Clustering",
                    "mechanism": "Localized nests of melanocytes produce higher concentrations of eumelanin compared with surrounding basal epidermis.",
                },
                {
                    "factor": "Cumulative Ultraviolet (UV) Exposure",
                    "mechanism": "UV radiation stimulates alpha-MSH and tyrosinase pathways, upregulating melanin synthesis over time.",
                },
                {
                    "factor": "Genetic & Developmental Factors",
                    "mechanism": "Inherited skin phototype and melanocyte signaling patterns strongly influence how evenly pigment nests form.",
                },
                {
                    "factor": "Epidermal Turnover Rate",
                    "mechanism": "How quickly pigmented keratinocytes migrate upward and shed affects surface tone sharpness.",
                },
            ],
        },
        "recommended_care_measures": [
            {
                "title": "Daily Broad-Spectrum Sun Protection",
                "detail": "Apply broad-spectrum SPF 30+ sunscreen to UV-exposed areas and reapply outdoors to reduce UV-driven melanocyte stimulation.",
            },
            {
                "title": "Gentle, Non-Abrasive Cleansing",
                "detail": "Use a mild, fragrance-free cleanser and avoid harsh physical scrubs or picking at pigmented spots.",
            },
            {
                "title": "Consistent Periodic Self-Observation",
                "detail": "Photograph steady spots every few months in similar natural daylight to easily notice whether size, shape, or color remains stable.",
            },
            {
                "title": "Avoid Unverified Lightening Agents",
                "detail": "Do not apply unregulated bleaching creams or strong acids to pigmented spots, as barrier irritation can alter surface appearance.",
            },
        ],
        "biological_explanation_summary": (
            "Uniform pigmentation arises within the epidermis where basal melanocytes synthesize melanin "
            "and distribute pigment granules to surrounding keratinocytes, protected by an intact stratum corneum skin barrier."
        ),
        "biology_topics": ["melanocytes", "melanin", "epidermis", "skin-barrier"],
        "assessment_profile": {
            "default_level": "routine_observation",
            "title": "Routine Visual Observation Appropriate",
            "summary": (
                "Uniform, evenly colored pigmented patterns without new symptoms typically warrant "
                "routine self-observation and daily sun protection rather than urgent intervention."
            ),
            "watch_signs": [
                "Noticeable asymmetry where one half stops matching the other",
                "Borders becoming irregular, notched, or poorly defined",
                "New multi-tonal color shifts (dark black, red, white, or blue-gray areas)",
                "Diameter growth (> 6 mm) or new bleeding, itching, or crusting",
            ],
        },
        "next_steps": [
            "Observe periodically under consistent natural lighting for stability in size, border, and color.",
            "Use daily broad-spectrum SPF 30+ on sun-exposed skin.",
            "Seek an in-person clinical exam only if you notice progressive change or new symptoms.",
        ],
    },
    "variegated_pigmented_pattern": {
        "display_name": "Irregular / Variegated Pigmentation Variation",
        "category_group": "Pigmentation Variations",
        "visual_summary": (
            "An area displaying multi-tonal pigment variation (tan, dark brown, black, or slate hues) "
            "or uneven border and internal structure across the surface."
        ),
        "what_is_happening": {
            "overview": (
                "The model detected visual features associated with variegated or asymmetric pigmentation. "
                "In reference dermatology datasets, this category includes atypical pigmented lesions, "
                "melanoma-spectrum patterns, and certain pigmented basal/epidermal proliferations."
            ),
            "observed_features": [
                "Multiple shades or uneven pigment density within the same lesion boundary",
                "Asymmetric contour or irregular, scalloped, or fading outer margins",
                "Focal dark clusters or subtle tonal contrast highlighted in the Grad-CAM attention map",
            ],
            "biological_process": (
                "When melanocytes proliferate unevenly or reside at varying depths across the epidermis "
                "and upper papillary dermis, light scatters differently—superficial melanin reads tan/brown "
                "while deeper dermal melanin can appear gray or slate-toned."
            ),
        },
        "contributing_factors": {
            "distinction_note": (
                "Visual asymmetry in a photograph cannot distinguish benign atypical spots from serious "
                "conditions; only an in-person dermoscopic exam (and biopsy if indicated) can establish cellular status."
            ),
            "factors": [
                {
                    "factor": "Depth-Dependent Melanin Scattering",
                    "mechanism": "Pigment located at different depths across the epidermis and dermis produces multi-tonal brown, black, or gray hues (Tyndall scattering).",
                },
                {
                    "factor": "Uneven Melanocyte Activity",
                    "mechanism": "Irregular melanocyte distribution along the basal layer creates focal darker or lighter zones.",
                },
                {
                    "factor": "Ultraviolet Stress & Photodamage",
                    "mechanism": "Intermittent or cumulative UV exposure can alter DNA repair and melanocyte growth signaling.",
                },
                {
                    "factor": "Local Inflammatory or Vascular Changes",
                    "mechanism": "Subtle dermal immune reactivity or capillary changes can introduce pink or reddish tones alongside brown pigment.",
                },
            ],
        },
        "recommended_care_measures": [
            {
                "title": "Protect the Area from Friction & UV",
                "detail": "Shield the spot from direct sunlight with UPF clothing or broad-spectrum SPF 30+ and avoid mechanical rubbing.",
            },
            {
                "title": "Do Not Pick, Scratch, or Self-Treat",
                "detail": "Avoid home removal pastes, harsh exfoliants, or picking, which obscure clinical borders and injure the skin barrier.",
            },
            {
                "title": "Document Appearance for Your Clinician",
                "detail": "Keep clear, unedited photos taken beside a millimeter ruler in natural light to help a clinician track timeline changes.",
            },
        ],
        "biological_explanation_summary": (
            "Multi-tonal pigmentation involves altered melanocyte organization at the epidermal-dermal junction, "
            "depth-dependent melanin light scattering, and potential localized dermal vascular or inflammatory responses."
        ),
        "biology_topics": ["melanocytes", "melanin", "epidermis", "dermis", "inflammation"],
        "assessment_profile": {
            "default_level": "recommended",
            "title": "In-Person Dermatological Assessment Recommended",
            "summary": (
                "Because variegated or asymmetric pigmented features overlap visually with lesions that "
                "benefit from dermoscopic magnification, scheduling a routine in-person evaluation with a "
                "qualified dermatologist or healthcare professional is recommended."
            ),
            "watch_signs": [
                "Rapid change in size, elevation, or pigment pattern over weeks to months",
                "Spontaneous bleeding, oozing, ulceration, or non-healing crust",
                "New tenderness, itching, or pain in a previously quiet pigmented area",
                "An 'ugly duckling' appearance noticeably different from your other spots",
            ],
        },
        "next_steps": [
            "Schedule an in-person dermoscopic exam with a dermatologist or primary clinician.",
            "Avoid picking, abrading, or applying unverified topical products to the spot.",
            "Bring timeline notes and clear photos in natural light to your appointment.",
        ],
    },
    "keratotic_scaling_pattern": {
        "display_name": "Dryness, Scaling & Uneven Texture",
        "category_group": "Dryness, Scaling & Uneven Texture",
        "visual_summary": (
            "Rough, thickened, flaky, or slightly raised surface texture reflecting altered "
            "surface keratin buildup or stratum corneum barrier disruption."
        ),
        "what_is_happening": {
            "overview": (
                "The model identified visual texture patterns associated with thickened surface keratin, "
                "dryness, or scaling. In dermatological image datasets, these visual features commonly appear "
                "in benign seborrheic keratoses, dry hyperkeratotic patches, and sun-exposed rough plaques."
            ),
            "observed_features": [
                "Uneven, matte, verrucous, or subtly fissured surface topography",
                "Dry flaking or localized scaling along the epidermal surface",
                "Variable light-tan to earthy-brown keratinized surface contrast",
            ],
            "biological_process": (
                "Keratinocytes in the epidermis normally divide in the basal layer and shed invisibly as flat "
                "corneocytes. When keratinocyte turnover accelerates or desquamation slows, compact layers of "
                "keratin and corneocytes accumulate on top of the skin barrier, creating visible roughness or scale."
            ),
        },
        "contributing_factors": {
            "distinction_note": (
                "Surface scaling alone cannot pinpoint whether roughness stems from benign keratin buildup, "
                "chronic dryness, friction, or sun-induced changes; context and duration matter."
            ),
            "factors": [
                {
                    "factor": "Altered Corneocyte Turnover",
                    "mechanism": "Slower or uneven shedding of dead surface keratinocytes causes dry scales or thickened keratin layers.",
                },
                {
                    "factor": "Skin Barrier Lipid Depletion",
                    "mechanism": "Reduced ceramides, cholesterol, and free fatty acids increase transepidermal water loss (TEWL), amplifying dryness and flaking.",
                },
                {
                    "factor": "Cumulative Sun Exposure & Environmental Dryness",
                    "mechanism": "Chronic UV exposure and low-humidity environments stress epidermal differentiation and surface hydration.",
                },
                {
                    "factor": "Mechanical Friction or Mild Irritation",
                    "mechanism": "Repeated rubbing from clothing or harsh alkaline cleansers triggers protective thickening of the stratum corneum.",
                },
            ],
        },
        "recommended_care_measures": [
            {
                "title": "Replenish Barrier Moisture Gently",
                "detail": "Apply a bland, fragrance-free moisturizer containing ceramides, glycerin, or petrolatum onto slightly damp skin to reduce surface dryness.",
            },
            {
                "title": "Use Mild Lukewarm Cleansing",
                "detail": "Cleanse with gentle, pH-balanced syndet washes rather than hot water or abrasive scrubs that strip protective barrier lipids.",
            },
            {
                "title": "Avoid Picking or Scraping Scales",
                "detail": "Picking thickened or flaky patches can tear underlying epidermis, trigger bleeding, and invite secondary irritation.",
            },
            {
                "title": "Protect Rough Areas from UV",
                "detail": "Apply daily broad-spectrum SPF 30+ on sun-exposed textured patches to minimize further photo-stress.",
            },
        ],
        "biological_explanation_summary": (
            "Textured and scaling characteristics center on the epidermis and outer stratum corneum skin barrier, "
            "where keratinocyte differentiation, desquamation enzymes, and intercellular lipid bilayers govern surface smoothness."
        ),
        "biology_topics": ["skin-barrier", "epidermis", "melanin"],
        "assessment_profile": {
            "default_level": "monitor_closely",
            "title": "Supportive Barrier Care & Routine Monitoring",
            "summary": (
                "Stable, rough or scaly skin textures often reflect benign keratin accumulation or barrier "
                "dryness and can be supported with gentle moisturization and routine monitoring—seek clinical "
                "review if a rough patch persists unchanged, bleeds, or feels tender."
            ),
            "watch_signs": [
                "A rough or crusted patch that repeatedly bleeds, oozes, or fails to heal",
                "Rapid thickening, firm tenderness, or an inflamed red rim around the base",
                "Sudden eruption of many itchy textured spots over a short period",
            ],
        },
        "next_steps": [
            "Maintain gentle cleansing and fragrance-free barrier moisturization.",
            "Avoid picking scales and protect sun-exposed skin with SPF 30+.",
            "Have any persistent, bleeding, or tender rough patch checked by a healthcare professional.",
        ],
    },
    "vascular_telangiectatic_pattern": {
        "display_name": "Visible Redness & Vascular Pattern",
        "category_group": "Visible Redness",
        "visual_summary": (
            "Localized pink, bright red, or violaceous surface coloration associated with "
            "superficial dermal capillary prominence or microvascular dilation."
        ),
        "what_is_happening": {
            "overview": (
                "The model detected visible redness and localized vascular tone. In dermatological reference "
                "sets, this visual pattern corresponds to superficial capillary clusters such as benign "
                "cherry angiomas, hemangiomas, or localized microvascular prominence near the skin surface."
            ),
            "observed_features": [
                "Distinct pink, cherry-red, or plum-red coloration relative to surrounding skin",
                "Well-circumscribed pinpoint, dome-like, or clustered microvascular appearance",
                "Color contrast driven by oxyhemoglobin in superficial dermal capillaries",
            ],
            "biological_process": (
                "Just beneath the epidermis, the upper papillary dermis houses loops of fine blood vessels. "
                "When capillaries dilate or form small benign vascular tufts close to the surface, red light "
                "reflection from hemoglobin becomes visibly prominent through the translucent epidermis."
            ),
        },
        "contributing_factors": {
            "distinction_note": (
                "Redness in an image can look similar across benign capillary spots, transient flushing, and "
                "localized inflammatory bumps; clinical history and blanching behavior cannot be measured from a static photo."
            ),
            "factors": [
                {
                    "factor": "Superficial Dermal Capillary Dilation",
                    "mechanism": "Widened or clustered microvessels in the upper dermis hold greater blood volume near the surface.",
                },
                {
                    "factor": "Local Inflammatory Signaling",
                    "mechanism": "Cytokines and mast-cell histamine increase microvascular blood flow and permeability during mild irritation.",
                },
                {
                    "factor": "Age-Related & Genetic Vascular Framing",
                    "mechanism": "Small benign capillary proliferations (such as cherry angiomas) commonly increase naturally with age.",
                },
                {
                    "factor": "Thermal, Friction, or UV Triggers",
                    "mechanism": "Heat, sun exposure, or mechanical friction temporarily amplify superficial blood flow and visible redness.",
                },
            ],
        },
        "recommended_care_measures": [
            {
                "title": "Use Gentle, Non-Irritating Skincare",
                "detail": "Choose mild, fragrance-free cleansers and avoid alcohol-heavy toners, menthol, or rough washcloths.",
            },
            {
                "title": "Protect from Mechanical Trauma",
                "detail": "Avoid scratching, shaving directly over raised red spots, or squeezing them, as superficial capillaries bleed easily.",
            },
            {
                "title": "Moderate Temperature & Sun Exposure",
                "detail": "Use lukewarm water instead of hot water and apply gentle broad-spectrum mineral or sensitive-skin SPF 30+.",
            },
        ],
        "biological_explanation_summary": (
            "Visible redness reflects vascular architecture and blood flow inside the papillary dermis, "
            "modulated by cutaneous inflammatory mediators and shielded externally by the epidermal skin barrier."
        ),
        "biology_topics": ["dermis", "inflammation", "skin-barrier", "hypodermis"],
        "assessment_profile": {
            "default_level": "monitor_closely",
            "title": "Gentle Care & Observation for Stability",
            "summary": (
                "Small, stable red vascular spots are frequently benign, though surface redness can also "
                "overlap with inflammatory or fragile lesions. Gentle skincare and monitoring for bleeding or "
                "rapid growth are appropriate."
            ),
            "watch_signs": [
                "Spontaneous bleeding or repeated bleeding from minor clothing friction",
                "Rapid enlargement, darkening, or development of a hard crusted center",
                "Spreading warmth, throbbing pain, or worsening surrounding swelling",
            ],
        },
        "next_steps": [
            "Protect the spot from friction, scratching, and harsh temperatures.",
            "Monitor whether it stays stable in size or bleeds easily.",
            "Consult a healthcare professional if it enlarges rapidly, bleeds spontaneously, or becomes painful.",
        ],
    },
    "follicular_sebaceous_pattern": {
        "display_name": "Acne-Like / Follicular Pattern",
        "category_group": "Acne-Like Lesions",
        "visual_summary": (
            "Localized papular, comedonal, or pore-centered bumps clustered around hair follicle "
            "and sebaceous duct openings."
        ),
        "what_is_happening": {
            "overview": (
                "The model identified visual features consistent with acne-like or follicular lesions, "
                "characterized by small pore-centered elevations, comedonal plugging, or surrounding redness."
            ),
            "observed_features": [
                "Discrete pore-centered papules, white/dark comedonal plugs, or localized bumps",
                "Perifollicular pink-to-red halos indicating localized immune activity",
                "Texture variation concentrated around pilosebaceous openings",
            ],
            "biological_process": (
                "Inside a pilosebaceous unit, excess sebum mixes with sticky, slow-shedding corneocytes inside "
                "the follicular canal, forming a microcomedo plug. Trapped lipids and resident follicular flora "
                "trigger local inflammatory cytokines, creating visible redness and swelling."
            ),
        },
        "contributing_factors": {
            "distinction_note": (
                "An image can show pore-centered bumps or surface redness, but cannot measure hormone levels, "
                "microbial activity, or dietary/medication influences."
            ),
            "factors": [
                {
                    "factor": "Sebum Production",
                    "mechanism": "Androgen-responsive sebaceous glands release triglycerides and wax esters into the hair follicle canal.",
                },
                {
                    "factor": "Dead Skin Cell Accumulation",
                    "mechanism": "Follicular hyperkeratosis causes corneocytes to cohere inside pores instead of shedding cleanly.",
                },
                {
                    "factor": "Localized Inflammation",
                    "mechanism": "Immune signaling around congested follicles dilates nearby dermal capillaries and recruits white blood cells.",
                },
                {
                    "factor": "Skin Barrier Disruption & Occlusion",
                    "mechanism": "Over-washing, harsh scrubs, or heavy occlusive products can irritate follicular openings and worsen reactivity.",
                },
            ],
        },
        "recommended_care_measures": [
            {
                "title": "Gentle Twice-Daily Cleansing",
                "detail": "Wash gently with a mild, pH-balanced cleanser and lukewarm water; avoid aggressive scrubbing that damages the skin barrier.",
            },
            {
                "title": "Avoid Picking or Squeezing Lesions",
                "detail": "Squeezing pushes follicular contents deeper into the dermis, worsening inflammation and post-inflammatory marks.",
            },
            {
                "title": "Choose Non-Comedogenic Formulations",
                "detail": "Use lightweight, non-comedogenic moisturizers and oil-free sunscreens to support barrier hydration without clogging pores.",
            },
            {
                "title": "Maintain Basic Skin Hygiene",
                "detail": "Keep items touching skin (pillowcases, phone screens, sports gear) clean and avoid heavy friction.",
            },
        ],
        "biological_explanation_summary": (
            "Acne-like characteristics center on the pilosebaceous unit—where hair follicles, lipid-producing "
            "sebaceous glands, follicular epidermal cells, and dermal inflammatory pathways interact."
        ),
        "biology_topics": ["sebaceous-glands", "hair-follicles", "inflammation", "skin-barrier"],
        "assessment_profile": {
            "default_level": "routine_observation",
            "title": "Consistent Gentle Skin Hygiene & Barrier Support",
            "summary": (
                "Mild, superficial follicular congestion often responds well to gentle cleansing, "
                "non-comedogenic skincare, and avoiding picking. Seek clinical guidance if blemishes become "
                "deep, painful, cystic, or leave persistent scarring."
            ),
            "watch_signs": [
                "Deep, firm, or painful nodules/cysts beneath the surface",
                "Persistent scarring or widespread post-inflammatory dark marks",
                "Sudden severe flare accompanied by fever or systemic discomfort",
            ],
        },
        "next_steps": [
            "Follow gentle twice-daily cleansing and non-comedogenic barrier hydration.",
            "Avoid squeezing or harsh abrasive scrubs.",
            "Speak with a healthcare professional if lesions are painful, deep, nodular, or scarring.",
        ],
    },
    "erythematous_inflammatory_pattern": {
        "display_name": "Diffuse Redness & Inflammatory Pattern",
        "category_group": "Visible Redness",
        "visual_summary": (
            "Broad pink-to-red (or plum/violaceous on deeper skin tones) surface appearance "
            "reflecting superficial microvascular dilation and skin barrier reactivity."
        ),
        "what_is_happening": {
            "overview": (
                "The model observed diffuse surface redness and mild textural reactivity typical of "
                "cutaneous inflammatory responses or compromised stratum corneum barrier function."
            ),
            "observed_features": [
                "Blotchy or diffuse pink, red, or warm-toned discoloration",
                "Subtle surface dryness, fine flaking, or mild edema",
                "Broad activation across adjacent skin zones rather than a single discrete border",
            ],
            "biological_process": (
                "When environmental irritants, allergens, or barrier dryness stress surface keratinocytes, "
                "keratinocytes release inflammatory messengers that dilate upper dermal capillaries and draw "
                "immune cells toward the dermo-epidermal junction."
            ),
        },
        "contributing_factors": {
            "distinction_note": (
                "Visual redness alone cannot distinguish irritant contact reactivity, heat flushing, dryness, "
                "or chronic inflammatory skin conditions."
            ),
            "factors": [
                {
                    "factor": "Skin Barrier Disruption",
                    "mechanism": "Loss of stratum corneum lipids increases permeability to external irritants and accelerates moisture loss.",
                },
                {
                    "factor": "Cutaneous Inflammatory Signaling",
                    "mechanism": "Keratinocyte cytokines and mast-cell mediators promote vasodilation in the papillary dermis.",
                },
                {
                    "factor": "Environmental Irritants & Weather",
                    "mechanism": "Fragrances, harsh surfactants, wind, UV exposure, and temperature extremes amplify reactivity.",
                },
            ],
        },
        "recommended_care_measures": [
            {
                "title": "Simplify to Fragrance-Free Care",
                "detail": "Pause exfoliating acids, essential oils, and fragranced products until surface calmness returns.",
            },
            {
                "title": "Support Barrier Lipids",
                "detail": "Apply a gentle ceramide-rich moisturizer regularly after lukewarm washing to reduce moisture loss.",
            },
            {
                "title": "Daily Mineral Sun Protection",
                "detail": "Use gentle zinc-oxide or sensitive-skin SPF 30+ and avoid prolonged heat or direct sun.",
            },
        ],
        "biological_explanation_summary": (
            "Diffuse redness reflects cross-talk between a stressed epidermal skin barrier and microvascular "
            "inflammatory signaling within the underlying papillary dermis."
        ),
        "biology_topics": ["inflammation", "skin-barrier", "dermis", "epidermis"],
        "assessment_profile": {
            "default_level": "monitor_closely",
            "title": "Barrier-Calming Care & Trigger Monitoring",
            "summary": (
                "Mild diffuse redness often calms with barrier-repair skincare and irritant avoidance. "
                "Seek clinical evaluation if redness spreads rapidly, blisters, oozes, or persists."
            ),
            "watch_signs": [
                "Rapidly spreading redness, significant swelling, or skin warmth",
                "Blistering, honey-colored crusting, weeping, or severe itching/pain",
                "Redness accompanied by fever or eye involvement",
            ],
        },
        "next_steps": [
            "Simplify skincare to gentle, fragrance-free barrier moisturizers.",
            "Avoid hot water, harsh scrubs, and suspected irritants.",
            "Seek medical evaluation if redness spreads rapidly, blisters, or causes significant discomfort.",
        ],
    },
}

# Map dataset class codes (e.g. HAM10000 / ISIC / custom folders) to canonical visual pattern keys
DATASET_LABEL_ALIASES: Dict[str, str] = {
    "nv": "uniform_pigmented_pattern",
    "bkl": "keratotic_scaling_pattern",
    "akiec": "actinic_keratosis",
    "mel": "variegated_pigmented_pattern",
    "bcc": "basal_cell_carcinoma",
    "scc": "squamous_cell_carcinoma",
    "vasc": "vascular_telangiectatic_pattern",
    "df": "dermatofibroma",
}


def _make_disorder_entry(
    display_name: str,
    category_group: str,
    visual_summary: str,
    overview: str,
    observed_features: List[str],
    biological_process: str,
    distinction_note: str,
    factors: List[tuple[str, str]],
    care_measures: List[tuple[str, str]],
    biology_topics: List[str],
    default_level: str,
    assessment_title: str,
    assessment_summary: str,
    watch_signs: List[str],
    next_steps: List[str],
) -> Dict[str, Any]:
    return {
        "display_name": display_name,
        "category_group": category_group,
        "visual_summary": visual_summary,
        "what_is_happening": {
            "overview": overview,
            "observed_features": observed_features,
            "biological_process": biological_process,
        },
        "contributing_factors": {
            "distinction_note": distinction_note,
            "factors": [{"factor": f, "mechanism": m} for f, m in factors],
        },
        "recommended_care_measures": [
            {"title": t, "detail": d} for t, d in care_measures
        ],
        "biological_explanation_summary": biological_process,
        "biology_topics": biology_topics,
        "assessment_profile": {
            "default_level": default_level,
            "title": assessment_title,
            "summary": assessment_summary,
            "watch_signs": watch_signs,
        },
        "next_steps": next_steps,
    }


_DISORDER_SPECS: Dict[str, Dict[str, Any]] = {
    "eczema": _make_disorder_entry(
        display_name="Eczema (Atopic / Spongiotic Dermatitis Pattern)",
        category_group="Inflammatory & Eczematous",
        visual_summary="Dry, pink-to-red (or hyperpigmented/violaceous on deeper skin tones) patches with fine scaling, crusting, or accentuated skin lines.",
        overview="Visual cues resemble eczematous dermatitis—a common barrier-dysfunction and inflammatory skin presentation marked by redness, dryness, and surface scaling.",
        observed_features=["Dry, patchy erythema or dusky hyperpigmentation", "Fine surface scaling, mild crusting, or lichenified creases", "Ill-defined margins blending into adjacent skin"],
        biological_process="Impaired stratum corneum lipid organization and filaggrin deficiency increase water loss and allow allergens or irritants to trigger Th2-mediated dermal inflammation.",
        distinction_note="Eczema shares visual overlap with contact dermatitis, psoriasis, and superficial fungal infections; clinical history and distribution help clinicians distinguish them.",
        factors=[("Skin Barrier Lipid Deficit", "Lower ceramides increase transepidermal water loss and surface dryness."), ("Immune Hypersensitivity", "Keratinocytes and dermal T-cells amplify itch-scratch inflammatory loops.")],
        care_measures=[("Fragrance-Free Emollients", "Apply thick ceramide or petrolatum moisturizers immediately after lukewarm bathing."), ("Avoid Harsh Irritants", "Switch to mild syndet cleansers and avoid fragranced detergents or wool friction.")],
        biology_topics=["skin-barrier", "epidermis", "inflammation"],
        default_level="monitor_closely",
        assessment_title="Barrier Support & Routine Clinical Follow-Up",
        assessment_summary="Mild eczematous flares often improve with consistent barrier hydration and trigger avoidance; seek medical evaluation for oozing, honey-colored crusting, or persistent itching.",
        watch_signs=["Yellowish crusting, pus, or rapidly spreading warmth", "Severe sleep-disrupting itch or widespread cracking"],
        next_steps=["Moisturize regularly with fragrance-free barrier creams.", "Consult a clinician if weeping, crusting, or persistent flares occur."],
    ),
    "contact_dermatitis": _make_disorder_entry(
        display_name="Contact Dermatitis Pattern",
        category_group="Inflammatory & Eczematous",
        visual_summary="Localized erythematous, edematous, or finely vesicular patches often following an area of external exposure or friction.",
        overview="Visual features align with contact dermatitis, an inflammatory skin reaction triggered by direct contact with an irritant or allergen.",
        observed_features=["Localized redness, mild swelling, or clustered micro-vesicles", "Sharper or geometric transition zones near exposure sites", "Surface scaling or dry fissuring in subacute stages"],
        biological_process="Direct epidermal barrier injury (irritant) or hapten-specific T-cell sensitization (allergic) releases pro-inflammatory cytokines and dilates papillary dermal capillaries.",
        distinction_note="A photograph cannot identify the specific chemical, plant, metal, or fragrance trigger behind contact reactivity.",
        factors=[("External Allergens or Irritants", "Nickel, fragrances, preservatives, soaps, or plant resins can activate skin immune pathways."), ("Barrier Permeability", "Dry or micro-abraded skin absorbs external triggers more readily.")],
        care_measures=[("Identify & Pause New Exposures", "Stop using newly introduced cosmetics, fragrances, or harsh soaps on the area."), ("Gentle Cool Compresses & Emollients", "Soothe intact skin with cool damp cloths and plain petrolatum or ceramide cream.")],
        biology_topics=["skin-barrier", "inflammation", "epidermis"],
        default_level="monitor_closely",
        assessment_title="Trigger Avoidance & Monitoring",
        assessment_summary="Localized contact reactions often settle once the offending trigger is removed; seek care if blistering is extensive, facial/eyelid swelling occurs, or rash spreads.",
        watch_signs=["Facial, lip, or periorbital swelling", "Widespread blistering, oozing, or signs of secondary infection"],
        next_steps=["Review recent skincare, metal, or plant exposures.", "Seek medical evaluation for severe blistering, facial swelling, or worsening rash."],
    ),
    "urticaria": _make_disorder_entry(
        display_name="Urticaria (Wheal / Hives Pattern)",
        category_group="Allergic & Reactive",
        visual_summary="Transient, raised, edematous pale-pink or skin-toned plaques (wheals) surrounded by a smooth erythematous flare without surface scale.",
        overview="Visual characteristics match urticarial wheals—superficial dermal swelling driven by transient vascular permeability.",
        observed_features=["Smooth, elevated, flat-topped or arcuate plaques without scale", "Blanched central swelling with surrounding pink/red flare", "Smooth epidermal surface stretched over dermal edema"],
        biological_process="Dermal mast cell degranulation releases histamine and vasoactive mediators, rapidly increasing papillary capillary permeability and plasma leakage into the upper dermis.",
        distinction_note="Individual hives typically migrate or resolve within 24 hours; static photographs cannot measure lesion duration or systemic airway symptoms.",
        factors=[("Mast Cell Histamine Release", "Triggers localized vasodilation and transient dermal edema."), ("Physical, Infectious, or Allergic Triggers", "Viral illnesses, temperature shifts, pressure, foods, or medications can precipitate hives.")],
        care_measures=[("Avoid Scratching & Heat", "Keep skin cool and wear loose cotton clothing to limit mechanical mast cell activation."), ("Seek Urgent Care for Breathing Symptoms", "Immediate medical care is essential if hives accompany lip/tongue swelling or shortness of breath.")],
        biology_topics=["dermis", "inflammation"],
        default_level="monitor_closely",
        assessment_title="Monitor Duration & Screen for Systemic Signs",
        assessment_summary="Uncomplicated hives often resolve spontaneously, while chronic (>6 weeks) or angioedema-associated hives warrant prompt medical evaluation.",
        watch_signs=["Swelling of lips, tongue, eyelids, or throat", "Shortness of breath, wheezing, dizziness, or chest tightness", "Individual spots lasting >24 hours or leaving bruising"],
        next_steps=["Seek emergency care immediately if breathing difficulty or facial/throat swelling develops.", "Consult a clinician if hives persist beyond several days or recur frequently."],
    ),
    "insect_bite": _make_disorder_entry(
        display_name="Arthropod Bite / Localized Papular Reaction",
        category_group="Allergic & Reactive",
        visual_summary="Discrete, dome-shaped erythematous papules or small wheals, sometimes with a pinpoint central punctum or excoriation.",
        overview="Visual appearance aligns with a localized arthropod bite reaction, featuring discrete raised bumps and localized histamine-driven redness.",
        observed_features=["Isolated or grouped erythematous papules", "Central pinpoint mark, crust, or small vesicle", "Surrounding soft pink flare"],
        biological_process="Salivary proteins introduced during a bite provoke local mast cell histamine release and a delayed lymphocytic inflammatory infiltrate in the dermis.",
        distinction_note="Bite reactions can closely resemble folliculitis, scabies, or early urticarial papules without exposure history.",
        factors=[("Local Immune Reactivity", "Histamine and eosinophil recruitment cause focal swelling and pruritus."), ("Secondary Excoriation", "Scratching breaks the epidermal barrier and increases infection risk.")],
        care_measures=[("Cool Compress & Clean Skin", "Apply a clean cool pack for 10 minutes and wash gently with mild soap."), ("Avoid Scratching", "Keep nails trimmed and avoid breaking the skin surface.")],
        biology_topics=["dermis", "inflammation", "skin-barrier"],
        default_level="routine_observation",
        assessment_title="Routine Soothing Care & Observation",
        assessment_summary="Most localized bite reactions fade over several days; seek medical review if redness expands steadily, becomes hot/pus-filled, or accompanies fever.",
        watch_signs=["Expanding bull's-eye ring or spreading warmth/tenderness", "Fever, body aches, or purulent drainage"],
        next_steps=["Keep the area clean and cool; avoid scratching.", "Seek care if spreading warmth, red streaks, or fever develop."],
    ),
    "folliculitis": _make_disorder_entry(
        display_name="Folliculitis (Perifollicular Pattern)",
        category_group="Follicular & Sebaceous",
        visual_summary="Small, uniform, dome-shaped papules or pinpoint pustules centered directly around individual hair follicle openings.",
        overview="The model detected pore- and hair-follicle-centered bumps typical of superficial folliculitis.",
        observed_features=["Discrete perifollicular pink-to-red papules or tiny white pustules", "Central hair shaft or follicular ostium alignment", "Clustered distribution in friction or hair-bearing areas"],
        biological_process="Mechanical friction, occlusion, or microbial colonization irritates the follicular epithelium, recruiting neutrophils and creating perifollicular erythema.",
        distinction_note="Visual inspection cannot distinguish bacterial, fungal (Malassezia), or sterile friction/shaving folliculitis.",
        factors=[("Follicular Friction & Occlusion", "Tight clothing, sweat, or heavy oils trap moisture around hair shafts."), ("Microbial Colonization", "Resident skin flora can overgrow inside irritated hair follicles.")],
        care_measures=[("Loose Breathable Clothing", "Reduce sweat trapping and friction after exercise."), ("Gentle Cleansing & No Squeezing", "Wash gently and avoid shaving over active bumps until calm.")],
        biology_topics=["hair-follicles", "sebaceous-glands", "inflammation"],
        default_level="routine_observation",
        assessment_title="Gentle Hygiene & Routine Monitoring",
        assessment_summary="Mild superficial folliculitis often resolves with reduced friction and gentle cleansing; deeper painful boils or spreading redness warrant clinical care.",
        watch_signs=["Large painful fluctuant nodules or boils", "Spreading warmth, swelling, or fever"],
        next_steps=["Wear breathable fabrics and pause shaving over irritated follicles.", "Consult a clinician if bumps worsen, become painful nodules, or fail to improve."],
    ),
    "psoriasis": _make_disorder_entry(
        display_name="Psoriasis (Well-Demarcated Plaque Pattern)",
        category_group="Papulosquamous & Scaling",
        visual_summary="Sharply demarcated, raised salmon-pink to deep-red or violaceous plaques topped with thick, silvery-white or micaceous scale.",
        overview="Visual patterns resemble psoriatic plaques—distinct, sharply bordered thickened patches with prominent layered scaling.",
        observed_features=["Crisp, well-demarcated plaque borders", "Thick, adherent silvery-white or grayish-white scale", "Erythematous or violaceous underlying plaque base"],
        biological_process="Dysregulated IL-17/IL-23 immune signaling accelerates basal keratinocyte proliferation roughly tenfold, causing immature nucleated keratinocytes to stack as thick surface scale above dilated papillary capillaries.",
        distinction_note="Thickened plaques can occasionally mimic lichen simplex chronicus, nummular eczema, or tinea; nail/joint history matters clinically.",
        factors=[("Accelerated Epidermal Turnover", "Keratinocytes reach the surface in days rather than weeks, preventing normal invisible shedding."), ("Dermal Immune Signaling", "T-cell cytokines drive both hyperproliferation and capillary loop elongation.")],
        care_measures=[("Thick Emollient Hydration", "Use fragrance-free ointments or creams to soften surface scale and reduce fissuring."), ("Avoid Picking Scale", "Peeling thick plaques can cause pinpoint bleeding and trigger new plaques (Koebner phenomenon).")],
        biology_topics=["epidermis", "skin-barrier", "inflammation", "dermis"],
        default_level="recommended",
        assessment_title="Dermatological Evaluation Recommended",
        assessment_summary="Because chronic plaque disorders benefit from targeted medical evaluation and screening for joint or nail involvement, consulting a dermatologist is recommended.",
        watch_signs=["Joint stiffness, swelling, or nail pitting", "Rapidly spreading plaques, pustules, or skin pain"],
        next_steps=["Schedule a dermatology visit for an accurate clinical exam and management plan.", "Keep skin gently moisturized and avoid picking scales."],
    ),
    "tinea": _make_disorder_entry(
        display_name="Tinea (Superficial Dermatophyte Pattern)",
        category_group="Fungal & Infectious",
        visual_summary="Annular (ring-shaped) or arcuate plaques with a raised, scaly, advancing outer border and relatively clearer central skin.",
        overview="Visual cues resemble superficial dermatophyte (tinea) patterns, characterized by scaly outer margins and outward-spreading borders.",
        observed_features=["Curved or annular border with accentuated edge scaling", "Central clearing or subtle post-inflammatory tone shift", "Discrete scaly margin against normal skin"],
        biological_process="Keratinophilic fungi colonize the dead stratum corneum, digesting keratin outward in a radial wave while triggering localized epidermal inflammation at the active leading edge.",
        distinction_note="Annular rashes can also appear in granuloma annulare, nummular eczema, or pityriasis rosea; clinical microscopy (KOH prep) confirms fungal elements.",
        factors=[("Warmth & Moisture", "Humid skin folds or sweaty occlusion favor superficial fungal growth in the stratum corneum."), ("Direct Contact Transmission", "Fungal spores spread via skin contact, shared towels, or surfaces.")],
        care_measures=[("Keep Area Clean & Dry", "Dry skin folds thoroughly after bathing and use separate clean towels."), ("Avoid Unprescribed Steroid Creams", "Topical steroids alone can mask redness while allowing superficial fungus to spread.")],
        biology_topics=["skin-barrier", "epidermis", "inflammation"],
        default_level="monitor_closely",
        assessment_title="Clinical Confirmation & Targeted Care Advised",
        assessment_summary="Superficial fungal patterns are very common and treatable, though confirming the diagnosis with a clinician or pharmacist avoids inappropriate steroid use.",
        watch_signs=["Spreading rings, scalp involvement with hair loss, or pus/crusting", "Failure to improve or worsening after over-the-counter creams"],
        next_steps=["Keep the area dry and avoid sharing towels or clothing.", "Consult a healthcare professional before using corticosteroid creams on ring-like rashes."],
    ),
    "tinea_versicolor": _make_disorder_entry(
        display_name="Tinea Versicolor (Hypo/Hyperpigmented Scale Pattern)",
        category_group="Fungal & Infectious",
        visual_summary="Multiple oval, coalescing macules with fine, dusty surface scaling appearing lighter, tan, or darker than surrounding skin.",
        overview="Visual features match tinea versicolor (pityriasis versicolor), a superficial yeast-associated pigment and fine-scale pattern.",
        observed_features=["Small round-to-oval patches merging into larger map-like zones", "Fine branny scaling when gently stretched", "Subtle hypopigmented, fawn-tan, or pinkish color contrast"],
        biological_process="Overgrowth of resident Malassezia yeast in sebum-rich areas produces dicarboxylic acids (such as azelaic acid) that temporarily inhibit melanocyte tyrosinase, altering localized pigment.",
        distinction_note="Pigment changes can resemble vitiligo, pityriasis alba, or post-inflammatory dyschromia.",
        factors=[("Sebum & Warm Humidity", "Lipid-dependent Malassezia thrives in warm, humid weather on the upper trunk."), ("Temporary Melanocyte Modulation", "Yeast metabolites alter melanin synthesis until weeks after clearance.")],
        care_measures=[("Breathable Clothing & Sun Protection", "Wear loose cotton fabrics and protect hypopigmented patches from uneven tanning."), ("Gentle Cleansing", "Avoid harsh scrubs that irritate fine surface scale.")],
        biology_topics=["melanin", "melanocytes", "sebaceous-glands", "skin-barrier"],
        default_level="routine_observation",
        assessment_title="Routine Clinical / Pharmacy Guidance",
        assessment_summary="Tinea versicolor is benign and common; a clinician or pharmacist can confirm and recommend targeted washes, noting pigment takes months to even out.",
        watch_signs=["Rapidly spreading redness, pain, or deep itching", "Uncertain diagnosis in a new or changing spot"],
        next_steps=["Wear breathable fabrics and protect skin with sunscreen.", "Ask a clinician or pharmacist about confirming superficial yeast-related pigment patches."],
    ),
    "impetigo": _make_disorder_entry(
        display_name="Impetigo (Honey-Crusted / Erosion Pattern)",
        category_group="Fungal & Infectious",
        visual_summary="Superficial erosions or fragile vesicles topped with characteristic golden, honey-colored or amber serous crusts.",
        overview="Visual cues resemble superficial bacterial crusting patterns seen in impetigo.",
        observed_features=["Golden-yellow or amber dried serous crusts", "Shallow erythematous base or ruptured thin-roofed blisters", "Localized satellite lesions from surface spread"],
        biological_process="Superficial epidermal bacteria release exfoliative or inflammatory factors inside the upper epidermis, producing fragile fluid blisters that dry into amber crusts.",
        distinction_note="Crusting can also occur over scratched eczema or herpes simplex; clinical evaluation determines whether topical or oral antimicrobials are needed.",
        factors=[("Epidermal Barrier Breach", "Minor scrapes, bites, or eczema scratching allow superficial bacterial entry."), ("Surface Contagion", "Exudate spreads easily across skin via touch or shared towels.")],
        care_measures=[("Wash Hands & Avoid Touching", "Keep the area covered loosely if needed and avoid sharing towels or pillowcases."), ("Do Not Pick Crusts", "Keep skin gently clean with mild soap and water without scrubbing.")],
        biology_topics=["epidermis", "skin-barrier", "inflammation"],
        default_level="recommended",
        assessment_title="Prompt Medical Evaluation Recommended",
        assessment_summary="Because honey-crusted erosions often reflect superficial bacterial infection that responds quickly to targeted prescription therapy and can spread, timely clinical evaluation is recommended.",
        watch_signs=["Spreading redness, warmth, swelling, or fever", "Increasing pain or lesions near the eyes or mouth"],
        next_steps=["Have a healthcare clinician examine the crusted area promptly.", "Wash hands after contact and avoid sharing personal linens."],
    ),
    "herpes_zoster": _make_disorder_entry(
        display_name="Herpes Zoster (Grouped Vesicular / Dermatomal Pattern)",
        category_group="Fungal & Infectious",
        visual_summary="Tightly grouped clusters of small vesicles or crusted papules on an erythematous base, classically aligned along one side of the body.",
        overview="Visual characteristics resemble grouped herpetiform vesicles on a red base, as seen in herpes zoster (shingles).",
        observed_features=["Clustered vesicles ('dewdrops on a rose petal') or crusted erosions", "Erythematous background beneath tight vesicle clusters", "Unilateral or band-like spatial grouping"],
        biological_process="Reactivation of latent varicella-zoster virus in sensory dorsal root ganglia travels down cutaneous nerve fibers to the epidermis, causing localized keratinocyte ballooning and blistering.",
        distinction_note="Grouped vesicles can overlap with herpes simplex or severe allergic contact dermatitis (e.g., poison ivy).",
        factors=[("Sensory Nerve Distribution", "Viral spread along a single dermatome creates unilateral clustering."), ("Immune & Stress Triggers", "Age-related immunity shifts or physiological stress can permit reactivation.")],
        care_measures=[("Keep Blisters Clean & Covered", "Gently wash and cover loosely to protect fragile fluid blisters and avoid contact with vulnerable individuals."), ("Seek Early Clinical Care", "Antiviral treatments work best when evaluated within 72 hours of rash onset.")],
        biology_topics=["epidermis", "dermis", "inflammation"],
        default_level="recommended",
        assessment_title="Prompt Clinical Evaluation Recommended (Time-Sensitive)",
        assessment_summary="Grouped blistering rashes—especially if painful, tingling, unilateral, or near the eye/ear—should be evaluated promptly by a healthcare clinician.",
        watch_signs=["Blisters on the nose, forehead, or around the eye", "Burning/shooting nerve pain, fever, or widespread blistering"],
        next_steps=["Seek prompt in-person medical evaluation—especially within 72 hours or if near the eye.", "Keep the area clean, dry, and covered."],
    ),
    "herpes_simplex": _make_disorder_entry(
        display_name="Herpes Simplex (Clustered Vesiculo-Erosive Pattern)",
        category_group="Fungal & Infectious",
        visual_summary="Small, tightly grouped clear vesicles or shallow punched-out erosions on a localized erythematous base.",
        overview="Visual cues resemble localized grouped vesicles or shallow crusted erosions characteristic of cutaneous herpes simplex.",
        observed_features=["Tightly clustered 1–3 mm vesicles or scalloped shallow ulcers", "Localized red base around the cluster", "Transition from clear fluid to yellow-gray crust"],
        biological_process="Localized viral replication in epidermal keratinocytes causes intraepidermal acantholysis and focal vesicle formation, followed by rapid crusting.",
        distinction_note="Small crusted clusters can look similar to impetigo, insect bites, or contact dermatitis.",
        factors=[("Triggering Stressors", "UV sun exposure, illness, friction, or local trauma can trigger reactivation."), ("Direct Skin Contact", "Active fluid blisters carry infectious viral particles.")],
        care_measures=[("Keep Clean & Avoid Picking", "Wash hands before and after touching the skin and avoid sharing lip balms or towels."), ("Sunscreen on Lip/Sun-Exposed Areas", "Use SPF lip balm or sunscreen to help reduce UV triggers.")],
        biology_topics=["epidermis", "inflammation", "skin-barrier"],
        default_level="monitor_closely",
        assessment_title="Clinician Review for Recurrent or Painful Clusters",
        assessment_summary="Localized vesicular clusters should be evaluated by a clinician for accurate confirmation and guidance, especially if near the eyes, severe, or frequent.",
        watch_signs=["Eye pain, redness, or vision changes", "Spreading infection, fever, or non-healing sores"],
        next_steps=["Avoid touching or picking active blisters and wash hands frequently.", "Consult a clinician if painful, recurrent, or near the eyes."],
    ),
    "acne": _make_disorder_entry(
        display_name="Acne Vulgaris (Comedonal & Papulopustular Pattern)",
        category_group="Follicular & Sebaceous",
        visual_summary="Mixed open/closed comedones, erythematous papules, or pustules concentrated across sebaceous zones such as the face, chest, or upper back.",
        overview="Visual cues correspond to acneiform pilosebaceous lesions involving clogged pores and localized perifollicular inflammation.",
        observed_features=["Mixed comedones, red papules, and occasional pustules", "Sebaceous skin sheen or dilated follicular pores", "Post-inflammatory pink or brown macules"],
        biological_process="Androgen-driven sebum excess, follicular hyperkeratinization, Cutibacterium acnes colonization, and innate immune inflammation interact inside the pilosebaceous unit.",
        distinction_note="Acne can visually overlap with rosacea, perioral dermatitis, and Malassezia folliculitis.",
        factors=[("Sebum & Pore Congestion", "Sticky corneocytes and sebum form microcomedones."), ("Follicular Inflammation", "Immune signaling creates red bumps and deeper tender nodules.")],
        care_measures=[("Gentle Non-Comedogenic Routine", "Use a mild cleanser twice daily and oil-free non-comedogenic moisturizer/sunscreen."), ("Do Not Pop or Pick", "Squeezing pushes inflammation deeper and increases scarring risk.")],
        biology_topics=["sebaceous-glands", "hair-follicles", "inflammation", "skin-barrier"],
        default_level="routine_observation",
        assessment_title="Gentle Skincare & Dermatology Care if Scarring",
        assessment_summary="Mild superficial blemishes respond to gentle consistent care; painful deep nodules, cysts, or scarring benefit from a dermatologist's evaluation.",
        watch_signs=["Deep, painful cysts or nodules", "Visible indented scarring or widespread flares"],
        next_steps=["Keep skincare gentle and non-comedogenic; avoid picking.", "See a dermatologist if deep nodules or scarring appear."],
    ),
    "rosacea": _make_disorder_entry(
        display_name="Rosacea (Centrofacial Erythema & Papular Pattern)",
        category_group="Visible Redness",
        visual_summary="Persistent central facial redness with visible fine superficial vessels (telangiectasias) and scattered dome-shaped papules without comedones.",
        overview="Visual features match rosacea-spectrum facial redness and vascular reactivity.",
        observed_features=["Symmetric central redness across cheeks, nose, or chin", "Fine branching superficial capillaries", "Small inflammatory papules lacking blackheads"],
        biological_process="Neurovascular hyperreactivity, heightened innate immune cathelicidin signaling, and barrier sensitivity cause persistent papillary capillary dilation and inflammation.",
        distinction_note="Facial redness can resemble seborrheic dermatitis, perioral dermatitis, photodamage, or lupus malar rash.",
        factors=[("Neurovascular Flushing Triggers", "Heat, UV light, spicy foods, alcohol, and wind dilate facial capillaries."), ("Sensitive Epidermal Barrier", "Harsh acids or fragrances easily provoke stinging and erythema.")],
        care_measures=[("Daily Mineral SPF 30+", "Zinc oxide or titanium dioxide sunscreens shield reactive vessels from UV triggers."), ("Minimalist Fragrance-Free Care", "Avoid alcohol toners, scrubs, and hot water on the face.")],
        biology_topics=["dermis", "inflammation", "skin-barrier"],
        default_level="monitor_closely",
        assessment_title="Gentle Trigger Management & Routine Review",
        assessment_summary="Persistent central facial redness or eye grittiness benefits from a clinician's diagnosis to tailor gentle vascular and anti-inflammatory care.",
        watch_signs=["Gritty, red, or painful eyes (ocular symptoms)", "Thickening skin texture or worsening burning/stinging"],
        next_steps=["Use gentle mineral sunscreen and avoid known flushing triggers.", "Consult a dermatologist for persistent redness or eye irritation."],
    ),
    "melanocytic_nevus": _make_disorder_entry(
        display_name="Melanocytic Nevus (Mole / Uniform Pigment Pattern)",
        category_group="Benign Pigmented Lesions",
        visual_summary="A well-circumscribed, symmetric tan-to-brown macule or dome-shaped papule with regular borders and uniform pigment distribution.",
        overview="Visual characteristics match a typical melanocytic nevus (common mole), showing organized, uniform melanin distribution.",
        observed_features=["Consistent tan or brown hue", "Smooth, well-defined rounded border", "Symmetric overall shape"],
        biological_process="Benign clusters (nests) of melanocytes reside along the dermo-epidermal junction or upper dermis, producing steady eumelanin.",
        distinction_note="A photograph cannot replace dermoscopic inspection of subtle pigment networks or track evolution over time.",
        factors=[("Melanocyte Nesting", "Genetics and early-life UV exposure influence benign mole counts."), ("Pigment Depth", "Junctional moles appear flat/brown while intradermal moles are raised/flesh-to-tan.")],
        care_measures=[("Daily Broad-Spectrum SPF 30+", "Protect moles and surrounding skin from cumulative UV exposure."), ("Periodic Photo Tracking", "Monitor stability using the ABCDE criteria (Asymmetry, Border, Color, Diameter, Evolving).")],
        biology_topics=["melanocytes", "melanin", "epidermis"],
        default_level="routine_observation",
        assessment_title="Routine Visual Observation Appropriate",
        assessment_summary="Stable, symmetric, evenly colored moles typically warrant routine observation and sun protection; seek evaluation if any ABCDE change occurs.",
        watch_signs=["New asymmetry or irregular notched borders", "Multiple new colors (black, red, white, blue-gray)", "Growth >6 mm, bleeding, itching, or 'ugly duckling' change"],
        next_steps=["Monitor periodically in consistent daylight for ABCDE stability.", "See a dermatologist if the spot evolves, bleeds, or looks distinct from other moles."],
    ),
    "seborrheic_keratosis": _make_disorder_entry(
        display_name="Seborrheic Keratosis (Warty / Keratinous Pattern)",
        category_group="Benign Pigmented & Keratotic Lesions",
        visual_summary="A well-demarcated, 'stuck-on' tan, brown, or dark plaque with a waxy, verrucous, or fissured keratinized surface.",
        overview="Visual features match a seborrheic keratosis—a common benign epidermal proliferation with thickened surface keratin.",
        observed_features=["Sharply demarcated, slightly raised 'stuck-on' contour", "Waxy, pebbled, or finely fissured matte surface", "Horn-like keratin plugs or earthy brown tones"],
        biological_process="Benign clonal expansion of epidermal basaloid keratinocytes leads to thickened stratum corneum keratin and small intraepidermal horn cysts.",
        distinction_note="Darkly pigmented seborrheic keratoses can sometimes mimic melanoma or pigmented basal cell carcinoma without dermoscopy.",
        factors=[("Epidermal Keratinocyte Proliferation", "Benign age-related epidermal thickening builds surface keratin."), ("Genetic & Sun Predisposition", "Commonly increases in number during adulthood.")],
        care_measures=[("Do Not Pick or Scratch", "Irritating raised plaques against clothing can cause inflammation or bleeding."), ("Gentle Cleansing & Moisturizing", "Keep surrounding skin hydrated without harsh scrubs.")],
        biology_topics=["epidermis", "skin-barrier", "melanin"],
        default_level="monitor_closely",
        assessment_title="Routine Monitoring (Confirm if Dark or Changing)",
        assessment_summary="Typical seborrheic keratoses are benign, though darkly pigmented or irritated spots warrant in-person dermoscopic confirmation to rule out pigmented malignancies.",
        watch_signs=["Sudden bleeding, ulceration, or rapid dark color change", "Flat expanding irregular border unlike classic stuck-on plaques"],
        next_steps=["Avoid picking or scratching raised keratinized spots.", "Have any new, dark, or bleeding lesion checked with a dermatoscope."],
    ),
    "melanoma": _make_disorder_entry(
        display_name="Melanoma-Spectrum Pigmented Pattern",
        category_group="Malignant & Pre-Malignant Lesions",
        visual_summary="An asymmetric pigmented lesion showing variegated shades (brown, black, red, white, or slate-blue) and irregular or notched borders.",
        overview="The model detected visual features associated with melanoma-spectrum or atypical variegated pigmented lesions.",
        observed_features=["Asymmetric contour and uneven pigment distribution", "Multiple color tones including dark brown, black, or slate/pink", "Irregular, scalloped, or poorly demarcated outer margins"],
        biological_process="Atypical melanocytes proliferate irregularly along the basal epidermis and may invade the dermis, causing uneven melanin depth and Tyndall light scattering.",
        distinction_note="Only an in-person dermoscopic exam and histopathologic biopsy can diagnose or rule out melanoma; AI predictions are never diagnostic.",
        factors=[("UV-Driven DNA Mutagenesis", "Intermittent intense sunburns and cumulative UV exposure drive melanocyte mutations."), ("Genetic Susceptibility", "Fair phototypes, high mole counts, or family history elevate risk.")],
        care_measures=[("Do Not Delay In-Person Evaluation", "Avoid home removal creams or picking and keep unedited photos for your clinician."), ("Sun Protection", "Practice daily broad-spectrum SPF 30+ and UPF protective clothing.")],
        biology_topics=["melanocytes", "melanin", "epidermis", "dermis"],
        default_level="recommended",
        assessment_title="Prompt Dermatological Assessment Recommended",
        assessment_summary="Because this visual pattern shares features with atypical or melanoma-spectrum pigmented lesions, prompt in-person evaluation by a dermatologist is strongly recommended.",
        watch_signs=["Rapid change in size, shape, elevation, or color", "Spontaneous bleeding, oozing, or non-healing ulceration", "New itching, tenderness, or satellite pigment spots"],
        next_steps=["Schedule an in-person dermoscopic examination with a dermatologist promptly.", "Do not attempt any home removal or abrasive treatment."],
    ),
    "basal_cell_carcinoma": _make_disorder_entry(
        display_name="Basal Cell Carcinoma-Spectrum Pattern",
        category_group="Malignant & Pre-Malignant Lesions",
        visual_summary="A pearly, translucent, or pink-to-pigmented papule or plaque with rolled borders, fine branching telangiectasias, or a central crusted erosion.",
        overview="Visual characteristics match patterns seen in basal cell carcinoma-spectrum lesions, such as pearly rolled edges or fragile central ulceration.",
        observed_features=["Translucent or pearly sheen with rolled border", "Fine arborizing surface blood vessels", "Central crust, dimple, or non-healing sore"],
        biological_process="UV-induced Hedgehog pathway alterations in basal keratinocytes drive slow local proliferation with dermal mucinous stroma and dilated superficial capillaries.",
        distinction_note="Pearly bumps can resemble intradermal nevi, sebaceous hyperplasia, or healing scabs; biopsy is required for diagnosis.",
        factors=[("Cumulative Ultraviolet Radiation", "Chronic sun exposure on head, neck, and upper trunk is the primary driver."), ("Phototype & Prior Sunburns", "Lighter skin tones and blistering childhood sunburns increase susceptibility.")],
        care_measures=[("Schedule a Clinical Skin Exam", "Protect the area from friction and UV light without applying irritating topical treatments."), ("Daily Sun Protection", "Wear wide-brim hats and SPF 30+ sunscreen on chronically exposed skin.")],
        biology_topics=["epidermis", "dermis", "melanin"],
        default_level="recommended",
        assessment_title="Prompt Dermatological Assessment Recommended",
        assessment_summary="Any pearly, non-healing, or easily bleeding spot should be examined in person by a dermatologist for dermoscopy and potential biopsy.",
        watch_signs=["A sore that bleeds, crusts, heals slightly, and returns repeatedly", "Slowly enlarging pearly bump or rolled rim"],
        next_steps=["Book an in-person dermatology skin check promptly.", "Avoid picking crusts and protect exposed skin from UV."],
    ),
    "actinic_keratosis": _make_disorder_entry(
        display_name="Actinic Keratosis (Solar Keratinous Pattern)",
        category_group="Malignant & Pre-Malignant Lesions",
        visual_summary="Small, rough, sandpaper-like pink, red, or tan scaly macules or thin plaques on chronically sun-exposed skin.",
        overview="Visual features align with actinic (solar) keratosis—rough sun-induced keratinous changes in chronically UV-exposed epidermis.",
        observed_features=["Dry, gritty, adherent surface scale on pink or tan base", "Ill-defined small rough patches on sun-exposed zones", "Subtle background solar elastosis or freckling"],
        biological_process="Cumulative UV radiation induces focal dysplasia in basal epidermal keratinocytes, disrupting orderly maturation and creating rough hyperkeratotic parakeratosis.",
        distinction_note="Rough sun spots can overlap visually with seborrheic keratosis, eczema, or early squamous cell carcinoma.",
        factors=[("Chronic Cumulative UV Exposure", "Decades of ultraviolet light on scalp, face, forearms, and hands."), ("Epidermal Keratin Dysregulation", "Altered p53 signaling disrupts normal keratinocyte shedding.")],
        care_measures=[("Strict Daily Sun Protection", "Apply broad-spectrum SPF 30–50+ daily and wear sun-protective hats/sleeves."), ("Do Not Pick Rough Scales", "Picking can cause bleeding without treating underlying basal keratinocytes.")],
        biology_topics=["epidermis", "skin-barrier", "melanin"],
        default_level="recommended",
        assessment_title="Dermatological Evaluation Recommended",
        assessment_summary="Because actinic keratoses represent sun-damaged precancerous keratinocyte changes, a routine in-person dermatology check is recommended.",
        watch_signs=["Rapid thickening into a firm, tender, or raised horn", "Spontaneous bleeding or ulceration"],
        next_steps=["Schedule a dermatological skin exam to evaluate sun-damaged rough spots.", "Use daily broad-spectrum SPF 30+ consistently."],
    ),
    "squamous_cell_carcinoma": _make_disorder_entry(
        display_name="Squamous Cell Carcinoma-Spectrum Pattern",
        category_group="Malignant & Pre-Malignant Lesions",
        visual_summary="A firm, scaly, hyperkeratotic papule, plaque, or crusted ulcerated nodule on sun-exposed skin that may feel tender or bleed.",
        overview="Visual cues resemble squamous cell carcinoma-spectrum lesions featuring thickened keratinous crusting or firm nodular ulceration.",
        observed_features=["Thickened keratotic or hyperkeratotic crusted plaque/nodule", "Erythematous firm base or central crater/ulcer", "Irregular surface scale with potential crusting"],
        biological_process="Malignant transformation of epidermal keratinocytes produces atypical squamous nests capable of invading across the basement membrane into the dermis.",
        distinction_note="Keratoacanthoma, hypertrophic actinic keratosis, and inflamed warts can look visually similar; biopsy is essential.",
        factors=[("Cumulative UV Exposure", "Long-term sunlight and prior actinic keratoses."), ("Chronic Wounds or Immunosuppression", "Non-healing scars or reduced immune surveillance raise risk.")],
        care_measures=[("Seek Prompt Clinical Assessment", "Keep the area clean and protected from trauma while awaiting dermatology review."), ("Consistent UV Protection", "Shield surrounding sun-exposed skin daily.")],
        biology_topics=["epidermis", "dermis", "inflammation"],
        default_level="recommended",
        assessment_title="Prompt Dermatological Assessment Recommended",
        assessment_summary="Firm, rapidly growing, crusted, or tender scaly nodules warrant prompt in-person evaluation by a dermatologist.",
        watch_signs=["Rapid growth over weeks to months", "Firmness, tenderness, bleeding, or non-healing ulcer"],
        next_steps=["Schedule a prompt in-person dermatology appointment.", "Avoid picking or applying home treatments."],
    ),
    "hemangioma": _make_disorder_entry(
        display_name="Hemangioma / Vascular Capillary Pattern",
        category_group="Vascular & Purpuric",
        visual_summary="A well-circumscribed bright cherry-red, crimson, or violaceous macule or smooth dome-shaped papule.",
        overview="Visual characteristics match superficial benign vascular proliferations such as cherry angiomas or hemangiomas.",
        observed_features=["Distinct cherry-red, crimson, or plum coloration", "Smooth, well-demarcated round or lobulated border", "Surface sheen from superficial hemoglobin-rich capillaries"],
        biological_process="Localized proliferation or ectatic dilation of thin-walled capillaries within the upper papillary dermis reflects red wavelengths through the epidermis.",
        distinction_note="Vascular tumors can occasionally mimic amelanotic melanoma, pyogenic granuloma, or Kaposi lesions without dermoscopy.",
        factors=[("Capillary Endothelial Clustering", "Benign superficial capillary loops enlarge near the epidermal junction."), ("Age & Hormonal Influences", "Small cherry angiomas commonly increase gradually with age.")],
        care_measures=[("Protect From Friction & Shaving", "Avoid nicking raised vascular spots with razors or rough fabrics."), ("Gentle Cleansing", "Use mild cleansers and avoid squeezing.")],
        biology_topics=["dermis", "hypodermis"],
        default_level="monitor_closely",
        assessment_title="Protect From Trauma & Monitor",
        assessment_summary="Stable cherry-red capillary spots are often benign; seek evaluation if a vascular spot grows rapidly, bleeds easily, or changes color.",
        watch_signs=["Frequent bleeding from minor contact", "Rapid enlargement, ulceration, or dark discoloration"],
        next_steps=["Protect from razor nicks and clothing friction.", "Have rapidly growing or bleeding red nodules checked by a clinician."],
    ),
    "dermatofibroma": _make_disorder_entry(
        display_name="Dermatofibroma (Fibrous Dermal Nodule Pattern)",
        category_group="Benign Dermal & Fibrous",
        visual_summary="A small, firm tan-to-brown papule or nodule with a pale/white central scar-like zone and faint peripheral pigment ring.",
        overview="Visual features match a dermatofibroma—a benign fibrous dermal nodule often found on the extremities.",
        observed_features=["Central pale or whitish scar-like patch", "Peripheral delicate tan-brown pigment halo", "Well-circumscribed small round contour"],
        biological_process="Benign proliferation of dermal fibroblasts and collagen bundles inside the reticular dermis causes overlying basal epidermal hyperpigmentation.",
        distinction_note="Palpation ('dimple sign' on pinching) cannot be assessed from a photo, and pigmented nodules require dermoscopy to exclude atypical lesions.",
        factors=[("Minor Dermal Injury", "Often follows minor insect bites, folliculitis, or small punctures."), ("Dermal Fibroblast Remodeling", "Dense collagen deposition creates a firm sub-epidermal button.")],
        care_measures=[("Avoid Shaving Over Raised Nodules", "Prevent repeated surface nicks on legs or arms."), ("Routine Observation", "Track size and surface stability periodically.")],
        biology_topics=["dermis", "epidermis", "melanin"],
        default_level="routine_observation",
        assessment_title="Routine Observation (Check if Growing)",
        assessment_summary="Typical stable dermatofibromas are benign; consult a dermatologist if the nodule enlarges, hurts, or changes pigment pattern.",
        watch_signs=["Progressive enlargement, pain, or ulceration", "Irregular dark pigment spread"],
        next_steps=["Avoid nicking or irritating the nodule.", "Consult a clinician if it grows rapidly or becomes painful."],
    ),
}

# Concise educational specs for additional SCIN skin disorders
_EXTRA_SCIN_DISORDERS = [
    ("pigmented_purpuric_eruption", "Pigmented Purpuric Eruption", "Vascular & Purpuric", "Tiny pinpoint reddish-brown ('cayenne pepper') macules clustered on the lower legs from fragile capillary leakage.", ["dermis", "inflammation"], "monitor_closely"),
    ("drug_rash", "Drug Eruption / Exanthematous Rash", "Allergic & Reactive", "Symmetric pink-to-red macules and papules that can emerge following systemic medication exposure.", ["dermis", "inflammation", "skin-barrier"], "recommended"),
    ("pityriasis_rosea", "Pityriasis Rosea Pattern", "Papulosquamous & Scaling", "Oval salmon-colored patches with a fine trailing 'collarette' of scale, often arranged along skin cleavage lines.", ["epidermis", "skin-barrier", "inflammation"], "monitor_closely"),
    ("keratosis_pilaris", "Keratosis Pilaris ('Goosebump' Follicular Scale)", "Follicular & Sebaceous", "Small, rough keratin-plugged follicular bumps on outer upper arms or thighs, sometimes with mild perifollicular redness.", ["hair-follicles", "epidermis", "skin-barrier"], "routine_observation"),
    ("lichen_simplex_chronicus", "Lichen Simplex Chronicus (Thickened Scratch Plaque)", "Inflammatory & Eczematous", "Thickened, leathery, hyperpigmented plaque with exaggerated skin markings resulting from chronic rubbing or scratching.", ["epidermis", "skin-barrier", "inflammation"], "monitor_closely"),
    ("viral_exanthem", "Viral Exanthem Pattern", "Fungal & Infectious", "Widespread fine pink macules and papules often appearing alongside or following a systemic viral illness.", ["dermis", "inflammation"], "monitor_closely"),
    ("lichen_planus", "Lichen Planus (Violaceous Flat-Topped Papules)", "Papulosquamous & Scaling", "Purple-to-violaceous, flat-topped, polygonal papules or plaques that may show fine white surface reticulations.", ["epidermis", "dermis", "inflammation"], "recommended"),
    ("granuloma_annulare", "Granuloma Annulare (Smooth Annular Ring)", "Inflammatory & Eczematous", "Smooth, firm, skin-toned to reddish-brown ring-shaped papules or plaques notably lacking surface scale.", ["dermis", "inflammation"], "monitor_closely"),
    ("leukocytoclastic_vasculitis", "Cutaneous Vasculitis (Palpable Purpura Pattern)", "Vascular & Purpuric", "Raised, non-blanching purple-red purpuric spots typically on dependent areas such as the lower legs.", ["dermis", "inflammation"], "recommended"),
    ("photodermatitis", "Photodermatitis (UV-Triggered Eruption)", "Allergic & Reactive", "Red, itchy, or bumpy patches concentrated strictly on sun-exposed skin with sparing of shaded areas.", ["epidermis", "inflammation", "skin-barrier"], "monitor_closely"),
    ("prurigo_nodularis", "Prurigo Nodularis (Chronic Pruritic Nodules)", "Inflammatory & Eczematous", "Firm, dome-shaped, hyperkeratotic or excoriated nodules arising from chronic neuro-cutaneous itch-scratch cycles.", ["epidermis", "dermis", "inflammation"], "recommended"),
    ("purpura_ecchymosis", "Purpura / Ecchymosis (Subcutaneous Blood Pigment)", "Vascular & Purpuric", "Flat, non-blanching purple, red, or fading yellow-brown patches caused by red blood cells within the dermis.", ["dermis", "hypodermis"], "monitor_closely"),
    ("stasis_dermatitis", "Venous Stasis Dermatitis", "Inflammatory & Eczematous", "Lower-leg redness, scaling, and brownish hemosiderin discoloration associated with chronic venous pooling.", ["dermis", "skin-barrier", "inflammation"], "recommended"),
    ("scabies", "Scabies-Spectrum Pruritic Papules", "Fungal & Infectious", "Intensely itchy small erythematous papules, excoriations, or thin thread-like burrows in finger webs, wrists, or folds.", ["epidermis", "inflammation", "skin-barrier"], "recommended"),
    ("verruca_vulgaris", "Verruca Vulgaris (Common Wart Pattern)", "Fungal & Infectious", "Rough, firm, cauliflower-like hyperkeratotic papule sometimes showing tiny pinpoint dark thrombosed capillaries.", ["epidermis", "skin-barrier"], "routine_observation"),
    ("intertrigo", "Intertrigo (Skin-Fold Moisture Dermatitis)", "Inflammatory & Eczematous", "Red, macerated, or chafed patches inside warm, moist skin folds driven by friction and trapped perspiration.", ["skin-barrier", "inflammation", "epidermis"], "monitor_closely"),
    ("molluscum_contagiosum", "Molluscum Contagiosum (Umbilicated Papules)", "Fungal & Infectious", "Smooth, firm, pearly dome-shaped papules with a characteristic tiny central dimple (umbilication).", ["epidermis"], "monitor_closely"),
    ("cellulitis", "Cellulitis-Spectrum Spreading Erythema", "Fungal & Infectious", "Diffuse, poorly demarcated, warm, swollen, tender redness expanding across the skin surface.", ["dermis", "hypodermis", "inflammation"], "recommended"),
    ("abscess", "Cutaneous Abscess / Deep Furuncle Pattern", "Fungal & Infectious", "Warm, swollen, tender erythematous nodule reflecting a localized collection of deep dermal or subcutaneous pus.", ["dermis", "hypodermis", "inflammation"], "recommended"),
    ("perioral_dermatitis", "Perioral / Periorificial Dermatitis", "Inflammatory & Eczematous", "Clusters of tiny pink papules and fine scale around the mouth, chin, or nasal folds sparing the lip border.", ["skin-barrier", "inflammation", "hair-follicles"], "monitor_closely"),
    ("miliaria", "Miliaria (Sweat Duct Heat Rash)", "Follicular & Sebaceous", "Tiny pinpoint clear vesicles or prickly pink papules caused by blocked eccrine sweat ducts in heat and humidity.", ["epidermis", "skin-barrier", "inflammation"], "routine_observation"),
    ("tinea_fungal", "Superficial Fungal Pattern (Tinea / Intertrigo)", "Fungal & Infectious", "Annular scaly plaques, fine dusty hypo/hyperpigmented patches, or moist skin-fold redness typical of superficial fungal involvement.", ["skin-barrier", "epidermis", "inflammation"], "monitor_closely"),
    ("bacterial_infection", "Superficial Bacterial / Crusted Pattern (Impetigo / Cellulitis)", "Fungal & Infectious", "Honey-colored serous crusts, shallow erosions, or warm spreading localized erythema and swelling.", ["epidermis", "dermis", "inflammation"], "recommended"),
    ("herpes_viral", "Grouped Vesicular Viral Pattern (Herpes Simplex / Zoster)", "Fungal & Infectious", "Tightly clustered small vesicles or scalloped crusted erosions resting on an erythematous base.", ["epidermis", "dermis", "inflammation"], "recommended"),
    ("exanthem_drug_rash", "Exanthematous / Drug-Related Rash Pattern", "Allergic & Reactive", "Symmetric pink-to-red macules, papules, or oval collarette-scale patches spread across trunk or limbs.", ["dermis", "inflammation", "skin-barrier"], "recommended"),
    ("purpura_vasculitis", "Purpuric / Microvascular Extravasation Pattern", "Vascular & Purpuric", "Non-blanching pinpoint cayenne-pepper spots, purple-red macules, or raised purpuric papules from dermal capillary leakage.", ["dermis", "hypodermis", "inflammation"], "recommended"),
    ("wart_molluscum", "Viral Papular Growth (Verruca / Molluscum Pattern)", "Fungal & Infectious", "Firm rough hyperkeratotic papules or smooth pearly dome-shaped papules with central dimpling.", ["epidermis", "skin-barrier"], "routine_observation"),
]

for _key, _name, _group, _summary, _topics, _level in _EXTRA_SCIN_DISORDERS:
    _is_rec = _level == "recommended"
    CHARACTERISTIC_CATALOG[_key] = _make_disorder_entry(
        display_name=_name,
        category_group=_group,
        visual_summary=_summary,
        overview=f"The model matched this photograph's visual features most closely to '{_name}' reference cases in the training dataset.",
        observed_features=[
            _summary,
            "Color, texture, and border geometry aligned with this trained dermatological pattern",
        ],
        biological_process=(
            "Visible surface changes reflect coordinated responses across the epidermis, skin barrier lipids, "
            "papillary dermal microvasculature, and local cutaneous immune cells."
        ),
        distinction_note=(
            f"A single 2D photograph cannot establish internal triggers or confirm '{_name}' definitively; "
            "clinical history, palpation, and in-person exam remain essential."
        ),
        factors=[
            ("Cutaneous Inflammation & Barrier State", "Local immune mediators and epidermal barrier integrity shape redness, elevation, and surface scale."),
            ("Vascular & Pigment Contrast", "Papillary blood flow and epidermal melanin depth influence visible coloration across skin tones."),
        ],
        care_measures=[
            ("Gentle Fragrance-Free Skin Care", "Cleanse mildly with lukewarm water and avoid picking, scratching, or harsh topical irritants."),
            ("Document Timeline & Symptoms", "Note onset, triggers, itching, or pain to share with a healthcare professional if reviewed."),
        ],
        biology_topics=_topics,
        default_level=_level,
        assessment_title=(
            "In-Person Clinical Evaluation Recommended"
            if _is_rec
            else ("Routine Observation & Gentle Care" if _level == "routine_observation" else "Monitor Closely & Seek Care if Worsening")
        ),
        assessment_summary=(
            f"Visual features resembling {_name} warrant timely evaluation by a qualified clinician or dermatologist."
            if _is_rec
            else f"Monitor this presentation for stability; consult a healthcare professional if it spreads, worsens, or fails to resolve."
        ),
        watch_signs=[
            "Rapidly spreading redness, warmth, swelling, or severe pain",
            "Blistering, oozing, pus, fever, or non-healing ulceration",
            "Persistent progression beyond 2–4 weeks without improvement",
        ],
        next_steps=[
            "Consult a qualified healthcare professional or dermatologist for clinical confirmation." if _is_rec else "Keep the area clean, protected from friction/UV, and monitor for changes.",
            "Seek prompt care if fever, spreading warmth, pus, or severe pain develops.",
        ],
    )

for _k, _v in _DISORDER_SPECS.items():
    CHARACTERISTIC_CATALOG[_k] = _v


def get_characteristic_info(class_label: str) -> Dict[str, Any]:
    """Return structured educational visual metadata and biology links for a trained class label."""
    normalized = class_label.strip().lower().replace(" ", "_").replace("-", "_")
    canonical_key = DATASET_LABEL_ALIASES.get(normalized, normalized)
    if canonical_key in CHARACTERISTIC_CATALOG:
        entry = dict(CHARACTERISTIC_CATALOG[canonical_key])
        entry["canonical_key"] = canonical_key
        entry["raw_label"] = class_label
        return entry

    pretty_name = class_label.replace("_", " ").replace("-", " ").title()
    return {
        "canonical_key": normalized,
        "raw_label": class_label,
        "display_name": f"{pretty_name} (Visual Pattern)",
        "category_group": "Custom Dataset Pattern",
        "visual_summary": (
            f"Visual surface characteristics matching the '{pretty_name}' reference category "
            "in the trained dataset."
        ),
        "what_is_happening": {
            "overview": (
                f"The trained model matched this image most closely to the '{pretty_name}' visual category "
                "from its training dataset."
            ),
            "observed_features": [
                f"Surface tone and texture cues aligned with '{pretty_name}' reference examples",
            ],
            "biological_process": (
                "Visible skin surface appearances arise from interactions among epidermal keratinocytes, "
                "melanin pigment distribution, barrier lipids, and underlying dermal capillaries."
            ),
        },
        "contributing_factors": {
            "distinction_note": (
                "A single photograph cannot establish internal triggers or medical causes; the points below "
                "describe general skin biology factors."
            ),
            "factors": [
                {
                    "factor": "Skin Barrier & Epidermal Turnover",
                    "mechanism": "Stratum corneum hydration and keratinocyte renewal govern surface smoothness.",
                },
                {
                    "factor": "Pigment & Microvascular Contrast",
                    "mechanism": "Melanin depth and papillary dermal blood flow shape visible color patterns.",
                },
            ],
        },
        "recommended_care_measures": [
            {
                "title": "Gentle Daily Skincare & Hygiene",
                "detail": "Cleanse gently with mild, fragrance-free products and avoid picking or abrasive scrubbing.",
            },
            {
                "title": "Daily Sun Protection",
                "detail": "Protect exposed skin with broad-spectrum SPF 30+ to reduce UV-related barrier stress.",
            },
        ],
        "biological_explanation_summary": (
            "Explore how the epidermis, dermis, and protective skin barrier coordinate surface structure and appearance."
        ),
        "biology_topics": ["epidermis", "dermis", "skin-barrier"],
        "assessment_profile": {
            "default_level": "monitor_closely",
            "title": "Observe Changes & Seek Care When Warranted",
            "summary": (
                "Monitor the area for stability over time; consult a qualified healthcare professional if "
                "you notice rapid change, bleeding, pain, or persistent concern."
            ),
            "watch_signs": [
                "Rapid change in size, color, or shape",
                "Bleeding, oozing, or non-healing crusting",
                "Persistent pain, warmth, or worsening symptoms",
            ],
        },
        "next_steps": [
            "Review the related skin biology modules to understand the anatomical structures involved.",
            "Consult a qualified clinician or dermatologist if you notice persistent or worsening changes.",
        ],
    }


def get_supported_patterns_for_classes(class_names: List[str]) -> List[Dict[str, Any]]:
    """Return ONLY the visual categories genuinely supported by the active model's classes."""
    seen_keys: set[str] = set()
    supported: List[Dict[str, Any]] = []
    for raw_cls in class_names:
        info = get_characteristic_info(raw_cls)
        ckey = info["canonical_key"]
        if ckey in seen_keys:
            continue
        seen_keys.add(ckey)
        supported.append(
            {
                "key": ckey,
                "raw_label": raw_cls,
                "display_name": info["display_name"],
                "category_group": info["category_group"],
                "visual_summary": info["visual_summary"],
                "biology_topics": info["biology_topics"],
            }
        )
    return supported


def list_supported_patterns() -> List[Dict[str, Any]]:
    return [{"key": k, **v} for k, v in CHARACTERISTIC_CATALOG.items()]
