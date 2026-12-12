export type RoutePath =
  | '/'
  | '/editor'
  | '/features'
  | '/how-it-works'
  | '/about'
  | '/privacy'
  | '/terms'
  | '/contact';

export type ThemeMode = 'light' | 'dark';

export type EditorToolId =
  | 'select'
  | 'text'
  | 'brush'
  | 'eraser'
  | 'blur'
  | 'pixelate'
  | 'arrow'
  | 'line'
  | 'rect'
  | 'circle'
  | 'highlight'
  | 'crop'
  | 'image'
  | 'sticker'
  | 'mark-sensitive';

export type RedactionCoverMethod = 'blur' | 'pixelate' | 'solid';

export interface SensitiveRegion {
  id: string;
  label: string;
  rect: CropRect;
}

export interface SensitiveRegionStatus {
  region: SensitiveRegion;
  covered: boolean;
  coverageRatio: number;
}

export type SafetyComparisonView = 'edited' | 'original' | 'split';

export type TextAlignment = 'left' | 'center' | 'right';

export interface TextSettings {
  fontFamily: string;
  fontSize: number;
  fontWeight: 'normal' | 'bold';
  fontStyle: 'normal' | 'italic';
  underline: boolean;
  fill: string;
  backgroundColor: string;
  textAlign: TextAlignment;
  charSpacing: number;
  lineHeight: number;
  opacity: number;
  angle: number;
}

export interface ShapeSettings {
  fill: string;
  fillTransparent: boolean;
  stroke: string;
  strokeWidth: number;
  opacity: number;
  cornerRadius: number;
  angle: number;
}

export interface BrushSettings {
  color: string;
  size: number;
  opacity: number;
  smoothing: number;
  mode: 'draw' | 'select';
}

export interface HighlightSettings {
  color: string;
  size: number;
  opacity: number;
}

export interface BlurSettings {
  intensity: number;
  defaultSize: number;
  defaultHeight?: number;
}

export interface PixelateSettings {
  blockSize: number;
  defaultSize: number;
  defaultHeight?: number;
}

export type CropPresetId = 'free' | '16:9' | '4:3' | '1:1' | '9:16';

export interface CropRect {
  left: number;
  top: number;
  width: number;
  height: number;
}

export interface ImageMetadata {
  fileName: string;
  fileType: string;
  fileSizeBytes: number;
  originalWidth: number;
  originalHeight: number;
  currentWidth: number;
  currentHeight: number;
}

export type ExportFormat = 'png' | 'jpeg';

export interface ExportOptions {
  format: ExportFormat;
  quality: number;
  scale: number;
}

export type SelectedObjectKind =
  | 'none'
  | 'text'
  | 'shape'
  | 'rect'
  | 'path'
  | 'blur'
  | 'pixelate'
  | 'image'
  | 'group'
  | 'multiple';

export interface PathSettings {
  color: string;
  size: number;
  opacity: number;
  kind: 'brush' | 'highlight';
}

export interface SelectedObjectInfo {
  kind: SelectedObjectKind;
  shapeType?: 'rect' | 'circle' | 'line' | 'arrow';
  id?: string;
  text?: string;
  textSettings?: TextSettings;
  shapeSettings?: ShapeSettings;
  pathSettings?: PathSettings;
  blurIntensity?: number;
  pixelBlockSize?: number;
  opacity: number;
  angle: number;
}
