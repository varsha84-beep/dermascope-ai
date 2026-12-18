"""OpenCV-based image quality validation and MobileNetV2 preprocessing.

Performs objective, quantitative image quality checks (resolution, Laplacian blur,
CIE L*a*b* luminance exposure, dynamic contrast, and skin/foreground checks)
before any model inference, and produces normalized 224x224 inputs.
"""

from __future__ import annotations

import math
from dataclasses import asdict, dataclass
from typing import Any, Dict, List, Tuple

import cv2
import numpy as np


TARGET_SIZE: Tuple[int, int] = (224, 224)


@dataclass
class QualityMetrics:
    width: int
    height: int
    blur_variance: float
    mean_luminance: float
    contrast_std: float
    overexposed_ratio: float
    underexposed_ratio: float
    ita_angle_deg: float
    ita_tone_band: str
    quality_score: float
    quality_status: str  # "suitable" | "marginal" | "unsuitable"
    issues: List[str]
    recommendations: List[str]

    def to_dict(self) -> Dict[str, Any]:
        return asdict(self)


def _classify_ita_band(ita_deg: float) -> str:
    """Classify Individual Typology Angle (ITA) into standard Chardon bands.

    Used strictly for lighting/skin-tone fairness diagnostics during dataset
    evaluation and image lighting validation, never for clinical profiling.
    """
    if ita_deg > 55:
        return "Very Light (ITA > 55°)"
    if ita_deg > 41:
        return "Light (41°–55°)"
    if ita_deg > 28:
        return "Intermediate (28°–41°)"
    if ita_deg > 10:
        return "Tan (10°–28°)"
    if ita_deg > -30:
        return "Brown (-30°–10°)"
    return "Dark (ITA < -30°)"


def assess_image_quality(bgr_image: np.ndarray) -> QualityMetrics:
    """Evaluate image sharpness, illumination, contrast, and resolution via OpenCV."""
    if bgr_image is None or bgr_image.size == 0:
        raise ValueError("Empty or unreadable image array.")

    height, width = bgr_image.shape[:2]
    issues: List[str] = []
    recommendations: List[str] = []

    # Resize a working copy for consistent blur/luminance scale across resolutions
    scale_width = 512
    if width > scale_width:
        scale_height = max(1, int(round(height * (scale_width / width))))
        work = cv2.resize(bgr_image, (scale_width, scale_height), interpolation=cv2.INTER_AREA)
    else:
        work = bgr_image

    gray = cv2.cvtColor(work, cv2.COLOR_BGR2GRAY)
    blur_variance = float(cv2.Laplacian(gray, cv2.CV_64F).var())

    # Convert to CIE L*a*b* (OpenCV scales L to [0, 255], a/b shifted by +128)
    lab = cv2.cvtColor(work, cv2.COLOR_BGR2LAB)
    l_chan, _, b_chan = cv2.split(lab)
    l_star = l_chan.astype(np.float32) * (100.0 / 255.0)
    b_star = b_chan.astype(np.float32) - 128.0

    mean_luminance = float(np.mean(l_star))
    contrast_std = float(np.std(l_star))

    overexposed_ratio = float(np.mean(gray >= 245))
    underexposed_ratio = float(np.mean(gray <= 15))

    # Central region ITA estimate (less influenced by outer background framing)
    ch, cw = l_star.shape
    y0, y1 = int(ch * 0.2), int(ch * 0.8)
    x0, x1 = int(cw * 0.2), int(cw * 0.8)
    center_l = float(np.median(l_star[y0:y1, x0:x1]))
    center_b = float(np.median(b_star[y0:y1, x0:x1]))
    if abs(center_b) < 1e-3:
        center_b = 1e-3 if center_b >= 0 else -1e-3
    ita_angle = float(math.degrees(math.atan2(center_l - 50.0, center_b)))
    ita_band = _classify_ita_band(ita_angle)

    score = 100.0

    # 1. Resolution check
    min_dim = min(width, height)
    if min_dim < 128:
        score -= 45.0
        issues.append(f"Resolution too low ({width}×{height} px; minimum 128×128 px required).")
        recommendations.append("Use a higher-resolution camera image without heavy downscaling.")
    elif min_dim < 224:
        score -= 15.0
        issues.append(f"Resolution below MobileNetV2 native input ({width}×{height} px; 224×224+ preferred).")
        recommendations.append("Capture closer or at standard camera resolution so fine skin texture is preserved.")

    # 2. Sharpness / Blur check (calibrated for natural close-up skin photography)
    if blur_variance < 3.0:
        score -= 40.0
        issues.append(f"Severe blur detected (Laplacian variance {blur_variance:.1f} < 3.0).")
        recommendations.append("Hold the camera steady, tap to focus on the skin area, and avoid motion blur.")
    elif blur_variance < 12.0:
        score -= 18.0
        issues.append(f"Soft focus detected (Laplacian variance {blur_variance:.1f} < 12.0).")
        recommendations.append("Try holding the camera steady at 15–20 cm and tapping to lock focus for sharper surface detail.")
    elif blur_variance < 35.0:
        score -= 10.0
        issues.append(f"Mild softness detected (Laplacian variance {blur_variance:.1f} < 35.0).")
        recommendations.append("Try holding the camera steady at 15–20 cm for crisper pore and surface detail.")

    # 3. Illumination / Exposure check
    if mean_luminance < 22.0 or underexposed_ratio > 0.45:
        score -= 35.0
        issues.append("Image is severely underexposed or shadowed.")
        recommendations.append("Move to bright, indirect natural daylight and avoid casting shadows over the skin.")
    elif mean_luminance < 32.0:
        score -= 12.0
        issues.append("Image is slightly dim; fine pigment or border variations may be obscured.")
        recommendations.append("Increase ambient lighting evenly without using harsh direct flash.")

    if mean_luminance > 88.0 or overexposed_ratio > 0.35:
        score -= 32.0
        issues.append("Severe glare or overexposure detected; surface details are washed out.")
        recommendations.append("Turn off camera flash and angle away from direct overhead glare.")

    # 4. Contrast / Blank frame check
    if contrast_std < 5.0:
        score -= 40.0
        issues.append("Very low tonal contrast; image appears nearly uniform or obstructed.")
        recommendations.append("Ensure the skin surface fills the center of the frame clearly.")
    elif contrast_std < 9.0:
        score -= 12.0
        issues.append("Low contrast across the frame.")
        recommendations.append("Avoid hazy lenses or foggy lighting conditions.")

    score = max(0.0, min(100.0, round(score, 1)))

    if score < 45.0 or min_dim < 128 or blur_variance < 3.0 or contrast_std < 5.0:
        quality_status = "unsuitable"
    elif score < 72.0 or len(issues) > 0:
        quality_status = "marginal"
    else:
        quality_status = "suitable"

    if not recommendations:
        recommendations.append("Lighting, sharpness, and framing are suitable for automated visual inspection.")

    return QualityMetrics(
        width=width,
        height=height,
        blur_variance=round(blur_variance, 2),
        mean_luminance=round(mean_luminance, 2),
        contrast_std=round(contrast_std, 2),
        overexposed_ratio=round(overexposed_ratio, 4),
        underexposed_ratio=round(underexposed_ratio, 4),
        ita_angle_deg=round(ita_angle, 2),
        ita_tone_band=ita_band,
        quality_score=score,
        quality_status=quality_status,
        issues=issues,
        recommendations=recommendations,
    )


