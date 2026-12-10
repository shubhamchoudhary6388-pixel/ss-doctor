import type {
  CropRect,
  SensitiveRegion,
  SensitiveRegionStatus,
} from '../types/editor';
import { clampCropRect } from './canvasMath';

export interface RedactionCoverBox {
  left: number;
  top: number;
  width: number;
  height: number;
}

/**
 * Computes how much of a manually marked sensitive region is covered
 * by redaction boxes (blur patches, pixelate patches, opaque shapes/brush).
 * Uses a 10x10 sampling grid so overlapping/multiple redaction patches
 * combine cleanly without double-counting area.
 */
export function evaluateSensitiveRegionCoverage(
  regionRect: CropRect,
  coverBoxes: RedactionCoverBox[],
  threshold: number = 0.82,
): { covered: boolean; coverageRatio: number } {
  if (regionRect.width <= 0 || regionRect.height <= 0 || coverBoxes.length === 0) {
    return { covered: false, coverageRatio: 0 };
  }

  const gridSize = 10;
  let coveredSamples = 0;
  const totalSamples = gridSize * gridSize;

  for (let gx = 0; gx < gridSize; gx += 1) {
    const px = regionRect.left + ((gx + 0.5) / gridSize) * regionRect.width;
    for (let gy = 0; gy < gridSize; gy += 1) {
      const py = regionRect.top + ((gy + 0.5) / gridSize) * regionRect.height;
      const hit = coverBoxes.some(
        (box) =>
          box.width > 0 &&
          box.height > 0 &&
          px >= box.left &&
          px <= box.left + box.width &&
          py >= box.top &&
          py <= box.top + box.height,
      );
      if (hit) {
        coveredSamples += 1;
      }
    }
  }

  const coverageRatio = coveredSamples / totalSamples;
  return {
    covered: coverageRatio >= threshold,
    coverageRatio,
  };
}

export function evaluateAllSensitiveRegions(
  regions: SensitiveRegion[],
  coverBoxes: RedactionCoverBox[],
): SensitiveRegionStatus[] {
  return regions.map((region) => {
    const result = evaluateSensitiveRegionCoverage(region.rect, coverBoxes);
    return {
      region,
      covered: result.covered,
      coverageRatio: result.coverageRatio,
    };
  });
}

export function transformRegionsOnCrop(
  regions: SensitiveRegion[],
  cropRect: CropRect,
  nextWidth: number,
  nextHeight: number,
): SensitiveRegion[] {
  return regions
    .map((region) => {
      const x1 = Math.max(0, region.rect.left - cropRect.left);
      const y1 = Math.max(0, region.rect.top - cropRect.top);
      const x2 = Math.min(nextWidth, region.rect.left + region.rect.width - cropRect.left);
      const y2 = Math.min(nextHeight, region.rect.top + region.rect.height - cropRect.top);
      const width = Math.round(x2 - x1);
      const height = Math.round(y2 - y1);
      if (width < 8 || height < 8) return null;
      return {
        ...region,
        rect: clampCropRect(
          { left: Math.round(x1), top: Math.round(y1), width, height },
          nextWidth,
          nextHeight,
          8,
        ),
      };
    })
    .filter((r): r is SensitiveRegion => r !== null);
}

export function transformRegionsOnResize(
  regions: SensitiveRegion[],
  scaleX: number,
  scaleY: number,
  nextWidth: number,
  nextHeight: number,
): SensitiveRegion[] {
  return regions.map((region) => ({
    ...region,
    rect: clampCropRect(
      {
        left: Math.round(region.rect.left * scaleX),
        top: Math.round(region.rect.top * scaleY),
        width: Math.max(12, Math.round(region.rect.width * scaleX)),
        height: Math.max(12, Math.round(region.rect.height * scaleY)),
      },
      nextWidth,
      nextHeight,
      8,
    ),
  }));
}
