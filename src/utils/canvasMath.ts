import type { CropRect } from '../types/editor';

export const MIN_ZOOM = 0.15;
export const MAX_ZOOM = 4.0;

export function clamp(value: number, min: number, max: number): number {
  if (Number.isNaN(value)) return min;
  return Math.min(max, Math.max(min, value));
}

export function clampZoom(zoom: number): number {
  return Number(clamp(zoom, MIN_ZOOM, MAX_ZOOM).toFixed(3));
}

export function calculateFitZoom(
  imageWidth: number,
  imageHeight: number,
  viewportWidth: number,
  viewportHeight: number,
  padding: number = 48,
): number {
  if (imageWidth <= 0 || imageHeight <= 0 || viewportWidth <= 0 || viewportHeight <= 0) {
    return 1;
  }
  const availableW = Math.max(120, viewportWidth - padding * 2);
  const availableH = Math.max(120, viewportHeight - padding * 2);
  const ratio = Math.min(availableW / imageWidth, availableH / imageHeight, 1);
  return clampZoom(ratio);
}

export function calculateLockedDimensions(
  originalWidth: number,
  originalHeight: number,
  changedAxis: 'width' | 'height',
  newValue: number,
): { width: number; height: number } {
  const safeVal = Math.max(16, Math.round(newValue));
  if (originalWidth <= 0 || originalHeight <= 0) {
    return { width: safeVal, height: safeVal };
  }
  const aspect = originalWidth / originalHeight;
  if (changedAxis === 'width') {
    return {
      width: safeVal,
      height: Math.max(16, Math.round(safeVal / aspect)),
    };
  }
  return {
    width: Math.max(16, Math.round(safeVal * aspect)),
    height: safeVal,
  };
}

export function clampCropRect(
  rect: CropRect,
  canvasWidth: number,
  canvasHeight: number,
  minSize: number = 24,
): CropRect {
  const safeMinW = Math.min(minSize, canvasWidth);
  const safeMinH = Math.min(minSize, canvasHeight);
  const width = clamp(Math.round(rect.width), safeMinW, canvasWidth);
  const height = clamp(Math.round(rect.height), safeMinH, canvasHeight);
  const left = clamp(Math.round(rect.left), 0, Math.max(0, canvasWidth - width));
  const top = clamp(Math.round(rect.top), 0, Math.max(0, canvasHeight - height));
  return { left, top, width, height };
}

export function createCenteredCropRect(
  canvasWidth: number,
  canvasHeight: number,
  aspectRatio: number | null,
): CropRect {
  const maxW = Math.max(24, Math.round(canvasWidth * 0.8));
  const maxH = Math.max(24, Math.round(canvasHeight * 0.8));

  if (!aspectRatio || aspectRatio <= 0) {
    return clampCropRect(
      {
        left: Math.round((canvasWidth - maxW) / 2),
        top: Math.round((canvasHeight - maxH) / 2),
        width: maxW,
        height: maxH,
      },
      canvasWidth,
      canvasHeight,
    );
  }

  let width = maxW;
  let height = Math.round(width / aspectRatio);
  if (height > maxH) {
    height = maxH;
    width = Math.round(height * aspectRatio);
  }

  return clampCropRect(
    {
      left: Math.round((canvasWidth - width) / 2),
      top: Math.round((canvasHeight - height) / 2),
      width,
      height,
    },
    canvasWidth,
    canvasHeight,
  );
}

/**
 * Computes polygon points for a clean arrowhead at (x2, y2) pointing from (x1, y1).
 */
export function computeArrowHeadPoints(
  x1: number,
  y1: number,
  x2: number,
  y2: number,
  headLength: number,
): Array<{ x: number; y: number }> {
  const angle = Math.atan2(y2 - y1, x2 - x1);
  const spread = Math.PI / 6.5;
  return [
    { x: x2, y: y2 },
    {
      x: x2 - headLength * Math.cos(angle - spread),
      y: y2 - headLength * Math.sin(angle - spread),
    },
    {
      x: x2 - headLength * 0.72 * Math.cos(angle),
      y: y2 - headLength * 0.72 * Math.sin(angle),
    },
    {
      x: x2 - headLength * Math.cos(angle + spread),
      y: y2 - headLength * Math.sin(angle + spread),
    },
  ];
}

