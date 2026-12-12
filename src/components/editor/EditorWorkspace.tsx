import {
  AlertCircle,
  Check,
  MousePointer2,
  Pencil,
  ShieldCheck,
  SlidersHorizontal,
  Type,
  Undo2,
  X,
} from 'lucide-react';
import {
  Circle,
  Line,
  Rect,
  Textbox,
  IText,
  Group,
  type Canvas,
  type FabricImage,
  type FabricObject,
  type TPointerEventInfo,
} from 'fabric';
import {
  useCallback,
  useEffect,
  useMemo,
  useRef,
  useState,
  type ChangeEvent,
  type PointerEvent as ReactPointerEvent,
} from 'react';
import { SITE_CONFIG } from '../../config/site';
import type {
  BlurSettings,
  BrushSettings,
  CropPresetId,
  CropRect,
  EditorToolId,
  ExportOptions,
  HighlightSettings,
  ImageMetadata,
  PathSettings,
  PixelateSettings,
  RedactionCoverMethod,
  SafetyComparisonView,
  SelectedObjectInfo,
  SensitiveRegion,
  ShapeSettings,
  TextSettings,
} from '../../types/editor';
import {
  calculateFitZoom,
  clamp,
  clampCropRect,
  clampZoom,
  createCenteredCropRect,
} from '../../utils/canvasMath';
import {
  decidePointerDownGesture,
  normalizePointerEvent,
  resolveShapeCreationOnRelease,
  shouldIgnorePointerStart,
  type CanvasGestureState,
} from '../../utils/canvasInteraction';
import {
  applyTouchControlDefaults,
  applyViewportZoom,
  captureCanvasSnapshot,
  configureBrush,
  createArrowGroup,
  createFabricCanvas,
  createRedactionPatch,
  createStickerFromSvg,
  createTextObject,
  ensureFontLoaded,
  exportCanvasPayload,
  extractSelectedObjectInfo,
  getRedactionCoverBoxes,
  isCanvasAlive,
  loadHtmlImage,
  loadImageFromDataUrl,
  nextObjectId,
  normalizeTextScale,
  restoreCanvasSnapshot,
  safeDisposeCanvas,
  transformFlattenedCanvas,
  updateRedactionPatchStrength,
  type CanvasSnapshot,
  type ExtendedFabricObject,
} from '../../utils/fabricEngine';
import {
  canRedo,
  canUndo,
  createHistoryState,
  pushHistory,
  redoHistory,
  undoHistory,
  type HistoryState,
} from '../../utils/history';
import {
  getExportFileName,
  getPresetAspectRatio,
  validateImageFile,
} from '../../utils/imageValidation';
import {
  evaluateAllSensitiveRegions,
  transformRegionsOnCrop,
  transformRegionsOnResize,
} from '../../utils/safetyMode';
import { computeDrawerMetrics } from '../../utils/panelLayout';
import { createSampleScreenshotDataUrl } from '../../utils/sampleScreenshot';
import { BeforeAfterOverlay, SafetyOverlaySvg } from './BeforeAfterOverlay';
import { ConfirmModal } from './ConfirmModal';
import { EditorTopBar } from './EditorTopBar';
import { ExportModal, type ExportResultInfo } from './ExportModal';
import { InspectorPanel } from './InspectorPanel';
import { ShortcutsModal } from './ShortcutsModal';
import { StatusBar } from './StatusBar';
import { ToolSidebar } from './ToolSidebar';
import { UploadEmptyState } from './UploadEmptyState';

const DEFAULT_TEXT_SETTINGS: TextSettings = {
  fontFamily: 'DM Sans',
  fontSize: 28,
  fontWeight: 'bold',
  fontStyle: 'normal',
  underline: false,
  fill: '#0F172A',
  backgroundColor: '',
  textAlign: 'left',
  charSpacing: 0,
  lineHeight: 1.2,
  opacity: 1,
  angle: 0,
};

const DEFAULT_SHAPE_SETTINGS: ShapeSettings = {
  fill: '#2563EB',
  fillTransparent: true,
  stroke: '#DC2626',
  strokeWidth: 4,
  opacity: 1,
  cornerRadius: 0,
  angle: 0,
};

const DEFAULT_BRUSH_SETTINGS: BrushSettings = {
  color: '#FFFFFF',
  size: 16,
  opacity: 1,
  smoothing: 3,
  mode: 'draw',
};

const DEFAULT_HIGHLIGHT_SETTINGS: HighlightSettings = {
  color: '#FACC15',
  size: 26,
  opacity: 0.4,
};

const DEFAULT_BLUR_SETTINGS: BlurSettings = {
  intensity: 10,
  defaultSize: 200,
  defaultHeight: 56,
};

const DEFAULT_PIXELATE_SETTINGS: PixelateSettings = {
  blockSize: 12,
  defaultSize: 200,
  defaultHeight: 56,
};

