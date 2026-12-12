import {
  AlignCenter,
  AlignLeft,
  AlignRight,
  ArrowDown,
  ArrowUp,
  Bold,
  Check,
  ChevronDown,
  Copy,
  FlipHorizontal2,
  FlipVertical2,
  Info,
  Italic,
  Link2,
  Link2Off,
  MousePointer2,
  Pencil,
  Plus,
  RotateCcw,
  RotateCw,
  Trash2,
  Type,
  Underline,
  Undo2,
  Upload,
  X,
} from 'lucide-react';
import {
  useEffect,
  useRef,
  useState,
  type FocusEvent,
  type ReactNode,
} from 'react';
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
  PathSettings,
  PixelateSettings,
  RedactionCoverMethod,
  SafetyComparisonView,
  SelectedObjectInfo,
  SensitiveRegionStatus,
  ShapeSettings,
  TextSettings,
} from '../../types/editor';
import { calculateLockedDimensions } from '../../utils/canvasMath';
import { CustomColorPicker } from './CustomColorPicker';
import { SafetyModePanel } from './SafetyModePanel';

interface InspectorSectionProps {
  title: string;
  defaultOpen?: boolean;
  children: ReactNode;
}

function InspectorSection({ title, defaultOpen = true, children }: InspectorSectionProps) {
  const [open, setOpen] = useState(defaultOpen);

  return (
    <section className="border-b border-slate-200 pb-4 last:border-b-0 last:pb-0 dark:border-slate-800">
      <button
        type="button"
        onClick={() => setOpen((prev) => !prev)}
        aria-expanded={open}
        className="flex w-full items-center justify-between gap-2 py-1 text-left text-[11px] font-bold tracking-wider text-slate-600 uppercase hover:text-slate-900 cursor-pointer dark:text-slate-400 dark:hover:text-white"
      >
        <span>{title}</span>
        <ChevronDown
          className={`h-3.5 w-3.5 shrink-0 transition-transform ${
            open ? 'rotate-0' : '-rotate-90'
          }`}
        />
      </button>
      {open && <div className="mt-2.5 space-y-3.5">{children}</div>}
    </section>
  );
}

interface InspectorPanelProps {
  hasImage: boolean;
  activeTool: EditorToolId;
  selectedInfo: SelectedObjectInfo;
  imageMeta: ImageMetadata | null;
  isTextEditing: boolean;
  canUndo: boolean;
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
  onEnterTextEdit: () => void;
  onExitTextEdit: () => void;
  onSwitchToSelectMode: () => void;
  onUpdateShapeSettings: (patch: Partial<ShapeSettings>) => void;
  onUpdateBrushSettings: (patch: Partial<BrushSettings>) => void;
  onUpdatePathSettings: (patch: Partial<PathSettings>) => void;
  onClearBrushStrokes: () => void;
  onUndo: () => void;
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
  isTextEditing,
  canUndo,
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
  onEnterTextEdit,
  onExitTextEdit,
  onSwitchToSelectMode,
  onUpdateShapeSettings,
  onUpdateBrushSettings,
  onUpdatePathSettings,
  onClearBrushStrokes,
  onUndo,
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

  const scrollBodyRef = useRef<HTMLDivElement | null>(null);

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

  // Reset scroll offset cleanly to top whenever tool, inspector tab, or selected object switches
  const panelContextKey = `${activeTool}:${inspectorTab}:${selectedInfo.id || ''}:${selectedInfo.kind}:${selectedInfo.shapeType || ''}`;
  useEffect(() => {
    if (scrollBodyRef.current) {
      scrollBodyRef.current.scrollTop = 0;
    }
  }, [panelContextKey]);

  const handleScrollFocusCapture = (e: FocusEvent<HTMLDivElement>) => {
    const target = e.target as HTMLElement | null;
    if (!target) return;
    if (
      target.tagName === 'INPUT' ||
      target.tagName === 'TEXTAREA' ||
      target.tagName === 'SELECT'
    ) {
      requestAnimationFrame(() => {
        target.scrollIntoView({ block: 'nearest', behavior: 'smooth' });
      });
    }
  };

