import {
  AlertCircle,
  AlertTriangle,
  CheckCircle2,
  Download,
  ExternalLink,
  Loader2,
  Share2,
  ShieldAlert,
  ShieldCheck,
  X,
} from 'lucide-react';
import { useEffect, useState } from 'react';
import type { ExportFormat, ExportOptions, ImageMetadata } from '../../types/editor';
import { formatBytes, getExportFileName } from '../../utils/imageValidation';

export interface ExportResultInfo {
  fileName: string;
  dataUrl: string;
  blobUrl: string;
  mimeType: string;
  width: number;
  height: number;
  sizeBytes: number;
  isRestrictedMobileDownload: boolean;
}

interface ExportModalProps {
  isOpen: boolean;
  imageMeta: ImageMetadata | null;
  isExporting: boolean;
  errorMessage: string | null;
  exportResult: ExportResultInfo | null;
  uncoveredSensitiveCount: number;
  onReviewSafetyMode: () => void;
  onClose: () => void;
  onExport: (options: ExportOptions) => void;
  onClearResult: () => void;
}

export function ExportModal({
  isOpen,
  imageMeta,
  isExporting,
  errorMessage,
  exportResult,
  uncoveredSensitiveCount,
  onReviewSafetyMode,
  onClose,
  onExport,
  onClearResult,
}: ExportModalProps) {
  const [format, setFormat] = useState<ExportFormat>('png');
  const [quality, setQuality] = useState<number>(92);
  const [shareFeedback, setShareFeedback] = useState<string | null>(null);

  useEffect(() => {
    if (!isOpen) {
      setShareFeedback(null);
    }
  }, [isOpen]);

  if (!isOpen) return null;

  const fileName = getExportFileName(imageMeta?.fileName || 'screenshot', format);

  const canUseWebShare =
    typeof navigator !== 'undefined' &&
    typeof navigator.share === 'function' &&
    typeof navigator.canShare === 'function';

  const handleShareSave = async () => {
    if (!exportResult) return;
    setShareFeedback(null);
    try {
      const response = await fetch(exportResult.blobUrl);
      const blob = await response.blob();
      const file = new File([blob], exportResult.fileName, { type: exportResult.mimeType });
      if (navigator.canShare && navigator.canShare({ files: [file] })) {
        await navigator.share({
          files: [file],
          title: exportResult.fileName,
        });
        setShareFeedback('Share sheet opened. Choose Save Image or Files to keep a copy.');
      } else {
        setShareFeedback('Share sheet is unavailable for image files on this browser.');
      }
    } catch (err) {
      if (err instanceof Error && err.name === 'AbortError') return;
      setShareFeedback('Could not open share dialog. Use Open Image to save manually.');
    }
  };

  const handleOpenImagePreview = () => {
    if (!exportResult) return;
    // Open Blob URL in a new tab/window as a reliable mobile Safari fallback
    const win = window.open(exportResult.blobUrl, '_blank', 'noopener,noreferrer');
    if (!win) {
      setShareFeedback('Pop-up blocked. Long-press or right-click the preview image above to save.');
    }
  };

  const handleDirectDownloadAgain = () => {
    if (!exportResult) return;
    const link = document.createElement('a');
    link.download = exportResult.fileName;
    link.href = exportResult.blobUrl;
    link.rel = 'noopener';
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
  };

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-labelledby="export-modal-title"
      data-testid="export-modal"
      className="fixed inset-0 z-50 flex items-end sm:items-center justify-center bg-slate-950/55 p-2 pb-[max(0.5rem,env(safe-area-inset-bottom))] sm:p-4 backdrop-blur-xs"
    >
      <div className="w-full max-w-lg max-h-[92vh] max-h-[92dvh] overflow-y-auto overscroll-contain touch-pan-y sd-scroll-area rounded-2xl sm:rounded-xl border border-slate-200 bg-white p-4 pb-[max(1rem,env(safe-area-inset-bottom))] sm:p-6 shadow-xl dark:border-slate-800 dark:bg-slate-900">
        <div className="flex items-center justify-between gap-3">
          <h2
            id="export-modal-title"
            className="font-display text-base sm:text-lg font-bold text-slate-900 dark:text-white"
          >
            Download Edited Screenshot
          </h2>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close download modal"
            className="inline-flex h-8 w-8 items-center justify-center rounded-lg text-slate-500 hover:bg-slate-100 cursor-pointer dark:text-slate-400 dark:hover:bg-slate-800"
          >
            <X className="h-4 w-4" />
          </button>
        </div>

        {!imageMeta ? (
          <div className="mt-4 space-y-4">
            <div className="rounded-lg border border-amber-200 bg-amber-50 p-4 text-sm text-amber-800 dark:border-amber-900/60 dark:bg-amber-950/40 dark:text-amber-200">
              Please upload a screenshot or load the sample image before downloading.
            </div>
            <div className="flex justify-end">
              <button
                type="button"
                onClick={onClose}
                className="w-full sm:w-auto rounded-lg border border-slate-300 px-4 py-2.5 text-sm font-medium text-slate-700 hover:bg-slate-50 cursor-pointer dark:border-slate-700 dark:text-slate-300 dark:hover:bg-slate-800"
              >
                Close
              </button>
            </div>
          </div>
        ) : (
          <div className="mt-4 space-y-4">
            {/* Uncovered Sensitive Region Warning */}
            {uncoveredSensitiveCount > 0 && (
              <div
                role="alert"
                data-testid="safety-export-warning"
                className="rounded-xl border border-amber-300 bg-amber-50 p-3.5 text-xs text-amber-900 dark:border-amber-800 dark:bg-amber-950/50 dark:text-amber-200"
              >
                <div className="flex items-start gap-2.5">
                  <AlertTriangle className="mt-0.5 h-4 w-4 shrink-0 text-amber-600 dark:text-amber-400" />
                  <div className="min-w-0 flex-1 space-y-2">
                    <p className="font-semibold">
                      {uncoveredSensitiveCount} marked sensitive{' '}
                      {uncoveredSensitiveCount === 1 ? 'region is' : 'regions are'} not covered yet
                    </p>
                    <p className="leading-relaxed opacity-90">
                      Review your manually marked regions in Redaction Safety Mode before sharing,
                      or proceed if you intentionally want to export now.
                    </p>
                    <button
                      type="button"
                      onClick={() => {
                        onClose();
                        onReviewSafetyMode();
                      }}
                      className="inline-flex items-center gap-1.5 rounded-lg border border-amber-400 bg-white px-3 py-1.5 text-xs font-semibold text-amber-900 hover:bg-amber-100 cursor-pointer dark:border-amber-700 dark:bg-slate-900 dark:text-amber-200 dark:hover:bg-amber-900/40"
                    >
                      <ShieldAlert className="h-3.5 w-3.5" />
                      <span>Review in Safety Mode</span>
                    </button>
                  </div>
                </div>
              </div>
            )}

            {/* Format Picker */}
            <div>
              <span className="block text-xs font-semibold text-slate-700 dark:text-slate-300">
                File Format
              </span>
              <div className="mt-2 grid grid-cols-1 xs:grid-cols-2 sm:grid-cols-2 gap-2.5">
                <button
                  type="button"
                  onClick={() => {
                    setFormat('png');
                    onClearResult();
                  }}
                  className={`rounded-lg border px-3 py-2.5 text-left transition-colors cursor-pointer ${
                    format === 'png'
                      ? 'border-blue-600 bg-blue-50 text-blue-700 dark:border-blue-500 dark:bg-blue-950/50 dark:text-blue-300'
                      : 'border-slate-200 text-slate-700 hover:bg-slate-50 dark:border-slate-700 dark:text-slate-300 dark:hover:bg-slate-800'
                  }`}
                >
                  <div className="text-sm font-semibold">PNG</div>
                  <div className="text-[11px] opacity-80">Lossless crisp text</div>
                </button>
                <button
                  type="button"
                  onClick={() => {
                    setFormat('jpeg');
                    onClearResult();
                  }}
                  className={`rounded-lg border px-3 py-2.5 text-left transition-colors cursor-pointer ${
                    format === 'jpeg'
                      ? 'border-blue-600 bg-blue-50 text-blue-700 dark:border-blue-500 dark:bg-blue-950/50 dark:text-blue-300'
                      : 'border-slate-200 text-slate-700 hover:bg-slate-50 dark:border-slate-700 dark:text-slate-300 dark:hover:bg-slate-800'
                  }`}
                >
                  <div className="text-sm font-semibold">JPG</div>
                  <div className="text-[11px] opacity-80">Smaller file size</div>
                </button>
              </div>
            </div>

            {format === 'jpeg' && (
              <div>
                <div className="flex items-center justify-between text-xs">
                  <label
                    htmlFor="jpg-quality-range"
                    className="font-semibold text-slate-700 dark:text-slate-300"
                  >
                    JPG Quality
                  </label>
                  <span className="font-mono font-semibold text-slate-900 tabular-nums dark:text-white">
                    {quality}%
                  </span>
                </div>
                <input
                  id="jpg-quality-range"
                  type="range"
                  min={20}
                  max={100}
                  value={quality}
                  onChange={(e) => {
                    setQuality(Number(e.target.value));
                    onClearResult();
                  }}
                  className="mt-2 w-full accent-blue-600"
                />
              </div>
            )}

            {/* Stacked-friendly Metadata Summary */}
            <div className="rounded-lg border border-slate-200 bg-slate-50 p-3 text-xs text-slate-600 space-y-2 dark:border-slate-800 dark:bg-slate-950 dark:text-slate-400">
              <div className="flex flex-col gap-0.5 sm:flex-row sm:items-center sm:justify-between sm:gap-3">
                <span className="shrink-0">Output file</span>
                <span className="font-mono font-medium text-slate-900 break-all sm:truncate sm:max-w-[260px] dark:text-white">
                  {fileName}
                </span>
              </div>
              <div className="flex flex-col gap-0.5 sm:flex-row sm:items-center sm:justify-between sm:gap-3">
                <span className="shrink-0">Dimensions</span>
                <span className="font-mono font-medium text-slate-900 tabular-nums dark:text-white">
                  {imageMeta.currentWidth} × {imageMeta.currentHeight} px
                </span>
              </div>
            </div>

            {/* Error State */}
            {errorMessage && (
              <div
                role="alert"
                data-testid="export-error-message"
                className="flex items-start gap-2 rounded-lg border border-red-200 bg-red-50 p-3 text-xs text-red-700 dark:border-red-900/60 dark:bg-red-950/40 dark:text-red-300"
              >
                <AlertCircle className="mt-0.5 h-4 w-4 shrink-0" />
                <span>{errorMessage}</span>
              </div>
            )}

            {/* Real Export Success & Mobile Fallback Section */}
            {exportResult && !errorMessage && (
              <div
                data-testid="export-success-panel"
                className="space-y-3 rounded-xl border border-emerald-200 bg-emerald-50/80 p-3.5 text-xs text-emerald-900 dark:border-emerald-900/60 dark:bg-emerald-950/30 dark:text-emerald-200"
              >
                <div className="flex items-start gap-2">
                  <CheckCircle2 className="mt-0.5 h-4 w-4 shrink-0 text-emerald-600 dark:text-emerald-400" />
                  <div className="min-w-0 flex-1">
                    <p className="font-semibold">
                      {exportResult.isRestrictedMobileDownload
                        ? `Edited image ready (${formatBytes(exportResult.sizeBytes)})`
                        : `Downloaded ${exportResult.fileName} (${formatBytes(exportResult.sizeBytes)})`}
                    </p>
                    <p className="mt-0.5 text-[11px] opacity-90">
                      {exportResult.isRestrictedMobileDownload
                        ? 'Your browser may restrict direct file downloads. Tap Share / Save or Open Image below, or long-press the preview.'
                        : 'If your browser blocked automatic download, use the fallback options below.'}
                    </p>
                  </div>
                </div>

                {/* Exported Image Preview (confirms edited canvas) */}
                <div className="overflow-hidden rounded-lg border border-emerald-200 bg-white p-1.5 dark:border-emerald-900/50 dark:bg-slate-950">
                  <img
                    src={exportResult.dataUrl}
                    alt={`Exported preview of ${exportResult.fileName}`}
                    className="mx-auto max-h-40 w-auto rounded object-contain"
                  />
                </div>

                <div className="grid grid-cols-1 gap-2 sm:grid-cols-2">
                  <button
                    type="button"
                    onClick={handleDirectDownloadAgain}
                    className="inline-flex h-9 items-center justify-center gap-1.5 rounded-lg border border-emerald-300 bg-white px-3 font-semibold text-emerald-900 hover:bg-emerald-100 cursor-pointer dark:border-emerald-800 dark:bg-slate-900 dark:text-emerald-200"
                  >
                    <Download className="h-3.5 w-3.5" />
                    <span>Save File</span>
                  </button>

                  {canUseWebShare ? (
                    <button
                      type="button"
                      onClick={() => void handleShareSave()}
                      className="inline-flex h-9 items-center justify-center gap-1.5 rounded-lg border border-emerald-300 bg-white px-3 font-semibold text-emerald-900 hover:bg-emerald-100 cursor-pointer dark:border-emerald-800 dark:bg-slate-900 dark:text-emerald-200"
                    >
                      <Share2 className="h-3.5 w-3.5" />
                      <span>Share / Save Photo</span>
                    </button>
                  ) : (
                    <button
                      type="button"
                      onClick={handleOpenImagePreview}
                      className="inline-flex h-9 items-center justify-center gap-1.5 rounded-lg border border-emerald-300 bg-white px-3 font-semibold text-emerald-900 hover:bg-emerald-100 cursor-pointer dark:border-emerald-800 dark:bg-slate-900 dark:text-emerald-200"
                    >
                      <ExternalLink className="h-3.5 w-3.5" />
                      <span>Open Image</span>
                    </button>
                  )}
                </div>

                {canUseWebShare && (
                  <button
                    type="button"
                    onClick={handleOpenImagePreview}
                    className="inline-flex w-full h-9 items-center justify-center gap-1.5 rounded-lg border border-emerald-200 bg-white/80 px-3 font-medium text-emerald-800 hover:bg-white cursor-pointer dark:border-emerald-900 dark:bg-slate-900/60 dark:text-emerald-300"
                  >
                    <ExternalLink className="h-3.5 w-3.5" />
                    <span>Open Image in New Tab</span>
                  </button>
                )}

                {shareFeedback && (
                  <p className="text-[11px] font-medium text-emerald-800 dark:text-emerald-300">
                    {shareFeedback}
                  </p>
                )}
              </div>
            )}

            <div className="flex items-center gap-2 text-[11px] text-slate-500 dark:text-slate-400">
              <ShieldCheck className="h-4 w-4 shrink-0 text-emerald-600 dark:text-emerald-400" />
              <span>Exported locally via Canvas API · Editor controls &amp; safety outlines excluded</span>
            </div>

            <div className="flex flex-col-reverse sm:flex-row sm:justify-end gap-2.5 pt-1">
              <button
                type="button"
                onClick={onClose}
                className="w-full sm:w-auto rounded-lg border border-slate-300 px-4 py-2.5 text-sm font-medium text-slate-700 hover:bg-slate-50 cursor-pointer dark:border-slate-700 dark:text-slate-300 dark:hover:bg-slate-800"
              >
                Close
              </button>
              <button
                type="button"
                disabled={isExporting}
                data-testid="confirm-download-btn"
                onClick={() =>
                  onExport({
                    format,
                    quality: quality / 100,
                    scale: 1,
                  })
                }
                className="inline-flex w-full sm:w-auto items-center justify-center gap-2 rounded-lg bg-blue-600 px-5 py-2.5 text-sm font-semibold text-white hover:bg-blue-700 disabled:opacity-60 cursor-pointer"
              >
                {isExporting ? (
                  <>
                    <Loader2 className="h-4 w-4 animate-spin" />
                    <span>Exporting {format.toUpperCase()}...</span>
                  </>
                ) : (
                  <>
                    <Download className="h-4 w-4" />
                    <span>
                      {uncoveredSensitiveCount > 0
                        ? `Export ${format.toUpperCase()} Anyway`
                        : `Download ${format.toUpperCase()}`}
                    </span>
                  </>
                )}
              </button>
            </div>
          </div>
        )}
      </div>
    </div>
  );
}
