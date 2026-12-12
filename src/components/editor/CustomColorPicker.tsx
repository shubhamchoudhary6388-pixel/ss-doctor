import { Check, Palette, RotateCcw } from 'lucide-react';
import { useEffect, useState } from 'react';
import {
  clampByte,
  colorStringToHex,
  hexToRgb,
  normalizeHexColor,
  rgbToHex,
} from '../../utils/colorUtils';

interface CustomColorPickerProps {
  label: string;
  value: string;
  defaultColor: string;
  swatches: string[];
  onChange: (hex: string) => void;
  optionalNone?: {
    isNone: boolean;
    label: string;
    onSelectNone: () => void;
  };
  testIdPrefix?: string;
}

export function CustomColorPicker({
  label,
  value,
  defaultColor,
  swatches,
  onChange,
  optionalNone,
  testIdPrefix = 'color',
}: CustomColorPickerProps) {
  const isNone = Boolean(optionalNone?.isNone);
  const activeHex = colorStringToHex(value || defaultColor, defaultColor);

  const [isOpen, setIsOpen] = useState(false);
  const [draftHex, setDraftHex] = useState(activeHex);
  const [hexInput, setHexInput] = useState(activeHex);
  const [hexError, setHexError] = useState<string | null>(null);

  useEffect(() => {
    setDraftHex(activeHex);
    setHexInput(activeHex);
    setHexError(null);
  }, [activeHex]);

  const rgb = hexToRgb(draftHex) || { r: 15, g: 23, b: 42 };
  const activeRgb = hexToRgb(activeHex) || { r: 15, g: 23, b: 42 };

  const handleNativeColorChange = (nextRaw: string) => {
    const normalized = normalizeHexColor(nextRaw);
    if (!normalized) return;
    setDraftHex(normalized);
    setHexInput(normalized);
    setHexError(null);
    onChange(normalized);
  };

  const handleHexTextChange = (raw: string) => {
    setHexInput(raw);
    const normalized = normalizeHexColor(raw);
    if (normalized) {
      setDraftHex(normalized);
      setHexError(null);
    } else {
      setHexError('Enter a valid 3 or 6 digit HEX code (e.g. #2563EB)');
    }
  };

  const handleRgbChange = (channel: 'r' | 'g' | 'b', rawVal: string) => {
    const num = clampByte(Number(rawVal));
    const nextRgb = { ...rgb, [channel]: num };
    const nextHex = rgbToHex(nextRgb.r, nextRgb.g, nextRgb.b);
    setDraftHex(nextHex);
    setHexInput(nextHex);
    setHexError(null);
  };

  const handleApplyDraft = () => {
    const normalized = normalizeHexColor(hexInput);
    if (!normalized) {
      setHexError('Please enter a valid HEX colour like #2563EB before applying.');
      return;
    }
    setDraftHex(normalized);
    setHexInput(normalized);
    setHexError(null);
    onChange(normalized);
    setIsOpen(false);
  };

  const handleReset = () => {
    const resetHex = colorStringToHex(defaultColor, '#0F172A');
    setDraftHex(resetHex);
    setHexInput(resetHex);
    setHexError(null);
    onChange(resetHex);
  };

  const matchesPreset = !isNone && swatches.some((s) => s.toUpperCase() === activeHex);

  return (
    <div className="space-y-2.5" data-testid={`${testIdPrefix}-picker`}>
      {/* Header Row */}
      <div className="flex flex-wrap items-center justify-between gap-2">
        <span className="font-semibold text-slate-700 dark:text-slate-300">{label}</span>

        <div className="flex flex-wrap items-center gap-1.5">
          {optionalNone && (
            <button
              type="button"
              onClick={optionalNone.onSelectNone}
              className={`rounded-md border px-2.5 py-1.5 sm:py-1 text-[11px] font-medium cursor-pointer ${
                optionalNone.isNone
                  ? 'border-blue-600 bg-blue-50 text-blue-700 dark:bg-blue-950 dark:text-blue-300'
                  : 'border-slate-200 text-slate-600 hover:bg-slate-50 dark:border-slate-700 dark:text-slate-400 dark:hover:bg-slate-900'
              }`}
            >
              {optionalNone.label}
            </button>
          )}

          <button
            type="button"
            onClick={() => setIsOpen((prev) => !prev)}
            aria-expanded={isOpen}
            aria-label={`Open custom ${label.toLowerCase()} picker`}
            data-testid={`${testIdPrefix}-custom-toggle`}
            className={`inline-flex items-center gap-1.5 rounded-lg border px-2.5 py-1.5 sm:py-1 text-[11px] font-semibold transition-colors cursor-pointer ${
              isOpen || (!matchesPreset && !isNone)
                ? 'border-blue-600 bg-blue-50 text-blue-700 dark:border-blue-500 dark:bg-blue-950/60 dark:text-blue-300'
                : 'border-slate-200 bg-white text-slate-700 hover:bg-slate-50 dark:border-slate-700 dark:bg-slate-900 dark:text-slate-200 dark:hover:bg-slate-800'
            }`}
          >
            <span
              className="h-3.5 w-3.5 shrink-0 rounded-sm border border-slate-300 dark:border-slate-600"
              style={{
                backgroundColor: isNone ? 'transparent' : activeHex,
                backgroundImage: isNone
                  ? 'linear-gradient(45deg, #cbd5e1 25%, transparent 25%), linear-gradient(-45deg, #cbd5e1 25%, transparent 25%), linear-gradient(45deg, transparent 75%, #cbd5e1 75%), linear-gradient(-45deg, transparent 75%, #cbd5e1 75%)'
                  : undefined,
                backgroundSize: isNone ? '6px 6px' : undefined,
              }}
            />
            <Palette className="h-3 w-3" />
            <span>{isOpen ? 'Close' : 'Custom'}</span>
          </button>
        </div>
      </div>

      {/* Active Swatches */}
      <div className="flex flex-wrap gap-2 sm:gap-1.5">
        {swatches.map((swatch) => {
          const upper = swatch.toUpperCase();
          const isSelected = !isNone && activeHex === upper;
          return (
            <button
              key={swatch}
              type="button"
              aria-label={`Set ${label.toLowerCase()} ${upper}`}
              aria-pressed={isSelected}
              onClick={() => {
                setHexError(null);
                onChange(upper);
              }}
              className={`h-8 w-8 sm:h-7 sm:w-7 rounded-md border transition-transform cursor-pointer ${
                isSelected
                  ? 'ring-2 ring-blue-600 ring-offset-1 scale-105 dark:ring-offset-slate-950'
                  : 'border-slate-300 hover:scale-105 dark:border-slate-700'
              }`}
              style={{ backgroundColor: swatch }}
            />
          );
        })}
      </div>

      {/* Active HEX + RGB Readout */}
      <div className="flex flex-wrap items-center justify-between gap-x-2 gap-y-0.5 rounded-lg border border-slate-200 bg-slate-50 px-2.5 py-1.5 text-[11px] font-mono text-slate-700 dark:border-slate-800 dark:bg-slate-900 dark:text-slate-300">
        <span className="truncate font-semibold" data-testid={`${testIdPrefix}-active-hex`}>
          {isNone ? 'NONE' : `HEX: ${activeHex}`}
        </span>
        <span className="tabular-nums text-slate-500 dark:text-slate-400">
          {isNone ? 'Transparent' : `RGB: ${activeRgb.r}, ${activeRgb.g}, ${activeRgb.b}`}
        </span>
      </div>

      {/* Inline Collapsible Custom Colour Studio (never clipped by scroll container) */}
      {isOpen && (
        <div
          role="region"
          aria-label={`${label} custom picker`}
          data-testid={`${testIdPrefix}-custom-studio`}
          className="space-y-3 rounded-xl border border-blue-200 bg-blue-50/40 p-3 dark:border-blue-900/60 dark:bg-slate-900/90"
        >
          {/* Native Picker + Live Preview */}
          <div className="flex items-center gap-2.5">
            <label className="relative flex h-10 w-14 shrink-0 cursor-pointer overflow-hidden rounded-lg border border-slate-300 dark:border-slate-700">
              <input
                type="color"
                aria-label={`Native ${label.toLowerCase()} selector`}
                data-testid={`${testIdPrefix}-native-input`}
                value={draftHex}
                onChange={(e) => handleNativeColorChange(e.target.value)}
                className="absolute inset-0 h-full w-full cursor-pointer border-0 bg-transparent p-0"
              />
            </label>

            <div className="flex min-w-0 flex-1 items-center gap-2 rounded-lg border border-slate-200 bg-white px-2.5 py-1.5 dark:border-slate-700 dark:bg-slate-950">
              <span
                className="h-6 w-6 shrink-0 rounded border border-slate-300 dark:border-slate-700"
                data-testid={`${testIdPrefix}-preview-swatch`}
                style={{ backgroundColor: draftHex }}
              />
              <div className="min-w-0 text-[11px] leading-tight">
                <div className="font-mono font-bold text-slate-900 dark:text-white">{draftHex}</div>
                <div className="font-mono text-[10px] text-slate-500 dark:text-slate-400 tabular-nums">
                  {rgb.r}, {rgb.g}, {rgb.b}
                </div>
              </div>
            </div>
          </div>

          {/* Manual HEX Input */}
          <div>
            <label
              htmlFor={`${testIdPrefix}-hex-field`}
              className="block text-[11px] font-semibold text-slate-700 dark:text-slate-300"
            >
              HEX Colour
            </label>
            <input
              id={`${testIdPrefix}-hex-field`}
              type="text"
              value={hexInput}
              onChange={(e) => handleHexTextChange(e.target.value)}
              onKeyDown={(e) => {
                if (e.key === 'Enter') {
                  e.preventDefault();
                  handleApplyDraft();
                }
              }}
              placeholder="#2563EB"
              spellCheck={false}
              data-testid={`${testIdPrefix}-hex-input`}
              className={`mt-1 w-full rounded-lg border bg-white px-2.5 py-2 sm:py-1.5 font-mono text-xs uppercase text-slate-900 focus:outline-none dark:bg-slate-950 dark:text-white ${
                hexError
                  ? 'border-red-400 focus:border-red-500'
                  : 'border-slate-200 focus:border-blue-600 dark:border-slate-700'
              }`}
            />
            {hexError && (
              <p
                role="alert"
                data-testid={`${testIdPrefix}-hex-error`}
                className="mt-1 text-[11px] font-medium text-red-600 dark:text-red-400"
              >
                {hexError}
              </p>
            )}
          </div>

          {/* RGB Inputs */}
          <div className="grid grid-cols-3 gap-2">
            {(['r', 'g', 'b'] as const).map((channel) => (
              <div key={channel}>
                <label
                  htmlFor={`${testIdPrefix}-rgb-${channel}`}
                  className="block text-[10px] font-semibold uppercase text-slate-500 dark:text-slate-400"
                >
                  {channel}
                </label>
                <input
                  id={`${testIdPrefix}-rgb-${channel}`}
                  type="number"
                  min={0}
                  max={255}
                  value={rgb[channel]}
                  onChange={(e) => handleRgbChange(channel, e.target.value)}
                  data-testid={`${testIdPrefix}-rgb-${channel}`}
                  className="mt-0.5 w-full rounded-lg border border-slate-200 bg-white px-2 py-1.5 sm:py-1 font-mono text-xs tabular-nums text-slate-900 focus:border-blue-600 focus:outline-none dark:border-slate-700 dark:bg-slate-950 dark:text-white"
                />
              </div>
            ))}
          </div>

          {/* Reset & Apply Actions */}
          <div className="flex items-center gap-2 pt-0.5">
            <button
              type="button"
              onClick={handleReset}
              data-testid={`${testIdPrefix}-reset-btn`}
              className="inline-flex flex-1 items-center justify-center gap-1 rounded-lg border border-slate-300 bg-white px-2.5 py-1.5 text-[11px] font-semibold text-slate-700 hover:bg-slate-50 cursor-pointer dark:border-slate-700 dark:bg-slate-950 dark:text-slate-200 dark:hover:bg-slate-800"
            >
              <RotateCcw className="h-3 w-3" />
              <span>Reset</span>
            </button>
            <button
              type="button"
              onClick={handleApplyDraft}
              data-testid={`${testIdPrefix}-apply-btn`}
              className="inline-flex flex-1 items-center justify-center gap-1 rounded-lg bg-blue-600 px-2.5 py-1.5 text-[11px] font-semibold text-white hover:bg-blue-700 cursor-pointer"
            >
              <Check className="h-3 w-3" />
              <span>Apply</span>
            </button>
          </div>
        </div>
      )}
    </div>
  );
}
