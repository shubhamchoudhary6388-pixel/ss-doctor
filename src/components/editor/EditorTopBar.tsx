import {
  Download,
  Hand,
  HelpCircle,
  Maximize2,
  Moon,
  Redo2,
  RotateCcw,
  ShieldAlert,
  ShieldCheck,
  Sun,
  Trash2,
  Undo2,
  Upload,
  ZoomIn,
  ZoomOut,
} from 'lucide-react';
import { useTheme } from '../layout/ThemeContext';

interface EditorTopBarProps {
  hasImage: boolean;
  canUndo: boolean;
  canRedo: boolean;
  zoom: number;
  isPanMode: boolean;
  safetyModeActive: boolean;
  uncoveredSensitiveCount: number;
  markedSensitiveCount: number;
  onUploadClick: () => void;
  onClearImage: () => void;
  onUndo: () => void;
  onRedo: () => void;
  onZoomIn: () => void;
  onZoomOut: () => void;
  onZoomFit: () => void;
  onZoomActual: () => void;
  onTogglePanMode: () => void;
  onToggleSafetyMode: () => void;
  onResetCanvas: () => void;
  onOpenShortcuts: () => void;
  onOpenExport: () => void;
}

export function EditorTopBar({
  hasImage,
  canUndo,
  canRedo,
  zoom,
  isPanMode,
  safetyModeActive,
  uncoveredSensitiveCount,
  markedSensitiveCount,
  onUploadClick,
  onClearImage,
  onUndo,
  onRedo,
  onZoomIn,
  onZoomOut,
  onZoomFit,
  onZoomActual,
  onTogglePanMode,
  onToggleSafetyMode,
  onResetCanvas,
  onOpenShortcuts,
  onOpenExport,
}: EditorTopBarProps) {
  const { theme, toggleTheme } = useTheme();
  const zoomPercent = Math.round(zoom * 100);

  const zoomControlsCluster = (compact: boolean) => (
    <div
      role="group"
      aria-label="Zoom and pan controls"
      className={`flex items-center rounded-lg border border-slate-200 bg-slate-50 dark:border-slate-800 dark:bg-slate-900 ${
        compact ? 'gap-0.5 px-1 py-0.5 flex-nowrap' : 'gap-1 px-1.5 py-1 flex-wrap'
      }`}
    >
      <button
        type="button"
        onClick={onZoomOut}
        disabled={!hasImage}
        aria-label="Zoom out"
        title="Zoom out (-)"
        className={`inline-flex items-center justify-center rounded text-slate-700 hover:bg-white hover:text-slate-900 disabled:opacity-35 cursor-pointer dark:text-slate-200 dark:hover:bg-slate-800 ${
          compact ? 'h-7 w-7 min-w-[28px]' : 'h-7 w-7'
        }`}
      >
        <ZoomOut className="h-3.5 w-3.5" />
      </button>

      <span
        aria-label="Current zoom level"
        data-testid="zoom-percentage"
        className={`text-center font-mono font-semibold text-slate-800 tabular-nums dark:text-slate-100 ${
          compact ? 'min-w-[36px] text-[11px]' : 'min-w-[46px] text-xs'
        }`}
      >
        {zoomPercent}%
      </span>

      <button
        type="button"
        onClick={onZoomIn}
        disabled={!hasImage}
        aria-label="Zoom in"
        title="Zoom in (+)"
        className={`inline-flex items-center justify-center rounded text-slate-700 hover:bg-white hover:text-slate-900 disabled:opacity-35 cursor-pointer dark:text-slate-200 dark:hover:bg-slate-800 ${
          compact ? 'h-7 w-7 min-w-[28px]' : 'h-7 w-7'
        }`}
      >
        <ZoomIn className="h-3.5 w-3.5" />
      </button>

      <div className="mx-0.5 h-4 w-px bg-slate-200 dark:bg-slate-700" aria-hidden="true" />

      <button
        type="button"
        onClick={onZoomFit}
        disabled={!hasImage}
        aria-label="Fit to screen"
        title="Fit screenshot to screen (0)"
        className={`inline-flex items-center gap-1 rounded font-medium text-slate-700 hover:bg-white hover:text-slate-900 disabled:opacity-35 cursor-pointer whitespace-nowrap dark:text-slate-200 dark:hover:bg-slate-800 ${
          compact ? 'h-7 px-1.5 text-[11px]' : 'px-2 py-1 text-xs'
        }`}
      >
        <Maximize2 className="h-3 w-3" />
        <span>Fit</span>
      </button>

      <button
        type="button"
        onClick={onZoomActual}
        disabled={!hasImage}
        aria-label="100% actual size"
        title="Actual pixel size (100%)"
        className={`rounded font-mono font-medium text-slate-700 hover:bg-white hover:text-slate-900 disabled:opacity-35 cursor-pointer whitespace-nowrap dark:text-slate-200 dark:hover:bg-slate-800 ${
          compact ? 'h-7 px-1.5 text-[11px]' : 'px-2 py-1 text-xs'
        }`}
      >
        100%
      </button>

      <button
        type="button"
        onClick={onTogglePanMode}
        disabled={!hasImage}
        aria-label="Pan canvas"
        aria-pressed={isPanMode}
        title="Pan around zoomed canvas (or hold Space + drag)"
        className={`inline-flex items-center gap-1 rounded font-medium transition-colors disabled:opacity-35 cursor-pointer whitespace-nowrap ${
          compact ? 'h-7 px-1.5 text-[11px]' : 'px-2 py-1 text-xs'
        } ${
          isPanMode
            ? 'bg-blue-600 text-white'
            : 'text-slate-700 hover:bg-white hover:text-slate-900 dark:text-slate-200 dark:hover:bg-slate-800'
        }`}
      >
        <Hand className="h-3 w-3" />
        <span>Pan</span>
      </button>
    </div>
  );

  return (
    <div className="border-b border-slate-200 bg-white dark:border-slate-800 dark:bg-slate-950">
      {/* Primary Action Row */}
      <div
        role="toolbar"
        aria-label="Editor actions"
        className="flex flex-wrap items-center justify-between gap-1.5 sm:gap-2 px-2 py-1.5 sm:px-4 sm:py-2"
      >
        {/* Left group: Upload & Clear + Undo / Redo */}
        <div className="flex items-center gap-1 sm:gap-1.5 min-w-0">
          <button
            type="button"
            onClick={onUploadClick}
            className="inline-flex h-8 sm:h-9 items-center gap-1 sm:gap-1.5 rounded-lg border border-slate-200 bg-slate-50 px-2 sm:px-3 text-[11px] sm:text-xs font-semibold text-slate-800 transition-colors hover:bg-slate-100 cursor-pointer whitespace-nowrap shrink-0 dark:border-slate-700 dark:bg-slate-900 dark:text-slate-100 dark:hover:bg-slate-800"
          >
            <Upload className="h-3.5 w-3.5 text-blue-600 dark:text-blue-400" />
            <span className="hidden sm:inline">{hasImage ? 'Replace Image' : 'Upload Image'}</span>
            <span className="sm:hidden">{hasImage ? 'Replace' : 'Upload'}</span>
          </button>

          {hasImage && (
            <button
              type="button"
              onClick={onClearImage}
              aria-label="Remove uploaded image"
              title="Clear uploaded image"
              className="inline-flex h-8 sm:h-9 items-center gap-1 rounded-lg border border-slate-200 px-2 sm:px-2.5 text-xs font-medium text-slate-600 transition-colors hover:bg-red-50 hover:text-red-600 cursor-pointer whitespace-nowrap shrink-0 dark:border-slate-800 dark:text-slate-400 dark:hover:bg-red-950/40 dark:hover:text-red-400"
            >
              <Trash2 className="h-3.5 w-3.5" />
              <span className="hidden 2xl:inline">Clear</span>
            </button>
          )}

          <div className="mx-0.5 h-4 sm:h-5 w-px bg-slate-200 dark:bg-slate-800" aria-hidden="true" />

          <button
            type="button"
            onClick={onUndo}
            disabled={!canUndo}
            aria-label="Undo (Ctrl+Z)"
            title="Undo (Ctrl+Z)"
            className="inline-flex h-8 w-8 sm:h-9 sm:w-9 items-center justify-center rounded-lg border border-transparent text-slate-700 transition-colors hover:bg-slate-100 disabled:opacity-35 disabled:pointer-events-none cursor-pointer shrink-0 dark:text-slate-200 dark:hover:bg-slate-800"
          >
            <Undo2 className="h-4 w-4" />
          </button>

          <button
            type="button"
            onClick={onRedo}
            disabled={!canRedo}
            aria-label="Redo (Ctrl+Shift+Z)"
            title="Redo (Ctrl+Shift+Z)"
            className="inline-flex h-8 w-8 sm:h-9 sm:w-9 items-center justify-center rounded-lg border border-transparent text-slate-700 transition-colors hover:bg-slate-100 disabled:opacity-35 disabled:pointer-events-none cursor-pointer shrink-0 dark:text-slate-200 dark:hover:bg-slate-800"
          >
            <Redo2 className="h-4 w-4" />
          </button>
        </div>

        {/* Desktop inline Zoom & Pan bar (1280px+) */}
        <div className="hidden xl:flex items-center">{zoomControlsCluster(false)}</div>

        {/* Right group: Redaction Safety, Reset, Theme, Shortcuts, Download */}
        <div className="flex items-center gap-1 sm:gap-2 ml-auto shrink-0">
          {hasImage && (
            <button
              type="button"
              onClick={onToggleSafetyMode}
              aria-pressed={safetyModeActive}
              aria-label="Redaction Safety Mode"
              title="Check marked sensitive regions before downloading"
              className={`inline-flex h-8 sm:h-9 items-center gap-1 sm:gap-1.5 rounded-lg border px-2 sm:px-2.5 text-[11px] sm:text-xs font-semibold transition-colors cursor-pointer whitespace-nowrap shrink-0 ${
                safetyModeActive
                  ? 'border-amber-500 bg-amber-500 text-white hover:bg-amber-600'
                  : uncoveredSensitiveCount > 0
                    ? 'border-amber-300 bg-amber-50 text-amber-800 hover:bg-amber-100 dark:border-amber-800 dark:bg-amber-950/50 dark:text-amber-300'
                    : 'border-slate-200 bg-slate-50 text-slate-700 hover:bg-slate-100 dark:border-slate-700 dark:bg-slate-900 dark:text-slate-200 dark:hover:bg-slate-800'
              }`}
            >
              {uncoveredSensitiveCount > 0 && !safetyModeActive ? (
                <ShieldAlert className="h-3.5 w-3.5 text-amber-600 dark:text-amber-400" />
              ) : (
                <ShieldCheck className="h-3.5 w-3.5" />
              )}
              <span className="hidden sm:inline">Redaction Safety</span>
              <span className="sm:hidden">Safety</span>
              {markedSensitiveCount > 0 && (
                <span
                  className={`rounded px-1.5 py-0.5 font-mono text-[10px] leading-none font-bold ${
                    safetyModeActive
                      ? 'bg-white/20 text-white'
                      : uncoveredSensitiveCount > 0
                        ? 'bg-amber-600 text-white'
                        : 'bg-emerald-600 text-white'
                  }`}
                >
                  {uncoveredSensitiveCount > 0 ? uncoveredSensitiveCount : 'OK'}
                </span>
              )}
            </button>
          )}

          {hasImage && (
            <button
              type="button"
              onClick={onResetCanvas}
              aria-label="Reset edits"
              title="Reset all edits to original screenshot"
              className="hidden md:inline-flex h-9 items-center gap-1.5 rounded-lg border border-slate-200 px-2.5 text-xs font-medium text-slate-700 transition-colors hover:bg-slate-100 cursor-pointer whitespace-nowrap shrink-0 dark:border-slate-800 dark:text-slate-300 dark:hover:bg-slate-800"
            >
              <RotateCcw className="h-3.5 w-3.5" />
              <span className="hidden 2xl:inline">Reset</span>
            </button>
          )}

          <button
            type="button"
            onClick={toggleTheme}
            aria-label={`Switch to ${theme === 'light' ? 'dark' : 'light'} theme`}
            title={`Switch to ${theme === 'light' ? 'dark' : 'light'} theme`}
            className="inline-flex h-8 w-8 sm:h-9 sm:w-9 items-center justify-center rounded-lg border border-slate-200 text-slate-600 transition-colors hover:bg-slate-100 cursor-pointer shrink-0 dark:border-slate-800 dark:text-slate-300 dark:hover:bg-slate-800"
          >
            {theme === 'light' ? (
              <Moon className="h-4 w-4" />
            ) : (
              <Sun className="h-4 w-4" />
            )}
          </button>

          <button
            type="button"
            onClick={onOpenShortcuts}
            aria-label="Keyboard shortcuts"
            title="Keyboard shortcuts (?)"
            className="hidden sm:inline-flex h-9 w-9 items-center justify-center rounded-lg border border-slate-200 text-slate-600 transition-colors hover:bg-slate-100 cursor-pointer shrink-0 dark:border-slate-800 dark:text-slate-300 dark:hover:bg-slate-800"
          >
            <HelpCircle className="h-4 w-4" />
          </button>

          <button
            type="button"
            onClick={onOpenExport}
            data-testid="download-trigger-btn"
            className="inline-flex h-8 sm:h-9 items-center gap-1.5 rounded-lg bg-blue-600 px-2.5 sm:px-4 text-[11px] sm:text-xs font-semibold text-white shadow-xs transition-colors hover:bg-blue-700 cursor-pointer whitespace-nowrap shrink-0"
          >
            <Download className="h-3.5 w-3.5 shrink-0" />
            <span>Download</span>
          </button>
        </div>
      </div>

      {/* Responsive Tablet & Mobile Zoom/Pan Sub-Toolbar (< 1280px) */}
      <div className="flex xl:hidden items-center justify-between gap-1.5 border-t border-slate-100 bg-slate-50/70 px-2 py-1.5 sm:px-4 dark:border-slate-800/80 dark:bg-slate-900/50">
        <div className="overflow-x-auto max-w-full min-w-0">{zoomControlsCluster(true)}</div>

        {hasImage && (
          <button
            type="button"
            onClick={onResetCanvas}
            aria-label="Reset edits"
            title="Reset all edits to original screenshot"
            className="inline-flex md:hidden h-8 items-center gap-1 rounded-lg border border-slate-200 bg-white px-2 text-xs font-medium text-slate-700 hover:bg-slate-100 shrink-0 cursor-pointer dark:border-slate-700 dark:bg-slate-900 dark:text-slate-300"
          >
            <RotateCcw className="h-3.5 w-3.5" />
            <span className="hidden sm:inline">Reset</span>
          </button>
        )}
      </div>
    </div>
  );
}
