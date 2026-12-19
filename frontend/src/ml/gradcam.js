/**
 * Browser-compatible Grad-CAM using TensorFlow.js `tf.valueAndGrad` on the split
 * classification head, bicubic heatmap upsampling, and OpenCV COLORMAP_TURBO LUT.
 *
 * Mirrors `ai/gradcam.py` 1:1.
 */

import turboColormap from './turboColormap.json' with { type: 'json' };

function clampU8(v) {
  return v < 0 ? 0 : v > 255 ? 255 : Math.round(v);
}

function cubicWeight(x) {
  const A = -0.75;
  const ax = Math.abs(x);
  if (ax < 1) return ((A + 2) * ax - (A + 3)) * ax * ax + 1;
  if (ax < 2) return ((A * ax - 5 * A) * ax + 8 * A) * ax - 4 * A;
  return 0;
}

function clampIdx(idx, limit) {
  return idx < 0 ? 0 : idx >= limit ? limit - 1 : idx;
}

/**
 * Resize a single-channel float32 heatmap (srcW x srcH) to (dstW x dstH)
 * using OpenCV-equivalent bicubic interpolation (BORDER_REPLICATE).
 */
export function resizeHeatmapCubic(src, srcW, srcH, dstW, dstH) {
  const dst = new Float32Array(dstW * dstH);
  const scaleX = srcW / dstW;
  const scaleY = srcH / dstH;

  for (let dy = 0; dy < dstH; dy++) {
    const syFloat = (dy + 0.5) * scaleY - 0.5;
    const syBase = Math.floor(syFloat);
    const fy = syFloat - syBase;
    const wy = [cubicWeight(fy + 1), cubicWeight(fy), cubicWeight(fy - 1), cubicWeight(fy - 2)];
    const syIdx = [
      clampIdx(syBase - 1, srcH),
      clampIdx(syBase, srcH),
      clampIdx(syBase + 1, srcH),
      clampIdx(syBase + 2, srcH),
    ];

    for (let dx = 0; dx < dstW; dx++) {
      const sxFloat = (dx + 0.5) * scaleX - 0.5;
      const sxBase = Math.floor(sxFloat);
      const fx = sxFloat - sxBase;
      const wx = [cubicWeight(fx + 1), cubicWeight(fx), cubicWeight(fx - 1), cubicWeight(fx - 2)];
      const sxIdx = [
        clampIdx(sxBase - 1, srcW),
        clampIdx(sxBase, srcW),
        clampIdx(sxBase + 1, srcW),
        clampIdx(sxBase + 2, srcW),
      ];

      let val = 0;
      for (let ky = 0; ky < 4; ky++) {
        const rowOff = syIdx[ky] * srcW;
        const wyv = wy[ky];
        for (let kx = 0; kx < 4; kx++) {
          val += src[rowOff + sxIdx[kx]] * wyv * wx[kx];
        }
      }
      dst[dy * dstW + dx] = val;
    }
  }
  return dst;
}

/**
 * Compute Grad-CAM spatial attention overlay on 224x224 RGB preview.
 *
 * @param {object} params
 * @param {tf.LayersModel} params.headModel - Split classification head taking [1, 7, 7, 1280]
 * @param {tf.Tensor4D} params.convFeatures - Output of backbone `out_relu` [1, 7, 7, 1280]
 * @param {Uint8Array} params.rgbPreview - 224x224x3 CLAHE RGB preview bytes
 * @param {number} params.classIndex - Target class index for Grad-CAM
 * @param {number} [params.alpha=0.44] - Overlay blend factor matching Python
 * @param {string} [params.targetLayerName='mobilenetv2_1.00_224/out_relu']
 * @returns {{ overlayRgb: Uint8Array, heatmap7x7: Float32Array, layerName: string }}
 */
export function computeGradcamOverlay({
  tf,
  headModel,
  convFeatures,
  rgbPreview,
  classIndex,
  alpha = 0.44,
  targetLayerName = 'mobilenetv2_1.00_224/out_relu',
  width = 224,
  height = 224,
}) {
  if (!tf || !headModel || !convFeatures || !rgbPreview) {
    return { overlayRgb: null, heatmap7x7: null, layerName: null };
  }

  const { heatData, heatH, heatW } = tf.tidy(() => {
    const scoreFn = (feat) => {
      const preds = headModel.apply(feat, { training: false });
      return preds.gather([classIndex], 1).squeeze();
    };
    const { grad } = tf.valueAndGrad(scoreFn)(convFeatures);
    const pooledGrads = grad.mean([0, 1, 2]);
    const convMap = convFeatures.squeeze([0]); // [7, 7, 1280]
    let heatmap = convMap.mul(pooledGrads).sum(-1).maximum(0);
    const maxVal = heatmap.max().dataSync()[0];
    if (maxVal > 1e-8) {
      heatmap = heatmap.div(maxVal);
    }
    const [h, w] = heatmap.shape;
    return {
      heatData: Float32Array.from(heatmap.dataSync()),
      heatH: h,
      heatW: w,
    };
  });

  const resizedHeat = resizeHeatmapCubic(heatData, heatW, heatH, width, height);
  const overlayRgb = new Uint8Array(width * height * 3);
  const oneMinusAlpha = 1.0 - alpha;

  for (let i = 0, j = 0; i < width * height; i++, j += 3) {
    const heatU8 = clampU8(resizedHeat[i] * 255.0);
    const [cr, cg, cb] = turboColormap[heatU8];
    overlayRgb[j] = clampU8(rgbPreview[j] * oneMinusAlpha + cr * alpha);
    overlayRgb[j + 1] = clampU8(rgbPreview[j + 1] * oneMinusAlpha + cg * alpha);
    overlayRgb[j + 2] = clampU8(rgbPreview[j + 2] * oneMinusAlpha + cb * alpha);
  }

  return {
    overlayRgb,
    heatmap7x7: heatData,
    layerName: targetLayerName,
  };
}
