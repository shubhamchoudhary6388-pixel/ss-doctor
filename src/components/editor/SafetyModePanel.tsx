import {
  AlertTriangle,
  CheckCircle2,
  Columns2,
  Droplets,
  Eye,
  Grid2x2,
  Plus,
  ShieldCheck,
  Square,
  SquareDashedMousePointer,
  Trash2,
  X,
} from 'lucide-react';
import { useState } from 'react';
import type {
  EditorToolId,
  RedactionCoverMethod,
  SafetyComparisonView,
  SensitiveRegionStatus,
} from '../../types/editor';

interface SafetyModePanelProps {
  activeTool: EditorToolId;
  regionStatuses: SensitiveRegionStatus[];
  comparisonView: SafetyComparisonView;
  splitPercent: number;
  onChangeComparisonView: (view: SafetyComparisonView) => void;
  onChangeSplitPercent: (pct: number) => void;
  onStartMarkTool: (label: string) => void;
  onAddCenteredSensitiveRegion: (label: string) => void;
  onCoverRegion: (regionId: string, method: RedactionCoverMethod) => void;
  onRemoveRegion: (regionId: string) => void;
  onExitSafetyMode: () => void;
}

const QUICK_LABELS = ['Email', 'Phone', 'API Key', 'Name', 'Address'];

