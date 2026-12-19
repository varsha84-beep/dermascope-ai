/**
 * Browser-side image validation, EXIF stripping, OpenCV-equivalent quality checks,
 * 224x224 8x8 CLAHE (clipLimit=1.4), and MobileNetV2 input normalization.
 *
 * Mirrors `ai/preprocessing.py` and `backend/services/storage_service.py` 1:1.
 */

export const TARGET_SIZE = 224;
export const MAX_UPLOAD_BYTES = 10 * 1024 * 1024; // 10 MB strict limit
export const ALLOWED_MIME_TYPES = new Set(['image/jpeg', 'image/png', 'image/webp']);
export const ALLOWED_EXTENSIONS = new Set(['.jpg', '.jpeg', '.png', '.webp']);

export class UploadValidationError extends Error {
  constructor(message) {
    super(message);
    this.name = 'UploadValidationError';
  }
}

function roundTo(val, decimals) {
  const factor = 10 ** decimals;
  return Math.round((val + Number.EPSILON) * factor) / factor;
}

function clampU8(v) {
  return v < 0 ? 0 : v > 255 ? 255 : Math.round(v);
}

function getFileExtension(name) {
  if (!name || typeof name !== 'string') return '';
  const idx = name.lastIndexOf('.');
  return idx >= 0 ? name.slice(idx).toLowerCase() : '';
}

function detectFormatFromMagicBytes(bytes) {
  if (!bytes || bytes.length < 12) return null;
  // JPEG: FF D8 FF
  if (bytes[0] === 0xff && bytes[1] === 0xd8 && bytes[2] === 0xff) {
    return 'JPEG';
  }
  // PNG: 89 50 4E 47 0D 0A 1A 0A
  if (
    bytes[0] === 0x89 &&
    bytes[1] === 0x50 &&
    bytes[2] === 0x4e &&
    bytes[3] === 0x47 &&
    bytes[4] === 0x0d &&
    bytes[5] === 0x0a &&
    bytes[6] === 0x1a &&
    bytes[7] === 0x0a
  ) {
    return 'PNG';
  }
  // WEBP: RIFF....WEBP
  if (
    bytes[0] === 0x52 &&
    bytes[1] === 0x49 &&
    bytes[2] === 0x46 &&
    bytes[3] === 0x46 &&
    bytes[8] === 0x57 &&
    bytes[9] === 0x45 &&
    bytes[10] === 0x42 &&
    bytes[11] === 0x50
  ) {
    return 'WEBP';
  }
  return null;
}

/**
 * Validate image file extension, MIME type, byte size, and magic header.
 */
export async function validateImageFile(fileOrBlob, filename = '') {
  if (!fileOrBlob) {
    throw new UploadValidationError('No image file was provided.');
  }

  const resolvedName = filename || fileOrBlob.name || '';
  const ext = getFileExtension(resolvedName);
  if (ext && !ALLOWED_EXTENSIONS.has(ext)) {
    throw new UploadValidationError(
      `Unsupported file extension '${ext}'. Allowed formats: JPEG, PNG, WEBP.`
    );
  }

  if (fileOrBlob.type && !ALLOWED_MIME_TYPES.has(fileOrBlob.type.toLowerCase())) {
    throw new UploadValidationError(
      `Unsupported image format '${fileOrBlob.type}'. Allowed: JPEG, PNG, WEBP.`
    );
  }

  if (fileOrBlob.size === 0) {
    throw new UploadValidationError('Uploaded file is empty.');
  }
  if (fileOrBlob.size > MAX_UPLOAD_BYTES) {
    throw new UploadValidationError(
      `File exceeds maximum allowed size of ${MAX_UPLOAD_BYTES / (1024 * 1024)} MB.`
    );
  }

  const headerBuf = await fileOrBlob.slice(0, 12).arrayBuffer();
  const detectedFormat = detectFormatFromMagicBytes(new Uint8Array(headerBuf));
  if (!detectedFormat) {
    throw new UploadValidationError('Uploaded file is corrupted or not a valid JPEG, PNG, or WEBP image.');
  }

  return detectedFormat;
}