  const hasSelection = selectedInfo.kind !== 'none';
  const isSelectedHighlightPath =
    selectedInfo.kind === 'path' && selectedInfo.pathSettings?.kind === 'highlight';
  const isSelectedBrushPath =
    selectedInfo.kind === 'path' && !isSelectedHighlightPath;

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
  const showBrushControls =
    isSelectedBrushPath || (activeTool === 'brush' && !hasSelection);
  const showHighlightControls =
    isSelectedHighlightPath || (activeTool === 'highlight' && !hasSelection);
  const showEraserControls = activeTool === 'eraser';
  const showCropControls = activeTool === 'crop';
  const showImageControls = activeTool === 'image';
  const showStickerControls = activeTool === 'sticker';

  const activeText = selectedInfo.textSettings || textSettings;
  const activeShape = selectedInfo.shapeSettings || shapeSettings;
  const activePath = selectedInfo.pathSettings;
  const activeBlurVal = selectedInfo.blurIntensity ?? blurSettings.intensity;
  const activePixelVal = selectedInfo.pixelBlockSize ?? pixelateSettings.blockSize;

  const isRectTarget =
    selectedInfo.shapeType === 'rect' ||
    (selectedInfo.kind === 'none' && activeTool === 'rect');
  const isClosedShape =
    isRectTarget ||
    selectedInfo.shapeType === 'circle' ||
    (selectedInfo.kind === 'none' && activeTool === 'circle');

  const showingSafetyView = hasImage && safetyModeActive && inspectorTab === 'safety';

  const showScopedManualTip =
    !showingSafetyView &&
    hasImage &&
    showManualTextTip &&
    (activeTool === 'text' || activeTool === 'select') &&
    selectedInfo.kind !== 'blur' &&
    selectedInfo.kind !== 'pixelate';

  const hasStickyFooter =
    !showingSafetyView &&
    hasImage &&
    (showTextControls ||
      showBrushControls ||
      showEraserControls ||
      (showBlurControls && selectedInfo.kind !== 'blur') ||
      (showPixelateControls && selectedInfo.kind !== 'pixelate') ||
      showCropControls ||
      showImageControls);

  const activeToolTitle = (() => {
    if (showingSafetyView) return 'Safety Check';
    if (selectedInfo.kind === 'text') return 'Text Properties';
    if (selectedInfo.kind === 'blur') return 'Blur Properties';
    if (selectedInfo.kind === 'pixelate') return 'Pixelate Properties';
    if (selectedInfo.shapeType === 'rect') return 'Rectangle Properties';
    if (selectedInfo.shapeType === 'circle') return 'Circle Properties';
    if (selectedInfo.shapeType === 'line') return 'Line Properties';
    if (selectedInfo.shapeType === 'arrow') return 'Arrow Properties';
    if (selectedInfo.kind === 'image') return 'Image / Sticker';
    if (selectedInfo.kind === 'path') {
      return isSelectedHighlightPath ? 'Highlight Properties' : 'Brush Stroke Properties';
    }
    const labels: Record<EditorToolId, string> = {
      select: 'Select & Properties',
      text: 'Text Settings',
      brush: 'Brush Settings',
      eraser: 'Eraser',
      blur: 'Blur Settings',
      pixelate: 'Pixelate Settings',
      arrow: 'Arrow Settings',
      line: 'Line Settings',
      rect: 'Rectangle Settings',
      circle: 'Circle Settings',
      highlight: 'Highlighter Settings',
      crop: 'Crop & Resize',
      image: 'Insert Image',
      sticker: 'Stickers',
      'mark-sensitive': 'Mark Sensitive Area',
    };
    return labels[activeTool] || 'Properties';
  })();

