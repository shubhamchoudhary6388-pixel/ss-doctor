import { AlertCircle, ShieldCheck, SlidersHorizontal, X } from 'lucide-react';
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
  clampCropRect,
  clampZoom,
  createCenteredCropRect,
} from '../../utils/canvasMath';
import {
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
  fill: '#0f172a',
  backgroundColor: '',
  textAlign: 'left',
  charSpacing: 0,
  lineHeight: 1.2,
  opacity: 1,
  angle: 0,
};

const DEFAULT_SHAPE_SETTINGS: ShapeSettings = {
  fill: '#2563eb',
  fillTransparent: true,
  stroke: '#dc2626',
  strokeWidth: 4,
  opacity: 1,
  cornerRadius: 0,
  angle: 0,
};

const DEFAULT_BRUSH_SETTINGS: BrushSettings = {
  color: '#ffffff',
  size: 16,
  opacity: 1,
};

const DEFAULT_HIGHLIGHT_SETTINGS: HighlightSettings = {
  color: '#facc15',
  size: 26,
  opacity: 0.4,
};

const DEFAULT_BLUR_SETTINGS: BlurSettings = {
  intensity: 10,
  defaultSize: 200,
};

const DEFAULT_PIXELATE_SETTINGS: PixelateSettings = {
  blockSize: 12,
  defaultSize: 200,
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
  const canvasEpochRef = useRef(0);
  const loadSeqRef = useRef(0);
  const redactionSeqRef = useRef(0);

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

          // Wire canvas events
          let isDrawingShape = false;
          let isPanning = false;
          let panLastX = 0;
          let panLastY = 0;
          let startX = 0;
          let startY = 0;
          let tempObj: FabricObject | null = null;

          canvas.on('selection:created', syncSelection);
          canvas.on('selection:updated', syncSelection);
          canvas.on('selection:cleared', syncSelection);

          canvas.on('path:created', (opt) => {
            if (epoch !== canvasEpochRef.current || !isCanvasAlive(canvas)) return;
            const ext = opt.path as ExtendedFabricObject;
            ext.sdId = nextObjectId(activeToolRef.current === 'highlight' ? 'hl' : 'br');
            ext.sdKind = activeToolRef.current === 'highlight' ? 'highlight' : 'brush';
            commitSnapshot();
          });

          canvas.on('object:modified', async (evt) => {
            if (epoch !== canvasEpochRef.current || !isCanvasAlive(canvas)) return;
            const target = evt.target as ExtendedFabricObject | undefined;
            if (target && target.sdIsCropOverlay) {
              return;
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

          canvas.on('mouse:down', (opt: TPointerEventInfo) => {
            const tool = activeToolRef.current;

            // Pan mode with Space key or Pan toggle
            if ((isSpacePressedRef.current || isPanModeRef.current) && viewportRef.current) {
              isPanning = true;
              const ev = opt.e as MouseEvent;
              panLastX = typeof ev.clientX === 'number' ? ev.clientX : 0;
              panLastY = typeof ev.clientY === 'number' ? ev.clientY : 0;
              canvas.selection = false;
              return;
            }

            // Eraser mode: click object to delete
            if (tool === 'eraser') {
              if (opt.target && !(opt.target as ExtendedFabricObject).sdIsCropOverlay) {
                canvas.remove(opt.target);
                canvas.discardActiveObject();
                canvas.requestRenderAll();
                syncSelection();
                commitSnapshot();
              }
              return;
            }

            if (tool === 'text') {
              // If clicking an existing text object, let Fabric select/edit it
              if (opt.target && (opt.target instanceof Textbox || opt.target instanceof IText)) {
                return;
              }
              const pt = opt.scenePoint;
              const tb = createTextObject(pt.x, pt.y, textSettingsRef.current);
              canvas.add(tb);
              canvas.setActiveObject(tb);
              tb.enterEditing();
              tb.selectAll();
              setActiveTool('select');
              syncSelection();
              commitSnapshot();
              return;
            }

            if (
              tool === 'rect' ||
              tool === 'circle' ||
              tool === 'line' ||
              tool === 'arrow' ||
              tool === 'blur' ||
              tool === 'pixelate' ||
              tool === 'mark-sensitive'
            ) {
              // If user clicked an existing object while holding select handles, allow selection if Select tool,
              // otherwise draw new shape/redaction/sensitive-marker
              isDrawingShape = true;
              const pt = opt.scenePoint;
              startX = pt.x;
              startY = pt.y;
              canvas.selection = false;

              const sh = shapeSettingsRef.current;
              const fillVal = sh.fillTransparent ? 'transparent' : sh.fill;

              if (tool === 'rect') {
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
                  rx: sh.cornerRadius,
                  ry: sh.cornerRadius,
                  opacity: sh.opacity,
                });
                (tempObj as ExtendedFabricObject).sdId = nextObjectId('rect');
                (tempObj as ExtendedFabricObject).sdKind = 'rect';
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
                  opacity: sh.opacity,
                });
                (tempObj as ExtendedFabricObject).sdId = nextObjectId('circ');
                (tempObj as ExtendedFabricObject).sdKind = 'circle';
                canvas.add(tempObj);
              } else if (tool === 'line' || tool === 'arrow') {
                tempObj = new Line([startX, startY, startX, startY], {
                  stroke: sh.stroke,
                  strokeWidth: Math.max(2, sh.strokeWidth),
                  strokeLineCap: 'round',
                  opacity: sh.opacity,
                });
                (tempObj as ExtendedFabricObject).sdId = nextObjectId(tool);
                (tempObj as ExtendedFabricObject).sdKind = tool;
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
                });
                (tempObj as ExtendedFabricObject).sdIsCropOverlay = true;
                canvas.add(tempObj);
              }
            }
          });

          canvas.on('mouse:move', (opt: TPointerEventInfo) => {
            if (isPanning && viewportRef.current) {
              const ev = opt.e as MouseEvent;
              if (typeof ev.clientX === 'number' && typeof ev.clientY === 'number') {
                viewportRef.current.scrollLeft -= ev.clientX - panLastX;
                viewportRef.current.scrollTop -= ev.clientY - panLastY;
                panLastX = ev.clientX;
                panLastY = ev.clientY;
              }
              return;
            }

            if (!isDrawingShape || !tempObj) return;
            const pt = opt.scenePoint;
            const tool = activeToolRef.current;

            if (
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
              const radius = Math.max(2, Math.max(Math.abs(pt.x - startX), Math.abs(pt.y - startY)) / 2);
              (tempObj as Circle).set({ left, top, radius });
              tempObj.setCoords();
            } else if (tool === 'line' || tool === 'arrow') {
              (tempObj as Line).set({ x2: pt.x, y2: pt.y });
              tempObj.setCoords();
            }
            canvas.requestRenderAll();
          });

          canvas.on('mouse:up', async (opt: TPointerEventInfo) => {
            if (isPanning) {
              isPanning = false;
              canvas.selection = activeToolRef.current === 'select';
              return;
            }

            if (!isDrawingShape || !tempObj) return;
            isDrawingShape = false;

            const tool = activeToolRef.current;
            const pt = opt.scenePoint;
            const dragW = Math.abs(pt.x - startX);
            const dragH = Math.abs(pt.y - startY);
            const meta = imageMetaRef.current;

            if (tool === 'arrow') {
              canvas.remove(tempObj);
              const x2 = dragW < 10 && dragH < 10 ? startX + 120 : pt.x;
              const y2 = dragW < 10 && dragH < 10 ? startY - 60 : pt.y;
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
              canvas.selection = true;
              syncSelection();
              commitSnapshot();
              return;
            }

            if (tool === 'mark-sensitive') {
              canvas.remove(tempObj);
              tempObj = null;
              if (meta) {
                const regionRect =
                  dragW < 10 || dragH < 10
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
              if (epoch === canvasEpochRef.current && isCanvasAlive(canvas)) {
                canvas.selection = true;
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
                  dragW < 10 || dragH < 10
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
              if (epoch === canvasEpochRef.current && isCanvasAlive(canvas)) {
                canvas.selection = true;
              }
              return;
            }

            // If user just clicked for rect/circle/line without dragging, give a sensible default size
            if (dragW < 8 && dragH < 8) {
              if (tool === 'rect') {
                tempObj.set({ width: 160, height: 90 });
              } else if (tool === 'circle') {
                (tempObj as Circle).set({ radius: 48 });
              } else if (tool === 'line') {
                (tempObj as Line).set({ x2: startX + 140, y2: startY });
              }
              tempObj.setCoords();
            }

            canvas.setActiveObject(tempObj);
            tempObj = null;
            canvas.selection = true;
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
      canvas.isDrawingMode = true;
      canvas.selection = false;
      configureBrush(
        canvas,
        'brush',
        brushSettings.color,
        brushSettings.size,
        brushSettings.opacity,
      );
    } else if (activeTool === 'highlight') {
      canvas.isDrawingMode = true;
      canvas.selection = false;
      configureBrush(
        canvas,
        'highlight',
        highlightSettings.color,
        highlightSettings.size,
        highlightSettings.opacity,
      );
    } else if (activeTool === 'select' || activeTool === 'crop') {
      canvas.isDrawingMode = false;
      canvas.selection = activeTool === 'select';
    } else {
      canvas.isDrawingMode = false;
      canvas.selection = false;
    }

    canvas.defaultCursor =
      activeTool === 'select'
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

  // Cleanup Fabric instance & any export Blob URL on unmount
  useEffect(() => {
    return () => {
      loadSeqRef.current += 1;
      canvasEpochRef.current += 1;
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
    if (canvas && tool !== 'select') {
      canvas.discardActiveObject();
      canvas.requestRenderAll();
      syncSelection();
    }
    setIsPanMode(false);
    setActiveTool(tool);
    if (
      window.innerWidth < 1024 &&
      (tool === 'sticker' ||
        tool === 'crop' ||
        tool === 'image' ||
        tool === 'blur' ||
        tool === 'pixelate')
    ) {
      setMobileInspectorOpen(true);
    }
  };

  const handleUpdateTextSettings = async (patch: Partial<TextSettings>, textContent?: string) => {
    setTextSettings((prev) => ({ ...prev, ...patch }));
    const canvas = fabricRef.current;
    if (!canvas) return;
    const active = canvas.getActiveObject();
    if (active && (active instanceof Textbox || active instanceof IText)) {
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
      Math.max(20, Math.round(meta.currentWidth / 2 - 120)),
      Math.max(20, Math.round(meta.currentHeight / 2 - 20)),
      textSettings,
    );
    canvas.add(tb);
    canvas.setActiveObject(tb);
    setActiveTool('select');
    syncSelection();
    commitSnapshot();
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
          });
        } else {
          child.set({ fill: next.stroke });
        }
      });
      active.set({ opacity: next.opacity, angle: next.angle });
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
    const height = 64;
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
      className="flex flex-col min-h-[560px] sm:min-h-[620px] h-[calc(100dvh-96px)] md:h-[calc(100dvh-110px)] overflow-hidden rounded-xl border border-slate-200 bg-slate-100 shadow-xs dark:border-slate-800 dark:bg-slate-900"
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
        <div className="relative flex min-h-0 min-w-0 flex-1">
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
              data-testid="mobile-inspector-toggle"
              className="absolute bottom-3 right-3 z-20 inline-flex items-center gap-1.5 rounded-lg border border-slate-300 bg-white px-3 py-2 text-xs font-semibold text-slate-800 shadow-md lg:hidden cursor-pointer dark:border-slate-700 dark:bg-slate-900 dark:text-white"
            >
              <SlidersHorizontal className="h-3.5 w-3.5 text-blue-600 dark:text-blue-400" />
              <span>{safetyModeActive ? 'Safety & Tools' : 'Settings'}</span>
            </button>
          )}
        </div>

        {/* Desktop Right Contextual Inspector */}
        <aside
          aria-label="Tool and object settings"
          className="hidden lg:block w-72 xl:w-80 shrink-0 border-l border-slate-200 dark:border-slate-800"
        >
          <InspectorPanel
            hasImage={Boolean(imageMeta)}
            activeTool={activeTool}
            selectedInfo={selectedInfo}
            imageMeta={imageMeta}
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
            onUpdateShapeSettings={handleUpdateShapeSettings}
            onUpdateBrushSettings={(p) => setBrushSettings((prev) => ({ ...prev, ...p }))}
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

        {/* Mobile/Tablet Collapsible Inspector Drawer */}
        {mobileInspectorOpen && (
          <div className="absolute inset-x-0 bottom-0 z-30 max-h-[68%] overflow-hidden rounded-t-2xl border-t border-slate-200 shadow-2xl lg:hidden dark:border-slate-800">
            <InspectorPanel
              hasImage={Boolean(imageMeta)}
              activeTool={activeTool}
              selectedInfo={selectedInfo}
              imageMeta={imageMeta}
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
              onUpdateShapeSettings={handleUpdateShapeSettings}
              onUpdateBrushSettings={(p) => setBrushSettings((prev) => ({ ...prev, ...p }))}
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