/**
 * Decode an image Blob in the browser, apply EXIF orientation, and strip all
 * EXIF/device/GPS metadata by redrawing onto an offscreen HTML5 Canvas.
 */
export async function decodeAndStripExif(fileOrBlob, filename = '') {
  await validateImageFile(fileOrBlob, filename);

  let width = 0;
  let height = 0;
  let bitmap = null;
  let imgEl = null;
  let objectUrl = null;

  try {
    if (typeof createImageBitmap === 'function') {
      bitmap = await createImageBitmap(fileOrBlob, { imageOrientation: 'from-image' });
      width = bitmap.width;
      height = bitmap.height;
    } else {
      objectUrl = URL.createObjectURL(fileOrBlob);
      imgEl = await new Promise((resolve, reject) => {
        const img = new Image();
        img.onload = () => resolve(img);
        img.onerror = () => reject(new UploadValidationError('Uploaded file is corrupted or not a valid image.'));
        img.src = objectUrl;
      });
      width = imgEl.naturalWidth;
      height = imgEl.naturalHeight;
    }

    if (!width || !height) {
      throw new UploadValidationError('Uploaded file is corrupted or has invalid dimensions.');
    }

    const canvas = document.createElement('canvas');
    canvas.width = width;
    canvas.height = height;
    const ctx = canvas.getContext('2d', { willReadFrequently: true });
    ctx.drawImage(bitmap || imgEl, 0, 0, width, height);

    const imgData = ctx.getImageData(0, 0, width, height);
    const rgba = imgData.data;
    const rgb = new Uint8Array(width * height * 3);
    for (let i = 0, j = 0; i < rgba.length; i += 4, j += 3) {
      rgb[j] = rgba[i];
      rgb[j + 1] = rgba[i + 1];
      rgb[j + 2] = rgba[i + 2];
    }

    const strippedPngBlob = await new Promise((resolve) =>
      canvas.toBlob((blob) => resolve(blob), 'image/png')
    );

    return {
      rgb,
      width,
      height,
      strippedPngBlob,
    };
  } catch (err) {
    if (err instanceof UploadValidationError) throw err;
    throw new UploadValidationError('Uploaded file is corrupted or not a valid image.');
  } finally {
    if (bitmap && typeof bitmap.close === 'function') bitmap.close();
    if (objectUrl) URL.revokeObjectURL(objectUrl);
  }
}

/**
 * Exact match to `ai.preprocessing._classify_ita_band`.
 */
export function classifyItaBand(itaDeg) {
  if (itaDeg > 55) return 'Very Light (ITA > 55°)';
  if (itaDeg > 41) return 'Light (41°–55°)';
  if (itaDeg > 28) return 'Intermediate (28°–41°)';
  if (itaDeg > 10) return 'Tan (10°–28°)';
  if (itaDeg > -30) return 'Brown (-30°–10°)';
  return 'Dark (ITA < -30°)';
}

/**
 * Resize RGB buffer using OpenCV-equivalent INTER_AREA downsampling.
 */