export function SafetyModePanel({
  activeTool,
  regionStatuses,
  comparisonView,
  splitPercent,
  onChangeComparisonView,
  onChangeSplitPercent,
  onStartMarkTool,
  onAddCenteredSensitiveRegion,
  onCoverRegion,
  onRemoveRegion,
  onExitSafetyMode,
}: SafetyModePanelProps) {
  const [labelInput, setLabelInput] = useState('Sensitive Info');

  const totalCount = regionStatuses.length;
  const coveredCount = regionStatuses.filter((s) => s.covered).length;
  const uncoveredCount = totalCount - coveredCount;

  const resolvedLabel =
    labelInput.trim() || `Sensitive Area #${totalCount + 1}`;

  return (
    <div data-testid="safety-mode-panel" className="space-y-4">
      <div className="rounded-xl border border-amber-200 bg-amber-50/80 p-3 dark:border-amber-900/60 dark:bg-amber-950/30">
        <div className="flex items-start justify-between gap-2">
          <div className="flex items-center gap-1.5 font-semibold text-amber-900 dark:text-amber-200">
            <ShieldCheck className="h-4 w-4 shrink-0 text-amber-600 dark:text-amber-400" />
            <span>Redaction Safety Mode</span>
          </div>
          <button
            type="button"
            onClick={onExitSafetyMode}
            data-testid="exit-safety-mode-btn"
            className="inline-flex items-center gap-1 rounded-md border border-amber-300 bg-white px-2 py-1 text-[11px] font-semibold text-amber-900 hover:bg-amber-100 cursor-pointer dark:border-amber-800 dark:bg-slate-900 dark:text-amber-200"
          >
            <X className="h-3 w-3" />
            <span>Exit</span>
          </button>
        </div>
        <p className="mt-1.5 text-[11px] leading-relaxed text-amber-800 dark:text-amber-300">
          Manually mark areas containing private details, then cover them with blur, pixelation, or
          solid color. Outlines never appear in your downloaded image.
        </p>
      </div>

      {/* Mark Sensitive Region Controls */}
      <div className="space-y-2.5 border-b border-slate-200 pb-4 dark:border-slate-800">
        <label
          htmlFor="sensitive-label-input"
          className="block font-semibold text-slate-700 dark:text-slate-300"
        >
          Region Label
        </label>
        <input
          id="sensitive-label-input"
          type="text"
          maxLength={32}
          value={labelInput}
          onChange={(e) => setLabelInput(e.target.value)}
          placeholder="e.g. Billing Email"
          className="w-full rounded-lg border border-slate-200 bg-white px-2.5 py-1.5 text-xs text-slate-900 focus:border-blue-600 focus:outline-none dark:border-slate-700 dark:bg-slate-900 dark:text-white"
        />

        <div className="flex flex-wrap gap-1">
          {QUICK_LABELS.map((preset) => (
            <button
              key={preset}
              type="button"
              onClick={() => setLabelInput(preset)}
              className="rounded border border-slate-200 bg-slate-50 px-2 py-0.5 text-[10px] font-medium text-slate-700 hover:bg-slate-100 cursor-pointer dark:border-slate-700 dark:bg-slate-900 dark:text-slate-300"
            >
              {preset}
            </button>
          ))}
        </div>

        <div className="grid grid-cols-1 gap-2 pt-1">
          <button
            type="button"
            onClick={() => onStartMarkTool(resolvedLabel)}
            data-testid="mark-sensitive-draw-btn"
            className={`flex w-full items-center justify-center gap-1.5 rounded-lg px-3 py-2 text-xs font-semibold transition-colors cursor-pointer ${
              activeTool === 'mark-sensitive'
                ? 'bg-amber-600 text-white'
                : 'bg-blue-600 text-white hover:bg-blue-700'
            }`}
          >
            <SquareDashedMousePointer className="h-3.5 w-3.5" />
            <span>
              {activeTool === 'mark-sensitive'
                ? 'Drag on Canvas to Mark Area...'
                : 'Mark Sensitive Area (Drag)'}
            </span>
          </button>

          <button
            type="button"
            onClick={() => onAddCenteredSensitiveRegion(resolvedLabel)}
            data-testid="mark-sensitive-center-btn"
            className="flex w-full items-center justify-center gap-1.5 rounded-lg border border-slate-200 bg-white px-3 py-2 text-xs font-semibold text-slate-700 hover:bg-slate-50 cursor-pointer dark:border-slate-700 dark:bg-slate-900 dark:text-slate-200 dark:hover:bg-slate-800"
          >
            <Plus className="h-3.5 w-3.5" />
            <span>Mark Box at Center</span>
          </button>
        </div>
      </div>

      {/* Before / After Comparison Controls */}
      <div className="space-y-2.5 border-b border-slate-200 pb-4 dark:border-slate-800">
        <span className="block font-semibold text-slate-700 dark:text-slate-300">
          Before / After Comparison
        </span>
        <div className="grid grid-cols-3 gap-1.5">
          <button
            type="button"
            onClick={() => onChangeComparisonView('edited')}
            aria-pressed={comparisonView === 'edited'}
            className={`inline-flex items-center justify-center gap-1 rounded-lg border px-2 py-1.5 text-[11px] font-medium cursor-pointer ${
              comparisonView === 'edited'
                ? 'border-blue-600 bg-blue-50 text-blue-700 dark:bg-blue-950 dark:text-blue-300'
                : 'border-slate-200 text-slate-700 hover:bg-slate-50 dark:border-slate-700 dark:text-slate-300'
            }`}
          >
            <span>Edited</span>
          </button>
          <button
            type="button"
            onClick={() => onChangeComparisonView('original')}
            aria-pressed={comparisonView === 'original'}
            className={`inline-flex items-center justify-center gap-1 rounded-lg border px-2 py-1.5 text-[11px] font-medium cursor-pointer ${
              comparisonView === 'original'
                ? 'border-blue-600 bg-blue-50 text-blue-700 dark:bg-blue-950 dark:text-blue-300'
                : 'border-slate-200 text-slate-700 hover:bg-slate-50 dark:border-slate-700 dark:text-slate-300'
            }`}
          >
            <Eye className="h-3 w-3" />
            <span>Original</span>
          </button>
          <button
            type="button"
            onClick={() => onChangeComparisonView('split')}
            aria-pressed={comparisonView === 'split'}
            className={`inline-flex items-center justify-center gap-1 rounded-lg border px-2 py-1.5 text-[11px] font-medium cursor-pointer ${
              comparisonView === 'split'
                ? 'border-blue-600 bg-blue-50 text-blue-700 dark:bg-blue-950 dark:text-blue-300'
                : 'border-slate-200 text-slate-700 hover:bg-slate-50 dark:border-slate-700 dark:text-slate-300'
            }`}
          >
            <Columns2 className="h-3 w-3" />
            <span>Split</span>
          </button>
        </div>

        {comparisonView === 'split' && (
          <div className="pt-1">
            <div className="flex justify-between text-[11px] text-slate-600 dark:text-slate-400">
              <span>Original vs. Edited Split</span>
              <span className="font-mono tabular-nums">{splitPercent}%</span>
            </div>
            <input
              type="range"
              aria-label="Original versus edited split position"
              min={5}
              max={95}
              value={splitPercent}
              onChange={(e) => onChangeSplitPercent(Number(e.target.value))}
              className="sd-slider mt-1 h-8 sm:h-7 w-full cursor-pointer accent-blue-600"
            />
          </div>
        )}
      </div>

      {/* Checklist of Marked Regions */}
      <div className="space-y-2.5">
        <div className="flex items-center justify-between">
          <span className="font-semibold text-slate-700 dark:text-slate-300">
            Privacy Checklist
          </span>
          {totalCount > 0 && (
            <span
              data-testid="safety-checklist-summary"
              className={`rounded px-2 py-0.5 font-mono text-[10px] font-semibold ${
                uncoveredCount === 0
                  ? 'bg-emerald-100 text-emerald-800 dark:bg-emerald-950 dark:text-emerald-300'
                  : 'bg-amber-100 text-amber-800 dark:bg-amber-950 dark:text-amber-300'
              }`}
            >
              {coveredCount}/{totalCount} Covered
            </span>
          )}
        </div>

        {totalCount === 0 ? (
          <p className="rounded-lg border border-dashed border-slate-200 p-3 text-[11px] leading-relaxed text-slate-500 dark:border-slate-800 dark:text-slate-400">
            No sensitive regions marked yet. Use <strong>Mark Sensitive Area</strong> above to flag
            regions you want to verify before exporting.
          </p>
        ) : (
          <ul className="space-y-2" data-testid="safety-checklist-list">
            {regionStatuses.map(({ region, covered, coverageRatio }) => (
              <li
                key={region.id}
                className={`rounded-lg border p-2.5 ${
                  covered
                    ? 'border-emerald-200 bg-emerald-50/50 dark:border-emerald-900/50 dark:bg-emerald-950/20'
                    : 'border-amber-200 bg-amber-50/60 dark:border-amber-900/60 dark:bg-amber-950/20'
                }`}
              >
                <div className="flex items-start justify-between gap-2">
                  <div className="min-w-0 flex-1">
                    <div className="flex items-center gap-1.5">
                      {covered ? (
                        <CheckCircle2 className="h-3.5 w-3.5 shrink-0 text-emerald-600 dark:text-emerald-400" />
                      ) : (
                        <AlertTriangle className="h-3.5 w-3.5 shrink-0 text-amber-600 dark:text-amber-400" />
                      )}
                      <span className="truncate font-semibold text-slate-900 dark:text-white">
                        {region.label}
                      </span>
                    </div>
                    <p className="mt-0.5 font-mono text-[10px] text-slate-500 tabular-nums dark:text-slate-400">
                      {covered
                        ? `Covered (${Math.round(coverageRatio * 100)}%)`
                        : `Needs attention (${Math.round(coverageRatio * 100)}% covered)`}{' '}
                      · {region.rect.width}×{region.rect.height}
                    </p>
                  </div>

                  <button
                    type="button"
                    onClick={() => onRemoveRegion(region.id)}
                    aria-label={`Remove ${region.label} marker`}
                    className="rounded p-1 text-slate-400 hover:bg-white hover:text-red-600 cursor-pointer dark:hover:bg-slate-800"
                  >
                    <Trash2 className="h-3.5 w-3.5" />
                  </button>
                </div>

                {!covered && (
                  <div className="mt-2 grid grid-cols-3 gap-1.5">
                    <button
                      type="button"
                      onClick={() => onCoverRegion(region.id, 'blur')}
                      className="inline-flex items-center justify-center gap-1 rounded border border-slate-200 bg-white py-1.5 text-[11px] font-semibold text-slate-800 hover:bg-blue-50 hover:text-blue-700 cursor-pointer dark:border-slate-700 dark:bg-slate-900 dark:text-slate-200"
                    >
                      <Droplets className="h-3 w-3" />
                      <span>Blur</span>
                    </button>
                    <button
                      type="button"
                      onClick={() => onCoverRegion(region.id, 'pixelate')}
                      className="inline-flex items-center justify-center gap-1 rounded border border-slate-200 bg-white py-1.5 text-[11px] font-semibold text-slate-800 hover:bg-blue-50 hover:text-blue-700 cursor-pointer dark:border-slate-700 dark:bg-slate-900 dark:text-slate-200"
                    >
                      <Grid2x2 className="h-3 w-3" />
                      <span>Pixelate</span>
                    </button>
                    <button
                      type="button"
                      onClick={() => onCoverRegion(region.id, 'solid')}
                      className="inline-flex items-center justify-center gap-1 rounded border border-slate-200 bg-white py-1.5 text-[11px] font-semibold text-slate-800 hover:bg-blue-50 hover:text-blue-700 cursor-pointer dark:border-slate-700 dark:bg-slate-900 dark:text-slate-200"
                    >
                      <Square className="h-3 w-3" />
                      <span>Solid</span>
                    </button>
                  </div>
                )}
              </li>
            ))}
          </ul>
        )}
      </div>
    </div>
  );
}
