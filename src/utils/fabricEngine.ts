import {
  Canvas,
  Circle,
  FabricImage,
  FabricObject,
  Group,
  IText,
  Line,
  PencilBrush,
  Polygon,
  Rect,
  Textbox,
  loadSVGFromString,
  util,
} from 'fabric';
import type {
  CropRect,
  ExportOptions,
  PathSettings,
  SelectedObjectInfo,
  SensitiveRegion,
  ShapeSettings,
  TextSettings,
} from '../types/editor';
import type { RedactionCoverBox } from './safetyMode';
import {
  applyBoxBlurToPixels,
  applyPixelateToPixels,
  clamp,
  clampCropRect,
  computeArrowHeadPoints,
} from './canvasMath';
import { colorStringToHex } from './colorUtils';

export const CUSTOM_SERIALIZE_PROPS = [
  'sdId',
  'sdKind',
  'sdIntensity',
  'sdBlockSize',
  'sdCornerRadius',
  'sdIsCropOverlay',
  'sdRegion',
];

export interface ExtendedFabricObject extends FabricObject {
  sdId?: string;
  sdKind?: 'text' | 'rect' | 'circle' | 'line' | 'arrow' | 'brush' | 'highlight' | 'blur' | 'pixelate' | 'image' | 'sticker';
  sdIntensity?: number;
  sdBlockSize?: number;
  sdCornerRadius?: number;
  sdIsCropOverlay?: boolean;
  sdRegion?: CropRect;
}

export interface CanvasSnapshot {
  json: Record<string, unknown>;
  width: number;
  height: number;
  sensitiveRegions?: SensitiveRegion[];
}

let idCounter = 1;
export function nextObjectId(prefix: string = 'obj'): string {
  idCounter += 1;
  return `${prefix}_${Date.now()}_${idCounter}`;
}

export function applyTouchControlDefaults(obj: FabricObject): FabricObject {
  const isText = obj instanceof Textbox || obj instanceof IText;
  obj.set({
    cornerSize: 14,
    touchCornerSize: 32,
    padding: isText ? 12 : 10,
    transparentCorners: false,
    cornerColor: '#ffffff',
    cornerStrokeColor: '#2563eb',
    borderColor: '#2563eb',
    cornerStyle: 'circle',
    borderScaleFactor: 2,
    lockScalingFlip: true,
  });
  return obj;
}

export function createFabricCanvas(el: HTMLCanvasElement, width: number, height: number): Canvas {
  const canvas = new Canvas(el, {
    width,
    height,
    preserveObjectStacking: true,
    selection: true,
    targetFindTolerance: 16,
    backgroundColor: '#ffffff',
  });
  return canvas;
}