export function resizeRgbArea(srcRgb, srcW, srcH, dstW, dstH) {
  if (srcW === dstW && srcH === dstH) {
    return new Uint8Array(srcRgb);
  }
  const dst = new Uint8Array(dstW * dstH * 3);
  const scaleX = srcW / dstW;
  const scaleY = srcH / dstH;

  for (let dy = 0; dy < dstH; dy++) {
    const sy0 = dy * scaleY;
    const sy1 = (dy + 1) * scaleY;
    const iy0 = Math.floor(sy0);
    const iy1 = Math.min(srcH, Math.ceil(sy1));

    for (let dx = 0; dx < dstW; dx++) {
      const sx0 = dx * scaleX;
      const sx1 = (dx + 1) * scaleX;
      const ix0 = Math.floor(sx0);
      const ix1 = Math.min(srcW, Math.ceil(sx1));

      let rSum = 0;
      let gSum = 0;
      let bSum = 0;
      let weightSum = 0;

      for (let sy = iy0; sy < iy1; sy++) {
        const wy = Math.min(sy + 1, sy1) - Math.max(sy, sy0);
        if (wy <= 0) continue;
        const rowOffset = sy * srcW * 3;
        for (let sx = ix0; sx < ix1; sx++) {
          const wx = Math.min(sx + 1, sx1) - Math.max(sx, sx0);
          if (wx <= 0) continue;
          const w = wx * wy;
          const idx = rowOffset + sx * 3;
          rSum += srcRgb[idx] * w;
          gSum += srcRgb[idx + 1] * w;
          bSum += srcRgb[idx + 2] * w;
          weightSum += w;
        }
      }

      const outIdx = (dy * dstW + dx) * 3;
      if (weightSum > 0) {
        dst[outIdx] = clampU8(rSum / weightSum);
        dst[outIdx + 1] = clampU8(gSum / weightSum);
        dst[outIdx + 2] = clampU8(bSum / weightSum);
      }
    }
  }
  return dst;
}

function cubicWeight(x) {
  // OpenCV Catmull-Rom cubic interpolation coefficient (A = -0.75)
  const A = -0.75;
  const ax = Math.abs(x);
  if (ax < 1) {
    return ((A + 2) * ax - (A + 3)) * ax * ax + 1;
  }
  if (ax < 2) {
    return (((A * ax - 5 * A) * ax + 8 * A) * ax - 4 * A);
  }
  return 0;
}

function reflect101(idx, limit) {
  if (limit <= 1) return 0;
  let i = idx;
  while (i < 0 || i >= limit) {
    if (i < 0) i = -i;
    if (i >= limit) i = 2 * limit - 2 - i;
  }
  return i;
}

function clampIdx(idx, limit) {
  return idx < 0 ? 0 : idx >= limit ? limit - 1 : idx;
}

/**
 * Resize RGB buffer using OpenCV-equivalent INTER_CUBIC upsampling (BORDER_REPLICATE).
 */
export function resizeRgbCubic(srcRgb, srcW, srcH, dstW, dstH) {
  if (srcW === dstW && srcH === dstH) {
    return new Uint8Array(srcRgb);
  }
  const dst = new Uint8Array(dstW * dstH * 3);
  const scaleX = srcW / dstW;
  const scaleY = srcH / dstH;

  for (let dy = 0; dy < dstH; dy++) {
    const syFloat = (dy + 0.5) * scaleY - 0.5;
    const syBase = Math.floor(syFloat);
    const fy = syFloat - syBase;

    const wy = [
      cubicWeight(fy + 1),
      cubicWeight(fy),
      cubicWeight(fy - 1),
      cubicWeight(fy - 2),
    ];
    const syIndices = [
      clampIdx(syBase - 1, srcH),
      clampIdx(syBase, srcH),
      clampIdx(syBase + 1, srcH),
      clampIdx(syBase + 2, srcH),
    ];

    for (let dx = 0; dx < dstW; dx++) {
      const sxFloat = (dx + 0.5) * scaleX - 0.5;
      const sxBase = Math.floor(sxFloat);
      const fx = sxFloat - sxBase;

      const wx = [
        cubicWeight(fx + 1),
        cubicWeight(fx),
        cubicWeight(fx - 1),
        cubicWeight(fx - 2),
      ];
      const sxIndices = [
        clampIdx(sxBase - 1, srcW),
        clampIdx(sxBase, srcW),
        clampIdx(sxBase + 1, srcW),
        clampIdx(sxBase + 2, srcW),
      ];

      let r = 0;
      let g = 0;
      let b = 0;
      for (let ky = 0; ky < 4; ky++) {
        const rowOff = syIndices[ky] * srcW * 3;
        const wyv = wy[ky];
        for (let kx = 0; kx < 4; kx++) {
          const w = wyv * wx[kx];
          const idx = rowOff + sxIndices[kx] * 3;
          r += srcRgb[idx] * w;
          g += srcRgb[idx + 1] * w;
          b += srcRgb[idx + 2] * w;
        }
      }

      const outIdx = (dy * dstW + dx) * 3;
      dst[outIdx] = clampU8(r);
      dst[outIdx + 1] = clampU8(g);
      dst[outIdx + 2] = clampU8(b);
    }
  }
  return dst;
}

