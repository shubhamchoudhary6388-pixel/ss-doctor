import {
  AlignCenter,
  AlignLeft,
  AlignRight,
  ArrowDown,
  ArrowUp,
  Bold,
  Check,
  Copy,
  FlipHorizontal2,
  FlipVertical2,
  Info,
  Italic,
  Link2,
  Link2Off,
  Plus,
  RotateCcw,
  RotateCw,
  Trash2,
  Underline,
  Upload,
  X,
} from 'lucide-react';
import { useEffect, useState } from 'react';
import { COLOR_SWATCHES, EDITOR_FONTS, HIGHLIGHT_SWATCHES } from '../../config/site';
import { BUILT_IN_STICKERS } from '../../config/stickers';
import type {
  BlurSettings,
  BrushSettings,
  CropPresetId,
  CropRect,
  EditorToolId,
  HighlightSettings,
  ImageMetadata,
  PixelateSettings,
  RedactionCoverMethod,
  SafetyComparisonView,
  SelectedObjectInfo,
  SensitiveRegionStatus,
  ShapeSettings,
  TextSettings,
} from '../../types/editor';
import { calculateLockedDimensions } from '../../utils/canvasMath';
import { SafetyModePanel } from './SafetyModePanel';

interface InspectorPanelProps {
  hasImage: boolean;
  activeTool: EditorToolId;
  selectedInfo: SelectedObjectInfo;
  imageMeta: ImageMetadata | null;
  textSettings: TextSettings;
  shapeSettings: ShapeSettings;
  brushSettings: BrushSettings;
  highlightSettings: HighlightSettings;
  blurSettings: BlurSettings;
  pixelateSettings: PixelateSettings;
  cropPreset: CropPresetId;
  cropRect: CropRect | null;
  showManualTextTip: boolean;
  onDismissManualTextTip: () => void;
  onUpdateTextSettings: (patch: Partial<TextSettings>, textContent?: string) => void;
  onAddCenteredText: () => void;
  onUpdateShapeSettings: (patch: Partial<ShapeSettings>) => void;
  onUpdateBrushSettings: (patch: Partial<BrushSettings>) => void;
  onUpdateHighlightSettings: (patch: Partial<HighlightSettings>) => void;
  onUpdateBlurSettings: (patch: Partial<BlurSettings>) => void;
  onUpdatePixelateSettings: (patch: Partial<PixelateSettings>) => void;
  onAddCenteredRedaction: (mode: 'blur' | 'pixelate') => void;
  onSelectCropPreset: (preset: CropPresetId) => void;
  onApplyCrop: () => void;
  onCancelCrop: () => void;
  onTransformImage: (mode: 'rotate-left' | 'rotate-right' | 'flip-h' | 'flip-v') => void;
  onResizeImage: (width: number, height: number) => void;
  onInsertImageClick: () => void;
  onInsertSticker: (svg: string) => void;
  onLayerAction: (action: 'forward' | 'backward' | 'duplicate' | 'delete') => void;
  onClearAllAnnotations: () => void;
  safetyModeActive: boolean;
  safetyRegionStatuses: SensitiveRegionStatus[];
  safetyComparisonView: SafetyComparisonView;
  safetySplitPercent: number;
  onChangeSafetyComparisonView: (view: SafetyComparisonView) => void;
  onChangeSafetySplitPercent: (pct: number) => void;
  onStartMarkSensitive: (label: string) => void;
  onAddCenteredSensitiveRegion: (label: string) => void;
  onCoverSensitiveRegion: (regionId: string, method: RedactionCoverMethod) => void;
  onRemoveSensitiveRegion: (regionId: string) => void;
  onExitSafetyMode: () => void;
  onCloseMobile?: () => void;
}