export async function ensureFontLoaded(fontFamily: string): Promise<void> {
  if (typeof document === 'undefined' || !('fonts' in document)) return;
  const primary = fontFamily.split(',')[0].replace(/['"]/g, '').trim();
  if (!primary) return;
  try {
    await document.fonts.load(`400 20px "${primary}"`);
    await document.fonts.load(`700 20px "${primary}"`);
    await document.fonts.ready;
  } catch {
    // Web-safe system fonts may not be registered in FontFaceSet; safe to ignore.
  }
}

export async function loadImageFromDataUrl(dataUrl: string): Promise<FabricImage> {
  const img = await FabricImage.fromURL(dataUrl, { crossOrigin: 'anonymous' });
  img.set({
    originX: 'left',
    originY: 'top',
    left: 0,
    top: 0,
  });
  return img;
}

export function isCanvasAlive(canvas: Canvas | null | undefined): canvas is Canvas {
  if (!canvas) return false;
  const internal = canvas as unknown as {
    disposed?: boolean;
    destroyed?: boolean;
    elements?: { lower?: { ctx?: unknown }; upper?: { ctx?: unknown } };
  };
  if (internal.disposed || internal.destroyed) return false;
  if (!internal.elements?.lower?.ctx || !internal.elements?.upper?.ctx) return false;
  return true;
}

export async function safeDisposeCanvas(canvas: Canvas | null | undefined): Promise<void> {
  if (!canvas) return;
  const internal = canvas as unknown as {
    destroyed?: boolean;
    cancelRequestedRender?: () => void;
  };
  if (internal.destroyed) return;
  try {
    internal.cancelRequestedRender?.();
    await canvas.dispose();
  } catch {
    // Ignore aborted disposal promises if superseded during unmount/reload
  }
}

export function applyViewportZoom(
  canvas: Canvas,
  logicalWidth: number,
  logicalHeight: number,
  zoom: number,
  panOffset: { x: number; y: number } = { x: 0, y: 0 },
): void {
  if (!isCanvasAlive(canvas)) return;
  const scaledW = Math.max(1, Math.round(logicalWidth * zoom));
  const scaledH = Math.max(1, Math.round(logicalHeight * zoom));
  canvas.setDimensions({ width: scaledW, height: scaledH });
  canvas.setViewportTransform([zoom, 0, 0, zoom, panOffset.x, panOffset.y]);
  canvas.calcOffset();
  canvas.requestRenderAll();
}

export function captureCanvasSnapshot(
  canvas: Canvas,
  logicalWidth: number,
  logicalHeight: number,
  sensitiveRegions: SensitiveRegion[] = [],
): CanvasSnapshot {
  const json = canvas.toObject(CUSTOM_SERIALIZE_PROPS) as Record<string, unknown>;
  return {
    json,
    width: logicalWidth,
    height: logicalHeight,
    sensitiveRegions: sensitiveRegions.map((r) => ({
      ...r,
      rect: { ...r.rect },
    })),
  };
}

export async function restoreCanvasSnapshot(
  canvas: Canvas,
  snapshot: CanvasSnapshot,
): Promise<boolean> {
  if (!isCanvasAlive(canvas)) return false;
  await canvas.loadFromJSON(snapshot.json);
  if (!isCanvasAlive(canvas)) return false;
  canvas.getObjects().forEach((obj) => {
    const ext = obj as ExtendedFabricObject;
    if (ext.sdIsCropOverlay) {
      canvas.remove(obj);
      return;
    }
    applyTouchControlDefaults(obj);
    if (ext.sdKind === 'blur' || ext.sdKind === 'pixelate') {
      obj.set({ lockRotation: true, hasRotatingPoint: false });
      obj.setControlsVisibility({ mtr: false });
    }
  });
  canvas.discardActiveObject();
  canvas.requestRenderAll();
  return true;
}

export function extractSelectedObjectInfo(canvas: Canvas | null): SelectedObjectInfo {
  if (!canvas) {
    return { kind: 'none', opacity: 1, angle: 0 };
  }
  const active = canvas.getActiveObject() as ExtendedFabricObject | undefined;
  if (!active || active.sdIsCropOverlay) {
    return { kind: 'none', opacity: 1, angle: 0 };
  }

  const activeObjects = canvas.getActiveObjects();
  if (activeObjects.length > 1) {
    return {
      kind: 'multiple',
      opacity: active.opacity ?? 1,
      angle: Math.round(active.angle ?? 0),
    };
  }

  if (active instanceof Textbox || active instanceof IText || active.sdKind === 'text') {
    const tb = active as Textbox;
    const rawFill = typeof tb.fill === 'string' ? tb.fill : '#0f172a';
    const rawBg = typeof tb.backgroundColor === 'string' ? tb.backgroundColor : '';
    const textSettings: TextSettings = {
      fontFamily: tb.fontFamily || 'DM Sans',
      fontSize: Math.round(tb.fontSize || 24),
      fontWeight: tb.fontWeight === 'bold' || Number(tb.fontWeight) >= 600 ? 'bold' : 'normal',
      fontStyle: tb.fontStyle === 'italic' ? 'italic' : 'normal',
      underline: Boolean(tb.underline),
      fill: colorStringToHex(rawFill, '#0F172A'),
      backgroundColor: rawBg ? colorStringToHex(rawBg, '#FFFFFF') : '',
      textAlign: (tb.textAlign as TextSettings['textAlign']) || 'left',
      charSpacing: Math.round(tb.charSpacing || 0),
      lineHeight: Number((tb.lineHeight || 1.2).toFixed(2)),
      opacity: Number((tb.opacity ?? 1).toFixed(2)),
      angle: Math.round(tb.angle || 0),
    };
    return {
      kind: 'text',
      id: (active as ExtendedFabricObject).sdId,
      text: tb.text || '',
      textSettings,
      opacity: textSettings.opacity,
      angle: textSettings.angle,
    };
  }

  if (active.sdKind === 'blur') {
    return {
      kind: 'blur',
      id: active.sdId,
      blurIntensity: active.sdIntensity ?? 10,
      opacity: Number((active.opacity ?? 1).toFixed(2)),
      angle: Math.round(active.angle || 0),
    };
  }

  if (active.sdKind === 'pixelate') {
    return {
      kind: 'pixelate',
      id: active.sdId,
      pixelBlockSize: active.sdBlockSize ?? 14,
      opacity: Number((active.opacity ?? 1).toFixed(2)),
      angle: Math.round(active.angle || 0),
    };
  }

  if (active.sdKind === 'image' || active.sdKind === 'sticker') {
    return {
      kind: 'image',
      id: active.sdId,
      opacity: Number((active.opacity ?? 1).toFixed(2)),
      angle: Math.round(active.angle || 0),
    };
  }

  if (
    active instanceof Rect ||
    active instanceof Circle ||
    active instanceof Line ||
    active instanceof Group ||
    active.sdKind === 'rect' ||
    active.sdKind === 'circle' ||
    active.sdKind === 'line' ||
    active.sdKind === 'arrow'
  ) {
    let fill = '#2563eb';
    let fillTransparent = true;
    let stroke = '#dc2626';
    let strokeWidth = 3;

    if (active instanceof Group) {
      const children = active.getObjects();
      const firstLine = children.find((c) => c instanceof Line);
      const firstPoly = children.find((c) => c instanceof Polygon);
      if (firstLine) {
        stroke = typeof firstLine.stroke === 'string' ? firstLine.stroke : '#dc2626';
        strokeWidth = firstLine.strokeWidth || 4;
      } else if (firstPoly) {
        stroke = typeof firstPoly.fill === 'string' ? firstPoly.fill : '#dc2626';
      }
      fill = stroke;
      fillTransparent = false;
    } else {
      const rawFill = active.fill;
      fillTransparent = !rawFill || rawFill === 'transparent' || rawFill === '';
      fill = typeof rawFill === 'string' && rawFill !== 'transparent' ? rawFill : '#2563eb';
      stroke = typeof active.stroke === 'string' ? active.stroke : '#2563eb';
      strokeWidth = active.strokeWidth ?? 3;
    }

    const shapeSettings: ShapeSettings = {
      fill: colorStringToHex(fill, '#2563EB'),
      fillTransparent,
      stroke: colorStringToHex(stroke, '#DC2626'),
      strokeWidth: Math.round(strokeWidth),
      opacity: Number((active.opacity ?? 1).toFixed(2)),
      cornerRadius: active instanceof Rect ? Math.round(active.rx || 0) : 0,
      angle: Math.round(active.angle || 0),
    };

    const activeExt = active as ExtendedFabricObject;
    const shapeType: SelectedObjectInfo['shapeType'] =
      active instanceof Group || activeExt.sdKind === 'arrow'
        ? 'arrow'
        : active instanceof Line || activeExt.sdKind === 'line'
          ? 'line'
          : active instanceof Circle || activeExt.sdKind === 'circle'
            ? 'circle'
            : 'rect';

    return {
      kind: shapeType === 'rect' ? 'rect' : 'shape',
      shapeType,
      id: (active as ExtendedFabricObject).sdId,
      shapeSettings,
      opacity: shapeSettings.opacity,
      angle: shapeSettings.angle,
    };
  }

  const rawPathStroke = typeof active.stroke === 'string' ? active.stroke : '#0F172A';
  const pathOpacity = Number((active.opacity ?? 1).toFixed(2));
  const pathSettings: PathSettings = {
    color: colorStringToHex(rawPathStroke, '#0F172A'),
    size: Math.max(1, Math.round(active.strokeWidth ?? 12)),
    opacity: pathOpacity,
    kind: active.sdKind === 'highlight' ? 'highlight' : 'brush',
  };

  return {
    kind: 'path',
    id: active.sdId,
    pathSettings,
    opacity: pathOpacity,
    angle: Math.round(active.angle || 0),
  };
}

export function normalizeTextScale(obj: FabricObject): boolean {
  if (!(obj instanceof Textbox) && !(obj instanceof IText)) return false;
  const sx = obj.scaleX ?? 1;
  const sy = obj.scaleY ?? 1;
  if (Math.abs(sx - 1) < 0.005 && Math.abs(sy - 1) < 0.005) return false;
  const nextFontSize = clamp(Math.round((obj.fontSize || 24) * sy), 8, 240);
  if (obj instanceof Textbox) {
    const nextWidth = Math.max(48, Math.round((obj.width || 160) * sx));
    obj.set({ fontSize: nextFontSize, width: nextWidth, scaleX: 1, scaleY: 1 });
  } else {
    obj.set({ fontSize: nextFontSize, scaleX: 1, scaleY: 1 });
  }
  obj.setCoords();
  return true;
}

export function createTextObject(
  left: number,
  top: number,
  settings: TextSettings,
  initialText: string = 'New text',
  width: number = 220,
): Textbox {
  const tb = new Textbox(initialText, {
    left,
    top,
    originX: 'left',
    originY: 'top',
    width: Math.max(80, Math.round(width)),
    fontFamily: settings.fontFamily,
    fontSize: settings.fontSize,
    fontWeight: settings.fontWeight,
    fontStyle: settings.fontStyle,
    underline: settings.underline,
    fill: settings.fill,
    backgroundColor: settings.backgroundColor || undefined,
    textAlign: settings.textAlign,
    charSpacing: settings.charSpacing,
    lineHeight: settings.lineHeight,
    opacity: settings.opacity,
    angle: settings.angle,
    editable: true,
    editingBorderColor: '#2563eb',
  });
  (tb as ExtendedFabricObject).sdId = nextObjectId('txt');
  (tb as ExtendedFabricObject).sdKind = 'text';
  applyTouchControlDefaults(tb);
  return tb;
}

export function createArrowGroup(
  x1: number,
  y1: number,
  x2: number,
  y2: number,
  color: string,
  strokeWidth: number,
  opacity: number,
): Group {
  const dx = x2 - x1;
  const dy = y2 - y1;
  const len = Math.hypot(dx, dy);
  const headLen = clamp(strokeWidth * 3.8, 12, Math.max(14, len * 0.45));
  const angle = Math.atan2(dy, dx);

  const lineEndX = len > headLen ? x2 - headLen * 0.65 * Math.cos(angle) : x2;
  const lineEndY = len > headLen ? y2 - headLen * 0.65 * Math.sin(angle) : y2;

  const shaft = new Line([x1, y1, lineEndX, lineEndY], {
    stroke: color,
    strokeWidth,
    strokeLineCap: 'round',
    strokeUniform: true,
    originX: 'center',
    originY: 'center',
  });

  const headPoints = computeArrowHeadPoints(x1, y1, x2, y2, headLen);
  const head = new Polygon(headPoints, {
    fill: color,
    strokeWidth: 0,
    originX: 'center',
    originY: 'center',
  });

  const group = new Group([shaft, head], {
    opacity,
    originX: 'left',
    originY: 'top',
  });
  (group as ExtendedFabricObject).sdId = nextObjectId('arr');
  (group as ExtendedFabricObject).sdKind = 'arrow';
  applyTouchControlDefaults(group);
  return group;
}

export function configureBrush(
  canvas: Canvas,
  mode: 'brush' | 'highlight',
  color: string,
  size: number,
  opacity: number,
  smoothing: number = 3,
): void {
  const brush = new PencilBrush(canvas);
  brush.width = Math.max(1, size);
  brush.strokeLineCap = 'round';
  brush.strokeLineJoin = 'round';
  brush.decimate = clamp(smoothing, 0, 12);

  if (mode === 'highlight') {
    const rgba = hexToRgba(color, clamp(opacity, 0.1, 0.75));
    brush.color = rgba;
  } else {
    brush.color = opacity < 1 ? hexToRgba(color, opacity) : color;
  }

  canvas.freeDrawingBrush = brush;
}

export function hexToRgba(hex: string, alpha: number): string {
  const clean = hex.replace('#', '').trim();
  if (clean.length === 3) {
    const r = parseInt(clean[0] + clean[0], 16);
    const g = parseInt(clean[1] + clean[1], 16);
    const b = parseInt(clean[2] + clean[2], 16);
    return `rgba(${r}, ${g}, ${b}, ${alpha})`;
  }
  if (clean.length === 6) {
    const r = parseInt(clean.slice(0, 2), 16);
    const g = parseInt(clean.slice(2, 4), 16);
    const b = parseInt(clean.slice(4, 6), 16);
    return `rgba(${r}, ${g}, ${b}, ${alpha})`;
  }
  return hex;
}

export async function createRedactionPatch(
  canvas: Canvas,
  logicalWidth: number,
  logicalHeight: number,
  region: CropRect,
  mode: 'blur' | 'pixelate',
  strength: number,
  excludeObject?: FabricObject,
): Promise<FabricImage> {
  if (!isCanvasAlive(canvas)) {
    throw new Error('Canvas is no longer active.');
  }

  const clamped = clampCropRect(region, logicalWidth, logicalHeight, 12);
  const prevVpt = [...canvas.viewportTransform] as [number, number, number, number, number, number];
  let patchEl: HTMLCanvasElement;

  // Render offscreen at 1:1 logical coordinates without discarding active selection
  // or resizing the live DOM canvas (prevents transform recursion & contextTop loss).
  canvas.viewportTransform = [1, 0, 0, 1, 0, 0];
  try {
    patchEl = canvas.toCanvasElement(1, {
      left: clamped.left,
      top: clamped.top,
      width: clamped.width,
      height: clamped.height,
      filter: (obj) =>
        obj !== excludeObject && !(obj as ExtendedFabricObject).sdIsCropOverlay,
    });
  } finally {
    canvas.viewportTransform = prevVpt;
    canvas.calcViewportBoundaries();
  }

  const ctx = patchEl.getContext('2d');
  if (ctx) {
    const imageData = ctx.getImageData(0, 0, clamped.width, clamped.height);
    const processed =
      mode === 'blur'
        ? applyBoxBlurToPixels(imageData.data, clamped.width, clamped.height, strength, 2)
        : applyPixelateToPixels(imageData.data, clamped.width, clamped.height, strength);
    const nextData = new ImageData(
      new Uint8ClampedArray(processed),
      clamped.width,
      clamped.height,
    );
    ctx.putImageData(nextData, 0, 0);
  }

  const dataUrl = patchEl.toDataURL('image/png');
  const img = await FabricImage.fromURL(dataUrl, { crossOrigin: 'anonymous' });
  img.set({
    left: clamped.left,
    top: clamped.top,
    originX: 'left',
    originY: 'top',
    lockRotation: true,
    hasRotatingPoint: false,
  });
  applyTouchControlDefaults(img);
  img.setControlsVisibility({ mtr: false });
  const ext = img as ExtendedFabricObject;
  ext.sdId = nextObjectId(mode);
  ext.sdKind = mode;
  if (mode === 'blur') {
    ext.sdIntensity = strength;
  } else {
    ext.sdBlockSize = strength;
  }
  ext.sdRegion = clamped;
  return img;
}

export async function updateRedactionPatchStrength(
  canvas: Canvas,
  target: ExtendedFabricObject,
  logicalWidth: number,
  logicalHeight: number,
  strength: number,
): Promise<FabricImage | null> {
  if (!isCanvasAlive(canvas)) return null;
  if (target.sdKind !== 'blur' && target.sdKind !== 'pixelate') return null;

  const targetId = target.sdId;
  const width = Math.max(12, Math.round(target.getScaledWidth()));
  const height = Math.max(12, Math.round(target.getScaledHeight()));
  const region = clampCropRect(
    {
      left: Math.round(target.left || 0),
      top: Math.round(target.top || 0),
      width,
      height,
    },
    logicalWidth,
    logicalHeight,
    12,
  );

  const replacement = await createRedactionPatch(
    canvas,
    logicalWidth,
    logicalHeight,
    region,
    target.sdKind,
    strength,
    target,
  );
  if (!isCanvasAlive(canvas)) return null;

  const objects = canvas.getObjects();
  const currentTarget = objects.includes(target)
    ? target
    : targetId
      ? objects.find((o) => (o as ExtendedFabricObject).sdId === targetId)
      : undefined;
  if (!currentTarget) return null;

  if (targetId) {
    (replacement as ExtendedFabricObject).sdId = targetId;
  }
  replacement.set({ opacity: currentTarget.opacity ?? 1 });

  const idx = objects.indexOf(currentTarget);
  canvas.remove(currentTarget);
  if (idx >= 0) {
    canvas.insertAt(idx, replacement);
  } else {
    canvas.add(replacement);
  }
  canvas.setActiveObject(replacement);
  canvas.requestRenderAll();
  return replacement;
}

export async function createStickerFromSvg(svg: string): Promise<FabricObject> {
  const parsed = await loadSVGFromString(svg);
  const validObjects = parsed.objects.filter((o): o is FabricObject => o !== null);
  const group = util.groupSVGElements(validObjects, parsed.options);
  group.set({
    originX: 'left',
    originY: 'top',
  });
  (group as ExtendedFabricObject).sdId = nextObjectId('stk');
  (group as ExtendedFabricObject).sdKind = 'sticker';
  applyTouchControlDefaults(group);
  return group;
}

export function getRedactionCoverBoxes(canvas: Canvas | null): RedactionCoverBox[] {
  if (!isCanvasAlive(canvas)) return [];
  const boxes: RedactionCoverBox[] = [];

  for (const raw of canvas.getObjects()) {
    const obj = raw as ExtendedFabricObject;
    if (obj.sdIsCropOverlay || obj.visible === false) continue;
    const opacity = obj.opacity ?? 1;
    if (opacity < 0.85) continue;

    const kind = obj.sdKind;
    const isRedactionPatch = kind === 'blur' || kind === 'pixelate';
    const isOpaqueShape =
      (kind === 'rect' || kind === 'circle' || obj instanceof Rect || obj instanceof Circle) &&
      typeof obj.fill === 'string' &&
      obj.fill !== '' &&
      obj.fill !== 'transparent';
    const isOpaqueBrush = kind === 'brush';

    if (!isRedactionPatch && !isOpaqueShape && !isOpaqueBrush) continue;

    obj.setCoords();
    const bounds = obj.getBoundingRect();
    if (bounds.width > 0 && bounds.height > 0) {
      boxes.push({
        left: bounds.left,
        top: bounds.top,
        width: bounds.width,
        height: bounds.height,
      });
    }
  }

  return boxes;
}

export interface ExportedImagePayload {
  blob: Blob;
  dataUrl: string;
  mimeType: string;
  width: number;
  height: number;
}

export async function exportCanvasPayload(
  canvas: Canvas,
  logicalWidth: number,
  logicalHeight: number,
  options: ExportOptions,
): Promise<ExportedImagePayload> {
  if (!isCanvasAlive(canvas)) {
    throw new Error('Canvas is no longer active.');
  }

  // Ensure any custom font faces are ready before rendering final export
  const textObjects = canvas
    .getObjects()
    .filter((o) => o instanceof Textbox || o instanceof IText) as Array<Textbox | IText>;
  await Promise.all(textObjects.map((t) => ensureFontLoaded(t.fontFamily || 'DM Sans')));
  if (!isCanvasAlive(canvas)) {
    throw new Error('Canvas is no longer active.');
  }

  const prevVpt = [...canvas.viewportTransform] as [number, number, number, number, number, number];
  let exportedEl: HTMLCanvasElement;
  canvas.viewportTransform = [1, 0, 0, 1, 0, 0];
  try {
    exportedEl = canvas.toCanvasElement(options.scale || 1, {
      left: 0,
      top: 0,
      width: logicalWidth,
      height: logicalHeight,
      filter: (obj) => !(obj as ExtendedFabricObject).sdIsCropOverlay,
    });
  } finally {
    canvas.viewportTransform = prevVpt;
    canvas.calcViewportBoundaries();
  }

  const mimeType = options.format === 'jpeg' ? 'image/jpeg' : 'image/png';
  const quality = options.format === 'jpeg' ? clamp(options.quality, 0.1, 1) : 1;
  const dataUrl = exportedEl.toDataURL(mimeType, quality);

  const blob = await new Promise<Blob>((resolve, reject) => {
    if (typeof exportedEl.toBlob === 'function') {
      exportedEl.toBlob(
        (b) => {
          if (b) {
            resolve(b);
          } else {
            reject(new Error('Failed to encode exported image blob.'));
          }
        },
        mimeType,
        quality,
      );
    } else {
      reject(new Error('Canvas blob export unsupported in this browser.'));
    }
  });

  return {
    blob,
    dataUrl,
    mimeType,
    width: exportedEl.width,
    height: exportedEl.height,
  };
}

export async function exportCanvasImage(
  canvas: Canvas,
  logicalWidth: number,
  logicalHeight: number,
  options: ExportOptions,
): Promise<string> {
  const payload = await exportCanvasPayload(canvas, logicalWidth, logicalHeight, options);
  return payload.dataUrl;
}

export async function transformFlattenedCanvas(
  canvas: Canvas,
  logicalWidth: number,
  logicalHeight: number,
  mode: 'rotate-left' | 'rotate-right' | 'flip-h' | 'flip-v',
): Promise<{ width: number; height: number; dataUrl: string }> {
  const flatDataUrl = await exportCanvasImage(canvas, logicalWidth, logicalHeight, {
    format: 'png',
    quality: 1,
    scale: 1,
  });

  const img = await loadHtmlImage(flatDataUrl);
  const outCanvas = document.createElement('canvas');
  const isRotate90 = mode === 'rotate-left' || mode === 'rotate-right';
  const nextW = isRotate90 ? logicalHeight : logicalWidth;
  const nextH = isRotate90 ? logicalWidth : logicalHeight;
  outCanvas.width = nextW;
  outCanvas.height = nextH;

  const ctx = outCanvas.getContext('2d');
  if (!ctx) {
    throw new Error('Browser canvas context unavailable.');
  }

  ctx.save();
  if (mode === 'rotate-right') {
    ctx.translate(nextW, 0);
    ctx.rotate(Math.PI / 2);
  } else if (mode === 'rotate-left') {
    ctx.translate(0, nextH);
    ctx.rotate(-Math.PI / 2);
  } else if (mode === 'flip-h') {
    ctx.translate(nextW, 0);
    ctx.scale(-1, 1);
  } else if (mode === 'flip-v') {
    ctx.translate(0, nextH);
    ctx.scale(1, -1);
  }
  ctx.drawImage(img, 0, 0);
  ctx.restore();

  return {
    width: nextW,
    height: nextH,
    dataUrl: outCanvas.toDataURL('image/png'),
  };
}

export function loadHtmlImage(src: string): Promise<HTMLImageElement> {
  return new Promise((resolve, reject) => {
    const img = new Image();
    img.crossOrigin = 'anonymous';
    img.onload = () => resolve(img);
    img.onerror = () => reject(new Error('Failed to decode image file.'));
    img.src = src;
  });
}

export function readFileAsDataUrl(file: File): Promise<string> {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = () => {
      if (typeof reader.result === 'string') {
        resolve(reader.result);
      } else {
        reject(new Error('Unable to read image bytes.'));
      }
    };
    reader.onerror = () => reject(new Error('Failed to read the selected file.'));
    reader.readAsDataURL(file);
  });
}