function rgbToGrayU8(rgb, width, height) {
  const n = width * height;
  const gray = new Uint8Array(n);
  for (let i = 0, j = 0; i < n; i++, j += 3) {
    gray[i] = clampU8(0.299 * rgb[j] + 0.587 * rgb[j + 1] + 0.114 * rgb[j + 2]);
  }
  return gray;
}

function computeLaplacianVariance(gray, width, height) {
  if (width < 2 || height < 2) return 0;
  const n = width * height;
  let sum = 0;
  let sumSq = 0;

  for (let y = 0; y < height; y++) {
    const ym1 = reflect101(y - 1, height);
    const yp1 = reflect101(y + 1, height);
    for (let x = 0; x < width; x++) {
      const xm1 = reflect101(x - 1, width);
      const xp1 = reflect101(x + 1, width);
      const c = gray[y * width + x];
      const lap =
        gray[ym1 * width + x] +
        gray[yp1 * width + x] +
        gray[y * width + xm1] +
        gray[y * width + xp1] -
        4 * c;
      sum += lap;
      sumSq += lap * lap;
    }
  }

  const mean = sum / n;
  return Math.max(0, sumSq / n - mean * mean);
}

// Precomputed sRGB [0..255] -> linear [0..1] LUT matching OpenCV
const SRGB_TO_LINEAR = new Float64Array(256);
for (let i = 0; i < 256; i++) {
  const v = i / 255.0;
  SRGB_TO_LINEAR[i] = v <= 0.04045 ? v / 12.92 : ((v + 0.055) / 1.055) ** 2.4;
}

function labF(t) {
  return t > 0.008856 ? Math.cbrt(t) : 7.787 * t + 16.0 / 116.0;
}

function labFInv(t) {
  return t > 0.20689655172413793 ? t * t * t : (t - 16.0 / 116.0) / 7.787;
}

function linearToSrgbByte(v) {
  const clamped = v < 0 ? 0 : v > 1 ? 1 : v;
  const srgb =
    clamped <= 0.0031308
      ? clamped * 12.92
      : 1.055 * clamped ** (1.0 / 2.4) - 0.055;
  return clampU8(srgb * 255.0);
}

/**
 * Convert RGB uint8 to OpenCV-scaled CIE L*a*b* uint8 channels:
 * L_u8 in [0, 255] (L* * 255 / 100), a_u8 and b_u8 shifted by +128.
 */
export function rgbToOpenCvLabU8(rgb, width, height) {
  const n = width * height;
  const lChan = new Uint8Array(n);
  const aChan = new Uint8Array(n);
  const bChan = new Uint8Array(n);

  // D65 sRGB -> XYZ scaled by OpenCV reference white (Xn=0.950456, Yn=1.0, Zn=1.088754)
  const Xn = 0.950456;
  const Yn = 1.0;
  const Zn = 1.088754;

  for (let i = 0, j = 0; i < n; i++, j += 3) {
    const r = SRGB_TO_LINEAR[rgb[j]];
    const g = SRGB_TO_LINEAR[rgb[j + 1]];
    const b = SRGB_TO_LINEAR[rgb[j + 2]];

    const X = (0.412453 * r + 0.357580 * g + 0.180423 * b) / Xn;
    const Y = (0.212671 * r + 0.715160 * g + 0.072169 * b) / Yn;
    const Z = (0.019334 * r + 0.119193 * g + 0.950227 * b) / Zn;

    const fx = labF(X);
    const fy = labF(Y);
    const fz = labF(Z);

    const lStar = Y > 0.008856 ? 116.0 * Math.cbrt(Y) - 16.0 : 903.3 * Y;
    const aStar = 500.0 * (fx - fy);
    const bStar = 200.0 * (fy - fz);

    lChan[i] = clampU8(lStar * 2.55);
    aChan[i] = clampU8(aStar + 128.0);
    bChan[i] = clampU8(bStar + 128.0);
  }
  return { lChan, aChan, bChan };
}