/**
 * Separable O(W*H) 2-pass box blur on RGBA buffer (approximates Gaussian blur smoothly).
 */
export function applyBoxBlurToPixels(
  src: Uint8ClampedArray,
  width: number,
  height: number,
  radius: number,
  passes: number = 2,
): Uint8ClampedArray {
  const r = Math.max(1, Math.min(40, Math.round(radius)));
  if (width <= 0 || height <= 0) return new Uint8ClampedArray(src);

  let current = new Uint8ClampedArray(src);
  let temp = new Uint8ClampedArray(src.length);

  for (let p = 0; p < passes; p++) {
    // Horizontal pass
    for (let y = 0; y < height; y++) {
      const rowOffset = y * width * 4;
      for (let x = 0; x < width; x++) {
        let rSum = 0;
        let gSum = 0;
        let bSum = 0;
        let aSum = 0;
        let count = 0;
        const xStart = Math.max(0, x - r);
        const xEnd = Math.min(width - 1, x + r);
        for (let kx = xStart; kx <= xEnd; kx++) {
          const idx = rowOffset + kx * 4;
          rSum += current[idx];
          gSum += current[idx + 1];
          bSum += current[idx + 2];
          aSum += current[idx + 3];
          count++;
        }
        const outIdx = rowOffset + x * 4;
        temp[outIdx] = Math.round(rSum / count);
        temp[outIdx + 1] = Math.round(gSum / count);
        temp[outIdx + 2] = Math.round(bSum / count);
        temp[outIdx + 3] = Math.round(aSum / count);
      }
    }

    // Vertical pass
    for (let x = 0; x < width; x++) {
      for (let y = 0; y < height; y++) {
        let rSum = 0;
        let gSum = 0;
        let bSum = 0;
        let aSum = 0;
        let count = 0;
        const yStart = Math.max(0, y - r);
        const yEnd = Math.min(height - 1, y + r);
        for (let ky = yStart; ky <= yEnd; ky++) {
          const idx = (ky * width + x) * 4;
          rSum += temp[idx];
          gSum += temp[idx + 1];
          bSum += temp[idx + 2];
          aSum += temp[idx + 3];
          count++;
        }
        const outIdx = (y * width + x) * 4;
        current[outIdx] = Math.round(rSum / count);
        current[outIdx + 1] = Math.round(gSum / count);
        current[outIdx + 2] = Math.round(bSum / count);
        current[outIdx + 3] = Math.round(aSum / count);
      }
    }
  }

  return current;
}

/**
 * Mosaic pixelation on RGBA buffer using block averaging so colors stay accurate.
 */
export function applyPixelateToPixels(
  src: Uint8ClampedArray,
  width: number,
  height: number,
  blockSize: number,
): Uint8ClampedArray {
  const bs = Math.max(2, Math.min(64, Math.round(blockSize)));
  const out = new Uint8ClampedArray(src.length);
  if (width <= 0 || height <= 0) return out;

  for (let by = 0; by < height; by += bs) {
    const yEnd = Math.min(height, by + bs);
    for (let bx = 0; bx < width; bx += bs) {
      const xEnd = Math.min(width, bx + bs);
      let rSum = 0;
      let gSum = 0;
      let bSum = 0;
      let aSum = 0;
      let count = 0;

      for (let y = by; y < yEnd; y++) {
        for (let x = bx; x < xEnd; x++) {
          const idx = (y * width + x) * 4;
          rSum += src[idx];
          gSum += src[idx + 1];
          bSum += src[idx + 2];
          aSum += src[idx + 3];
          count++;
        }
      }

      const avgR = Math.round(rSum / count);
      const avgG = Math.round(gSum / count);
      const avgB = Math.round(bSum / count);
      const avgA = Math.round(aSum / count);

      for (let y = by; y < yEnd; y++) {
        for (let x = bx; x < xEnd; x++) {
          const idx = (y * width + x) * 4;
          out[idx] = avgR;
          out[idx + 1] = avgG;
          out[idx + 2] = avgB;
          out[idx + 3] = avgA;
        }
      }
    }
  }

  return out;
}