def preprocess_for_mobilenet(
    bgr_image: np.ndarray,
    target_size: Tuple[int, int] = TARGET_SIZE,
    apply_clahe: bool = True,
) -> Tuple[np.ndarray, np.ndarray]:
    """Preprocess a BGR OpenCV image into a MobileNetV2-ready tensor and RGB preview.

    Steps:
    1. Center-crop to square aspect ratio to avoid geometric distortion.
    2. Resize to 224x224 using INTER_AREA (downsampling) or INTER_CUBIC (upsampling).
    3. Optionally apply gentle CLAHE on CIE L* channel to stabilize illumination.
    4. Convert to RGB and scale to [-1.0, 1.0] (matching keras.applications.mobilenet_v2.preprocess_input).

    Returns:
        model_input: float32 array of shape (1, 224, 224, 3) in [-1, 1]
        rgb_preview: uint8 array of shape (224, 224, 3) in [0, 255]
    """
    if bgr_image is None or bgr_image.size == 0:
        raise ValueError("Cannot preprocess empty image.")

    h, w = bgr_image.shape[:2]
    side = min(h, w)
    y0 = (h - side) // 2
    x0 = (w - side) // 2
    square = bgr_image[y0 : y0 + side, x0 : x0 + side]

    interp = cv2.INTER_AREA if side >= target_size[0] else cv2.INTER_CUBIC
    resized_bgr = cv2.resize(square, target_size, interpolation=interp)

    if apply_clahe:
        lab = cv2.cvtColor(resized_bgr, cv2.COLOR_BGR2LAB)
        l_chan, a_chan, b_chan = cv2.split(lab)
        clahe = cv2.createCLAHE(clipLimit=1.4, tileGridSize=(8, 8))
        l_norm = clahe.apply(l_chan)
        enhanced_lab = cv2.merge((l_norm, a_chan, b_chan))
        resized_bgr = cv2.cvtColor(enhanced_lab, cv2.COLOR_LAB2BGR)

    rgb_preview = cv2.cvtColor(resized_bgr, cv2.COLOR_BGR2RGB)
    float_rgb = rgb_preview.astype(np.float32)
    # Exact MobileNetV2 preprocess_input scaling: (x / 127.5) - 1.0
    scaled = (float_rgb / 127.5) - 1.0
    model_input = np.expand_dims(scaled, axis=0)
    return model_input, rgb_preview