/**
 * Convert OpenCV-scaled CIE L*a*b* uint8 channels back to RGB uint8.
 */
export function openCvLabU8ToRgb(lChan, aChan, bChan, width, height) {
  const n = width * height;
  const rgb = new Uint8Array(n * 3);

  const Xn = 0.950456;
  const Yn = 1.0;
  const Zn = 1.088754;

  for (let i = 0, j = 0; i < n; i++, j += 3) {
    const lStar = lChan[i] * (100.0 / 255.0);
    const aStar = aChan[i] - 128.0;
    const bStar = bChan[i] - 128.0;

    const fy = (lStar + 16.0) / 116.0;
    const fx = fy + aStar / 500.0;
    const fz = fy - bStar / 200.0;

    const X = labFInv(fx) * Xn;
    const Y = lStar > 8.0 ? ((lStar + 16.0) / 116.0) ** 3 * Yn : (lStar / 903.3) * Yn;
    const Z = labFInv(fz) * Zn;

    const rLin = 3.240479 * X - 1.537150 * Y - 0.498535 * Z;
    const gLin = -0.969256 * X + 1.875992 * Y + 0.041556 * Z;
    const bLin = 0.055648 * X - 0.204043 * Y + 1.057311 * Z;

    rgb[j] = linearToSrgbByte(rLin);
    rgb[j + 1] = linearToSrgbByte(gLin);
    rgb[j + 2] = linearToSrgbByte(bLin);
  }
  return rgb;
}

/**
 * Exact 8x8 tiled CLAHE on uint8 L* channel matching `cv2.createCLAHE(clipLimit=1.4, tileGridSize=(8, 8))`.
 * Works on width=224, height=224 (exact 28x28 tiles) or arbitrary dimensions divisible by grid size.
 */