export function EditorWorkspace() {
  const canvasHostRef = useRef<HTMLDivElement | null>(null);
  const fabricRef = useRef<Canvas | null>(null);
  const viewportRef = useRef<HTMLDivElement | null>(null);
  const baseFileInputRef = useRef<HTMLInputElement | null>(null);
  const overlayFileInputRef = useRef<HTMLInputElement | null>(null);

  const [imageMeta, setImageMeta] = useState<ImageMetadata | null>(null);
  const [originalDataUrl, setOriginalDataUrl] = useState<string | null>(null);
  const [isLoadingImage, setIsLoadingImage] = useState(false);
  const [uploadError, setUploadError] = useState<string | null>(null);
  const [runtimeNotice, setRuntimeNotice] = useState<string | null>(null);

  const [activeTool, setActiveTool] = useState<EditorToolId>('select');
  const [zoom, setZoom] = useState<number>(1);
  const [isPanMode, setIsPanMode] = useState(false);
  const [isTextEditing, setIsTextEditing] = useState(false);
  const [selectedInfo, setSelectedInfo] = useState<SelectedObjectInfo>({
    kind: 'none',
    opacity: 1,
    angle: 0,
  });

  // Redaction Safety Mode state
  const [safetyModeActive, setSafetyModeActive] = useState(false);
  const [sensitiveRegions, setSensitiveRegions] = useState<SensitiveRegion[]>([]);
  const [safetyComparisonView, setSafetyComparisonView] =
    useState<SafetyComparisonView>('edited');
  const [safetySplitPercent, setSafetySplitPercent] = useState<number>(50);
  const [canvasVersion, setCanvasVersion] = useState(0);

  const [textSettings, setTextSettings] = useState<TextSettings>(DEFAULT_TEXT_SETTINGS);
  const [shapeSettings, setShapeSettings] = useState<ShapeSettings>(DEFAULT_SHAPE_SETTINGS);
  const [brushSettings, setBrushSettings] = useState<BrushSettings>(DEFAULT_BRUSH_SETTINGS);
  const [highlightSettings, setHighlightSettings] =
    useState<HighlightSettings>(DEFAULT_HIGHLIGHT_SETTINGS);
  const [blurSettings, setBlurSettings] = useState<BlurSettings>(DEFAULT_BLUR_SETTINGS);
  const [pixelateSettings, setPixelateSettings] =
    useState<PixelateSettings>(DEFAULT_PIXELATE_SETTINGS);

  const [cropPreset, setCropPreset] = useState<CropPresetId>('free');
  const [cropRect, setCropRect] = useState<CropRect | null>(null);
  const cropOverlayRef = useRef<Rect | null>(null);

  const [history, setHistory] = useState<HistoryState<CanvasSnapshot>>(() =>
    createHistoryState<CanvasSnapshot>(35),
  );
  const isRestoringHistoryRef = useRef(false);

  const [showManualTextTip, setShowManualTextTip] = useState(true);
  const [mobileInspectorOpen, setMobileInspectorOpen] = useState(false);
  const [exportModalOpen, setExportModalOpen] = useState(false);
  const [isExporting, setIsExporting] = useState(false);
  const [exportError, setExportError] = useState<string | null>(null);
  const [exportResult, setExportResult] = useState<ExportResultInfo | null>(null);
  const [shortcutsOpen, setShortcutsOpen] = useState(false);
  const [pendingConfirm, setPendingConfirm] = useState<{
    title: string;
    message: string;
    confirmLabel: string;
    onConfirm: () => void;
  } | null>(null);

  // Refs synced for canvas event listeners
  const activeToolRef = useRef(activeTool);
  activeToolRef.current = activeTool;
  const isPanModeRef = useRef(isPanMode);
  isPanModeRef.current = isPanMode;
  const imageMetaRef = useRef(imageMeta);
  imageMetaRef.current = imageMeta;
  const zoomRef = useRef(zoom);
  zoomRef.current = zoom;
  const textSettingsRef = useRef(textSettings);
  textSettingsRef.current = textSettings;
  const shapeSettingsRef = useRef(shapeSettings);
  shapeSettingsRef.current = shapeSettings;
  const brushSettingsRef = useRef(brushSettings);
  brushSettingsRef.current = brushSettings;
  const highlightSettingsRef = useRef(highlightSettings);
  highlightSettingsRef.current = highlightSettings;
  const blurSettingsRef = useRef(blurSettings);
  blurSettingsRef.current = blurSettings;
  const pixelateSettingsRef = useRef(pixelateSettings);
  pixelateSettingsRef.current = pixelateSettings;
  const sensitiveRegionsRef = useRef(sensitiveRegions);
  sensitiveRegionsRef.current = sensitiveRegions;
  const pendingRegionLabelRef = useRef('Sensitive Info');

  const isSpacePressedRef = useRef(false);
  const hasManualZoomRef = useRef(false);
  const viewportPanDragRef = useRef<{
    pointerId: number;
    lastX: number;
    lastY: number;
  } | null>(null);
  const exportBlobUrlRef = useRef<string | null>(null);
  const canvasDomCleanupRef = useRef<(() => void) | null>(null);
  const canvasEpochRef = useRef(0);
  const loadSeqRef = useRef(0);
  const redactionSeqRef = useRef(0);
  const [viewportMetrics, setViewportMetrics] = useState<{
    viewportWidth: number;
    viewportHeight: number;
    visualViewportHeight: number | null;
    visualOffsetTop: number;
  }>(() => ({
    viewportWidth: typeof window !== 'undefined' ? window.innerWidth : 1280,
    viewportHeight: typeof window !== 'undefined' ? window.innerHeight : 800,
    visualViewportHeight:
      typeof window !== 'undefined' && window.visualViewport
        ? Math.round(window.visualViewport.height)
        : null,
    visualOffsetTop:
      typeof window !== 'undefined' && window.visualViewport
        ? Math.round(window.visualViewport.offsetTop)
        : 0,
  }));

  useEffect(() => {
    if (typeof window === 'undefined') return;
    const syncViewportMetrics = () => {
      const vv = window.visualViewport;
      setViewportMetrics({
        viewportWidth: window.innerWidth,
        viewportHeight: window.innerHeight,
        visualViewportHeight: vv ? Math.round(vv.height) : null,
        visualOffsetTop: vv ? Math.round(vv.offsetTop) : 0,
      });
    };
    syncViewportMetrics();
    window.addEventListener('resize', syncViewportMetrics);
    window.addEventListener('orientationchange', syncViewportMetrics);
    const vv = window.visualViewport;
    vv?.addEventListener('resize', syncViewportMetrics);
    vv?.addEventListener('scroll', syncViewportMetrics);
    return () => {
      window.removeEventListener('resize', syncViewportMetrics);
      window.removeEventListener('orientationchange', syncViewportMetrics);
      vv?.removeEventListener('resize', syncViewportMetrics);
      vv?.removeEventListener('scroll', syncViewportMetrics);
    };
  }, []);

  const drawerMetrics = useMemo(
    () => computeDrawerMetrics(viewportMetrics),
    [viewportMetrics],
  );

  useEffect(() => {
    if (drawerMetrics.mode === 'desktop-sidebar' && mobileInspectorOpen) {
      setMobileInspectorOpen(false);
    }
  }, [drawerMetrics.mode, mobileInspectorOpen]);

  const anyModalOrDrawerOpen =
    mobileInspectorOpen || exportModalOpen || shortcutsOpen || Boolean(pendingConfirm);

  useEffect(() => {
    if (!anyModalOrDrawerOpen || typeof window === 'undefined') return;
    const savedScrollY = window.scrollY || window.pageYOffset || 0;
    const html = document.documentElement;
    const body = document.body;
    const prevHtmlOverflow = html.style.overflow;
    const prevBodyPosition = body.style.position;
    const prevBodyTop = body.style.top;
    const prevBodyWidth = body.style.width;
    const prevBodyOverflow = body.style.overflow;

    html.style.overflow = 'hidden';
    body.style.position = 'fixed';
    body.style.top = `-${savedScrollY}px`;
    body.style.width = '100%';
    body.style.overflow = 'hidden';

    return () => {
      html.style.overflow = prevHtmlOverflow;
      body.style.position = prevBodyPosition;
      body.style.top = prevBodyTop;
      body.style.width = prevBodyWidth;
      body.style.overflow = prevBodyOverflow;
      window.scrollTo(0, savedScrollY);
    };
  }, [anyModalOrDrawerOpen]);

  useEffect(() => {
    if (!mobileInspectorOpen || typeof window === 'undefined') return;
    const handleEscape = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        setMobileInspectorOpen(false);
      }
    };
    window.addEventListener('keydown', handleEscape);
    return () => window.removeEventListener('keydown', handleEscape);
  }, [mobileInspectorOpen]);

  const clearExportResult = useCallback(() => {
    if (exportBlobUrlRef.current) {
      URL.revokeObjectURL(exportBlobUrlRef.current);
      exportBlobUrlRef.current = null;
    }
    setExportResult(null);
  }, []);

  const bumpCanvasVersion = useCallback(() => {
    setCanvasVersion((v) => v + 1);
  }, []);

  const disposeActiveCanvas = useCallback(async () => {
    canvasEpochRef.current += 1;
    if (canvasDomCleanupRef.current) {
      canvasDomCleanupRef.current();
      canvasDomCleanupRef.current = null;
    }
    const oldCanvas = fabricRef.current;
    fabricRef.current = null;
    if (oldCanvas) {
      await safeDisposeCanvas(oldCanvas);
    }
    if (canvasHostRef.current) {
      canvasHostRef.current.innerHTML = '';
    }
  }, []);

  const commitSnapshot = useCallback(
    (overrideRegions?: SensitiveRegion[]) => {
      const canvas = fabricRef.current;
      const meta = imageMetaRef.current;
      if (!isCanvasAlive(canvas) || !meta || isRestoringHistoryRef.current) return;
      const regionsToSave = overrideRegions ?? sensitiveRegionsRef.current;
      const snap = captureCanvasSnapshot(
        canvas,
        meta.currentWidth,
        meta.currentHeight,
        regionsToSave,
      );
      setHistory((prev) => pushHistory(prev, snap));
      bumpCanvasVersion();
    },
    [bumpCanvasVersion],
  );

  const syncSelection = useCallback(() => {
    setSelectedInfo(extractSelectedObjectInfo(fabricRef.current));
  }, []);

  const computeAndApplyFitZoom = useCallback((imgW: number, imgH: number) => {
    const vp = viewportRef.current;
    const canvas = fabricRef.current;
    if (!canvas) return;
    const vpW = vp ? vp.clientWidth : 900;
    const vpH = vp ? vp.clientHeight : 600;
    const nextZoom = calculateFitZoom(imgW, imgH, vpW, vpH, 32);
    setZoom(nextZoom);
    applyViewportZoom(canvas, imgW, imgH, nextZoom);
  }, []);

  const removeCropOverlay = useCallback(() => {
    const canvas = fabricRef.current;
    if (!canvas) return;
    if (cropOverlayRef.current) {
      canvas.remove(cropOverlayRef.current);
      cropOverlayRef.current = null;
    }
    setCropRect(null);
  }, []);

  const spawnCropOverlay = useCallback((preset: CropPresetId) => {
    const canvas = fabricRef.current;
    const meta = imageMetaRef.current;
    if (!canvas || !meta) return;

    if (cropOverlayRef.current) {
      canvas.remove(cropOverlayRef.current);
      cropOverlayRef.current = null;
    }

    const aspect = getPresetAspectRatio(preset);
    const rectDims = createCenteredCropRect(meta.currentWidth, meta.currentHeight, aspect);
    const overlay = new Rect({
      left: rectDims.left,
      top: rectDims.top,
      width: rectDims.width,
      height: rectDims.height,
      originX: 'left',
      originY: 'top',
      fill: 'rgba(37, 99, 235, 0.14)',
      stroke: '#2563eb',
      strokeWidth: 2,
      strokeDashArray: [6, 4],
      cornerColor: '#ffffff',
      cornerStrokeColor: '#2563eb',
      borderColor: '#2563eb',
      transparentCorners: false,
      lockRotation: true,
      hasRotatingPoint: false,
      lockUniScaling: Boolean(aspect),
    });
    (overlay as ExtendedFabricObject).sdIsCropOverlay = true;
    applyTouchControlDefaults(overlay);
    overlay.set({
      cornerColor: '#ffffff',
      cornerStrokeColor: '#2563eb',
      borderColor: '#2563eb',
      cornerStyle: 'rect',
    });
    overlay.setControlsVisibility({ mtr: false });

    overlay.on('modified', () => {
      const clamped = clampCropRect(
        {
          left: overlay.left || 0,
          top: overlay.top || 0,
          width: overlay.getScaledWidth(),
          height: overlay.getScaledHeight(),
        },
        meta.currentWidth,
        meta.currentHeight,
      );
      overlay.set({
        left: clamped.left,
        top: clamped.top,
        width: clamped.width,
        height: clamped.height,
        scaleX: 1,
        scaleY: 1,
      });
      overlay.setCoords();
      setCropRect(clamped);
    });

    canvas.add(overlay);
    canvas.setActiveObject(overlay);
    cropOverlayRef.current = overlay;
    setCropRect(rectDims);
    syncSelection();
    canvas.requestRenderAll();
  }, [syncSelection]);

  // Initialize Fabric Canvas when image is loaded (canvas element mounted)
  const loadImageSource = useCallback(
    async (dataUrl: string, fileName: string, fileType: string, fileSizeBytes: number) => {
      const loadSeq = ++loadSeqRef.current;
      setIsLoadingImage(true);
      setUploadError(null);
      setRuntimeNotice(null);

      try {
        const htmlImg = await loadHtmlImage(dataUrl);
        if (loadSeq !== loadSeqRef.current) return;

        const w = htmlImg.naturalWidth;
        const h = htmlImg.naturalHeight;
        if (!w || !h) {
          throw new Error('Image dimensions could not be read.');
        }

        const nextMeta: ImageMetadata = {
          fileName,
          fileType,
          fileSizeBytes,
          originalWidth: w,
          originalHeight: h,
          currentWidth: w,
          currentHeight: h,
        };

        setOriginalDataUrl(dataUrl);
        setImageMeta(nextMeta);
        imageMetaRef.current = nextMeta;

        const host = canvasHostRef.current;
        if (!host) {
          throw new Error('Canvas container unavailable.');
        }

        await disposeActiveCanvas();
        if (loadSeq !== loadSeqRef.current) return;

        const el = document.createElement('canvas');
        el.setAttribute('data-testid', 'editor-canvas');
        host.appendChild(el);

        const epoch = ++canvasEpochRef.current;
        const canvas = createFabricCanvas(el, w, h);
        fabricRef.current = canvas;

        const bgImg = await loadImageFromDataUrl(dataUrl);
        if (
          loadSeq !== loadSeqRef.current ||
          epoch !== canvasEpochRef.current ||
          !isCanvasAlive(canvas)
        ) {
          return;
        }
        canvas.backgroundImage = bgImg;

        hasManualZoomRef.current = false;
        computeAndApplyFitZoom(w, h);
        setActiveTool('select');
        setIsPanMode(false);
        setIsTextEditing(false);
        setSafetyModeActive(false);
        setSafetyComparisonView('edited');
        setSensitiveRegions([]);
        sensitiveRegionsRef.current = [];
        clearExportResult();
        setSelectedInfo({ kind: 'none', opacity: 1, angle: 0 });
        bumpCanvasVersion();

        const initialSnap = captureCanvasSnapshot(canvas, w, h, []);
        const freshHistory = pushHistory(createHistoryState<CanvasSnapshot>(35), initialSnap);
        setHistory(freshHistory);

        // Wire canvas events using explicit pointer/gesture state machine
        let gestureState: CanvasGestureState = 'idle';
        let activePointerId: number | null = null;
        let lastTouchTimestampMs = 0;
        let hadActiveSelectionBeforeGesture = false;
        let activeObjectBeforeDown: ExtendedFabricObject | undefined = undefined;
        let wasTextEditingBeforeDown = false;
        let textBeforeInlineEdit = '';
        let gestureWasCancelled = false;
        let startX = 0;
        let startY = 0;
        let tempObj: FabricObject | null = null;

        const abortActiveCreation = () => {
          gestureWasCancelled = true;
          if (tempObj && isCanvasAlive(canvas)) {
            canvas.remove(tempObj);
            canvas.requestRenderAll();
          }
          tempObj = null;
          gestureState = 'idle';
          activePointerId = null;
          activeObjectBeforeDown = undefined;
          wasTextEditingBeforeDown = false;
          hadActiveSelectionBeforeGesture = false;
        };

        const upperEl = canvas.upperCanvasEl;
        if (upperEl) {
          upperEl.style.touchAction = 'none';
          const onDomPointerDown = (ev: PointerEvent) => {
            if (ev.pointerType === 'touch') {
              lastTouchTimestampMs = Date.now();
            }
          };
          const onDomPointerCancel = () => {
            abortActiveCreation();
          };
          const onWindowPointerRelease = () => {
            activePointerId = null;
          };
          const onDomTouchStart = (ev: TouchEvent) => {
            lastTouchTimestampMs = Date.now();
            if (ev.touches && ev.touches.length > 1) {
              abortActiveCreation();
            }
          };

          upperEl.addEventListener('pointerdown', onDomPointerDown, { capture: true, passive: true });
          upperEl.addEventListener('pointercancel', onDomPointerCancel, { capture: true, passive: true });
          upperEl.addEventListener('touchstart', onDomTouchStart, { capture: true, passive: true });
          upperEl.addEventListener('touchcancel', onDomPointerCancel, { capture: true, passive: true });
          window.addEventListener('pointerup', onWindowPointerRelease, { passive: true });
          window.addEventListener('pointercancel', onDomPointerCancel, { passive: true });

          canvasDomCleanupRef.current = () => {
            upperEl.removeEventListener('pointerdown', onDomPointerDown, { capture: true });
            upperEl.removeEventListener('pointercancel', onDomPointerCancel, { capture: true });
            upperEl.removeEventListener('touchstart', onDomTouchStart, { capture: true });
            upperEl.removeEventListener('touchcancel', onDomPointerCancel, { capture: true });
            window.removeEventListener('pointerup', onWindowPointerRelease);
            window.removeEventListener('pointercancel', onDomPointerCancel);
          };
        }

        canvas.on('selection:created', () => {
          syncSelection();
        });
        canvas.on('selection:updated', () => {
          syncSelection();
        });
        canvas.on('selection:cleared', () => {
          setIsTextEditing(false);
          syncSelection();
        });

        canvas.on('text:editing:entered', (opt) => {
          const target = opt.target as Textbox | IText | undefined;
          textBeforeInlineEdit = target?.text ?? '';
          setIsTextEditing(true);
          syncSelection();
        });

        canvas.on('text:editing:exited', (opt) => {
          if (epoch !== canvasEpochRef.current || !isCanvasAlive(canvas)) return;
          const target = opt.target as Textbox | IText | undefined;
          setIsTextEditing(false);
          syncSelection();
          if (target && !isRestoringHistoryRef.current && (target.text ?? '') !== textBeforeInlineEdit) {
            commitSnapshot();
          }
        });

        canvas.on('mouse:dblclick', (opt) => {
          const target = opt.target as ExtendedFabricObject | undefined;
          if (!target || target.sdIsCropOverlay) return;
          if (target instanceof Textbox || target instanceof IText) {
            canvas.setActiveObject(target);
            target.enterEditing();
            target.selectAll();
            setIsTextEditing(true);
            canvas.requestRenderAll();
            syncSelection();
          }
        });

        canvas.on('path:created', (opt) => {
          if (epoch !== canvasEpochRef.current || !isCanvasAlive(canvas)) return;
          const isHighlight = activeToolRef.current === 'highlight';
          const ext = opt.path as ExtendedFabricObject;
          const strokeColor = isHighlight
            ? highlightSettingsRef.current.color
            : brushSettingsRef.current.color;
          const strokeOpacity = isHighlight
            ? clamp(highlightSettingsRef.current.opacity, 0.1, 0.75)
            : clamp(brushSettingsRef.current.opacity, 0.1, 1);

          ext.set({
            stroke: strokeColor,
            opacity: strokeOpacity,
            strokeUniform: true,
            selectable: true,
            evented: true,
          });
          ext.sdId = nextObjectId(isHighlight ? 'hl' : 'br');
          ext.sdKind = isHighlight ? 'highlight' : 'brush';
          applyTouchControlDefaults(ext);
          ext.setCoords();
          canvas.requestRenderAll();
          commitSnapshot();
        });

        canvas.on('object:modified', async (evt) => {
          if (epoch !== canvasEpochRef.current || !isCanvasAlive(canvas)) return;
          const target = evt.target as ExtendedFabricObject | undefined;
          if (target && target.sdIsCropOverlay) {
            return;
          }
          if (target && (target instanceof Textbox || target instanceof IText)) {
            normalizeTextScale(target);
          }
          if (
            target &&
            (target.sdKind === 'blur' || target.sdKind === 'pixelate') &&
            imageMetaRef.current
          ) {
            const redactionSeq = ++redactionSeqRef.current;
            const strength =
              target.sdKind === 'blur'
                ? target.sdIntensity ?? blurSettingsRef.current.intensity
                : target.sdBlockSize ?? pixelateSettingsRef.current.blockSize;
            await updateRedactionPatchStrength(
              canvas,
              target,
              imageMetaRef.current.currentWidth,
              imageMetaRef.current.currentHeight,
              strength,
            );
            if (
              epoch !== canvasEpochRef.current ||
              redactionSeq !== redactionSeqRef.current ||
              !isCanvasAlive(canvas)
            ) {
              return;
            }
          }
          syncSelection();
          commitSnapshot();
        });

        canvas.on('text:changed', () => {
          syncSelection();
        });

        canvas.on('mouse:down:before', (opt: TPointerEventInfo) => {
          const pointerMeta = normalizePointerEvent(opt.e, lastTouchTimestampMs);
          if (!shouldIgnorePointerStart(pointerMeta, activePointerId)) {
            const active = canvas.getActiveObject() as ExtendedFabricObject | undefined;
            activeObjectBeforeDown = active;
            wasTextEditingBeforeDown = Boolean(
              active && (active instanceof Textbox || active instanceof IText) && active.isEditing,
            );
          }
        });

        canvas.on('mouse:down', (opt: TPointerEventInfo) => {
          const pointerMeta = normalizePointerEvent(opt.e, lastTouchTimestampMs);
          if (pointerMeta.pointerType === 'touch') {
            lastTouchTimestampMs = Date.now();
          }
          if (shouldIgnorePointerStart(pointerMeta, activePointerId)) {
            return;
          }
          activePointerId = pointerMeta.pointerId;

          const tool = activeToolRef.current;
          const isPanningRequested = Boolean(
            (isSpacePressedRef.current || isPanModeRef.current) && viewportRef.current,
          );

          // Panning is handled exclusively by viewportRef pointer handlers so scroll never doubles.
          if (isPanningRequested) {
            gestureState = 'panning';
            activeObjectBeforeDown = undefined;
            wasTextEditingBeforeDown = false;
            canvas.selection = false;
            return;
          }

          if (tool === 'eraser') {
            gestureState = 'erasing';
            activeObjectBeforeDown = undefined;
            wasTextEditingBeforeDown = false;
            if (opt.target && !(opt.target as ExtendedFabricObject).sdIsCropOverlay) {
              canvas.remove(opt.target);
              canvas.discardActiveObject();
              canvas.requestRenderAll();
              syncSelection();
              commitSnapshot();
            }
            return;
          }

          const rawTransform = (opt as unknown as { transform?: { corner?: string } }).transform;
          const targetObj = opt.target as ExtendedFabricObject | undefined;
          const currentActive =
            activeObjectBeforeDown ??
            (canvas.getActiveObject() as ExtendedFabricObject | undefined);
          const wasEditing = wasTextEditingBeforeDown;
          activeObjectBeforeDown = undefined;
          wasTextEditingBeforeDown = false;
          const hadActiveSelection = Boolean(currentActive && !currentActive.sdIsCropOverlay);

          const decision = decidePointerDownGesture({
            tool,
            brushMode: brushSettingsRef.current.mode,
            isPanningRequested: false,
            hasActiveTransform: Boolean(rawTransform?.corner),
            transformCorner: rawTransform?.corner,
            hasTarget: Boolean(targetObj),
            isTargetCropOverlay: Boolean(targetObj?.sdIsCropOverlay),
            targetKind: targetObj?.sdKind,
            isTargetAlreadyActive: Boolean(targetObj && currentActive === targetObj),
            hadActiveSelection,
            wasTextEditingBeforeDown: wasEditing,
          });

          gestureState = decision.nextState;

          if (decision.cancelActiveTextEdit) {
            if (currentActive && (currentActive instanceof Textbox || currentActive instanceof IText)) {
              if (currentActive.isEditing) {
                currentActive.exitEditing();
              }
            }
            canvas.discardActiveObject();
            setIsTextEditing(false);
            canvas.requestRenderAll();
            syncSelection();
            activePointerId = null;
            return;
          }

          if (!decision.shouldCreateShape) {
            if (
              decision.shouldSelectTarget &&
              targetObj &&
              !targetObj.sdIsCropOverlay
            ) {
              if (canvas.getActiveObject() !== targetObj) {
                canvas.setActiveObject(targetObj);
                canvas.requestRenderAll();
                syncSelection();
              }
              if (
                decision.editExistingText &&
                (targetObj instanceof Textbox || targetObj instanceof IText)
              ) {
                targetObj.enterEditing();
                setIsTextEditing(true);
              }
            }
            return;
          }

          gestureWasCancelled = false;
          hadActiveSelectionBeforeGesture = hadActiveSelection;
          const pt = opt.scenePoint;
          startX = pt.x;
          startY = pt.y;
          canvas.selection = false;

          const sh = shapeSettingsRef.current;
          const fillVal = sh.fillTransparent ? 'transparent' : sh.fill;

          if (tool === 'text') {
            tempObj = new Rect({
              left: startX,
              top: startY,
              width: 1,
              height: 1,
              originX: 'left',
              originY: 'top',
              fill: 'rgba(37, 99, 235, 0.08)',
              stroke: '#2563eb',
              strokeWidth: 1.5,
              strokeDashArray: [5, 4],
              selectable: false,
              evented: false,
            });
            canvas.add(tempObj);
          } else if (tool === 'rect') {
            tempObj = new Rect({
              left: startX,
              top: startY,
              width: 1,
              height: 1,
              originX: 'left',
              originY: 'top',
              fill: fillVal,
              stroke: sh.stroke,
              strokeWidth: sh.strokeWidth,
              strokeUniform: true,
              rx: sh.cornerRadius,
              ry: sh.cornerRadius,
              opacity: sh.opacity,
              selectable: false,
              evented: false,
            });
            (tempObj as ExtendedFabricObject).sdId = nextObjectId('rect');
            (tempObj as ExtendedFabricObject).sdKind = 'rect';
            applyTouchControlDefaults(tempObj);
            canvas.add(tempObj);
          } else if (tool === 'circle') {
            tempObj = new Circle({
              left: startX,
              top: startY,
              radius: 1,
              originX: 'left',
              originY: 'top',
              fill: fillVal,
              stroke: sh.stroke,
              strokeWidth: sh.strokeWidth,
              strokeUniform: true,
              opacity: sh.opacity,
              selectable: false,
              evented: false,
            });
            (tempObj as ExtendedFabricObject).sdId = nextObjectId('circ');
            (tempObj as ExtendedFabricObject).sdKind = 'circle';
            applyTouchControlDefaults(tempObj);
            canvas.add(tempObj);
          } else if (tool === 'line' || tool === 'arrow') {
            tempObj = new Line([startX, startY, startX, startY], {
              stroke: sh.stroke,
              strokeWidth: Math.max(2, sh.strokeWidth),
              strokeLineCap: 'round',
              strokeUniform: true,
              opacity: sh.opacity,
              selectable: false,
              evented: false,
            });
            (tempObj as ExtendedFabricObject).sdId = nextObjectId(tool);
            (tempObj as ExtendedFabricObject).sdKind = tool;
            applyTouchControlDefaults(tempObj);
            canvas.add(tempObj);
          } else if (tool === 'blur' || tool === 'pixelate') {
            tempObj = new Rect({
              left: startX,
              top: startY,
              width: 1,
              height: 1,
              originX: 'left',
              originY: 'top',
              fill: 'rgba(37, 99, 235, 0.14)',
              stroke: '#2563eb',
              strokeWidth: 1.5,
              strokeDashArray: [5, 4],
              selectable: false,
              evented: false,
            });
            canvas.add(tempObj);
          } else if (tool === 'mark-sensitive') {
            tempObj = new Rect({
              left: startX,
              top: startY,
              width: 1,
              height: 1,
              originX: 'left',
              originY: 'top',
              fill: 'rgba(245, 158, 11, 0.18)',
              stroke: '#d97706',
              strokeWidth: 2,
              strokeDashArray: [6, 4],
              selectable: false,
              evented: false,
            });
            (tempObj as ExtendedFabricObject).sdIsCropOverlay = true;
            canvas.add(tempObj);
          }
        });

        canvas.on('mouse:move', (opt: TPointerEventInfo) => {
          if (gestureState !== 'creating' || !tempObj) return;
          const pt = opt.scenePoint;
          const tool = activeToolRef.current;

          if (
            tool === 'text' ||
            tool === 'rect' ||
            tool === 'blur' ||
            tool === 'pixelate' ||
            tool === 'mark-sensitive'
          ) {
            const left = Math.min(startX, pt.x);
            const top = Math.min(startY, pt.y);
            const width = Math.abs(pt.x - startX);
            const height = Math.abs(pt.y - startY);
            tempObj.set({ left, top, width, height });
            tempObj.setCoords();
          } else if (tool === 'circle') {
            const left = Math.min(startX, pt.x);
            const top = Math.min(startY, pt.y);
            const radius = Math.max(
              2,
              Math.max(Math.abs(pt.x - startX), Math.abs(pt.y - startY)) / 2,
            );
            (tempObj as Circle).set({ left, top, radius });
            tempObj.setCoords();
          } else if (tool === 'line' || tool === 'arrow') {
            (tempObj as Line).set({ x2: pt.x, y2: pt.y });
            tempObj.setCoords();
          }
          canvas.requestRenderAll();
        });

        canvas.on('mouse:up', async (opt: TPointerEventInfo) => {
          activePointerId = null;

          if (gestureState === 'panning') {
            gestureState = 'idle';
            canvas.selection = activeToolRef.current === 'select';
            return;
          }

          if (gestureState !== 'creating' || !tempObj) {
            gestureState = 'idle';
            return;
          }

          gestureState = 'idle';
          const tool = activeToolRef.current;
          const pt = opt.scenePoint;
          const dragW = Math.abs(pt.x - startX);
          const dragH = Math.abs(pt.y - startY);
          const currentZoom = zoomRef.current || 1;
          const meta = imageMetaRef.current;

          const outcome = resolveShapeCreationOnRelease({
            dragWidth: dragW * currentZoom,
            dragHeight: dragH * currentZoom,
            hadActiveSelectionBeforeGesture,
            wasCancelled: gestureWasCancelled,
            minDragThreshold: tool === 'text' && hadActiveSelectionBeforeGesture ? 24 : 10,
          });
          hadActiveSelectionBeforeGesture = false;

          if (
            outcome === 'cancel-and-discard' ||
            outcome === 'deselect-instead-of-duplicate'
          ) {
            canvas.remove(tempObj);
            tempObj = null;
            if (outcome === 'deselect-instead-of-duplicate') {
              canvas.discardActiveObject();
              setIsTextEditing(false);
              syncSelection();
            }
            canvas.requestRenderAll();
            return;
          }

          if (tool === 'text') {
            canvas.remove(tempObj);
            tempObj = null;
            const curMeta = imageMetaRef.current;
            const rawLeft = outcome === 'commit-dragged-shape' ? Math.min(startX, pt.x) : startX;
            const rawTop = outcome === 'commit-dragged-shape' ? Math.min(startY, pt.y) : startY;
            const boxWidth =
              outcome === 'commit-dragged-shape' && dragW >= 48
                ? Math.round(dragW)
                : 220;
            const clampedLeft = curMeta
              ? clamp(Math.round(rawLeft), 8, Math.max(8, curMeta.currentWidth - 100))
              : Math.round(rawLeft);
            const clampedTop = curMeta
              ? clamp(Math.round(rawTop), 8, Math.max(8, curMeta.currentHeight - 36))
              : Math.round(rawTop);

            await ensureFontLoaded(textSettingsRef.current.fontFamily);
            if (epoch !== canvasEpochRef.current || !isCanvasAlive(canvas)) return;
            const tb = createTextObject(
              clampedLeft,
              clampedTop,
              textSettingsRef.current,
              'New text',
              boxWidth,
            );
            canvas.add(tb);
            canvas.setActiveObject(tb);
            if (typeof window !== 'undefined' && window.innerWidth >= 1024) {
              tb.enterEditing();
              tb.selectAll();
              setIsTextEditing(true);
            }
            canvas.requestRenderAll();
            syncSelection();
            commitSnapshot();
            return;
          }

          if (tool === 'arrow') {
            canvas.remove(tempObj);
            const x2 = outcome === 'commit-default-shape' ? startX + 120 : pt.x;
            const y2 = outcome === 'commit-default-shape' ? startY - 60 : pt.y;
            const sh = shapeSettingsRef.current;
            const arrow = createArrowGroup(
              startX,
              startY,
              x2,
              y2,
              sh.stroke,
              Math.max(2, sh.strokeWidth),
              sh.opacity,
            );
            canvas.add(arrow);
            canvas.setActiveObject(arrow);
            tempObj = null;
            syncSelection();
            commitSnapshot();
            return;
          }

          if (tool === 'mark-sensitive') {
            canvas.remove(tempObj);
            tempObj = null;
            if (meta) {
              const regionRect =
                outcome === 'commit-default-shape'
                  ? clampCropRect(
                      {
                        left: Math.round(startX - 90),
                        top: Math.round(startY - 24),
                        width: 180,
                        height: 48,
                      },
                      meta.currentWidth,
                      meta.currentHeight,
                      12,
                    )
                  : clampCropRect(
                      {
                        left: Math.round(Math.min(startX, pt.x)),
                        top: Math.round(Math.min(startY, pt.y)),
                        width: Math.round(dragW),
                        height: Math.round(dragH),
                      },
                      meta.currentWidth,
                      meta.currentHeight,
                      12,
                    );
              const label =
                pendingRegionLabelRef.current.trim() ||
                `Sensitive Area #${sensitiveRegionsRef.current.length + 1}`;
              const nextRegion: SensitiveRegion = {
                id: nextObjectId('sens'),
                label,
                rect: regionRect,
              };
              const nextRegions = [...sensitiveRegionsRef.current, nextRegion];
              sensitiveRegionsRef.current = nextRegions;
              setSensitiveRegions(nextRegions);
              setSafetyModeActive(true);
              setActiveTool('select');
              commitSnapshot(nextRegions);
            }
            return;
          }

          if (tool === 'blur' || tool === 'pixelate') {
            canvas.remove(tempObj);
            tempObj = null;
            if (meta) {
              const defaultW =
                tool === 'blur'
                  ? blurSettingsRef.current.defaultSize
                  : pixelateSettingsRef.current.defaultSize;
              const region =
                outcome === 'commit-default-shape'
                  ? {
                      left: Math.max(0, startX - defaultW / 2),
                      top: Math.max(0, startY - 28),
                      width: defaultW,
                      height: 56,
                    }
                  : {
                      left: Math.min(startX, pt.x),
                      top: Math.min(startY, pt.y),
                      width: dragW,
                      height: dragH,
                    };
              const strength =
                tool === 'blur'
                  ? blurSettingsRef.current.intensity
                  : pixelateSettingsRef.current.blockSize;
              const patch = await createRedactionPatch(
                canvas,
                meta.currentWidth,
                meta.currentHeight,
                region,
                tool,
                strength,
              );
              if (epoch !== canvasEpochRef.current || !isCanvasAlive(canvas)) {
                return;
              }
              canvas.add(patch);
              canvas.setActiveObject(patch);
              syncSelection();
              commitSnapshot();
            }
            return;
          }

          if (outcome === 'commit-default-shape') {
            if (tool === 'rect') {
              tempObj.set({ width: 160, height: 90 });
            } else if (tool === 'circle') {
              (tempObj as Circle).set({ radius: 48 });
            } else if (tool === 'line') {
              (tempObj as Line).set({ x2: startX + 140, y2: startY });
            }
          }

          tempObj.set({ selectable: true, evented: true });
          applyTouchControlDefaults(tempObj);
          tempObj.setCoords();
          canvas.setActiveObject(tempObj);
          tempObj = null;
          canvas.requestRenderAll();
          syncSelection();
          commitSnapshot();
        });

        if (loadSeq === loadSeqRef.current) {
          setIsLoadingImage(false);
        }
      } catch (err) {
        if (loadSeq === loadSeqRef.current) {
          setIsLoadingImage(false);
          setUploadError(
            err instanceof Error
              ? err.message
              : 'The selected image could not be decoded. Please try another PNG, JPG, or WEBP file.',
          );
        }
      }
    },
    [
      bumpCanvasVersion,
      clearExportResult,
      commitSnapshot,
      computeAndApplyFitZoom,
      disposeActiveCanvas,
      syncSelection,
    ],
  );

  // Sync Fabric canvas mode whenever activeTool, isPanMode, or brush settings change
  useEffect(() => {
    const canvas = fabricRef.current;
    if (!canvas) return;

    if (activeTool !== 'crop') {
      removeCropOverlay();
    } else {
      spawnCropOverlay(cropPreset);
    }

    if (canvas.upperCanvasEl) {
      canvas.upperCanvasEl.style.touchAction = 'none';
    }

    if (isPanMode) {
      canvas.isDrawingMode = false;
      canvas.selection = false;
      canvas.skipTargetFind = true;
      canvas.defaultCursor = 'grab';
      canvas.requestRenderAll();
      return;
    }

    canvas.skipTargetFind = false;

    if (activeTool === 'brush') {
      const isDrawMode = brushSettings.mode === 'draw';
      canvas.isDrawingMode = isDrawMode;
      canvas.selection = !isDrawMode;
      if (isDrawMode) {
        configureBrush(
          canvas,
          'brush',
          brushSettings.color,
          brushSettings.size,
          brushSettings.opacity,
          brushSettings.smoothing,
        );
      }
    } else if (activeTool === 'highlight') {
      canvas.isDrawingMode = true;
      canvas.selection = false;
      configureBrush(
        canvas,
        'highlight',
        highlightSettings.color,
        highlightSettings.size,
        highlightSettings.opacity,
        3,
      );
    } else if (activeTool === 'select' || activeTool === 'crop') {
      canvas.isDrawingMode = false;
      canvas.selection = activeTool === 'select';
    } else {
      canvas.isDrawingMode = false;
      canvas.selection = false;
    }

    canvas.defaultCursor =
      activeTool === 'select' || (activeTool === 'brush' && brushSettings.mode === 'select')
        ? 'default'
        : activeTool === 'eraser'
          ? 'not-allowed'
          : activeTool === 'text'
            ? 'text'
            : 'crosshair';
    canvas.requestRenderAll();
  }, [
    activeTool,
    isPanMode,
    brushSettings,
    highlightSettings,
    cropPreset,
    removeCropOverlay,
    spawnCropOverlay,
  ]);

  // Cleanup Fabric instance, DOM listeners & any export Blob URL on unmount
  useEffect(() => {
    return () => {
      loadSeqRef.current += 1;
      canvasEpochRef.current += 1;
      if (canvasDomCleanupRef.current) {
        canvasDomCleanupRef.current();
        canvasDomCleanupRef.current = null;
      }
      if (exportBlobUrlRef.current) {
        URL.revokeObjectURL(exportBlobUrlRef.current);
        exportBlobUrlRef.current = null;
      }
      const oldCanvas = fabricRef.current;
      fabricRef.current = null;
      if (oldCanvas) {
        void safeDisposeCanvas(oldCanvas);
      }
    };
  }, []);

  const handleFileUpload = useCallback(
    async (file: File) => {
      const validation = validateImageFile(file, SITE_CONFIG.maxUploadMb);
      if (!validation.valid) {
        setUploadError(validation.error || 'Invalid image file.');
        return;
      }

      const objectUrl = URL.createObjectURL(file);
      const loadWithFile = async () => {
        try {
          const reader = new FileReader();
          const dataUrl = await new Promise<string>((resolve, reject) => {
            reader.onload = () =>
              typeof reader.result === 'string'
                ? resolve(reader.result)
                : reject(new Error('Could not read file.'));
            reader.onerror = () => reject(new Error('Could not read file.'));
            reader.readAsDataURL(file);
          });
          await loadImageSource(dataUrl, file.name, file.type || 'image/png', file.size);
        } finally {
          URL.revokeObjectURL(objectUrl);
        }
      };

      const hasEdits = history.past.length > 0;
      if (imageMetaRef.current && hasEdits) {
        setPendingConfirm({
          title: 'Replace current screenshot?',
          message:
            'You have unsaved edits on the canvas. Replacing the screenshot will discard your current edits.',
          confirmLabel: 'Replace Image',
          onConfirm: () => {
            setPendingConfirm(null);
            void loadWithFile();
          },
        });
      } else {
        await loadWithFile();
      }
    },
    [history.past.length, loadImageSource],
  );

  const handleBaseInputChange = (e: ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    e.target.value = '';
    if (file) {
      void handleFileUpload(file);
    }
  };

  const handleLoadSample = () => {
    const sampleUrl = createSampleScreenshotDataUrl();
    if (!sampleUrl) {
      setUploadError('Unable to create sample screenshot in this browser.');
      return;
    }
    void loadImageSource(sampleUrl, 'sample-billing-screenshot.png', 'image/png', 184320);
  };

  const handleClearImage = () => {
    const doClear = async () => {
      setPendingConfirm(null);
      loadSeqRef.current += 1;
      await disposeActiveCanvas();
      setImageMeta(null);
      setOriginalDataUrl(null);
      setHistory(createHistoryState<CanvasSnapshot>(35));
      setSelectedInfo({ kind: 'none', opacity: 1, angle: 0 });
      setActiveTool('select');
      setIsPanMode(false);
      setIsTextEditing(false);
      setSafetyModeActive(false);
      setSafetyComparisonView('edited');
      setSensitiveRegions([]);
      sensitiveRegionsRef.current = [];
      clearExportResult();
      setUploadError(null);
      setRuntimeNotice(null);
      bumpCanvasVersion();
    };

    if (history.past.length > 0) {
      setPendingConfirm({
        title: 'Remove uploaded screenshot?',
        message:
          'Clearing the workspace discards your current screenshot and all unsaved edits from browser memory.',
        confirmLabel: 'Remove Image',
        onConfirm: () => {
          void doClear();
        },
      });
    } else {
      void doClear();
    }
  };

  const handleResetEdits = () => {
    if (!originalDataUrl || !imageMeta) return;
    setPendingConfirm({
      title: 'Reset all edits?',
      message:
        'This restores your original uploaded screenshot and removes all added text, drawings, blur boxes, and shapes.',
      confirmLabel: 'Reset Edits',
      onConfirm: () => {
        setPendingConfirm(null);
        void loadImageSource(
          originalDataUrl,
          imageMeta.fileName,
          imageMeta.fileType,
          imageMeta.fileSizeBytes,
        );
      },
    });
  };

  const handleUndo = useCallback(async () => {
    const canvas = fabricRef.current;
    if (!isCanvasAlive(canvas) || isRestoringHistoryRef.current || !canUndo(history)) return;
    const nextHist = undoHistory(history);
    if (!nextHist.present) return;

    const epoch = canvasEpochRef.current;
    if (activeToolRef.current === 'crop') {
      removeCropOverlay();
      setActiveTool('select');
    }

    isRestoringHistoryRef.current = true;
    try {
      const restored = await restoreCanvasSnapshot(canvas, nextHist.present);
      if (!restored || epoch !== canvasEpochRef.current || !isCanvasAlive(canvas)) return;
      const w = nextHist.present.width;
      const h = nextHist.present.height;
      const restoredRegions = nextHist.present.sensitiveRegions || [];
      setImageMeta((prev) => (prev ? { ...prev, currentWidth: w, currentHeight: h } : prev));
      setSensitiveRegions(restoredRegions);
      sensitiveRegionsRef.current = restoredRegions;
      applyViewportZoom(canvas, w, h, zoomRef.current);
      setIsTextEditing(false);
      setHistory(nextHist);
      syncSelection();
      bumpCanvasVersion();
    } finally {
      isRestoringHistoryRef.current = false;
    }
  }, [bumpCanvasVersion, history, removeCropOverlay, syncSelection]);

  const handleRedo = useCallback(async () => {
    const canvas = fabricRef.current;
    if (!isCanvasAlive(canvas) || isRestoringHistoryRef.current || !canRedo(history)) return;
    const nextHist = redoHistory(history);
    if (!nextHist.present) return;

    const epoch = canvasEpochRef.current;
    if (activeToolRef.current === 'crop') {
      removeCropOverlay();
      setActiveTool('select');
    }

    isRestoringHistoryRef.current = true;
    try {
      const restored = await restoreCanvasSnapshot(canvas, nextHist.present);
      if (!restored || epoch !== canvasEpochRef.current || !isCanvasAlive(canvas)) return;
      const w = nextHist.present.width;
      const h = nextHist.present.height;
      const restoredRegions = nextHist.present.sensitiveRegions || [];
      setImageMeta((prev) => (prev ? { ...prev, currentWidth: w, currentHeight: h } : prev));
      setSensitiveRegions(restoredRegions);
      sensitiveRegionsRef.current = restoredRegions;
      applyViewportZoom(canvas, w, h, zoomRef.current);
      setIsTextEditing(false);
      setHistory(nextHist);
      syncSelection();
      bumpCanvasVersion();
    } finally {
      isRestoringHistoryRef.current = false;
    }
  }, [bumpCanvasVersion, history, removeCropOverlay, syncSelection]);

  const setZoomSafe = useCallback((next: number) => {
    const canvas = fabricRef.current;
    const meta = imageMetaRef.current;
    if (!canvas || !meta) return;
    hasManualZoomRef.current = true;
    const clamped = clampZoom(next);
    setZoom(clamped);
    applyViewportZoom(canvas, meta.currentWidth, meta.currentHeight, clamped);
  }, []);

  // Re-fit canvas automatically when viewport size changes unless user chose a manual zoom
  useEffect(() => {
    const vp = viewportRef.current;
    if (!vp || typeof ResizeObserver === 'undefined') return;
    const observer = new ResizeObserver(() => {
      const meta = imageMetaRef.current;
      const canvas = fabricRef.current;
      if (!meta || !isCanvasAlive(canvas) || hasManualZoomRef.current) return;
      computeAndApplyFitZoom(meta.currentWidth, meta.currentHeight);
    });
    observer.observe(vp);
    return () => observer.disconnect();
  }, [computeAndApplyFitZoom]);

  const handleLayerAction = useCallback(
    async (action: 'forward' | 'backward' | 'duplicate' | 'delete') => {
      const canvas = fabricRef.current;
      if (!canvas) return;
      const active = canvas.getActiveObject();
      if (!active || (active as ExtendedFabricObject).sdIsCropOverlay) return;

      if (action === 'delete') {
        const objs = canvas
          .getActiveObjects()
          .filter((o) => !(o as ExtendedFabricObject).sdIsCropOverlay);
        if (objs.length === 0) return;
        objs.forEach((o) => canvas.remove(o));
        canvas.discardActiveObject();
      } else if (action === 'forward') {
        canvas.bringObjectForward(active);
      } else if (action === 'backward') {
        canvas.sendObjectBackwards(active);
      } else if (action === 'duplicate') {
        const cloned = await active.clone();
        cloned.set({
          left: (active.left || 0) + 20,
          top: (active.top || 0) + 20,
        });
        (cloned as ExtendedFabricObject).sdId = nextObjectId('dup');
        (cloned as ExtendedFabricObject).sdKind = (active as ExtendedFabricObject).sdKind;
        canvas.add(cloned);
        canvas.setActiveObject(cloned);
      }

      canvas.requestRenderAll();
      syncSelection();
      commitSnapshot();
    },
    [commitSnapshot, syncSelection],
  );

  // Keyboard shortcuts
  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      const target = e.target as HTMLElement | null;
      const isInput =
        target &&
        (target.tagName === 'INPUT' ||
          target.tagName === 'TEXTAREA' ||
          target.tagName === 'SELECT' ||
          target.isContentEditable);

      const canvas = fabricRef.current;
      const activeObj = canvas?.getActiveObject();
      const isEditingCanvasText =
        activeObj && activeObj instanceof IText && activeObj.isEditing;

      if (e.code === 'Space' && !isInput && !isEditingCanvasText) {
        isSpacePressedRef.current = true;
      }

      if (isInput || isEditingCanvasText) return;

      if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === 'z') {
        e.preventDefault();
        if (e.shiftKey) {
          void handleRedo();
        } else {
          void handleUndo();
        }
        return;
      }

      if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === 'y') {
        e.preventDefault();
        void handleRedo();
        return;
      }

      if (e.key === 'Delete' || e.key === 'Backspace') {
        const active = canvas?.getActiveObject() as ExtendedFabricObject | undefined;
        if (active && !active.sdIsCropOverlay) {
          e.preventDefault();
          void handleLayerAction('delete');
        }
        return;
      }

      if (e.key === '?' || (e.shiftKey && e.key === '/')) {
        setShortcutsOpen((prev) => !prev);
        return;
      }

      if (!imageMetaRef.current) return;

      const key = e.key.toLowerCase();
      const toolKeyMap: Record<string, EditorToolId> = {
        v: 'select',
        t: 'text',
        b: 'brush',
        e: 'eraser',
        u: 'blur',
        p: 'pixelate',
        a: 'arrow',
        l: 'line',
        r: 'rect',
        c: 'circle',
        h: 'highlight',
        x: 'crop',
      };

      if (toolKeyMap[key]) {
        setActiveTool(toolKeyMap[key]);
      } else if (e.key === '=' || e.key === '+') {
        setZoomSafe(zoomRef.current + 0.15);
      } else if (e.key === '-') {
        setZoomSafe(zoomRef.current - 0.15);
      } else if (e.key === '0' && imageMetaRef.current) {
        computeAndApplyFitZoom(
          imageMetaRef.current.currentWidth,
          imageMetaRef.current.currentHeight,
        );
      }
    };

    const onKeyUp = (e: KeyboardEvent) => {
      if (e.code === 'Space') {
        isSpacePressedRef.current = false;
      }
    };

    window.addEventListener('keydown', onKeyDown);
    window.addEventListener('keyup', onKeyUp);
    return () => {
      window.removeEventListener('keydown', onKeyDown);
      window.removeEventListener('keyup', onKeyUp);
    };
  }, [computeAndApplyFitZoom, handleLayerAction, handleRedo, handleUndo, setZoomSafe]);

  const handleSelectTool = (tool: EditorToolId) => {
    const canvas = fabricRef.current;
    if (canvas) {
      const currentActive = canvas.getActiveObject();
      if (currentActive && (currentActive instanceof Textbox || currentActive instanceof IText) && currentActive.isEditing) {
        currentActive.exitEditing();
        setIsTextEditing(false);
      }
      if (tool !== 'select') {
        canvas.discardActiveObject();
        canvas.requestRenderAll();
        syncSelection();
      }
    }
    setIsPanMode(false);
    setActiveTool(tool);
    if (
      window.innerWidth < 1024 &&
      (tool === 'sticker' || tool === 'crop' || tool === 'image')
    ) {
      setMobileInspectorOpen(true);
    }
  };

  const handleEnterTextEdit = () => {
    const canvas = fabricRef.current;
    if (!canvas) return;
    const active = canvas.getActiveObject();
    if (active && (active instanceof Textbox || active instanceof IText)) {
      active.enterEditing();
      active.selectAll();
      setIsTextEditing(true);
      canvas.requestRenderAll();
      syncSelection();
    }
  };

  const handleExitTextEdit = () => {
    const canvas = fabricRef.current;
    if (!canvas) return;
    const active = canvas.getActiveObject();
    if (active && (active instanceof Textbox || active instanceof IText) && active.isEditing) {
      active.exitEditing();
      setIsTextEditing(false);
      canvas.requestRenderAll();
      syncSelection();
      commitSnapshot();
    } else {
      setIsTextEditing(false);
    }
  };

  const handleUpdateTextSettings = async (patch: Partial<TextSettings>, textContent?: string) => {
    setTextSettings((prev) => ({ ...prev, ...patch }));
    const canvas = fabricRef.current;
    if (!canvas) return;
    const active = canvas.getActiveObject();
    if (active && (active instanceof Textbox || active instanceof IText)) {
      if (active.isEditing) {
        active.exitEditing();
        setIsTextEditing(false);
      }
      if (patch.fontFamily) {
        await ensureFontLoaded(patch.fontFamily);
      }
      if (typeof textContent === 'string') {
        active.set('text', textContent);
      }
      Object.entries(patch).forEach(([k, v]) => {
        if (k === 'backgroundColor') {
          active.set('backgroundColor', v || undefined);
        } else {
          active.set(k as keyof Textbox, v as never);
        }
      });
      active.setCoords();
      canvas.requestRenderAll();
      syncSelection();
      commitSnapshot();
    }
  };

  const handleAddCenteredText = async () => {
    const canvas = fabricRef.current;
    const meta = imageMetaRef.current;
    if (!canvas || !meta) return;
    await ensureFontLoaded(textSettings.fontFamily);
    const tb = createTextObject(
      Math.max(20, Math.round(meta.currentWidth / 2 - 110)),
      Math.max(20, Math.round(meta.currentHeight / 2 - 20)),
      textSettings,
      'New text',
      220,
    );
    canvas.add(tb);
    canvas.setActiveObject(tb);
    if (typeof window !== 'undefined' && window.innerWidth >= 1024) {
      tb.enterEditing();
      tb.selectAll();
      setIsTextEditing(true);
    }
    canvas.requestRenderAll();
    syncSelection();
    commitSnapshot();
  };

  const handleUpdateBrushSettings = (patch: Partial<BrushSettings>) => {
    const next = { ...brushSettings, ...patch };
    setBrushSettings(next);
    if (patch.mode === 'draw') {
      const canvas = fabricRef.current;
      if (canvas && canvas.getActiveObject()) {
        canvas.discardActiveObject();
        canvas.requestRenderAll();
        syncSelection();
      }
    }
  };

  const handleUpdatePathSettings = (patch: Partial<PathSettings>) => {
    const canvas = fabricRef.current;
    if (!canvas) return;
    const active = canvas.getActiveObject() as ExtendedFabricObject | undefined;
    if (!active) return;

    const pathKind = active.sdKind === 'highlight' ? 'highlight' : 'brush';
    if (pathKind === 'highlight') {
      setHighlightSettings((prev) => ({
        ...prev,
        ...(patch.color ? { color: patch.color } : {}),
        ...(typeof patch.size === 'number' ? { size: patch.size } : {}),
        ...(typeof patch.opacity === 'number' ? { opacity: patch.opacity } : {}),
      }));
    } else {
      setBrushSettings((prev) => ({
        ...prev,
        ...(patch.color ? { color: patch.color } : {}),
        ...(typeof patch.size === 'number' ? { size: patch.size } : {}),
        ...(typeof patch.opacity === 'number' ? { opacity: patch.opacity } : {}),
      }));
    }

    if (typeof patch.color === 'string') {
      active.set('stroke', patch.color);
    }
    if (typeof patch.size === 'number') {
      active.set('strokeWidth', Math.max(1, patch.size));
    }
    if (typeof patch.opacity === 'number') {
      active.set('opacity', clamp(patch.opacity, 0.1, 1));
    }
    active.set('dirty', true);
    active.setCoords();
    canvas.requestRenderAll();
    syncSelection();
    commitSnapshot();
  };

  const handleClearBrushStrokes = () => {
    const canvas = fabricRef.current;
    if (!canvas) return;
    const brushPaths = canvas
      .getObjects()
      .filter((o) => (o as ExtendedFabricObject).sdKind === 'brush');
    if (brushPaths.length === 0) return;
    brushPaths.forEach((p) => canvas.remove(p));
    canvas.discardActiveObject();
    canvas.requestRenderAll();
    syncSelection();
    commitSnapshot();
  };

  const handleSwitchToSelectMode = () => {
    handleExitTextEdit();
    setIsPanMode(false);
    setActiveTool('select');
  };

  const handleUpdateShapeSettings = (patch: Partial<ShapeSettings>) => {
    const next = { ...shapeSettings, ...patch };
    setShapeSettings(next);

    const canvas = fabricRef.current;
    if (!canvas) return;
    const active = canvas.getActiveObject();
    if (!active) return;

    if (active instanceof Group) {
      active.getObjects().forEach((child) => {
        if (child instanceof Line) {
          child.set({
            stroke: next.stroke,
            strokeWidth: Math.max(2, next.strokeWidth),
            dirty: true,
          });
        } else {
          child.set({ fill: next.stroke, dirty: true });
        }
      });
      active.set({ opacity: next.opacity, angle: next.angle, dirty: true });
    } else if (active instanceof Rect || active instanceof Circle || active instanceof Line) {
      if (active instanceof Rect || active instanceof Circle) {
        active.set({
          fill: next.fillTransparent ? 'transparent' : next.fill,
          stroke: next.stroke,
          strokeWidth: next.strokeWidth,
          opacity: next.opacity,
          angle: next.angle,
        });
        if (active instanceof Rect) {
          active.set({ rx: next.cornerRadius, ry: next.cornerRadius });
        }
      } else {
        active.set({
          stroke: next.stroke,
          strokeWidth: Math.max(2, next.strokeWidth),
          opacity: next.opacity,
          angle: next.angle,
        });
      }
    }
    active.setCoords();
    canvas.requestRenderAll();
    syncSelection();
    commitSnapshot();
  };

  const handleUpdateBlurSettings = async (patch: Partial<BlurSettings>) => {
    const next = { ...blurSettings, ...patch };
    setBlurSettings(next);

    const canvas = fabricRef.current;
    const meta = imageMetaRef.current;
    if (!isCanvasAlive(canvas) || !meta) return;
    const active = canvas.getActiveObject() as ExtendedFabricObject | undefined;
    if (active && active.sdKind === 'blur' && typeof patch.intensity === 'number') {
      const epoch = canvasEpochRef.current;
      const redactionSeq = ++redactionSeqRef.current;
      await updateRedactionPatchStrength(
        canvas,
        active,
        meta.currentWidth,
        meta.currentHeight,
        patch.intensity,
      );
      if (
        epoch !== canvasEpochRef.current ||
        redactionSeq !== redactionSeqRef.current ||
        !isCanvasAlive(canvas)
      ) {
        return;
      }
      syncSelection();
      commitSnapshot();
    }
  };

  const handleUpdatePixelateSettings = async (patch: Partial<PixelateSettings>) => {
    const next = { ...pixelateSettings, ...patch };
    setPixelateSettings(next);

    const canvas = fabricRef.current;
    const meta = imageMetaRef.current;
    if (!isCanvasAlive(canvas) || !meta) return;
    const active = canvas.getActiveObject() as ExtendedFabricObject | undefined;
    if (active && active.sdKind === 'pixelate' && typeof patch.blockSize === 'number') {
      const epoch = canvasEpochRef.current;
      const redactionSeq = ++redactionSeqRef.current;
      await updateRedactionPatchStrength(
        canvas,
        active,
        meta.currentWidth,
        meta.currentHeight,
        patch.blockSize,
      );
      if (
        epoch !== canvasEpochRef.current ||
        redactionSeq !== redactionSeqRef.current ||
        !isCanvasAlive(canvas)
      ) {
        return;
      }
      syncSelection();
      commitSnapshot();
    }
  };

  const handleAddCenteredRedaction = async (mode: 'blur' | 'pixelate') => {
    const canvas = fabricRef.current;
    const meta = imageMetaRef.current;
    if (!isCanvasAlive(canvas) || !meta) return;
    const epoch = canvasEpochRef.current;
    const width = mode === 'blur' ? blurSettings.defaultSize : pixelateSettings.defaultSize;
    const height =
      mode === 'blur'
        ? (blurSettings.defaultHeight ?? 56)
        : (pixelateSettings.defaultHeight ?? 56);
    const region = clampCropRect(
      {
        left: Math.round(meta.currentWidth / 2 - width / 2),
        top: Math.round(meta.currentHeight / 2 - height / 2),
        width,
        height,
      },
      meta.currentWidth,
      meta.currentHeight,
      16,
    );
    const strength = mode === 'blur' ? blurSettings.intensity : pixelateSettings.blockSize;
    const patch = await createRedactionPatch(
      canvas,
      meta.currentWidth,
      meta.currentHeight,
      region,
      mode,
      strength,
    );
    if (epoch !== canvasEpochRef.current || !isCanvasAlive(canvas)) return;
    canvas.add(patch);
    canvas.setActiveObject(patch);
    setActiveTool('select');
    syncSelection();
    commitSnapshot();
  };

  const handleApplyCrop = () => {
    const canvas = fabricRef.current;
    const meta = imageMetaRef.current;
    const overlay = cropOverlayRef.current;
    if (!canvas || !meta || !overlay) return;

    const clamped = clampCropRect(
      {
        left: overlay.left || 0,
        top: overlay.top || 0,
        width: overlay.getScaledWidth(),
        height: overlay.getScaledHeight(),
      },
      meta.currentWidth,
      meta.currentHeight,
    );

    removeCropOverlay();

    const bg = canvas.backgroundImage as FabricImage | undefined;
    if (bg) {
      bg.set({
        left: (bg.left || 0) - clamped.left,
        top: (bg.top || 0) - clamped.top,
      });
    }

    canvas.getObjects().forEach((obj) => {
      obj.set({
        left: (obj.left || 0) - clamped.left,
        top: (obj.top || 0) - clamped.top,
      });
      obj.setCoords();
    });

    const nextMeta: ImageMetadata = {
      ...meta,
      currentWidth: clamped.width,
      currentHeight: clamped.height,
    };
    const nextRegions = transformRegionsOnCrop(
      sensitiveRegionsRef.current,
      clamped,
      clamped.width,
      clamped.height,
    );
    sensitiveRegionsRef.current = nextRegions;
    setSensitiveRegions(nextRegions);
    setImageMeta(nextMeta);
    imageMetaRef.current = nextMeta;

    computeAndApplyFitZoom(clamped.width, clamped.height);
    setActiveTool('select');
    commitSnapshot(nextRegions);
  };

  const handleTransformImage = async (
    mode: 'rotate-left' | 'rotate-right' | 'flip-h' | 'flip-v',
  ) => {
    const canvas = fabricRef.current;
    const meta = imageMetaRef.current;
    if (!isCanvasAlive(canvas) || !meta) return;

    const epoch = canvasEpochRef.current;
    removeCropOverlay();
    try {
      const transformed = await transformFlattenedCanvas(
        canvas,
        meta.currentWidth,
        meta.currentHeight,
        mode,
      );
      if (epoch !== canvasEpochRef.current || !isCanvasAlive(canvas)) return;
      canvas.remove(...canvas.getObjects());
      const bgImg = await loadImageFromDataUrl(transformed.dataUrl);
      if (epoch !== canvasEpochRef.current || !isCanvasAlive(canvas)) return;
      canvas.backgroundImage = bgImg;

      const nextMeta: ImageMetadata = {
        ...meta,
        currentWidth: transformed.width,
        currentHeight: transformed.height,
      };
      // Reset manual safety markers after whole-canvas rotation/flip to prevent misaligned overlays
      sensitiveRegionsRef.current = [];
      setSensitiveRegions([]);
      setImageMeta(nextMeta);
      imageMetaRef.current = nextMeta;
      computeAndApplyFitZoom(transformed.width, transformed.height);
      setActiveTool('select');
      syncSelection();
      commitSnapshot([]);
    } catch {
      setRuntimeNotice('Unable to transform image in this browser session.');
    }
  };

  const handleResizeImage = (targetW: number, targetH: number) => {
    const canvas = fabricRef.current;
    const meta = imageMetaRef.current;
    if (!canvas || !meta) return;

    const newW = Math.max(32, Math.min(6000, Math.round(targetW)));
    const newH = Math.max(32, Math.min(6000, Math.round(targetH)));
    const sx = newW / meta.currentWidth;
    const sy = newH / meta.currentHeight;

    removeCropOverlay();

    const bg = canvas.backgroundImage;
    if (bg) {
      bg.set({
        left: (bg.left || 0) * sx,
        top: (bg.top || 0) * sy,
        scaleX: (bg.scaleX || 1) * sx,
        scaleY: (bg.scaleY || 1) * sy,
      });
    }

    canvas.getObjects().forEach((obj) => {
      obj.set({
        left: (obj.left || 0) * sx,
        top: (obj.top || 0) * sy,
        scaleX: (obj.scaleX || 1) * sx,
        scaleY: (obj.scaleY || 1) * sy,
      });
      obj.setCoords();
    });

    const nextMeta: ImageMetadata = {
      ...meta,
      currentWidth: newW,
      currentHeight: newH,
    };
    const nextRegions = transformRegionsOnResize(
      sensitiveRegionsRef.current,
      sx,
      sy,
      newW,
      newH,
    );
    sensitiveRegionsRef.current = nextRegions;
    setSensitiveRegions(nextRegions);
    setImageMeta(nextMeta);
    imageMetaRef.current = nextMeta;
    computeAndApplyFitZoom(newW, newH);
    setActiveTool('select');
    commitSnapshot(nextRegions);
  };

  const handleInsertOverlayFile = async (e: ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    e.target.value = '';
    if (!file) return;

    const validation = validateImageFile(file, SITE_CONFIG.maxUploadMb);
    if (!validation.valid) {
      setRuntimeNotice(validation.error || 'Unsupported overlay image.');
      return;
    }

    const canvas = fabricRef.current;
    const meta = imageMetaRef.current;
    if (!isCanvasAlive(canvas) || !meta) return;

    const epoch = canvasEpochRef.current;
    try {
      const reader = new FileReader();
      const dataUrl = await new Promise<string>((resolve, reject) => {
        reader.onload = () =>
          typeof reader.result === 'string'
            ? resolve(reader.result)
            : reject(new Error('Read error'));
        reader.onerror = () => reject(new Error('Read error'));
        reader.readAsDataURL(file);
      });
      const overlayImg = await loadImageFromDataUrl(dataUrl);
      if (epoch !== canvasEpochRef.current || !isCanvasAlive(canvas)) return;
      const maxDim = Math.min(meta.currentWidth, meta.currentHeight) * 0.45;
      const scale = Math.min(
        1,
        maxDim / Math.max(overlayImg.width || 1, overlayImg.height || 1),
      );
      overlayImg.set({
        left: Math.round(meta.currentWidth / 2 - ((overlayImg.width || 100) * scale) / 2),
        top: Math.round(meta.currentHeight / 2 - ((overlayImg.height || 100) * scale) / 2),
        scaleX: scale,
        scaleY: scale,
      });
      (overlayImg as ExtendedFabricObject).sdId = nextObjectId('img');
      (overlayImg as ExtendedFabricObject).sdKind = 'image';
      applyTouchControlDefaults(overlayImg);
      canvas.add(overlayImg);
      canvas.setActiveObject(overlayImg);
      setActiveTool('select');
      syncSelection();
      commitSnapshot();
    } catch {
      setRuntimeNotice('Could not insert the selected overlay image.');
    }
  };

  const handleInsertSticker = async (svg: string) => {
    const canvas = fabricRef.current;
    const meta = imageMetaRef.current;
    if (!isCanvasAlive(canvas) || !meta) return;
    const epoch = canvasEpochRef.current;
    try {
      const sticker = await createStickerFromSvg(svg);
      if (epoch !== canvasEpochRef.current || !isCanvasAlive(canvas)) return;
      sticker.set({
        left: Math.round(meta.currentWidth / 2 - 40),
        top: Math.round(meta.currentHeight / 2 - 40),
      });
      canvas.add(sticker);
      canvas.setActiveObject(sticker);
      setActiveTool('select');
      setMobileInspectorOpen(false);
      syncSelection();
      commitSnapshot();
    } catch {
      setRuntimeNotice('Unable to place sticker on canvas.');
    }
  };

  const handleClearAllAnnotations = () => {
    const canvas = fabricRef.current;
    if (!canvas) return;
    const objs = canvas
      .getObjects()
      .filter((o) => !(o as ExtendedFabricObject).sdIsCropOverlay);
    if (objs.length === 0) return;
    canvas.remove(...objs);
    canvas.discardActiveObject();
    canvas.requestRenderAll();
    syncSelection();
    commitSnapshot();
  };

  // Redaction Safety Mode Actions & Derived Status
  const safetyRegionStatuses = useMemo(() => {
    void canvasVersion;
    const boxes = getRedactionCoverBoxes(fabricRef.current);
    return evaluateAllSensitiveRegions(sensitiveRegions, boxes);
  }, [sensitiveRegions, canvasVersion]);

  const uncoveredSensitiveCount = useMemo(
    () => safetyRegionStatuses.filter((s) => !s.covered).length,
    [safetyRegionStatuses],
  );

  const canvasObjectCount = useMemo(() => {
    void canvasVersion;
    const canvas = fabricRef.current;
    if (!isCanvasAlive(canvas)) return 0;
    return canvas.getObjects().filter((o) => !(o as ExtendedFabricObject).sdIsCropOverlay).length;
  }, [canvasVersion]);

  const handleToggleSafetyMode = () => {
    if (!imageMetaRef.current) return;
    setSafetyModeActive((prev) => {
      const next = !prev;
      if (next) {
        setSafetyComparisonView('edited');
        if (window.innerWidth < 1024) {
          setMobileInspectorOpen(true);
        }
      } else {
        setSafetyComparisonView('edited');
        if (activeToolRef.current === 'mark-sensitive') {
          setActiveTool('select');
        }
      }
      return next;
    });
  };

  const handleStartMarkSensitive = (label: string) => {
    pendingRegionLabelRef.current = label;
    setIsPanMode(false);
    setSafetyModeActive(true);
    setSafetyComparisonView('edited');
    setActiveTool('mark-sensitive');
    if (window.innerWidth < 1024) {
      setMobileInspectorOpen(false);
    }
    setRuntimeNotice('Drag across the screenshot canvas to mark the sensitive region.');
  };

  const handleAddCenteredSensitiveRegion = (label: string) => {
    const canvas = fabricRef.current;
    const meta = imageMetaRef.current;
    if (!isCanvasAlive(canvas) || !meta) return;
    const boxW = Math.min(220, Math.max(80, Math.round(meta.currentWidth * 0.28)));
    const boxH = Math.min(72, Math.max(36, Math.round(meta.currentHeight * 0.1)));
    const regionRect = clampCropRect(
      {
        left: Math.round(meta.currentWidth / 2 - boxW / 2),
        top: Math.round(meta.currentHeight / 2 - boxH / 2),
        width: boxW,
        height: boxH,
      },
      meta.currentWidth,
      meta.currentHeight,
      12,
    );
    const nextRegion: SensitiveRegion = {
      id: nextObjectId('sens'),
      label: label.trim() || `Sensitive Area #${sensitiveRegionsRef.current.length + 1}`,
      rect: regionRect,
    };
    const nextRegions = [...sensitiveRegionsRef.current, nextRegion];
    sensitiveRegionsRef.current = nextRegions;
    setSensitiveRegions(nextRegions);
    setSafetyModeActive(true);
    setSafetyComparisonView('edited');
    commitSnapshot(nextRegions);
  };

  const handleCoverSensitiveRegion = async (regionId: string, method: RedactionCoverMethod) => {
    const canvas = fabricRef.current;
    const meta = imageMetaRef.current;
    const region = sensitiveRegionsRef.current.find((r) => r.id === regionId);
    if (!isCanvasAlive(canvas) || !meta || !region) return;

    const epoch = canvasEpochRef.current;
    setSafetyComparisonView('edited');

    if (method === 'solid') {
      const solidRect = new Rect({
        left: region.rect.left,
        top: region.rect.top,
        width: region.rect.width,
        height: region.rect.height,
        originX: 'left',
        originY: 'top',
        fill: '#0f172a',
        stroke: '#0f172a',
        strokeWidth: 0,
        rx: 4,
        ry: 4,
        opacity: 1,
      });
      (solidRect as ExtendedFabricObject).sdId = nextObjectId('solid');
      (solidRect as ExtendedFabricObject).sdKind = 'rect';
      applyTouchControlDefaults(solidRect);
      canvas.add(solidRect);
      canvas.discardActiveObject();
      canvas.requestRenderAll();
      syncSelection();
      commitSnapshot();
      return;
    }

    const strength =
      method === 'blur' ? blurSettingsRef.current.intensity : pixelateSettingsRef.current.blockSize;
    const patch = await createRedactionPatch(
      canvas,
      meta.currentWidth,
      meta.currentHeight,
      region.rect,
      method,
      strength,
    );
    if (epoch !== canvasEpochRef.current || !isCanvasAlive(canvas)) return;
    canvas.add(patch);
    canvas.discardActiveObject();
    canvas.requestRenderAll();
    syncSelection();
    commitSnapshot();
  };

  const handleRemoveSensitiveRegion = (regionId: string) => {
    const nextRegions = sensitiveRegionsRef.current.filter((r) => r.id !== regionId);
    sensitiveRegionsRef.current = nextRegions;
    setSensitiveRegions(nextRegions);
    commitSnapshot(nextRegions);
  };

  const handleExport = async (options: ExportOptions) => {
    const canvas = fabricRef.current;
    const meta = imageMetaRef.current;
    if (!isCanvasAlive(canvas) || !meta) {
      setExportError('No active edited screenshot found to export.');
      return;
    }

    setIsExporting(true);
    setExportError(null);
    clearExportResult();

    try {
      const payload = await exportCanvasPayload(
        canvas,
        meta.currentWidth,
        meta.currentHeight,
        options,
      );
      const fileName = getExportFileName(meta.fileName, options.format);
      const blobUrl = URL.createObjectURL(payload.blob);
      exportBlobUrlRef.current = blobUrl;

      const ua = typeof navigator !== 'undefined' ? navigator.userAgent : '';
      const isIOS =
        /iPad|iPhone|iPod/.test(ua) ||
        (typeof navigator !== 'undefined' &&
          navigator.platform === 'MacIntel' &&
          navigator.maxTouchPoints > 1);

      if (!isIOS) {
        const link = document.createElement('a');
        link.download = fileName;
        link.href = blobUrl;
        link.rel = 'noopener';
        document.body.appendChild(link);
        link.click();
        document.body.removeChild(link);
      }

      setExportResult({
        fileName,
        dataUrl: payload.dataUrl,
        blobUrl,
        mimeType: payload.mimeType,
        width: payload.width,
        height: payload.height,
        sizeBytes: payload.blob.size,
        isRestrictedMobileDownload: isIOS,
      });
    } catch (err) {
      setExportError(
        err instanceof Error && err.message
          ? `Export failed: ${err.message}`
          : 'Export failed in this browser session. Try reducing canvas dimensions or exporting as JPG.',
      );
    } finally {
      setIsExporting(false);
    }
  };

  const handleViewportPointerDown = (e: ReactPointerEvent<HTMLDivElement>) => {
    if (!isPanMode && !isSpacePressedRef.current) return;
    const vp = viewportRef.current;
    if (!vp) return;
    viewportPanDragRef.current = {
      pointerId: e.pointerId,
      lastX: e.clientX,
      lastY: e.clientY,
    };
    try {
      e.currentTarget.setPointerCapture(e.pointerId);
    } catch {
      // Ignore synthetic events without pointer capture support
    }
  };

  const handleViewportPointerMove = (e: ReactPointerEvent<HTMLDivElement>) => {
    const drag = viewportPanDragRef.current;
    const vp = viewportRef.current;
    if (!drag || !vp || drag.pointerId !== e.pointerId) return;
    vp.scrollLeft -= e.clientX - drag.lastX;
    vp.scrollTop -= e.clientY - drag.lastY;
    drag.lastX = e.clientX;
    drag.lastY = e.clientY;
  };

  const handleViewportPointerUp = (e: ReactPointerEvent<HTMLDivElement>) => {
    const drag = viewportPanDragRef.current;
    if (!drag || drag.pointerId !== e.pointerId) return;
    viewportPanDragRef.current = null;
    try {
      e.currentTarget.releasePointerCapture(e.pointerId);
    } catch {
      // Safe to ignore
    }
  };

  return (
    <section
      aria-label="Screenshot editing workspace"
      data-testid="editor-workspace"
      data-has-image={imageMeta ? 'true' : 'false'}
      data-active-tool={activeTool}
      data-object-count={canvasObjectCount}
      className="sd-workspace-height flex flex-col min-h-[260px] sm:min-h-[340px] lg:min-h-[540px] overflow-hidden rounded-xl border border-slate-200 bg-slate-100 shadow-xs dark:border-slate-800 dark:bg-slate-900"
    >
      {/* Hidden File Inputs */}
      <input
        ref={baseFileInputRef}
        type="file"
        accept=".png,.jpg,.jpeg,.webp,image/png,image/jpeg,image/webp"
        onChange={handleBaseInputChange}
        className="hidden"
        aria-hidden="true"
      />
      <input
        ref={overlayFileInputRef}
        type="file"
        accept=".png,.jpg,.jpeg,.webp,image/png,image/jpeg,image/webp"
        onChange={handleInsertOverlayFile}
        className="hidden"
        aria-hidden="true"
      />

      {/* Top Action Toolbar */}
      <EditorTopBar
        hasImage={Boolean(imageMeta)}
        canUndo={canUndo(history)}
        canRedo={canRedo(history)}
        zoom={zoom}
        isPanMode={isPanMode}
        safetyModeActive={safetyModeActive}
        uncoveredSensitiveCount={uncoveredSensitiveCount}
        markedSensitiveCount={sensitiveRegions.length}
        onUploadClick={() => baseFileInputRef.current?.click()}
        onClearImage={handleClearImage}
        onUndo={() => void handleUndo()}
        onRedo={() => void handleRedo()}
        onZoomIn={() => setZoomSafe(zoom + 0.15)}
        onZoomOut={() => setZoomSafe(zoom - 0.15)}
        onZoomFit={() => {
          hasManualZoomRef.current = false;
          if (imageMeta) {
            computeAndApplyFitZoom(imageMeta.currentWidth, imageMeta.currentHeight);
          }
        }}
        onZoomActual={() => setZoomSafe(1)}
        onTogglePanMode={() => setIsPanMode((prev) => !prev)}
        onToggleSafetyMode={handleToggleSafetyMode}
        onResetCanvas={handleResetEdits}
        onOpenShortcuts={() => setShortcutsOpen(true)}
        onOpenExport={() => {
          setExportError(null);
          clearExportResult();
          setExportModalOpen(true);
        }}
      />

      {safetyModeActive && imageMeta && (
        <div
          data-testid="safety-mode-banner"
          className="flex flex-wrap items-center justify-between gap-2 border-b border-amber-200 bg-amber-50 px-3 py-1.5 text-xs text-amber-900 sm:px-4 dark:border-amber-900/60 dark:bg-amber-950/50 dark:text-amber-200"
        >
          <div className="flex items-center gap-2 min-w-0">
            <ShieldCheck className="h-4 w-4 shrink-0 text-amber-600 dark:text-amber-400" />
            <span className="font-semibold">Redaction Safety Mode</span>
            <span className="hidden sm:inline text-amber-800 dark:text-amber-300">
              · {uncoveredSensitiveCount > 0
                ? `${uncoveredSensitiveCount} area${uncoveredSensitiveCount === 1 ? '' : 's'} still uncovered`
                : sensitiveRegions.length > 0
                  ? 'All marked sensitive regions covered'
                  : 'Mark areas to check before exporting'}
            </span>
          </div>
          <div className="flex items-center gap-1.5">
            <button
              type="button"
              onClick={() => handleStartMarkSensitive(pendingRegionLabelRef.current)}
              className="rounded-md bg-amber-600 px-2.5 py-1 text-[11px] font-semibold text-white hover:bg-amber-700 cursor-pointer"
            >
              Mark Area
            </button>
            <button
              type="button"
              onClick={() => {
                setSafetyModeActive(false);
                setSafetyComparisonView('edited');
                if (activeTool === 'mark-sensitive') setActiveTool('select');
              }}
              className="rounded-md border border-amber-300 bg-white px-2.5 py-1 text-[11px] font-semibold text-amber-900 hover:bg-amber-100 cursor-pointer dark:border-amber-800 dark:bg-slate-900 dark:text-amber-200"
            >
              Exit Safety Mode
            </button>
          </div>
        </div>
      )}

      {runtimeNotice && (
        <div
          role="alert"
          className="flex items-center justify-between border-b border-amber-200 bg-amber-50 px-4 py-2 text-xs text-amber-800 dark:border-amber-900/60 dark:bg-amber-950/40 dark:text-amber-200"
        >
          <div className="flex items-center gap-2">
            <AlertCircle className="h-4 w-4 shrink-0" />
            <span>{runtimeNotice}</span>
          </div>
          <button
            type="button"
            onClick={() => setRuntimeNotice(null)}
            aria-label="Dismiss notice"
            className="cursor-pointer"
          >
            <X className="h-3.5 w-3.5" />
          </button>
        </div>
      )}

      {/* Main 3-Pane Workspace */}
      <div className="relative flex min-h-0 min-w-0 flex-1 flex-col md:flex-row">
        {/* Desktop Left Sidebar */}
        <ToolSidebar
          activeTool={activeTool}
          disabled={!imageMeta}
          onSelectTool={handleSelectTool}
        />

        {/* Center Canvas Viewport Wrapper */}
        <div className="relative flex min-h-0 min-w-0 flex-1 flex-col">
          {/* Contextual Tool Action Strip for Text & Brush Modes */}
          {imageMeta &&
            (activeTool === 'text' ||
              activeTool === 'brush' ||
              selectedInfo.kind === 'text' ||
              selectedInfo.kind === 'path') && (
              <div
                data-testid="canvas-contextual-bar"
                className="flex h-[40px] min-h-[40px] shrink-0 flex-nowrap items-center justify-between gap-2 overflow-x-auto border-b border-slate-200 bg-white/95 px-2.5 sm:px-3 text-[11px] dark:border-slate-800 dark:bg-slate-950/95"
              >
                {activeTool === 'text' || selectedInfo.kind === 'text' ? (
                  <>
                    <div className="flex min-w-0 items-center gap-1.5 text-slate-600 dark:text-slate-300">
                      <Type className="h-3.5 w-3.5 shrink-0 text-blue-600 dark:text-blue-400" />
                      <span className="truncate font-medium">
                        {isTextEditing
                          ? 'Typing inside text box'
                          : selectedInfo.kind === 'text'
                            ? 'Text selected'
                            : 'Tap canvas to add text'}
                      </span>
                      {selectedInfo.kind === 'text' && !isTextEditing && (
                        <span className="hidden sm:inline whitespace-nowrap text-slate-400 dark:text-slate-500">
                          · drag to move, corners to resize
                        </span>
                      )}
                    </div>
                    <div className="flex shrink-0 items-center gap-1.5 whitespace-nowrap">
                      {selectedInfo.kind === 'text' &&
                        (isTextEditing ? (
                          <button
                            type="button"
                            onClick={handleExitTextEdit}
                            data-testid="done-typing-btn"
                            className="inline-flex items-center gap-1 rounded-md bg-emerald-600 px-2.5 py-1 font-semibold text-white hover:bg-emerald-700 cursor-pointer"
                          >
                            <Check className="h-3 w-3" />
                            <span>Done Typing</span>
                          </button>
                        ) : (
                          <button
                            type="button"
                            onClick={handleEnterTextEdit}
                            data-testid="edit-text-btn"
                            className="inline-flex items-center gap-1 rounded-md bg-blue-600 px-2.5 py-1 font-semibold text-white hover:bg-blue-700 cursor-pointer"
                          >
                            <Type className="h-3 w-3" />
                            <span>Edit Text</span>
                          </button>
                        ))}
                      {activeTool !== 'select' && (
                        <button
                          type="button"
                          onClick={handleSwitchToSelectMode}
                          data-testid="switch-to-select-btn"
                          className="inline-flex items-center gap-1 rounded-md border border-slate-300 bg-white px-2 py-1 font-semibold text-slate-700 hover:bg-slate-50 cursor-pointer dark:border-slate-700 dark:bg-slate-900 dark:text-slate-200 dark:hover:bg-slate-800"
                        >
                          <MousePointer2 className="h-3 w-3" />
                          <span className="hidden sm:inline">Select Mode</span>
                          <span className="sm:hidden">Select</span>
                        </button>
                      )}
                    </div>
                  </>
                ) : (
                  <>
                    <div className="hidden sm:flex min-w-0 items-center gap-1.5 text-slate-600 dark:text-slate-300">
                      <Pencil className="h-3.5 w-3.5 shrink-0 text-blue-600 dark:text-blue-400" />
                      <span className="truncate font-medium">
                        {activeTool === 'brush' && brushSettings.mode === 'draw'
                          ? 'Brush Draw Mode'
                          : 'Select Strokes'}
                      </span>
                    </div>
                    <div className="flex w-full sm:w-auto shrink-0 flex-nowrap items-center justify-between sm:justify-end gap-1.5 whitespace-nowrap">
                      {activeTool === 'brush' && (
                        <div className="inline-flex items-center rounded-md border border-slate-200 bg-slate-100 p-0.5 dark:border-slate-700 dark:bg-slate-900">
                          <button
                            type="button"
                            onClick={() => handleUpdateBrushSettings({ mode: 'draw' })}
                            data-testid="brush-mode-draw-btn"
                            className={`rounded px-2 py-0.5 font-semibold cursor-pointer ${
                              brushSettings.mode === 'draw'
                                ? 'bg-white text-blue-700 shadow-xs dark:bg-slate-800 dark:text-blue-300'
                                : 'text-slate-600 dark:text-slate-400'
                            }`}
                          >
                            Draw
                          </button>
                          <button
                            type="button"
                            onClick={() => handleUpdateBrushSettings({ mode: 'select' })}
                            data-testid="brush-mode-select-btn"
                            className={`rounded px-2 py-0.5 font-semibold cursor-pointer ${
                              brushSettings.mode === 'select'
                                ? 'bg-white text-blue-700 shadow-xs dark:bg-slate-800 dark:text-blue-300'
                                : 'text-slate-600 dark:text-slate-400'
                            }`}
                          >
                            Select Strokes
                          </button>
                        </div>
                      )}
                      <div className="flex items-center gap-1">
                        <button
                          type="button"
                          onClick={() => void handleUndo()}
                          disabled={!canUndo(history)}
                          data-testid="brush-quick-undo-btn"
                          className="inline-flex items-center gap-1 rounded-md border border-slate-300 bg-white px-2 py-1 font-semibold text-slate-700 hover:bg-slate-50 disabled:opacity-40 cursor-pointer dark:border-slate-700 dark:bg-slate-900 dark:text-slate-200"
                        >
                          <Undo2 className="h-3 w-3" />
                          <span>Undo</span>
                        </button>
                        {activeTool !== 'select' && (
                          <button
                            type="button"
                            onClick={handleSwitchToSelectMode}
                            data-testid="switch-to-select-btn"
                            className="inline-flex items-center gap-1 rounded-md border border-slate-300 bg-white px-2 py-1 font-semibold text-slate-700 hover:bg-slate-50 cursor-pointer dark:border-slate-700 dark:bg-slate-900 dark:text-slate-200 dark:hover:bg-slate-800"
                          >
                            <MousePointer2 className="h-3 w-3" />
                            <span className="hidden sm:inline">Select Mode</span>
                            <span className="sm:hidden">Select</span>
                          </button>
                        )}
                      </div>
                    </div>
                  </>
                )}
              </div>
            )}

          <div
            ref={viewportRef}
            onPointerDown={handleViewportPointerDown}
            onPointerMove={handleViewportPointerMove}
            onPointerUp={handleViewportPointerUp}
            onPointerCancel={handleViewportPointerUp}
            className={`checkerboard-canvas relative flex min-h-0 min-w-0 flex-1 overflow-auto p-3 sm:p-6 ${
              isPanMode ? 'cursor-grab active:cursor-grabbing touch-none' : ''
            }`}
          >
            {!imageMeta && (
              <div className="m-auto w-full flex justify-center">
                <UploadEmptyState
                  isLoading={isLoadingImage}
                  errorMessage={uploadError}
                  onSelectFile={(file) => void handleFileUpload(file)}
                  onBrowseClick={() => baseFileInputRef.current?.click()}
                  onLoadSample={handleLoadSample}
                />
              </div>
            )}

            <div
              className={
                imageMeta
                  ? 'relative m-auto inline-block shrink-0 rounded-sm shadow-md ring-1 ring-slate-900/10 dark:ring-white/10'
                  : 'hidden'
              }
            >
              <div ref={canvasHostRef} />

              {imageMeta && safetyModeActive && (
                <SafetyOverlaySvg
                  logicalWidth={imageMeta.currentWidth}
                  logicalHeight={imageMeta.currentHeight}
                  regionStatuses={safetyRegionStatuses}
                />
              )}

              {imageMeta && safetyModeActive && originalDataUrl && (
                <BeforeAfterOverlay
                  originalDataUrl={originalDataUrl}
                  comparisonView={safetyComparisonView}
                  splitPercent={safetySplitPercent}
                  canvasWidth={Math.max(1, Math.round(imageMeta.currentWidth * zoom))}
                  canvasHeight={Math.max(1, Math.round(imageMeta.currentHeight * zoom))}
                />
              )}
            </div>
          </div>

          {/* Mobile/Tablet Inspector Toggle Button */}
          {imageMeta && (
            <button
              type="button"
              onClick={() => setMobileInspectorOpen((prev) => !prev)}
              aria-label="Toggle properties panel"
              aria-expanded={mobileInspectorOpen}
              data-testid="mobile-inspector-toggle"
              className="absolute bottom-3 right-3 z-20 inline-flex items-center gap-1.5 rounded-lg border border-slate-300 bg-white px-3 py-2 text-xs font-semibold text-slate-800 shadow-md lg:hidden cursor-pointer dark:border-slate-700 dark:bg-slate-900 dark:text-white"
            >
              <SlidersHorizontal className="h-3.5 w-3.5 text-blue-600 dark:text-blue-400" />
              <span>
                {safetyModeActive
                  ? 'Safety & Tools'
                  : activeTool === 'select'
                    ? 'Settings'
                    : `Settings · ${activeTool.charAt(0).toUpperCase() + activeTool.slice(1)}`}
              </span>
            </button>
          )}
        </div>

        {/* Desktop Right Contextual Inspector */}
        <aside
          aria-label="Tool and object settings"
          className="hidden lg:flex lg:flex-col min-h-0 w-72 xl:w-80 shrink-0 overflow-hidden border-l border-slate-200 dark:border-slate-800"
        >
          <InspectorPanel
            hasImage={Boolean(imageMeta)}
            activeTool={activeTool}
            selectedInfo={selectedInfo}
            imageMeta={imageMeta}
            isTextEditing={isTextEditing}
            canUndo={canUndo(history)}
            textSettings={textSettings}
            shapeSettings={shapeSettings}
            brushSettings={brushSettings}
            highlightSettings={highlightSettings}
            blurSettings={blurSettings}
            pixelateSettings={pixelateSettings}
            cropPreset={cropPreset}
            cropRect={cropRect}
            showManualTextTip={showManualTextTip}
            onDismissManualTextTip={() => setShowManualTextTip(false)}
            onUpdateTextSettings={(p, txt) => void handleUpdateTextSettings(p, txt)}
            onAddCenteredText={() => void handleAddCenteredText()}
            onEnterTextEdit={handleEnterTextEdit}
            onExitTextEdit={handleExitTextEdit}
            onSwitchToSelectMode={handleSwitchToSelectMode}
            onUpdateShapeSettings={handleUpdateShapeSettings}
            onUpdateBrushSettings={handleUpdateBrushSettings}
            onUpdatePathSettings={handleUpdatePathSettings}
            onClearBrushStrokes={handleClearBrushStrokes}
            onUndo={() => void handleUndo()}
            onUpdateHighlightSettings={(p) =>
              setHighlightSettings((prev) => ({ ...prev, ...p }))
            }
            onUpdateBlurSettings={(p) => void handleUpdateBlurSettings(p)}
            onUpdatePixelateSettings={(p) => void handleUpdatePixelateSettings(p)}
            onAddCenteredRedaction={(m) => void handleAddCenteredRedaction(m)}
            onSelectCropPreset={(preset) => {
              setCropPreset(preset);
              spawnCropOverlay(preset);
            }}
            onApplyCrop={handleApplyCrop}
            onCancelCrop={() => {
              removeCropOverlay();
              setActiveTool('select');
            }}
            onTransformImage={(m) => void handleTransformImage(m)}
            onResizeImage={handleResizeImage}
            onInsertImageClick={() => overlayFileInputRef.current?.click()}
            onInsertSticker={(svg) => void handleInsertSticker(svg)}
            onLayerAction={(act) => void handleLayerAction(act)}
            onClearAllAnnotations={handleClearAllAnnotations}
            safetyModeActive={safetyModeActive}
            safetyRegionStatuses={safetyRegionStatuses}
            safetyComparisonView={safetyComparisonView}
            safetySplitPercent={safetySplitPercent}
            onChangeSafetyComparisonView={setSafetyComparisonView}
            onChangeSafetySplitPercent={setSafetySplitPercent}
            onStartMarkSensitive={handleStartMarkSensitive}
            onAddCenteredSensitiveRegion={handleAddCenteredSensitiveRegion}
            onCoverSensitiveRegion={(id, m) => void handleCoverSensitiveRegion(id, m)}
            onRemoveSensitiveRegion={handleRemoveSensitiveRegion}
            onExitSafetyMode={() => {
              setSafetyModeActive(false);
              setSafetyComparisonView('edited');
              if (activeTool === 'mark-sensitive') setActiveTool('select');
            }}
          />
        </aside>

        {/* Mobile Bottom Sheet / Tablet Side Slide-Over Inspector Drawer */}
        {mobileInspectorOpen && (
          <div
            style={{
              top: `${drawerMetrics.containerTopPx}px`,
              height: `${drawerMetrics.availableHeight}px`,
            }}
            className={`fixed inset-x-0 z-40 flex lg:hidden ${
              drawerMetrics.mode === 'tablet-drawer'
                ? 'items-stretch justify-end'
                : 'items-end justify-center'
            }`}
          >
            <div
              aria-hidden="true"
              onClick={() => setMobileInspectorOpen(false)}
              className="fixed inset-0 bg-slate-950/40 backdrop-blur-[1px]"
            />
            <div
              role="dialog"
              aria-modal="true"
              aria-label="Tool settings drawer"
              data-testid="mobile-inspector-drawer"
              data-layout-mode={drawerMetrics.mode}
              style={{
                maxHeight: `${drawerMetrics.drawerMaxHeightPx}px`,
              }}
              className={`relative z-10 flex w-full flex-col overflow-hidden bg-white shadow-2xl dark:bg-slate-950 ${
                drawerMetrics.mode === 'tablet-drawer'
                  ? 'sd-tablet-drawer-height max-w-[400px] border-l border-slate-200 rounded-l-2xl dark:border-slate-800'
                  : 'sd-sheet-fallback h-auto rounded-t-2xl border-t border-slate-200 dark:border-slate-800'
              }`}
            >
              {drawerMetrics.mode === 'mobile-sheet' &&
                !drawerMetrics.isKeyboardOpen &&
                !drawerMetrics.isLandscapeMobile && (
                  <div className="flex shrink-0 justify-center pt-2 pb-0.5" aria-hidden="true">
                    <span className="h-1 w-10 rounded-full bg-slate-300 dark:bg-slate-700" />
                  </div>
                )}
              <InspectorPanel
                hasImage={Boolean(imageMeta)}
                activeTool={activeTool}
                selectedInfo={selectedInfo}
                imageMeta={imageMeta}
                isTextEditing={isTextEditing}
                canUndo={canUndo(history)}
                textSettings={textSettings}
                shapeSettings={shapeSettings}
                brushSettings={brushSettings}
                highlightSettings={highlightSettings}
                blurSettings={blurSettings}
                pixelateSettings={pixelateSettings}
                cropPreset={cropPreset}
                cropRect={cropRect}
                showManualTextTip={showManualTextTip}
                onDismissManualTextTip={() => setShowManualTextTip(false)}
                onUpdateTextSettings={(p, txt) => void handleUpdateTextSettings(p, txt)}
                onAddCenteredText={() => void handleAddCenteredText()}
                onEnterTextEdit={handleEnterTextEdit}
                onExitTextEdit={handleExitTextEdit}
                onSwitchToSelectMode={handleSwitchToSelectMode}
                onUpdateShapeSettings={handleUpdateShapeSettings}
                onUpdateBrushSettings={handleUpdateBrushSettings}
                onUpdatePathSettings={handleUpdatePathSettings}
                onClearBrushStrokes={handleClearBrushStrokes}
                onUndo={() => void handleUndo()}
                onUpdateHighlightSettings={(p) =>
                  setHighlightSettings((prev) => ({ ...prev, ...p }))
                }
                onUpdateBlurSettings={(p) => void handleUpdateBlurSettings(p)}
                onUpdatePixelateSettings={(p) => void handleUpdatePixelateSettings(p)}
                onAddCenteredRedaction={(m) => void handleAddCenteredRedaction(m)}
                onSelectCropPreset={(preset) => {
                  setCropPreset(preset);
                  spawnCropOverlay(preset);
                }}
                onApplyCrop={handleApplyCrop}
                onCancelCrop={() => {
                  removeCropOverlay();
                  setActiveTool('select');
                }}
                onTransformImage={(m) => void handleTransformImage(m)}
                onResizeImage={handleResizeImage}
                onInsertImageClick={() => overlayFileInputRef.current?.click()}
                onInsertSticker={(svg) => void handleInsertSticker(svg)}
                onLayerAction={(act) => void handleLayerAction(act)}
                onClearAllAnnotations={handleClearAllAnnotations}
                safetyModeActive={safetyModeActive}
                safetyRegionStatuses={safetyRegionStatuses}
                safetyComparisonView={safetyComparisonView}
                safetySplitPercent={safetySplitPercent}
                onChangeSafetyComparisonView={setSafetyComparisonView}
                onChangeSafetySplitPercent={setSafetySplitPercent}
                onStartMarkSensitive={handleStartMarkSensitive}
                onAddCenteredSensitiveRegion={handleAddCenteredSensitiveRegion}
                onCoverSensitiveRegion={(id, m) => void handleCoverSensitiveRegion(id, m)}
                onRemoveSensitiveRegion={handleRemoveSensitiveRegion}
                onExitSafetyMode={() => {
                  setSafetyModeActive(false);
                  setSafetyComparisonView('edited');
                  if (activeTool === 'mark-sensitive') setActiveTool('select');
                }}
                onCloseMobile={() => setMobileInspectorOpen(false)}
              />
            </div>
          </div>
        )}
      </div>

      {/* Bottom Status Readout */}
      <StatusBar activeTool={activeTool} zoom={zoom} imageMeta={imageMeta} />

      {/* Modals */}
      <ExportModal
        isOpen={exportModalOpen}
        imageMeta={imageMeta}
        isExporting={isExporting}
        errorMessage={exportError}
        exportResult={exportResult}
        uncoveredSensitiveCount={uncoveredSensitiveCount}
        onReviewSafetyMode={() => {
          setSafetyModeActive(true);
          if (window.innerWidth < 1024) {
            setMobileInspectorOpen(true);
          }
        }}
        onClose={() => {
          setExportModalOpen(false);
        }}
        onExport={(opts) => void handleExport(opts)}
        onClearResult={clearExportResult}
      />

      <ShortcutsModal isOpen={shortcutsOpen} onClose={() => setShortcutsOpen(false)} />

      <ConfirmModal
        isOpen={Boolean(pendingConfirm)}
        title={pendingConfirm?.title || ''}
        message={pendingConfirm?.message || ''}
        confirmLabel={pendingConfirm?.confirmLabel || 'Confirm'}
        onConfirm={() => pendingConfirm?.onConfirm()}
        onCancel={() => setPendingConfirm(null)}
      />
    </section>
  );
}
