import { useEffect, useRef } from 'react';
import type { SafetyComparisonView, SensitiveRegionStatus } from '../../types/editor';

interface SafetyOverlaySvgProps {
  logicalWidth: number;
  logicalHeight: number;
  regionStatuses: SensitiveRegionStatus[];
}

export function SafetyOverlaySvg({
  logicalWidth,
  logicalHeight,
  regionStatuses,
}: SafetyOverlaySvgProps) {
  if (regionStatuses.length === 0) return null;

  return (
    <svg
      viewBox={`0 0 ${logicalWidth} ${logicalHeight}`}
      aria-hidden="true"
      data-testid="safety-overlay-svg"
      className="pointer-events-none absolute inset-0 z-10 h-full w-full"
    >
      {regionStatuses.map(({ region, covered }) => {
        const strokeColor = covered ? '#10b981' : '#f59e0b';
        const fillColor = covered ? 'rgba(16, 185, 129, 0.12)' : 'rgba(245, 158, 11, 0.16)';
        const badgeW = Math.min(logicalWidth - region.rect.left, Math.max(92, region.label.length * 7 + 44));
        const badgeY = region.rect.top >= 24 ? region.rect.top - 22 : region.rect.top + 4;

        return (
          <g key={region.id}>
            <rect
              x={region.rect.left}
              y={region.rect.top}
              width={region.rect.width}
              height={region.rect.height}
              fill={fillColor}
              stroke={strokeColor}
              strokeWidth={3}
              strokeDasharray="8 5"
              rx={4}
            />
            <rect
              x={region.rect.left}
              y={badgeY}
              width={badgeW}
              height={20}
              rx={4}
              fill={covered ? '#059669' : '#d97706'}
            />
            <text
              x={region.rect.left + 8}
              y={badgeY + 14}
              fill="#ffffff"
              fontSize={11}
              fontWeight="700"
              fontFamily="DM Sans, sans-serif"
            >
              {covered ? `OK · ${region.label}` : `! ${region.label}`}
            </text>
          </g>
        );
      })}
    </svg>
  );
}

interface BeforeAfterOverlayProps {
  originalDataUrl: string;
  comparisonView: SafetyComparisonView;
  splitPercent: number;
  canvasWidth: number;
  canvasHeight: number;
}

export function BeforeAfterOverlay({
  originalDataUrl,
  comparisonView,
  splitPercent,
  canvasWidth,
  canvasHeight,
}: BeforeAfterOverlayProps) {
  const splitCanvasRef = useRef<HTMLCanvasElement | null>(null);

  useEffect(() => {
    if (comparisonView !== 'split') return;
    const el = splitCanvasRef.current;
    if (!el) return;
    let cancelled = false;

    const img = new Image();
    img.onload = () => {
      if (cancelled) return;
      el.width = Math.max(1, canvasWidth);
      el.height = Math.max(1, canvasHeight);
      const ctx = el.getContext('2d');
      if (!ctx) return;
      ctx.clearRect(0, 0, el.width, el.height);

      const splitX = Math.round((el.width * splitPercent) / 100);
      ctx.save();
      ctx.beginPath();
      ctx.rect(0, 0, splitX, el.height);
      ctx.clip();
      ctx.drawImage(img, 0, 0, el.width, el.height);
      ctx.restore();

      // Draw crisp divider line & label
      ctx.strokeStyle = '#2563eb';
      ctx.lineWidth = 3;
      ctx.beginPath();
      ctx.moveTo(splitX, 0);
      ctx.lineTo(splitX, el.height);
      ctx.stroke();

      ctx.fillStyle = '#0f172a';
      ctx.fillRect(10, 10, 68, 22);
      ctx.fillStyle = '#ffffff';
      ctx.font = 'bold 11px sans-serif';
      ctx.fillText('ORIGINAL', 17, 25);
    };
    img.src = originalDataUrl;

    return () => {
      cancelled = true;
    };
  }, [canvasHeight, canvasWidth, comparisonView, originalDataUrl, splitPercent]);

  if (comparisonView === 'edited') return null;

  if (comparisonView === 'original') {
    return (
      <div
        data-testid="before-after-original-overlay"
        className="pointer-events-none absolute inset-0 z-20 overflow-hidden rounded-sm bg-white"
      >
        <img
          src={originalDataUrl}
          alt="Original unedited screenshot"
          className="h-full w-full object-fill"
        />
        <span className="absolute left-3 top-3 rounded bg-slate-900/90 px-2.5 py-1 text-[11px] font-bold text-white uppercase">
          Original Screenshot
        </span>
      </div>
    );
  }

  return (
    <canvas
      ref={splitCanvasRef}
      data-testid="before-after-split-overlay"
      className="pointer-events-none absolute inset-0 z-20 h-full w-full"
    />
  );
}