export function applyClaheU8(lChan, width, height, clipLimitFactor = 1.4, tilesX = 8, tilesY = 8) {
  const tileW = Math.floor(width / tilesX);
  const tileH = Math.floor(height / tilesY);
  const tileArea = tileW * tileH;
  const histSize = 256;

  // OpenCV: clipLimit = max(1, cvFloor(clipLimitFactor * tileArea / histSize))
  const clipLimit = Math.max(1, Math.floor((clipLimitFactor * tileArea) / histSize));
  const lutScale = (histSize - 1) / tileArea;

  const luts = new Uint8Array(tilesY * tilesX * histSize);

  for (let ty = 0; ty < tilesY; ty++) {
    const yStart = ty * tileH;
    for (let tx = 0; tx < tilesX; tx++) {
      const xStart = tx * tileW;
      const hist = new Int32Array(histSize);

      for (let y = yStart; y < yStart + tileH; y++) {
        const rowOff = y * width;
        for (let x = xStart; x < xStart + tileW; x++) {
          hist[lChan[rowOff + x]]++;
        }
      }

      // Clip histogram and redistribute excess (OpenCV CLAHE_CalcLut_Body)
      let clipped = 0;
      for (let k = 0; k < histSize; k++) {
        if (hist[k] > clipLimit) {
          clipped += hist[k] - clipLimit;
          hist[k] = clipLimit;
        }
      }

      const redistBatch = Math.floor(clipped / histSize);
      let residual = clipped - redistBatch * histSize;
      for (let k = 0; k < histSize; k++) {
        hist[k] += redistBatch;
      }
      if (residual > 0) {
        const step = Math.max(1, Math.floor(histSize / residual));
        for (let k = 0; k < histSize && residual > 0; k += step) {
          hist[k]++;
          residual--;
        }
      }

      // Build cumulative distribution LUT
      const lutBase = (ty * tilesX + tx) * histSize;
      let sum = 0;
      for (let k = 0; k < histSize; k++) {
        sum += hist[k];
        luts[lutBase + k] = clampU8(sum * lutScale);
      }
    }
  }

  // Bilinear interpolation across tile centers (OpenCV CLAHE_Interpolation_Body)
  const out = new Uint8Array(width * height);
  const invTileW = 1.0 / tileW;
  const invTileH = 1.0 / tileH;

  for (let y = 0; y < height; y++) {
    const tyf = y * invTileH - 0.5;
    let ty1 = Math.floor(tyf);
    let ty2 = ty1 + 1;
    let ya = tyf - ty1;
    if (ty1 < 0) {
      ty1 = 0;
      ty2 = 0;
      ya = 0;
    } else if (ty2 >= tilesY) {
      ty1 = tilesY - 1;
      ty2 = tilesY - 1;
      ya = 0;
    }
    const ya1 = 1.0 - ya;

    const rowOff = y * width;
    for (let x = 0; x < width; x++) {
      const txf = x * invTileW - 0.5;
      let tx1 = Math.floor(txf);
      let tx2 = tx1 + 1;
      let xa = txf - tx1;
      if (tx1 < 0) {
        tx1 = 0;
        tx2 = 0;
        xa = 0;
      } else if (tx2 >= tilesX) {
        tx1 = tilesX - 1;
        tx2 = tilesX - 1;
        xa = 0;
      }
      const xa1 = 1.0 - xa;

      const val = lChan[rowOff + x];
      const v11 = luts[(ty1 * tilesX + tx1) * histSize + val];
      const v12 = luts[(ty1 * tilesX + tx2) * histSize + val];
      const v21 = luts[(ty2 * tilesX + tx1) * histSize + val];
      const v22 = luts[(ty2 * tilesX + tx2) * histSize + val];

      const interp = (v11 * xa1 + v12 * xa) * ya1 + (v21 * xa1 + v22 * xa) * ya;
      out[rowOff + x] = clampU8(interp);
    }
  }
  return out;
}

function medianFloat(values) {
  if (!values.length) return 0;
  const sorted = Float64Array.from(values).sort();
  const mid = sorted.length >> 1;
  if (sorted.length % 2 === 1) return sorted[mid];
  return (sorted[mid - 1] + sorted[mid]) * 0.5;
}

/**
 * Exact match to `ai.preprocessing.assess_image_quality`.
 */
