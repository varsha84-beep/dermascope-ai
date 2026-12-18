import React, { useEffect, useRef, useState } from 'react';
import { Check, Crop, RotateCcw } from 'lucide-react';

/**
 * Interactive canvas-overlay image cropper.
 * Allows dragging and resizing a crop region over the preview image,
 * then exporting a crisp cropped Blob for backend quality check and inference.
 */
export default function ImageCropper({ imageSrc, onApplyCrop, onCancel }) {
  const containerRef = useRef(null);
  const imgRef = useRef(null);
  const [imgDims, setImgDims] = useState({ width: 0, height: 0 });
  const [crop, setCrop] = useState({ x: 15, y: 15, width: 70, height: 70 }); // percentages 0-100
  const [dragMode, setDragMode] = useState(null); // 'move' | 'resize' | null
  const dragOrigin = useRef({ startX: 0, startY: 0, initCrop: null });

  const handleImageLoad = () => {
    if (!imgRef.current) return;
    setImgDims({
      width: imgRef.current.clientWidth,
      height: imgRef.current.clientHeight,
    });
  };

  useEffect(() => {
    if (!dragMode) return;

    const handlePointerMove = (e) => {
      if (!containerRef.current || !dragOrigin.current.initCrop) return;
      const rect = containerRef.current.getBoundingClientRect();
      const dxPct = ((e.clientX - dragOrigin.current.startX) / rect.width) * 100;
      const dyPct = ((e.clientY - dragOrigin.current.startY) / rect.height) * 100;
      const init = dragOrigin.current.initCrop;

      if (dragMode === 'move') {
        const nextX = Math.max(0, Math.min(100 - init.width, init.x + dxPct));
        const nextY = Math.max(0, Math.min(100 - init.height, init.y + dyPct));
        setCrop({ ...init, x: nextX, y: nextY });
      } else if (dragMode === 'resize') {
        const nextW = Math.max(20, Math.min(100 - init.x, init.width + dxPct));
        const nextH = Math.max(20, Math.min(100 - init.y, init.height + dyPct));
        setCrop({ ...init, width: nextW, height: nextH });
      }
    };

    const handlePointerUp = () => setDragMode(null);

    window.addEventListener('pointermove', handlePointerMove);
    window.addEventListener('pointerup', handlePointerUp);
    return () => {
      window.removeEventListener('pointermove', handlePointerMove);
      window.removeEventListener('pointerup', handlePointerUp);
    };
  }, [dragMode]);

  const startDrag = (mode, e) => {
    e.preventDefault();
    e.stopPropagation();
    dragOrigin.current = {
      startX: e.clientX,
      startY: e.clientY,
      initCrop: { ...crop },
    };
    setDragMode(mode);
  };

  const resetCrop = () => setCrop({ x: 10, y: 10, width: 80, height: 80 });

  const exportCroppedBlob = () => {
    const img = imgRef.current;
    if (!img) return;
    const natW = img.naturalWidth;
    const natH = img.naturalHeight;

    const sx = Math.round((crop.x / 100) * natW);
    const sy = Math.round((crop.y / 100) * natH);
    const sw = Math.max(32, Math.round((crop.width / 100) * natW));
    const sh = Math.max(32, Math.round((crop.height / 100) * natH));

    const canvas = document.createElement('canvas');
    canvas.width = sw;
    canvas.height = sh;
    const ctx = canvas.getContext('2d');
    ctx.drawImage(img, sx, sy, sw, sh, 0, 0, sw, sh);

    canvas.toBlob(
      (blob) => {
        if (blob) {
          onApplyCrop(blob, URL.createObjectURL(blob));
        }
      },
      'image/png',
      0.95
    );
  };

  return (
    <div>
      <div
        style={{
          display: 'flex',
          justifyContent: 'space-between',
          alignItems: 'center',
          flexWrap: 'wrap',
          gap: 10,
          marginBottom: 12,
        }}
      >
        <span style={{ fontSize: '0.88rem', color: 'var(--text-muted)', display: 'flex', alignItems: 'center', gap: 6 }}>
          <Crop size={15} color="#527B69" />
          Drag the frame to center the skin area, or drag the bottom-right corner to resize.
        </span>
        <div style={{ display: 'flex', gap: 8 }}>
          <button type="button" className="btn btn-ghost btn-sm" onClick={resetCrop}>
            <RotateCcw size={14} /> Reset
          </button>
          <button type="button" className="btn btn-secondary btn-sm" onClick={onCancel}>
            Cancel
          </button>
          <button type="button" className="btn btn-primary btn-sm" onClick={exportCroppedBlob}>
            <Check size={14} /> Apply Crop
          </button>
        </div>
      </div>

      <div style={{ textAlign: 'center' }}>
        <div ref={containerRef} className="crop-stage">
          <img
            ref={imgRef}
            src={imageSrc}
            alt="Crop selection preview"
            onLoad={handleImageLoad}
            style={{
              display: 'block',
              maxHeight: 380,
              maxWidth: '100%',
              objectFit: 'contain',
              pointerEvents: 'none',
            }}
          />
          {imgDims.width > 0 && (
            <div
              className="crop-box"
              onPointerDown={(e) => startDrag('move', e)}
              style={{
                left: `${crop.x}%`,
                top: `${crop.y}%`,
                width: `${crop.width}%`,
                height: `${crop.height}%`,
              }}
            >
              <div
                className="crop-handle"
                onPointerDown={(e) => startDrag('resize', e)}
                title="Drag to resize crop"
              />
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