export function InspectorPanel({
  hasImage,
  activeTool,
  selectedInfo,
  imageMeta,
  textSettings,
  shapeSettings,
  brushSettings,
  highlightSettings,
  blurSettings,
  pixelateSettings,
  cropPreset,
  cropRect,
  showManualTextTip,
  onDismissManualTextTip,
  onUpdateTextSettings,
  onAddCenteredText,
  onUpdateShapeSettings,
  onUpdateBrushSettings,
  onUpdateHighlightSettings,
  onUpdateBlurSettings,
  onUpdatePixelateSettings,
  onAddCenteredRedaction,
  onSelectCropPreset,
  onApplyCrop,
  onCancelCrop,
  onTransformImage,
  onResizeImage,
  onInsertImageClick,
  onInsertSticker,
  onLayerAction,
  onClearAllAnnotations,
  safetyModeActive,
  safetyRegionStatuses,
  safetyComparisonView,
  safetySplitPercent,
  onChangeSafetyComparisonView,
  onChangeSafetySplitPercent,
  onStartMarkSensitive,
  onAddCenteredSensitiveRegion,
  onCoverSensitiveRegion,
  onRemoveSensitiveRegion,
  onExitSafetyMode,
  onCloseMobile,
}: InspectorPanelProps) {
  const [resizeW, setResizeW] = useState<number>(imageMeta?.currentWidth || 800);
  const [resizeH, setResizeH] = useState<number>(imageMeta?.currentHeight || 600);
  const [lockAspect, setLockAspect] = useState<boolean>(true);
  const [inspectorTab, setInspectorTab] = useState<'safety' | 'tool'>('safety');

  useEffect(() => {
    if (safetyModeActive) {
      setInspectorTab('safety');
    } else {
      setInspectorTab('tool');
    }
  }, [safetyModeActive]);

  useEffect(() => {
    if (safetyModeActive && activeTool === 'mark-sensitive') {
      setInspectorTab('safety');
    } else if (
      safetyModeActive &&
      (selectedInfo.kind !== 'none' || (activeTool !== 'select' && activeTool !== 'mark-sensitive'))
    ) {
      setInspectorTab('tool');
    }
  }, [activeTool, safetyModeActive, selectedInfo.kind]);

  useEffect(() => {
    if (imageMeta) {
      setResizeW(imageMeta.currentWidth);
      setResizeH(imageMeta.currentHeight);
    }
  }, [imageMeta]);

  const hasSelection = selectedInfo.kind !== 'none';
  const showTextControls = selectedInfo.kind === 'text' || activeTool === 'text';
  const showBlurControls = selectedInfo.kind === 'blur' || activeTool === 'blur';
  const showPixelateControls = selectedInfo.kind === 'pixelate' || activeTool === 'pixelate';
  const showShapeControls =
    selectedInfo.kind === 'rect' ||
    selectedInfo.kind === 'shape' ||
    activeTool === 'rect' ||
    activeTool === 'circle' ||
    activeTool === 'line' ||
    activeTool === 'arrow';
  const showBrushControls = activeTool === 'brush' && !hasSelection;
  const showHighlightControls = activeTool === 'highlight' && !hasSelection;
  const showEraserControls = activeTool === 'eraser';
  const showCropControls = activeTool === 'crop';
  const showImageControls = activeTool === 'image';
  const showStickerControls = activeTool === 'sticker';

  const activeText = selectedInfo.textSettings || textSettings;
  const activeShape = selectedInfo.shapeSettings || shapeSettings;
  const activeBlurVal = selectedInfo.blurIntensity ?? blurSettings.intensity;
  const activePixelVal = selectedInfo.pixelBlockSize ?? pixelateSettings.blockSize;

  const isRectTarget =
    selectedInfo.kind === 'rect' || (activeTool === 'rect' && selectedInfo.kind === 'none');
  const isClosedShape =
    isRectTarget ||
    activeTool === 'circle' ||
    (selectedInfo.kind === 'shape' && activeShape.fill !== activeShape.stroke);

  const showingSafetyView = hasImage && safetyModeActive && inspectorTab === 'safety';

  return (
    <div className="flex h-full flex-col bg-white dark:bg-slate-950">
      <div className="flex items-center justify-between gap-2 border-b border-slate-200 px-4 py-3 dark:border-slate-800">
        {hasImage && safetyModeActive ? (
          <div className="flex items-center gap-1 rounded-lg bg-slate-100 p-0.5 dark:bg-slate-900">
            <button
              type="button"
              onClick={() => setInspectorTab('safety')}
              className={`rounded-md px-2.5 py-1 text-[11px] font-semibold cursor-pointer ${
                inspectorTab === 'safety'
                  ? 'bg-white text-slate-900 shadow-xs dark:bg-slate-800 dark:text-white'
                  : 'text-slate-600 dark:text-slate-400'
              }`}
            >
              Safety Check
            </button>
            <button
              type="button"
              onClick={() => setInspectorTab('tool')}
              className={`rounded-md px-2.5 py-1 text-[11px] font-semibold cursor-pointer ${
                inspectorTab === 'tool'
                  ? 'bg-white text-slate-900 shadow-xs dark:bg-slate-800 dark:text-white'
                  : 'text-slate-600 dark:text-slate-400'
              }`}
            >
              Properties
            </button>
          </div>
        ) : (
          <h2 className="font-display text-xs font-bold tracking-wide text-slate-900 uppercase dark:text-white">
            Properties
          </h2>
        )}
        {onCloseMobile && (
          <button
            type="button"
            onClick={onCloseMobile}
            aria-label="Close inspector panel"
            className="rounded-md p-1 text-slate-500 hover:bg-slate-100 lg:hidden dark:text-slate-400 dark:hover:bg-slate-800"
          >
            <X className="h-4 w-4" />
          </button>
        )}
      </div>

      <div className="flex-1 space-y-5 overflow-y-auto p-4 text-xs">
        {!hasImage && (
          <p className="text-slate-500 dark:text-slate-400">
            Upload a screenshot or load the sample image to unlock tool settings.
          </p>
        )}

        {showingSafetyView && (
          <SafetyModePanel
            activeTool={activeTool}
            regionStatuses={safetyRegionStatuses}
            comparisonView={safetyComparisonView}
            splitPercent={safetySplitPercent}
            onChangeComparisonView={onChangeSafetyComparisonView}
            onChangeSplitPercent={onChangeSafetySplitPercent}
            onStartMarkTool={onStartMarkSensitive}
            onAddCenteredSensitiveRegion={onAddCenteredSensitiveRegion}
            onCoverRegion={onCoverSensitiveRegion}
            onRemoveRegion={onRemoveSensitiveRegion}
            onExitSafetyMode={onExitSafetyMode}
          />
        )}

        {!showingSafetyView && hasImage && showManualTextTip && (
          <div className="rounded-lg border border-blue-200 bg-blue-50/70 p-3 text-slate-700 dark:border-blue-900/60 dark:bg-blue-950/30 dark:text-slate-300">
            <div className="flex items-start justify-between gap-2">
              <div className="flex items-center gap-1.5 font-semibold text-blue-800 dark:text-blue-300">
                <Info className="h-3.5 w-3.5 shrink-0" />
                <span>Manual Text Replacement</span>
              </div>
              <button
                type="button"
                onClick={onDismissManualTextTip}
                aria-label="Dismiss manual text replacement tip"
                className="text-slate-400 hover:text-slate-700 cursor-pointer dark:hover:text-white"
              >
                <X className="h-3.5 w-3.5" />
              </button>
            </div>
            <p className="mt-1.5 leading-relaxed text-[11px]">
              Screenshots are flat images. To replace existing text manually: cover it with the{' '}
              <strong>Brush</strong> or <strong>Rectangle</strong> tool matched to the background,
              then place new text on top with the <strong>Text</strong> tool.
            </p>
          </div>
        )}

        {/* Selected Object Layer & Quick Actions */}
        {!showingSafetyView && hasImage && hasSelection && (
          <div className="space-y-2 border-b border-slate-200 pb-4 dark:border-slate-800">
            <span className="block font-semibold text-slate-700 dark:text-slate-300">
              Object Actions
            </span>
            <div className="grid grid-cols-4 gap-1.5">
              <button
                type="button"
                onClick={() => onLayerAction('forward')}
                title="Bring Forward"
                aria-label="Bring Forward"
                className="flex flex-col items-center justify-center gap-1 rounded-lg border border-slate-200 py-2 text-[11px] text-slate-700 hover:bg-slate-50 cursor-pointer dark:border-slate-800 dark:text-slate-300 dark:hover:bg-slate-900"
              >
                <ArrowUp className="h-3.5 w-3.5" />
                <span>Forward</span>
              </button>
              <button
                type="button"
                onClick={() => onLayerAction('backward')}
                title="Send Backward"
                aria-label="Send Backward"
                className="flex flex-col items-center justify-center gap-1 rounded-lg border border-slate-200 py-2 text-[11px] text-slate-700 hover:bg-slate-50 cursor-pointer dark:border-slate-800 dark:text-slate-300 dark:hover:bg-slate-900"
              >
                <ArrowDown className="h-3.5 w-3.5" />
                <span>Back</span>
              </button>
              <button
                type="button"
                onClick={() => onLayerAction('duplicate')}
                title="Duplicate"
                aria-label="Duplicate selected object"
                className="flex flex-col items-center justify-center gap-1 rounded-lg border border-slate-200 py-2 text-[11px] text-slate-700 hover:bg-slate-50 cursor-pointer dark:border-slate-800 dark:text-slate-300 dark:hover:bg-slate-900"
              >
                <Copy className="h-3.5 w-3.5" />
                <span>Copy</span>
              </button>
              <button
                type="button"
                onClick={() => onLayerAction('delete')}
                title="Delete"
                aria-label="Delete selected object"
                className="flex flex-col items-center justify-center gap-1 rounded-lg border border-red-200 py-2 text-[11px] text-red-600 hover:bg-red-50 cursor-pointer dark:border-red-900/50 dark:text-red-400 dark:hover:bg-red-950/30"
              >
                <Trash2 className="h-3.5 w-3.5" />
                <span>Delete</span>
              </button>
            </div>
          </div>
        )}

        {/* Text Controls */}
        {!showingSafetyView && hasImage && showTextControls && (
          <div className="space-y-4">
            {selectedInfo.kind !== 'text' && (
              <button
                type="button"
                onClick={onAddCenteredText}
                className="flex w-full items-center justify-center gap-1.5 rounded-lg bg-blue-600 px-3 py-2 text-xs font-semibold text-white hover:bg-blue-700 cursor-pointer"
              >
                <Plus className="h-3.5 w-3.5" />
                <span>Add Text Box to Canvas</span>
              </button>
            )}

            {selectedInfo.kind === 'text' && (
              <div>
                <label
                  htmlFor="inspector-text-content"
                  className="block font-semibold text-slate-700 dark:text-slate-300"
                >
                  Text Content
                </label>
                <textarea
                  id="inspector-text-content"
                  rows={2}
                  value={selectedInfo.text || ''}
                  onChange={(e) => onUpdateTextSettings({}, e.target.value)}
                  className="mt-1.5 w-full rounded-lg border border-slate-200 bg-white px-2.5 py-2 text-xs text-slate-900 focus:border-blue-600 focus:outline-none dark:border-slate-700 dark:bg-slate-900 dark:text-white"
                />
              </div>
            )}

            <div>
              <label
                htmlFor="inspector-font-family"
                className="block font-semibold text-slate-700 dark:text-slate-300"
              >
                Font Family
              </label>
              <select
                id="inspector-font-family"
                value={activeText.fontFamily}
                onChange={(e) => onUpdateTextSettings({ fontFamily: e.target.value })}
                className="mt-1.5 w-full rounded-lg border border-slate-200 bg-white px-2.5 py-2 text-xs text-slate-900 focus:border-blue-600 focus:outline-none dark:border-slate-700 dark:bg-slate-900 dark:text-white"
              >
                {EDITOR_FONTS.map((f) => (
                  <option key={f.label} value={f.value}>
                    {f.label} ({f.category})
                  </option>
                ))}
              </select>
            </div>

            <div className="grid grid-cols-2 gap-2.5">
              <div>
                <label
                  htmlFor="inspector-font-size"
                  className="block font-semibold text-slate-700 dark:text-slate-300"
                >
                  Size (px)
                </label>
                <input
                  id="inspector-font-size"
                  type="number"
                  min={8}
                  max={200}
                  value={activeText.fontSize}
                  onChange={(e) =>
                    onUpdateTextSettings({ fontSize: Math.max(8, Number(e.target.value) || 12) })
                  }
                  className="mt-1.5 w-full rounded-lg border border-slate-200 bg-white px-2.5 py-1.5 font-mono text-xs text-slate-900 tabular-nums dark:border-slate-700 dark:bg-slate-900 dark:text-white"
                />
              </div>

              <div>
                <label
                  htmlFor="inspector-text-rotation"
                  className="block font-semibold text-slate-700 dark:text-slate-300"
                >
                  Rotation (°)
                </label>
                <input
                  id="inspector-text-rotation"
                  type="number"
                  min={-180}
                  max={180}
                  value={activeText.angle}
                  onChange={(e) =>
                    onUpdateTextSettings({ angle: Number(e.target.value) || 0 })
                  }
                  className="mt-1.5 w-full rounded-lg border border-slate-200 bg-white px-2.5 py-1.5 font-mono text-xs text-slate-900 tabular-nums dark:border-slate-700 dark:bg-slate-900 dark:text-white"
                />
              </div>
            </div>

            {/* Style & Alignment Toggles */}
            <div className="flex items-center justify-between gap-2">
              <div className="flex items-center gap-1">
                <button
                  type="button"
                  aria-label="Bold"
                  aria-pressed={activeText.fontWeight === 'bold'}
                  onClick={() =>
                    onUpdateTextSettings({
                      fontWeight: activeText.fontWeight === 'bold' ? 'normal' : 'bold',
                    })
                  }
                  className={`flex h-8 w-8 items-center justify-center rounded-lg border cursor-pointer ${
                    activeText.fontWeight === 'bold'
                      ? 'border-blue-600 bg-blue-50 text-blue-700 dark:bg-blue-950 dark:text-blue-300'
                      : 'border-slate-200 text-slate-700 dark:border-slate-700 dark:text-slate-300'
                  }`}
                >
                  <Bold className="h-3.5 w-3.5" />
                </button>
                <button
                  type="button"
                  aria-label="Italic"
                  aria-pressed={activeText.fontStyle === 'italic'}
                  onClick={() =>
                    onUpdateTextSettings({
                      fontStyle: activeText.fontStyle === 'italic' ? 'normal' : 'italic',
                    })
                  }
                  className={`flex h-8 w-8 items-center justify-center rounded-lg border cursor-pointer ${
                    activeText.fontStyle === 'italic'
                      ? 'border-blue-600 bg-blue-50 text-blue-700 dark:bg-blue-950 dark:text-blue-300'
                      : 'border-slate-200 text-slate-700 dark:border-slate-700 dark:text-slate-300'
                  }`}
                >
                  <Italic className="h-3.5 w-3.5" />
                </button>
                <button
                  type="button"
                  aria-label="Underline"
                  aria-pressed={activeText.underline}
                  onClick={() => onUpdateTextSettings({ underline: !activeText.underline })}
                  className={`flex h-8 w-8 items-center justify-center rounded-lg border cursor-pointer ${
                    activeText.underline
                      ? 'border-blue-600 bg-blue-50 text-blue-700 dark:bg-blue-950 dark:text-blue-300'
                      : 'border-slate-200 text-slate-700 dark:border-slate-700 dark:text-slate-300'
                  }`}
                >
                  <Underline className="h-3.5 w-3.5" />
                </button>
              </div>

              <div className="flex items-center gap-1">
                {(['left', 'center', 'right'] as const).map((align) => {
                  const AlignIcon =
                    align === 'left' ? AlignLeft : align === 'center' ? AlignCenter : AlignRight;
                  return (
                    <button
                      key={align}
                      type="button"
                      aria-label={`Align ${align}`}
                      aria-pressed={activeText.textAlign === align}
                      onClick={() => onUpdateTextSettings({ textAlign: align })}
                      className={`flex h-8 w-8 items-center justify-center rounded-lg border cursor-pointer ${
                        activeText.textAlign === align
                          ? 'border-blue-600 bg-blue-50 text-blue-700 dark:bg-blue-950 dark:text-blue-300'
                          : 'border-slate-200 text-slate-700 dark:border-slate-700 dark:text-slate-300'
                      }`}
                    >
                      <AlignIcon className="h-3.5 w-3.5" />
                    </button>
                  );
                })}
              </div>
            </div>

            {/* Text Color */}
            <div>
              <div className="flex items-center justify-between">
                <span className="font-semibold text-slate-700 dark:text-slate-300">Text Color</span>
                <input
                  type="color"
                  aria-label="Pick text color"
                  value={activeText.fill}
                  onChange={(e) => onUpdateTextSettings({ fill: e.target.value })}
                  className="h-6 w-8 cursor-pointer rounded border border-slate-200 bg-transparent p-0.5 dark:border-slate-700"
                />
              </div>
              <div className="mt-2 flex flex-wrap gap-1.5">
                {COLOR_SWATCHES.map((swatch) => (
                  <button
                    key={swatch}
                    type="button"
                    aria-label={`Set text color ${swatch}`}
                    onClick={() => onUpdateTextSettings({ fill: swatch })}
                    className={`h-6 w-6 rounded-md border cursor-pointer ${
                      activeText.fill.toLowerCase() === swatch
                        ? 'ring-2 ring-blue-600 ring-offset-1'
                        : 'border-slate-300 dark:border-slate-700'
                    }`}
                    style={{ backgroundColor: swatch }}
                  />
                ))}
              </div>
            </div>

            {/* Text Background */}
            <div>
              <div className="flex items-center justify-between">
                <span className="font-semibold text-slate-700 dark:text-slate-300">
                  Text Background
                </span>
                <div className="flex items-center gap-1.5">
                  <button
                    type="button"
                    onClick={() => onUpdateTextSettings({ backgroundColor: '' })}
                    className={`rounded border px-2 py-0.5 text-[11px] cursor-pointer ${
                      !activeText.backgroundColor
                        ? 'border-blue-600 bg-blue-50 text-blue-700 dark:bg-blue-950 dark:text-blue-300'
                        : 'border-slate-200 text-slate-600 dark:border-slate-700 dark:text-slate-400'
                    }`}
                  >
                    None
                  </button>
                  <input
                    type="color"
                    aria-label="Pick text background color"
                    value={activeText.backgroundColor || '#ffffff'}
                    onChange={(e) => onUpdateTextSettings({ backgroundColor: e.target.value })}
                    className="h-6 w-8 cursor-pointer rounded border border-slate-200 bg-transparent p-0.5 dark:border-slate-700"
                  />
                </div>
              </div>
            </div>

            {/* Letter Spacing, Line Height, Opacity */}
            <div className="space-y-3">
              <div>
                <div className="flex justify-between">
                  <label htmlFor="text-char-spacing" className="text-slate-600 dark:text-slate-400">
                    Letter Spacing
                  </label>
                  <span className="font-mono tabular-nums">{activeText.charSpacing}</span>
                </div>
                <input
                  id="text-char-spacing"
                  type="range"
                  min={-100}
                  max={400}
                  step={10}
                  value={activeText.charSpacing}
                  onChange={(e) => onUpdateTextSettings({ charSpacing: Number(e.target.value) })}
                  className="mt-1 w-full accent-blue-600"
                />
              </div>

              <div>
                <div className="flex justify-between">
                  <label htmlFor="text-line-height" className="text-slate-600 dark:text-slate-400">
                    Line Height
                  </label>
                  <span className="font-mono tabular-nums">{activeText.lineHeight}</span>
                </div>
                <input
                  id="text-line-height"
                  type="range"
                  min={0.8}
                  max={2.4}
                  step={0.05}
                  value={activeText.lineHeight}
                  onChange={(e) => onUpdateTextSettings({ lineHeight: Number(e.target.value) })}
                  className="mt-1 w-full accent-blue-600"
                />
              </div>

              <div>
                <div className="flex justify-between">
                  <label htmlFor="text-opacity" className="text-slate-600 dark:text-slate-400">
                    Opacity
                  </label>
                  <span className="font-mono tabular-nums">
                    {Math.round(activeText.opacity * 100)}%
                  </span>
                </div>
                <input
                  id="text-opacity"
                  type="range"
                  min={0.1}
                  max={1}
                  step={0.05}
                  value={activeText.opacity}
                  onChange={(e) => onUpdateTextSettings({ opacity: Number(e.target.value) })}
                  className="mt-1 w-full accent-blue-600"
                />
              </div>
            </div>
          </div>
        )}

        {/* Shape Controls */}
        {!showingSafetyView && hasImage && showShapeControls && (
          <div className="space-y-4">
            {isClosedShape && (
              <div>
                <div className="flex items-center justify-between">
                  <span className="font-semibold text-slate-700 dark:text-slate-300">
                    Fill Color
                  </span>
                  <div className="flex items-center gap-1.5">
                    <button
                      type="button"
                      onClick={() =>
                        onUpdateShapeSettings({ fillTransparent: !activeShape.fillTransparent })
                      }
                      className={`rounded border px-2 py-0.5 text-[11px] cursor-pointer ${
                        activeShape.fillTransparent
                          ? 'border-blue-600 bg-blue-50 text-blue-700 dark:bg-blue-950 dark:text-blue-300'
                          : 'border-slate-200 text-slate-600 dark:border-slate-700 dark:text-slate-400'
                      }`}
                    >
                      Transparent
                    </button>
                    <input
                      type="color"
                      aria-label="Pick shape fill color"
                      value={activeShape.fill}
                      onChange={(e) =>
                        onUpdateShapeSettings({ fill: e.target.value, fillTransparent: false })
                      }
                      className="h-6 w-8 cursor-pointer rounded border border-slate-200 bg-transparent p-0.5 dark:border-slate-700"
                    />
                  </div>
                </div>
                <div className="mt-2 flex flex-wrap gap-1.5">
                  {COLOR_SWATCHES.map((swatch) => (
                    <button
                      key={swatch}
                      type="button"
                      aria-label={`Set fill color ${swatch}`}
                      onClick={() =>
                        onUpdateShapeSettings({ fill: swatch, fillTransparent: false })
                      }
                      className="h-6 w-6 rounded-md border border-slate-300 cursor-pointer dark:border-slate-700"
                      style={{ backgroundColor: swatch }}
                    />
                  ))}
                </div>
              </div>
            )}

            <div>
              <div className="flex items-center justify-between">
                <span className="font-semibold text-slate-700 dark:text-slate-300">
                  Border / Stroke Color
                </span>
                <input
                  type="color"
                  aria-label="Pick border color"
                  value={activeShape.stroke}
                  onChange={(e) => onUpdateShapeSettings({ stroke: e.target.value })}
                  className="h-6 w-8 cursor-pointer rounded border border-slate-200 bg-transparent p-0.5 dark:border-slate-700"
                />
              </div>
              <div className="mt-2 flex flex-wrap gap-1.5">
                {COLOR_SWATCHES.map((swatch) => (
                  <button
                    key={swatch}
                    type="button"
                    aria-label={`Set stroke color ${swatch}`}
                    onClick={() => onUpdateShapeSettings({ stroke: swatch })}
                    className={`h-6 w-6 rounded-md border cursor-pointer ${
                      activeShape.stroke.toLowerCase() === swatch
                        ? 'ring-2 ring-blue-600 ring-offset-1'
                        : 'border-slate-300 dark:border-slate-700'
                    }`}
                    style={{ backgroundColor: swatch }}
                  />
                ))}
              </div>
            </div>

            <div>
              <div className="flex justify-between">
                <label htmlFor="shape-stroke-width" className="text-slate-600 dark:text-slate-400">
                  Border Thickness
                </label>
                <span className="font-mono tabular-nums">{activeShape.strokeWidth} px</span>
              </div>
              <input
                id="shape-stroke-width"
                type="range"
                min={0}
                max={24}
                value={activeShape.strokeWidth}
                onChange={(e) => onUpdateShapeSettings({ strokeWidth: Number(e.target.value) })}
                className="mt-1 w-full accent-blue-600"
              />
            </div>

            {isRectTarget && (
              <div>
                <div className="flex justify-between">
                  <label htmlFor="shape-corner-radius" className="text-slate-600 dark:text-slate-400">
                    Corner Radius
                  </label>
                  <span className="font-mono tabular-nums">{activeShape.cornerRadius} px</span>
                </div>
                <input
                  id="shape-corner-radius"
                  type="range"
                  min={0}
                  max={48}
                  value={activeShape.cornerRadius}
                  onChange={(e) => onUpdateShapeSettings({ cornerRadius: Number(e.target.value) })}
                  className="mt-1 w-full accent-blue-600"
                />
              </div>
            )}

            <div>
              <div className="flex justify-between">
                <label htmlFor="shape-opacity" className="text-slate-600 dark:text-slate-400">
                  Opacity
                </label>
                <span className="font-mono tabular-nums">
                  {Math.round(activeShape.opacity * 100)}%
                </span>
              </div>
              <input
                id="shape-opacity"
                type="range"
                min={0.1}
                max={1}
                step={0.05}
                value={activeShape.opacity}
                onChange={(e) => onUpdateShapeSettings({ opacity: Number(e.target.value) })}
                className="mt-1 w-full accent-blue-600"
              />
            </div>
          </div>
        )}

        {/* Brush Controls */}
        {!showingSafetyView && hasImage && showBrushControls && (
          <div className="space-y-4">
            <div>
              <div className="flex items-center justify-between">
                <span className="font-semibold text-slate-700 dark:text-slate-300">
                  Brush Color
                </span>
                <input
                  type="color"
                  aria-label="Pick brush color"
                  value={brushSettings.color}
                  onChange={(e) => onUpdateBrushSettings({ color: e.target.value })}
                  className="h-6 w-8 cursor-pointer rounded border border-slate-200 bg-transparent p-0.5 dark:border-slate-700"
                />
              </div>
              <div className="mt-2 flex flex-wrap gap-1.5">
                {COLOR_SWATCHES.map((swatch) => (
                  <button
                    key={swatch}
                    type="button"
                    aria-label={`Set brush color ${swatch}`}
                    onClick={() => onUpdateBrushSettings({ color: swatch })}
                    className={`h-6 w-6 rounded-md border cursor-pointer ${
                      brushSettings.color.toLowerCase() === swatch
                        ? 'ring-2 ring-blue-600 ring-offset-1'
                        : 'border-slate-300 dark:border-slate-700'
                    }`}
                    style={{ backgroundColor: swatch }}
                  />
                ))}
              </div>
            </div>

            <div>
              <div className="flex justify-between">
                <label htmlFor="brush-size" className="text-slate-600 dark:text-slate-400">
                  Brush Size
                </label>
                <span className="font-mono tabular-nums">{brushSettings.size} px</span>
              </div>
              <input
                id="brush-size"
                type="range"
                min={2}
                max={64}
                value={brushSettings.size}
                onChange={(e) => onUpdateBrushSettings({ size: Number(e.target.value) })}
                className="mt-1 w-full accent-blue-600"
              />
            </div>

            <div>
              <div className="flex justify-between">
                <label htmlFor="brush-opacity" className="text-slate-600 dark:text-slate-400">
                  Opacity
                </label>
                <span className="font-mono tabular-nums">
                  {Math.round(brushSettings.opacity * 100)}%
                </span>
              </div>
              <input
                id="brush-opacity"
                type="range"
                min={0.1}
                max={1}
                step={0.05}
                value={brushSettings.opacity}
                onChange={(e) => onUpdateBrushSettings({ opacity: Number(e.target.value) })}
                className="mt-1 w-full accent-blue-600"
              />
            </div>
          </div>
        )}

        {/* Highlight Controls */}
        {!showingSafetyView && hasImage && showHighlightControls && (
          <div className="space-y-4">
            <div>
              <div className="flex items-center justify-between">
                <span className="font-semibold text-slate-700 dark:text-slate-300">
                  Highlight Color
                </span>
                <input
                  type="color"
                  aria-label="Pick highlight color"
                  value={highlightSettings.color}
                  onChange={(e) => onUpdateHighlightSettings({ color: e.target.value })}
                  className="h-6 w-8 cursor-pointer rounded border border-slate-200 bg-transparent p-0.5 dark:border-slate-700"
                />
              </div>
              <div className="mt-2 flex flex-wrap gap-1.5">
                {HIGHLIGHT_SWATCHES.map((swatch) => (
                  <button
                    key={swatch}
                    type="button"
                    aria-label={`Set highlight color ${swatch}`}
                    onClick={() => onUpdateHighlightSettings({ color: swatch })}
                    className={`h-6 w-6 rounded-md border cursor-pointer ${
                      highlightSettings.color.toLowerCase() === swatch
                        ? 'ring-2 ring-blue-600 ring-offset-1'
                        : 'border-slate-300 dark:border-slate-700'
                    }`}
                    style={{ backgroundColor: swatch }}
                  />
                ))}
              </div>
            </div>

            <div>
              <div className="flex justify-between">
                <label htmlFor="highlight-size" className="text-slate-600 dark:text-slate-400">
                  Marker Width
                </label>
                <span className="font-mono tabular-nums">{highlightSettings.size} px</span>
              </div>
              <input
                id="highlight-size"
                type="range"
                min={8}
                max={64}
                value={highlightSettings.size}
                onChange={(e) => onUpdateHighlightSettings({ size: Number(e.target.value) })}
                className="mt-1 w-full accent-blue-600"
              />
            </div>

            <div>
              <div className="flex justify-between">
                <label htmlFor="highlight-opacity" className="text-slate-600 dark:text-slate-400">
                  Opacity
                </label>
                <span className="font-mono tabular-nums">
                  {Math.round(highlightSettings.opacity * 100)}%
                </span>
              </div>
              <input
                id="highlight-opacity"
                type="range"
                min={0.15}
                max={0.7}
                step={0.05}
                value={highlightSettings.opacity}
                onChange={(e) => onUpdateHighlightSettings({ opacity: Number(e.target.value) })}
                className="mt-1 w-full accent-blue-600"
              />
            </div>
          </div>
        )}

        {/* Eraser Controls */}
        {!showingSafetyView && hasImage && showEraserControls && (
          <div className="space-y-4">
            <p className="leading-relaxed text-slate-600 dark:text-slate-400">
              Click any added drawing, shape, text, blur box, or sticker on the canvas to erase it.
            </p>
            <div className="rounded-lg border border-amber-200 bg-amber-50 p-3 text-[11px] leading-relaxed text-amber-800 dark:border-amber-900/50 dark:bg-amber-950/30 dark:text-amber-200">
              Eraser removes your added annotations. It does not automatically reconstruct text or
              pixels from the original uploaded screenshot.
            </div>
            <button
              type="button"
              onClick={onClearAllAnnotations}
              className="w-full rounded-lg border border-red-200 bg-red-50 px-3 py-2 font-semibold text-red-700 hover:bg-red-100 cursor-pointer dark:border-red-900/50 dark:bg-red-950/40 dark:text-red-300"
            >
              Erase All Added Annotations
            </button>
          </div>
        )}

        {/* Blur Controls */}
        {!showingSafetyView && hasImage && showBlurControls && (
          <div className="space-y-4">
            <p className="leading-relaxed text-slate-600 dark:text-slate-400">
              Drag across sensitive text or images on the canvas to blur that region, or place a
              default blur box below.
            </p>

            <div>
              <div className="flex justify-between">
                <label htmlFor="blur-intensity" className="text-slate-600 dark:text-slate-400">
                  Blur Intensity
                </label>
                <span className="font-mono tabular-nums">{activeBlurVal}</span>
              </div>
              <input
                id="blur-intensity"
                type="range"
                min={2}
                max={28}
                value={activeBlurVal}
                onChange={(e) => onUpdateBlurSettings({ intensity: Number(e.target.value) })}
                className="mt-1 w-full accent-blue-600"
              />
            </div>

            {selectedInfo.kind !== 'blur' && (
              <>
                <div>
                  <div className="flex justify-between">
                    <label htmlFor="blur-default-size" className="text-slate-600 dark:text-slate-400">
                      Quick Box Width
                    </label>
                    <span className="font-mono tabular-nums">{blurSettings.defaultSize} px</span>
                  </div>
                  <input
                    id="blur-default-size"
                    type="range"
                    min={80}
                    max={400}
                    step={10}
                    value={blurSettings.defaultSize}
                    onChange={(e) => onUpdateBlurSettings({ defaultSize: Number(e.target.value) })}
                    className="mt-1 w-full accent-blue-600"
                  />
                </div>

                <button
                  type="button"
                  onClick={() => onAddCenteredRedaction('blur')}
                  className="flex w-full items-center justify-center gap-1.5 rounded-lg bg-blue-600 px-3 py-2 font-semibold text-white hover:bg-blue-700 cursor-pointer"
                >
                  <Plus className="h-3.5 w-3.5" />
                  <span>Add Blur Box at Center</span>
                </button>
              </>
            )}
          </div>
        )}

        {/* Pixelate Controls */}
        {!showingSafetyView && hasImage && showPixelateControls && (
          <div className="space-y-4">
            <p className="leading-relaxed text-slate-600 dark:text-slate-400">
              Drag over phone numbers, emails, or tokens to pixelate them, or insert a box below.
            </p>

            <div>
              <div className="flex justify-between">
                <label htmlFor="pixel-block-size" className="text-slate-600 dark:text-slate-400">
                  Pixel Block Size
                </label>
                <span className="font-mono tabular-nums">{activePixelVal} px</span>
              </div>
              <input
                id="pixel-block-size"
                type="range"
                min={4}
                max={36}
                value={activePixelVal}
                onChange={(e) => onUpdatePixelateSettings({ blockSize: Number(e.target.value) })}
                className="mt-1 w-full accent-blue-600"
              />
            </div>

            {selectedInfo.kind !== 'pixelate' && (
              <>
                <div>
                  <div className="flex justify-between">
                    <label
                      htmlFor="pixel-default-size"
                      className="text-slate-600 dark:text-slate-400"
                    >
                      Quick Box Width
                    </label>
                    <span className="font-mono tabular-nums">
                      {pixelateSettings.defaultSize} px
                    </span>
                  </div>
                  <input
                    id="pixel-default-size"
                    type="range"
                    min={80}
                    max={400}
                    step={10}
                    value={pixelateSettings.defaultSize}
                    onChange={(e) =>
                      onUpdatePixelateSettings({ defaultSize: Number(e.target.value) })
                    }
                    className="mt-1 w-full accent-blue-600"
                  />
                </div>

                <button
                  type="button"
                  onClick={() => onAddCenteredRedaction('pixelate')}
                  className="flex w-full items-center justify-center gap-1.5 rounded-lg bg-blue-600 px-3 py-2 font-semibold text-white hover:bg-blue-700 cursor-pointer"
                >
                  <Plus className="h-3.5 w-3.5" />
                  <span>Add Pixelate Box at Center</span>
                </button>
              </>
            )}
          </div>
        )}

        {/* Crop, Rotate, Flip & Resize Controls */}
        {!showingSafetyView && hasImage && showCropControls && (
          <div className="space-y-5">
            <div>
              <span className="block font-semibold text-slate-700 dark:text-slate-300">
                Crop Aspect Ratio
              </span>
              <div className="mt-2 grid grid-cols-3 gap-1.5">
                {(['free', '16:9', '4:3', '1:1', '9:16'] as CropPresetId[]).map((preset) => (
                  <button
                    key={preset}
                    type="button"
                    onClick={() => onSelectCropPreset(preset)}
                    className={`rounded-lg border px-2 py-1.5 font-medium capitalize cursor-pointer ${
                      cropPreset === preset
                        ? 'border-blue-600 bg-blue-50 text-blue-700 dark:bg-blue-950 dark:text-blue-300'
                        : 'border-slate-200 text-slate-700 hover:bg-slate-50 dark:border-slate-700 dark:text-slate-300 dark:hover:bg-slate-900'
                    }`}
                  >
                    {preset}
                  </button>
                ))}
              </div>
              {cropRect && (
                <p className="mt-2 font-mono text-[11px] text-slate-500 tabular-nums">
                  Crop Area: {cropRect.width} × {cropRect.height} px
                </p>
              )}
              <div className="mt-3 grid grid-cols-2 gap-2">
                <button
                  type="button"
                  onClick={onApplyCrop}
                  className="inline-flex items-center justify-center gap-1 rounded-lg bg-blue-600 px-3 py-2 font-semibold text-white hover:bg-blue-700 cursor-pointer"
                >
                  <Check className="h-3.5 w-3.5" />
                  <span>Apply Crop</span>
                </button>
                <button
                  type="button"
                  onClick={onCancelCrop}
                  className="rounded-lg border border-slate-200 px-3 py-2 font-medium text-slate-700 hover:bg-slate-50 cursor-pointer dark:border-slate-700 dark:text-slate-300 dark:hover:bg-slate-900"
                >
                  Cancel
                </button>
              </div>
            </div>

            <div className="border-t border-slate-200 pt-4 dark:border-slate-800">
              <span className="block font-semibold text-slate-700 dark:text-slate-300">
                Rotate &amp; Flip
              </span>
              <div className="mt-2 grid grid-cols-2 gap-1.5">
                <button
                  type="button"
                  onClick={() => onTransformImage('rotate-left')}
                  className="flex items-center justify-center gap-1.5 rounded-lg border border-slate-200 px-2.5 py-2 text-slate-700 hover:bg-slate-50 cursor-pointer dark:border-slate-700 dark:text-slate-300 dark:hover:bg-slate-900"
                >
                  <RotateCcw className="h-3.5 w-3.5" />
                  <span>Rotate 90° L</span>
                </button>
                <button
                  type="button"
                  onClick={() => onTransformImage('rotate-right')}
                  className="flex items-center justify-center gap-1.5 rounded-lg border border-slate-200 px-2.5 py-2 text-slate-700 hover:bg-slate-50 cursor-pointer dark:border-slate-700 dark:text-slate-300 dark:hover:bg-slate-900"
                >
                  <RotateCw className="h-3.5 w-3.5" />
                  <span>Rotate 90° R</span>
                </button>
                <button
                  type="button"
                  onClick={() => onTransformImage('flip-h')}
                  className="flex items-center justify-center gap-1.5 rounded-lg border border-slate-200 px-2.5 py-2 text-slate-700 hover:bg-slate-50 cursor-pointer dark:border-slate-700 dark:text-slate-300 dark:hover:bg-slate-900"
                >
                  <FlipHorizontal2 className="h-3.5 w-3.5" />
                  <span>Flip H</span>
                </button>
                <button
                  type="button"
                  onClick={() => onTransformImage('flip-v')}
                  className="flex items-center justify-center gap-1.5 rounded-lg border border-slate-200 px-2.5 py-2 text-slate-700 hover:bg-slate-50 cursor-pointer dark:border-slate-700 dark:text-slate-300 dark:hover:bg-slate-900"
                >
                  <FlipVertical2 className="h-3.5 w-3.5" />
                  <span>Flip V</span>
                </button>
              </div>
            </div>

            {imageMeta && (
              <div className="border-t border-slate-200 pt-4 dark:border-slate-800">
                <div className="flex items-center justify-between">
                  <span className="font-semibold text-slate-700 dark:text-slate-300">
                    Resize Canvas (px)
                  </span>
                  <button
                    type="button"
                    onClick={() => setLockAspect((prev) => !prev)}
                    aria-label={lockAspect ? 'Unlock aspect ratio' : 'Lock aspect ratio'}
                    title={lockAspect ? 'Aspect ratio locked' : 'Aspect ratio unlocked'}
                    className={`rounded p-1 cursor-pointer ${
                      lockAspect
                        ? 'bg-blue-50 text-blue-600 dark:bg-blue-950 dark:text-blue-400'
                        : 'text-slate-400'
                    }`}
                  >
                    {lockAspect ? (
                      <Link2 className="h-3.5 w-3.5" />
                    ) : (
                      <Link2Off className="h-3.5 w-3.5" />
                    )}
                  </button>
                </div>

                <div className="mt-2 grid grid-cols-2 gap-2">
                  <div>
                    <label htmlFor="resize-w" className="text-[11px] text-slate-500">
                      Width
                    </label>
                    <input
                      id="resize-w"
                      type="number"
                      min={32}
                      max={6000}
                      value={resizeW}
                      onChange={(e) => {
                        const val = Number(e.target.value) || 32;
                        if (lockAspect) {
                          const locked = calculateLockedDimensions(
                            imageMeta.currentWidth,
                            imageMeta.currentHeight,
                            'width',
                            val,
                          );
                          setResizeW(locked.width);
                          setResizeH(locked.height);
                        } else {
                          setResizeW(val);
                        }
                      }}
                      className="mt-1 w-full rounded-lg border border-slate-200 bg-white px-2 py-1.5 font-mono text-xs tabular-nums dark:border-slate-700 dark:bg-slate-900 dark:text-white"
                    />
                  </div>
                  <div>
                    <label htmlFor="resize-h" className="text-[11px] text-slate-500">
                      Height
                    </label>
                    <input
                      id="resize-h"
                      type="number"
                      min={32}
                      max={6000}
                      value={resizeH}
                      onChange={(e) => {
                        const val = Number(e.target.value) || 32;
                        if (lockAspect) {
                          const locked = calculateLockedDimensions(
                            imageMeta.currentWidth,
                            imageMeta.currentHeight,
                            'height',
                            val,
                          );
                          setResizeW(locked.width);
                          setResizeH(locked.height);
                        } else {
                          setResizeH(val);
                        }
                      }}
                      className="mt-1 w-full rounded-lg border border-slate-200 bg-white px-2 py-1.5 font-mono text-xs tabular-nums dark:border-slate-700 dark:bg-slate-900 dark:text-white"
                    />
                  </div>
                </div>

                <button
                  type="button"
                  onClick={() => onResizeImage(resizeW, resizeH)}
                  className="mt-3 w-full rounded-lg border border-slate-300 bg-slate-50 px-3 py-2 font-semibold text-slate-800 hover:bg-slate-100 cursor-pointer dark:border-slate-700 dark:bg-slate-800 dark:text-slate-100 dark:hover:bg-slate-700"
                >
                  Apply Resize
                </button>
              </div>
            )}
          </div>
        )}

        {/* Insert Image */}
        {!showingSafetyView && hasImage && showImageControls && (
          <div className="space-y-3">
            <p className="leading-relaxed text-slate-600 dark:text-slate-400">
              Insert another PNG, JPG, or WEBP image on top of your screenshot, then drag corners
              to resize or rotate.
            </p>
            <button
              type="button"
              onClick={onInsertImageClick}
              className="flex w-full items-center justify-center gap-2 rounded-lg bg-blue-600 px-3 py-2.5 font-semibold text-white hover:bg-blue-700 cursor-pointer"
            >
              <Upload className="h-4 w-4" />
              <span>Choose Overlay Image</span>
            </button>
          </div>
        )}

        {/* Stickers */}
        {!showingSafetyView && hasImage && showStickerControls && (
          <div className="space-y-3">
            <p className="leading-relaxed text-slate-600 dark:text-slate-400">
              Click any sticker to place it on the canvas.
            </p>
            <div className="grid grid-cols-3 gap-2">
              {BUILT_IN_STICKERS.map((sticker) => (
                <button
                  key={sticker.id}
                  type="button"
                  onClick={() => onInsertSticker(sticker.svg)}
                  aria-label={`Insert ${sticker.label} sticker`}
                  title={sticker.label}
                  className="flex aspect-square items-center justify-center rounded-lg border border-slate-200 bg-slate-50 p-2 transition-colors hover:border-blue-500 hover:bg-blue-50/40 cursor-pointer dark:border-slate-800 dark:bg-slate-900 dark:hover:border-blue-500"
                >
                  <img
                    src={`data:image/svg+xml;utf8,${encodeURIComponent(sticker.svg)}`}
                    alt={sticker.label}
                    className="h-9 w-9 object-contain"
                  />
                </button>
              ))}
            </div>
          </div>
        )}

        {/* Generic Select Mode with no object selected */}
        {!showingSafetyView &&
          hasImage &&
          activeTool === 'select' &&
          !hasSelection && (
            <div className="space-y-3 text-slate-600 dark:text-slate-400">
              <p className="leading-relaxed">
                Click any annotation on the canvas to move, resize, rotate, or customize its style.
                Hold <kbd className="rounded border border-slate-300 px-1 font-mono text-[10px]">Space</kbd> + drag to pan.
              </p>
            </div>
          )}
      </div>
    </div>
  );
}