export function assessImageQualityFromRgb(rgb, width, height) {
  if (!rgb || !width || !height || rgb.length !== width * height * 3) {
    throw new Error('Empty or unreadable image array.');
  }

  const issues = [];
  const recommendations = [];

  // 1. Working copy scaled to width <= 512 using INTER_AREA
  const scaleWidth = 512;
  let workW = width;
  let workH = height;
  let workRgb = rgb;
  if (width > scaleWidth) {
    workH = Math.max(1, Math.round(height * (scaleWidth / width)));
    workW = scaleWidth;
    workRgb = resizeRgbArea(rgb, width, height, workW, workH);
  }

  const gray = rgbToGrayU8(workRgb, workW, workH);
  const blurVariance = computeLaplacianVariance(gray, workW, workH);

  const { lChan, bChan } = rgbToOpenCvLabU8(workRgb, workW, workH);
  const workN = workW * workH;

  let lSum = 0;
  let lSqSum = 0;
  let overCount = 0;
  let underCount = 0;
  for (let i = 0; i < workN; i++) {
    const lVal = lChan[i] * (100.0 / 255.0);
    lSum += lVal;
    lSqSum += lVal * lVal;
    if (gray[i] >= 245) overCount++;
    if (gray[i] <= 15) underCount++;
  }

  const meanLuminance = lSum / workN;
  const contrastStd = Math.sqrt(Math.max(0, lSqSum / workN - meanLuminance * meanLuminance));
  const overexposedRatio = overCount / workN;
  const underexposedRatio = underCount / workN;

  // Central region ITA estimate (20%..80%)
  const y0 = Math.floor(workH * 0.2);
  const y1 = Math.floor(workH * 0.8);
  const x0 = Math.floor(workW * 0.2);
  const x1 = Math.floor(workW * 0.8);
  const roiCount = Math.max(1, (y1 - y0) * (x1 - x0));
  const roiL = new Float64Array(roiCount);
  const roiB = new Float64Array(roiCount);
  let k = 0;
  for (let y = y0; y < y1; y++) {
    const rowOff = y * workW;
    for (let x = x0; x < x1; x++) {
      const idx = rowOff + x;
      roiL[k] = lChan[idx] * (100.0 / 255.0);
      roiB[k] = bChan[idx] - 128.0;
      k++;
    }
  }

  const centerL = medianFloat(roiL.subarray(0, k));
  let centerB = medianFloat(roiB.subarray(0, k));
  if (Math.abs(centerB) < 1e-3) {
    centerB = centerB >= 0 ? 1e-3 : -1e-3;
  }
  const itaAngle = (Math.atan2(centerL - 50.0, centerB) * 180.0) / Math.PI;
  const itaBand = classifyItaBand(itaAngle);

  let score = 100.0;

  // 1. Resolution check
  const minDim = Math.min(width, height);
  if (minDim < 128) {
    score -= 45.0;
    issues.push(`Resolution too low (${width}×${height} px; minimum 128×128 px required).`);
    recommendations.push('Use a higher-resolution camera image without heavy downscaling.');
  } else if (minDim < 224) {
    score -= 15.0;
    issues.push(`Resolution below MobileNetV2 native input (${width}×${height} px; 224×224+ preferred).`);
    recommendations.push('Capture closer or at standard camera resolution so fine skin texture is preserved.');
  }

  // 2. Sharpness / Blur check (exact thresholds from ai/preprocessing.py)
  if (blurVariance < 3.0) {
    score -= 40.0;
    issues.push(`Severe blur detected (Laplacian variance ${blurVariance.toFixed(1)} < 3.0).`);
    recommendations.push('Hold the camera steady, tap to focus on the skin area, and avoid motion blur.');
  } else if (blurVariance < 12.0) {
    score -= 18.0;
    issues.push(`Soft focus detected (Laplacian variance ${blurVariance.toFixed(1)} < 12.0).`);
    recommendations.push('Try holding the camera steady at 15–20 cm and tapping to lock focus for sharper surface detail.');
  } else if (blurVariance < 35.0) {
    score -= 10.0;
    issues.push(`Mild softness detected (Laplacian variance ${blurVariance.toFixed(1)} < 35.0).`);
    recommendations.push('Try holding the camera steady at 15–20 cm for crisper pore and surface detail.');
  }

  // 3. Illumination / Exposure check
  if (meanLuminance < 22.0 || underexposedRatio > 0.45) {
    score -= 35.0;
    issues.push('Image is severely underexposed or shadowed.');
    recommendations.push('Move to bright, indirect natural daylight and avoid casting shadows over the skin.');
  } else if (meanLuminance < 32.0) {
    score -= 12.0;
    issues.push('Image is slightly dim; fine pigment or border variations may be obscured.');
    recommendations.push('Increase ambient lighting evenly without using harsh direct flash.');
  }

  if (meanLuminance > 88.0 || overexposedRatio > 0.35) {
    score -= 32.0;
    issues.push('Severe glare or overexposure detected; surface details are washed out.');
    recommendations.push('Turn off camera flash and angle away from direct overhead glare.');
  }

  // 4. Contrast / Blank frame check
  if (contrastStd < 5.0) {
    score -= 40.0;
    issues.push('Very low tonal contrast; image appears nearly uniform or obstructed.');
    recommendations.push('Ensure the skin surface fills the center of the frame clearly.');
  } else if (contrastStd < 9.0) {
    score -= 12.0;
    issues.push('Low contrast across the frame.');
    recommendations.push('Avoid hazy lenses or foggy lighting conditions.');
  }

  score = Math.max(0.0, Math.min(100.0, roundTo(score, 1)));

  let qualityStatus;
  if (score < 45.0 || minDim < 128 || blurVariance < 3.0 || contrastStd < 5.0) {
    qualityStatus = 'unsuitable';
  } else if (score < 72.0 || issues.length > 0) {
    qualityStatus = 'marginal';
  } else {
    qualityStatus = 'suitable';
  }

  if (recommendations.length === 0) {
    recommendations.push('Lighting, sharpness, and framing are suitable for automated visual inspection.');
  }

  return {
    width,
    height,
    blur_variance: roundTo(blurVariance, 2),
    mean_luminance: roundTo(meanLuminance, 2),
    contrast_std: roundTo(contrastStd, 2),
    overexposed_ratio: roundTo(overexposedRatio, 4),
    underexposed_ratio: roundTo(underexposedRatio, 4),
    ita_angle_deg: roundTo(itaAngle, 2),
    ita_tone_band: itaBand,
    quality_score: score,
    quality_status: qualityStatus,
    issues,
    recommendations,
  };
}