  return (
    <div className="flex h-full min-h-0 flex-col bg-white dark:bg-slate-950">
      {/* Zone 1: Sticky Header */}
      <div className="flex shrink-0 items-center justify-between gap-2 border-b border-slate-200 px-4 py-3 dark:border-slate-800">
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
          <h2
            data-testid="inspector-panel-title"
            className="font-display truncate text-xs font-bold tracking-wide text-slate-900 uppercase dark:text-white"
          >
            {activeToolTitle}
          </h2>
        )}
        {onCloseMobile && (
          <button
            type="button"
            onClick={onCloseMobile}
            aria-label="Close inspector panel"
            data-testid="close-mobile-inspector-btn"
            className="inline-flex h-8 w-8 shrink-0 items-center justify-center rounded-lg border border-slate-200 text-slate-600 hover:bg-slate-100 cursor-pointer lg:hidden dark:border-slate-800 dark:text-slate-300 dark:hover:bg-slate-800"
          >
            <X className="h-4 w-4" />
          </button>
        )}
      </div>

      {/* Zone 2: Independently Scrollable Controls Body */}
      <div
        ref={scrollBodyRef}
        onFocusCapture={handleScrollFocusCapture}
        data-testid="inspector-scroll-body"
        className={`sd-scroll-area min-h-0 flex-1 space-y-4 overflow-y-auto overscroll-contain touch-pan-y p-4 text-xs ${
          hasStickyFooter
            ? 'pb-5'
            : 'pb-[max(1.25rem,env(safe-area-inset-bottom))]'
        }`}
      >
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

        {showScopedManualTip && (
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
            <span className="block text-[11px] font-bold tracking-wider text-slate-600 uppercase dark:text-slate-400">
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
            <InspectorSection title="Content & Font">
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
                    data-testid="inspector-text-content"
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
              <div className="flex flex-wrap items-center justify-between gap-2">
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
                    className={`flex h-9 w-9 sm:h-8 sm:w-8 items-center justify-center rounded-lg border cursor-pointer ${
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
                    className={`flex h-9 w-9 sm:h-8 sm:w-8 items-center justify-center rounded-lg border cursor-pointer ${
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
                    className={`flex h-9 w-9 sm:h-8 sm:w-8 items-center justify-center rounded-lg border cursor-pointer ${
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
                        className={`flex h-9 w-9 sm:h-8 sm:w-8 items-center justify-center rounded-lg border cursor-pointer ${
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
            </InspectorSection>

            <InspectorSection title="Text & Background Colours">
              <CustomColorPicker
                label="Text Color"
                value={activeText.fill}
                defaultColor="#0F172A"
                swatches={COLOR_SWATCHES}
                onChange={(hex) => void onUpdateTextSettings({ fill: hex })}
                testIdPrefix="text-color"
              />

              <CustomColorPicker
                label="Text Background"
                value={activeText.backgroundColor || '#FFFFFF'}
                defaultColor="#FFFFFF"
                swatches={COLOR_SWATCHES}
                onChange={(hex) => void onUpdateTextSettings({ backgroundColor: hex })}
                optionalNone={{
                  isNone: !activeText.backgroundColor,
                  label: 'None',
                  onSelectNone: () => void onUpdateTextSettings({ backgroundColor: '' }),
                }}
                testIdPrefix="text-bg"
              />
            </InspectorSection>

            <InspectorSection title="Spacing & Opacity">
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
                  className="sd-slider mt-1 h-8 sm:h-7 w-full cursor-pointer accent-blue-600"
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
                  className="sd-slider mt-1 h-8 sm:h-7 w-full cursor-pointer accent-blue-600"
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
                  className="sd-slider mt-1 h-8 sm:h-7 w-full cursor-pointer accent-blue-600"
                />
              </div>
            </InspectorSection>
          </div>
        )}

        {/* Shape Controls (Rectangle, Circle, Line, Arrow) */}
        {!showingSafetyView && hasImage && showShapeControls && (
          <div className="space-y-4">
            <InspectorSection title="Fill & Border Colours">
              {isClosedShape && (
                <CustomColorPicker
                  label="Fill Color"
                  value={activeShape.fill}
                  defaultColor="#2563EB"
                  swatches={COLOR_SWATCHES}
                  onChange={(hex) => onUpdateShapeSettings({ fill: hex, fillTransparent: false })}
                  optionalNone={{
                    isNone: activeShape.fillTransparent,
                    label: 'Transparent',
                    onSelectNone: () =>
                      onUpdateShapeSettings({ fillTransparent: !activeShape.fillTransparent }),
                  }}
                  testIdPrefix="shape-fill"
                />
              )}

              <CustomColorPicker
                label="Border / Stroke Color"
                value={activeShape.stroke}
                defaultColor="#DC2626"
                swatches={COLOR_SWATCHES}
                onChange={(hex) => onUpdateShapeSettings({ stroke: hex })}
                testIdPrefix="shape-stroke"
              />
            </InspectorSection>

            <InspectorSection title="Stroke, Radius & Opacity">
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
                  className="sd-slider mt-1 h-8 sm:h-7 w-full cursor-pointer accent-blue-600"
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
                    className="sd-slider mt-1 h-8 sm:h-7 w-full cursor-pointer accent-blue-600"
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
                  className="sd-slider mt-1 h-8 sm:h-7 w-full cursor-pointer accent-blue-600"
                />
              </div>

              <div>
                <label
                  htmlFor="inspector-shape-rotation"
                  className="block font-semibold text-slate-700 dark:text-slate-300"
                >
                  Rotation (°)
                </label>
                <input
                  id="inspector-shape-rotation"
                  data-testid="inspector-shape-rotation"
                  type="number"
                  min={-180}
                  max={180}
                  value={activeShape.angle}
                  onChange={(e) =>
                    onUpdateShapeSettings({ angle: Number(e.target.value) || 0 })
                  }
                  className="mt-1.5 w-full rounded-lg border border-slate-200 bg-white px-2.5 py-1.5 font-mono text-xs text-slate-900 tabular-nums dark:border-slate-700 dark:bg-slate-900 dark:text-white"
                />
              </div>
            </InspectorSection>
          </div>
        )}

        {/* Brush & Selected Brush Stroke Controls */}
        {!showingSafetyView && hasImage && showBrushControls && (
          <div className="space-y-4">
            <InspectorSection title="Mode & Colour">
              {activeTool === 'brush' && (
                <div>
                  <span className="block font-semibold text-slate-700 dark:text-slate-300">
                    Brush Mode
                  </span>
                  <div className="mt-1.5 grid grid-cols-2 gap-1.5 rounded-lg border border-slate-200 bg-slate-100 p-1 dark:border-slate-800 dark:bg-slate-900">
                    <button
                      type="button"
                      onClick={() => onUpdateBrushSettings({ mode: 'draw' })}
                      data-testid="inspector-brush-draw-btn"
                      className={`inline-flex items-center justify-center gap-1 rounded-md py-1.5 text-[11px] font-semibold cursor-pointer ${
                        brushSettings.mode === 'draw'
                          ? 'bg-white text-blue-700 shadow-xs dark:bg-slate-800 dark:text-blue-300'
                          : 'text-slate-600 dark:text-slate-400'
                      }`}
                    >
                      <Pencil className="h-3 w-3" />
                      <span>Draw Stroke</span>
                    </button>
                    <button
                      type="button"
                      onClick={() => onUpdateBrushSettings({ mode: 'select' })}
                      data-testid="inspector-brush-select-btn"
                      className={`inline-flex items-center justify-center gap-1 rounded-md py-1.5 text-[11px] font-semibold cursor-pointer ${
                        brushSettings.mode === 'select'
                          ? 'bg-white text-blue-700 shadow-xs dark:bg-slate-800 dark:text-blue-300'
                          : 'text-slate-600 dark:text-slate-400'
                      }`}
                    >
                      <MousePointer2 className="h-3 w-3" />
                      <span>Select Strokes</span>
                    </button>
                  </div>
                </div>
              )}

              <CustomColorPicker
                label={isSelectedBrushPath ? 'Stroke Color' : 'Brush Color'}
                value={isSelectedBrushPath && activePath ? activePath.color : brushSettings.color}
                defaultColor="#FFFFFF"
                swatches={COLOR_SWATCHES}
                onChange={(hex) =>
                  isSelectedBrushPath
                    ? onUpdatePathSettings({ color: hex })
                    : onUpdateBrushSettings({ color: hex })
                }
                testIdPrefix="brush-color"
              />
            </InspectorSection>

            <InspectorSection title="Size, Opacity & Smoothing">
              <div>
                <div className="flex justify-between">
                  <label htmlFor="brush-size" className="text-slate-600 dark:text-slate-400">
                    {isSelectedBrushPath ? 'Stroke Width' : 'Brush Size'}
                  </label>
                  <span className="font-mono tabular-nums" data-testid="brush-size-readout">
                    {isSelectedBrushPath && activePath ? activePath.size : brushSettings.size} px
                  </span>
                </div>
                <input
                  id="brush-size"
                  type="range"
                  min={2}
                  max={64}
                  value={isSelectedBrushPath && activePath ? activePath.size : brushSettings.size}
                  onChange={(e) => {
                    const val = Number(e.target.value);
                    if (isSelectedBrushPath) {
                      onUpdatePathSettings({ size: val });
                    } else {
                      onUpdateBrushSettings({ size: val });
                    }
                  }}
                  className="sd-slider mt-1 h-8 sm:h-7 w-full cursor-pointer accent-blue-600"
                />
              </div>

              <div>
                <div className="flex justify-between">
                  <label htmlFor="brush-opacity" className="text-slate-600 dark:text-slate-400">
                    Opacity
                  </label>
                  <span className="font-mono tabular-nums">
                    {Math.round(
                      (isSelectedBrushPath && activePath
                        ? activePath.opacity
                        : brushSettings.opacity) * 100,
                    )}
                    %
                  </span>
                </div>
                <input
                  id="brush-opacity"
                  type="range"
                  min={0.1}
                  max={1}
                  step={0.05}
                  value={
                    isSelectedBrushPath && activePath ? activePath.opacity : brushSettings.opacity
                  }
                  onChange={(e) => {
                    const val = Number(e.target.value);
                    if (isSelectedBrushPath) {
                      onUpdatePathSettings({ opacity: val });
                    } else {
                      onUpdateBrushSettings({ opacity: val });
                    }
                  }}
                  className="sd-slider mt-1 h-8 sm:h-7 w-full cursor-pointer accent-blue-600"
                />
              </div>

              {!isSelectedBrushPath && (
                <div>
                  <div className="flex justify-between">
                    <label htmlFor="brush-smoothing" className="text-slate-600 dark:text-slate-400">
                      Stroke Smoothing
                    </label>
                    <span className="font-mono tabular-nums" data-testid="brush-smoothing-readout">
                      {brushSettings.smoothing}
                    </span>
                  </div>
                  <input
                    id="brush-smoothing"
                    type="range"
                    min={0}
                    max={12}
                    step={1}
                    value={brushSettings.smoothing}
                    onChange={(e) =>
                      onUpdateBrushSettings({ smoothing: Number(e.target.value) })
                    }
                    className="sd-slider mt-1 h-8 sm:h-7 w-full cursor-pointer accent-blue-600"
                  />
                </div>
              )}
            </InspectorSection>
          </div>
        )}

        {/* Highlight Controls */}
        {!showingSafetyView && hasImage && showHighlightControls && (
          <div className="space-y-4">
            <CustomColorPicker
              label={isSelectedHighlightPath ? 'Highlight Stroke Color' : 'Highlight Color'}
              value={
                isSelectedHighlightPath && activePath
                  ? activePath.color
                  : highlightSettings.color
              }
              defaultColor="#FACC15"
              swatches={HIGHLIGHT_SWATCHES}
              onChange={(hex) =>
                isSelectedHighlightPath
                  ? onUpdatePathSettings({ color: hex })
                  : onUpdateHighlightSettings({ color: hex })
              }
              testIdPrefix="highlight-color"
            />

            <div>
              <div className="flex justify-between">
                <label htmlFor="highlight-size" className="text-slate-600 dark:text-slate-400">
                  Marker Width
                </label>
                <span className="font-mono tabular-nums">
                  {isSelectedHighlightPath && activePath
                    ? activePath.size
                    : highlightSettings.size}{' '}
                  px
                </span>
              </div>
              <input
                id="highlight-size"
                type="range"
                min={8}
                max={64}
                value={
                  isSelectedHighlightPath && activePath
                    ? activePath.size
                    : highlightSettings.size
                }
                onChange={(e) => {
                  const val = Number(e.target.value);
                  if (isSelectedHighlightPath) {
                    onUpdatePathSettings({ size: val });
                  } else {
                    onUpdateHighlightSettings({ size: val });
                  }
                }}
                className="sd-slider mt-1 h-8 sm:h-7 w-full cursor-pointer accent-blue-600"
              />
            </div>

            <div>
              <div className="flex justify-between">
                <label htmlFor="highlight-opacity" className="text-slate-600 dark:text-slate-400">
                  Opacity
                </label>
                <span className="font-mono tabular-nums">
                  {Math.round(
                    (isSelectedHighlightPath && activePath
                      ? activePath.opacity
                      : highlightSettings.opacity) * 100,
                  )}
                  %
                </span>
              </div>
              <input
                id="highlight-opacity"
                type="range"
                min={0.15}
                max={0.75}
                step={0.05}
                value={
                  isSelectedHighlightPath && activePath
                    ? activePath.opacity
                    : highlightSettings.opacity
                }
                onChange={(e) => {
                  const val = Number(e.target.value);
                  if (isSelectedHighlightPath) {
                    onUpdatePathSettings({ opacity: val });
                  } else {
                    onUpdateHighlightSettings({ opacity: val });
                  }
                }}
                className="sd-slider mt-1 h-8 sm:h-7 w-full cursor-pointer accent-blue-600"
              />
            </div>
          </div>
        )}

        {/* Eraser Controls */}
        {!showingSafetyView && hasImage && showEraserControls && (
          <div className="space-y-3">
            <p className="leading-relaxed text-slate-600 dark:text-slate-400">
              Click any added drawing, shape, text, blur box, or sticker on the canvas to erase it.
            </p>
            <div className="rounded-lg border border-amber-200 bg-amber-50 p-3 text-[11px] leading-relaxed text-amber-800 dark:border-amber-900/50 dark:bg-amber-950/30 dark:text-amber-200">
              Eraser removes your added annotations. It does not automatically reconstruct text or
              pixels from the original uploaded screenshot.
            </div>
          </div>
        )}

        {/* Blur Controls */}
        {!showingSafetyView && hasImage && showBlurControls && (
          <div className="space-y-4">
            <p className="leading-relaxed text-slate-600 dark:text-slate-400">
              Drag across sensitive text or images on the canvas to blur that region, or adjust box
              defaults below and insert at center.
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
                className="sd-slider mt-1 h-8 sm:h-7 w-full cursor-pointer accent-blue-600"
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
                    className="sd-slider mt-1 h-8 sm:h-7 w-full cursor-pointer accent-blue-600"
                  />
                </div>

                <div>
                  <div className="flex justify-between">
                    <label htmlFor="blur-default-height" className="text-slate-600 dark:text-slate-400">
                      Quick Box Height
                    </label>
                    <span className="font-mono tabular-nums">
                      {blurSettings.defaultHeight ?? 56} px
                    </span>
                  </div>
                  <input
                    id="blur-default-height"
                    data-testid="blur-default-height"
                    type="range"
                    min={24}
                    max={260}
                    step={8}
                    value={blurSettings.defaultHeight ?? 56}
                    onChange={(e) =>
                      onUpdateBlurSettings({ defaultHeight: Number(e.target.value) })
                    }
                    className="sd-slider mt-1 h-8 sm:h-7 w-full cursor-pointer accent-blue-600"
                  />
                </div>
              </>
            )}
          </div>
        )}

        {/* Pixelate Controls */}
        {!showingSafetyView && hasImage && showPixelateControls && (
          <div className="space-y-4">
            <p className="leading-relaxed text-slate-600 dark:text-slate-400">
              Drag over phone numbers, emails, or tokens to pixelate them, or configure quick box
              size below.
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
                className="sd-slider mt-1 h-8 sm:h-7 w-full cursor-pointer accent-blue-600"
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
                    className="sd-slider mt-1 h-8 sm:h-7 w-full cursor-pointer accent-blue-600"
                  />
                </div>

                <div>
                  <div className="flex justify-between">
                    <label
                      htmlFor="pixel-default-height"
                      className="text-slate-600 dark:text-slate-400"
                    >
                      Quick Box Height
                    </label>
                    <span className="font-mono tabular-nums">
                      {pixelateSettings.defaultHeight ?? 56} px
                    </span>
                  </div>
                  <input
                    id="pixel-default-height"
                    data-testid="pixel-default-height"
                    type="range"
                    min={24}
                    max={260}
                    step={8}
                    value={pixelateSettings.defaultHeight ?? 56}
                    onChange={(e) =>
                      onUpdatePixelateSettings({ defaultHeight: Number(e.target.value) })
                    }
                    className="sd-slider mt-1 h-8 sm:h-7 w-full cursor-pointer accent-blue-600"
                  />
                </div>
              </>
            )}
          </div>
        )}

        {/* Crop, Rotate, Flip & Resize Controls */}
        {!showingSafetyView && hasImage && showCropControls && (
          <div className="space-y-4">
            <InspectorSection title="Crop Aspect Ratio">
              <div className="grid grid-cols-3 gap-1.5">
                {(['free', '16:9', '4:3', '1:1', '9:16'] as CropPresetId[]).map((preset) => (
                  <button
                    key={preset}
                    type="button"
                    onClick={() => onSelectCropPreset(preset)}
                    className={`rounded-lg border px-2 py-2 sm:py-1.5 font-medium capitalize cursor-pointer ${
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
                <p className="font-mono text-[11px] text-slate-500 tabular-nums">
                  Crop Area: {cropRect.width} × {cropRect.height} px
                </p>
              )}
            </InspectorSection>

            <InspectorSection title="Rotate & Flip">
              <div className="grid grid-cols-2 gap-1.5">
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
            </InspectorSection>

            {imageMeta && (
              <InspectorSection title="Resize Canvas (px)">
                <div className="flex items-center justify-between">
                  <span className="text-[11px] text-slate-500 dark:text-slate-400">
                    Maintain Aspect Ratio
                  </span>
                  <button
                    type="button"
                    onClick={() => setLockAspect((prev) => !prev)}
                    aria-label={lockAspect ? 'Unlock aspect ratio' : 'Lock aspect ratio'}
                    title={lockAspect ? 'Aspect ratio locked' : 'Aspect ratio unlocked'}
                    className={`rounded p-1.5 cursor-pointer ${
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

                <div className="grid grid-cols-2 gap-2">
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
                  className="w-full rounded-lg border border-slate-300 bg-slate-50 px-3 py-2 font-semibold text-slate-800 hover:bg-slate-100 cursor-pointer dark:border-slate-700 dark:bg-slate-800 dark:text-slate-100 dark:hover:bg-slate-700"
                >
                  Apply Resize
                </button>
              </InspectorSection>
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
          </div>
        )}

        {/* Stickers */}
        {!showingSafetyView && hasImage && showStickerControls && (
          <div className="space-y-3">
            <p className="leading-relaxed text-slate-600 dark:text-slate-400">
              Click or tap any sticker to place it on the canvas.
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
                Click or tap any annotation on the canvas to move, resize, rotate, or customize its
                style. Hold <kbd className="rounded border border-slate-300 px-1 font-mono text-[10px]">Space</kbd> + drag to pan.
              </p>
            </div>
          )}
      </div>

      {/* Zone 3: Docked Non-Scrolling Sticky Primary Action Footer */}
      {hasStickyFooter && (
        <div
          data-testid="inspector-sticky-footer"
          className="shrink-0 border-t border-slate-200 bg-white/95 px-4 py-3 pb-[max(0.75rem,env(safe-area-inset-bottom))] backdrop-blur-xs dark:border-slate-800 dark:bg-slate-950/95"
        >
          {showTextControls && (
            <div className="flex flex-wrap gap-2">
              {selectedInfo.kind === 'text' ? (
                <button
                  type="button"
                  onClick={isTextEditing ? onExitTextEdit : onEnterTextEdit}
                  data-testid="inspector-text-edit-toggle"
                  className={`flex flex-1 items-center justify-center gap-1.5 rounded-lg px-3 py-2.5 sm:py-2 text-xs font-semibold text-white cursor-pointer ${
                    isTextEditing
                      ? 'bg-emerald-600 hover:bg-emerald-700'
                      : 'bg-blue-600 hover:bg-blue-700'
                  }`}
                >
                  {isTextEditing ? <Check className="h-3.5 w-3.5" /> : <Type className="h-3.5 w-3.5" />}
                  <span>{isTextEditing ? 'Done Typing' : 'Edit on Canvas'}</span>
                </button>
              ) : (
                <button
                  type="button"
                  onClick={onAddCenteredText}
                  data-testid="add-centered-text-btn"
                  className="flex flex-1 items-center justify-center gap-1.5 rounded-lg bg-blue-600 px-3 py-2.5 sm:py-2 text-xs font-semibold text-white hover:bg-blue-700 cursor-pointer"
                >
                  <Plus className="h-3.5 w-3.5" />
                  <span>Add Text Box</span>
                </button>
              )}

              {activeTool !== 'select' && (
                <button
                  type="button"
                  onClick={onSwitchToSelectMode}
                  data-testid="inspector-switch-select-btn"
                  className="inline-flex items-center justify-center gap-1 rounded-lg border border-slate-300 bg-white px-3 py-2.5 sm:py-2 text-xs font-semibold text-slate-700 hover:bg-slate-50 cursor-pointer dark:border-slate-700 dark:bg-slate-900 dark:text-slate-200 dark:hover:bg-slate-800"
                >
                  <MousePointer2 className="h-3.5 w-3.5" />
                  <span>Select</span>
                </button>
              )}
            </div>
          )}

          {showBrushControls && (
            <div className="grid grid-cols-2 gap-2">
              <button
                type="button"
                onClick={onUndo}
                disabled={!canUndo}
                data-testid="inspector-brush-undo-btn"
                className="inline-flex items-center justify-center gap-1 rounded-lg border border-slate-200 bg-white px-2.5 py-2.5 sm:py-2 text-xs font-semibold text-slate-700 hover:bg-slate-50 disabled:opacity-40 cursor-pointer dark:border-slate-700 dark:bg-slate-900 dark:text-slate-200"
              >
                <Undo2 className="h-3.5 w-3.5" />
                <span>Undo Stroke</span>
              </button>
              <button
                type="button"
                onClick={onClearBrushStrokes}
                data-testid="inspector-clear-brush-btn"
                className="inline-flex items-center justify-center gap-1 rounded-lg border border-red-200 bg-red-50 px-2.5 py-2.5 sm:py-2 text-xs font-semibold text-red-700 hover:bg-red-100 cursor-pointer dark:border-red-900/50 dark:bg-red-950/40 dark:text-red-300"
              >
                <Trash2 className="h-3.5 w-3.5" />
                <span>Clear Strokes</span>
              </button>
            </div>
          )}

          {showEraserControls && (
            <button
              type="button"
              onClick={onClearAllAnnotations}
              className="w-full rounded-lg border border-red-200 bg-red-50 px-3 py-2.5 sm:py-2 text-xs font-semibold text-red-700 hover:bg-red-100 cursor-pointer dark:border-red-900/50 dark:bg-red-950/40 dark:text-red-300"
            >
              Erase All Added Annotations
            </button>
          )}

          {showBlurControls && selectedInfo.kind !== 'blur' && (
            <button
              type="button"
              onClick={() => onAddCenteredRedaction('blur')}
              className="flex w-full items-center justify-center gap-1.5 rounded-lg bg-blue-600 px-3 py-2.5 sm:py-2 text-xs font-semibold text-white hover:bg-blue-700 cursor-pointer"
            >
              <Plus className="h-3.5 w-3.5" />
              <span>Add Blur Box at Center</span>
            </button>
          )}

          {showPixelateControls && selectedInfo.kind !== 'pixelate' && (
            <button
              type="button"
              onClick={() => onAddCenteredRedaction('pixelate')}
              className="flex w-full items-center justify-center gap-1.5 rounded-lg bg-blue-600 px-3 py-2.5 sm:py-2 text-xs font-semibold text-white hover:bg-blue-700 cursor-pointer"
            >
              <Plus className="h-3.5 w-3.5" />
              <span>Add Pixelate Box at Center</span>
            </button>
          )}

          {showCropControls && (
            <div className="grid grid-cols-2 gap-2">
              <button
                type="button"
                onClick={onApplyCrop}
                className="inline-flex items-center justify-center gap-1 rounded-lg bg-blue-600 px-3 py-2.5 sm:py-2 text-xs font-semibold text-white hover:bg-blue-700 cursor-pointer"
              >
                <Check className="h-3.5 w-3.5" />
                <span>Apply Crop</span>
              </button>
              <button
                type="button"
                onClick={onCancelCrop}
                className="rounded-lg border border-slate-200 px-3 py-2.5 sm:py-2 text-xs font-medium text-slate-700 hover:bg-slate-50 cursor-pointer dark:border-slate-700 dark:text-slate-300 dark:hover:bg-slate-900"
              >
                Cancel
              </button>
            </div>
          )}

          {showImageControls && (
            <button
              type="button"
              onClick={onInsertImageClick}
              className="flex w-full items-center justify-center gap-2 rounded-lg bg-blue-600 px-3 py-2.5 text-xs font-semibold text-white hover:bg-blue-700 cursor-pointer"
            >
              <Upload className="h-4 w-4" />
              <span>Choose Overlay Image</span>
            </button>
          )}
        </div>
      )}
    </div>
  );
}