/**
 * Exact match to `ai.preprocessing.preprocess_for_mobilenet`:
 * 1. Center-crop square
 * 2. Resize to 224x224 via INTER_AREA (downsampling) or INTER_CUBIC (upsampling)
 * 3. Apply 8x8 CLAHE (clipLimit=1.4) on CIE L* channel
 * 4. Normalize RGB to [-1.0, 1.0]: (RGB / 127.5) - 1.0
 */
export function preprocessForMobileNetFromRgb(rgb, width, height, applyClahe = true, targetSize = TARGET_SIZE) {
  if (!rgb || !width || !height || rgb.length !== width * height * 3) {
    throw new Error('Cannot preprocess empty image.');
  }

  const side = Math.min(width, height);
  const y0 = Math.floor((height - side) / 2);
  const x0 = Math.floor((width - side) / 2);

  const square = new Uint8Array(side * side * 3);
  for (let y = 0; y < side; y++) {
    const srcStart = ((y0 + y) * width + x0) * 3;
    const dstStart = y * side * 3;
    square.set(rgb.subarray(srcStart, srcStart + side * 3), dstStart);
  }

  let resizedRgb =
    side >= targetSize
      ? resizeRgbArea(square, side, side, targetSize, targetSize)
      : resizeRgbCubic(square, side, side, targetSize, targetSize);

  if (applyClahe) {
    const { lChan, aChan, bChan } = rgbToOpenCvLabU8(resizedRgb, targetSize, targetSize);
    const lNorm = applyClaheU8(lChan, targetSize, targetSize, 1.4, 8, 8);
    resizedRgb = openCvLabU8ToRgb(lNorm, aChan, bChan, targetSize, targetSize);
  }

  const modelInput = new Float32Array(targetSize * targetSize * 3);
  for (let i = 0; i < resizedRgb.length; i++) {
    modelInput[i] = resizedRgb[i] / 127.5 - 1.0;
  }

  return {
    modelInput,       // Float32Array length 224*224*3 in [-1.0, 1.0], shape [1, 224, 224, 3]
    rgbPreview: resizedRgb, // Uint8Array length 224*224*3 in [0, 255]
    targetSize,
  };
}

/**
 * Full browser preprocessing pipeline from an uploaded File/Blob.
 */
export async function validateDecodeAndPreprocess(fileOrBlob, filename = '', applyClahe = true) {
  const { rgb, width, height, strippedPngBlob } = await decodeAndStripExif(fileOrBlob, filename);
  const quality = assessImageQualityFromRgb(rgb, width, height);
  const { modelInput, rgbPreview } = preprocessForMobileNetFromRgb(rgb, width, height, applyClahe);
  return {
    quality,
    modelInput,
    rgbPreview,
    strippedPngBlob,
    width,
    height,
  };
}
