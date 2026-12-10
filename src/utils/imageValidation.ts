import type { CropPresetId } from '../types/editor';

export const ALLOWED_IMAGE_MIME_TYPES = [
  'image/png',
  'image/jpeg',
  'image/jpg',
  'image/webp',
] as const;

export const ALLOWED_IMAGE_EXTENSIONS = ['.png', '.jpg', '.jpeg', '.webp'] as const;

export interface FileValidationResult {
  valid: boolean;
  error?: string;
}

export function formatBytes(bytes: number): string {
  if (!Number.isFinite(bytes) || bytes <= 0) return '0 B';
  const units = ['B', 'KB', 'MB', 'GB'];
  const idx = Math.min(Math.floor(Math.log(bytes) / Math.log(1024)), units.length - 1);
  const value = bytes / Math.pow(1024, idx);
  return `${value >= 10 || idx === 0 ? value.toFixed(0) : value.toFixed(1)} ${units[idx]}`;
}

export function validateImageFile(
  file: Pick<File, 'name' | 'type' | 'size'>,
  maxSizeMb: number = 15,
): FileValidationResult {
  if (!file) {
    return { valid: false, error: 'No file was selected. Please choose a screenshot to upload.' };
  }

  const lowerName = file.name.toLowerCase();
  const hasValidExt = ALLOWED_IMAGE_EXTENSIONS.some((ext) => lowerName.endsWith(ext));
  const mime = (file.type || '').toLowerCase();
  const hasValidMime =
    mime === '' ? hasValidExt : (ALLOWED_IMAGE_MIME_TYPES as readonly string[]).includes(mime);

  if (!hasValidExt && !hasValidMime) {
    return {
      valid: false,
      error: `Unsupported file format${file.name ? ` (${file.name})` : ''}. Please upload a PNG, JPG, JPEG, or WEBP image.`,
    };
  }

  if (mime && !(ALLOWED_IMAGE_MIME_TYPES as readonly string[]).includes(mime)) {
    return {
      valid: false,
      error: `Unsupported image type (${mime}). Only PNG, JPG, JPEG, and WEBP files are supported.`,
    };
  }

  if (file.size <= 0) {
    return {
      valid: false,
      error: 'The selected file appears to be empty or corrupted.',
    };
  }

  const maxBytes = maxSizeMb * 1024 * 1024;
  if (file.size > maxBytes) {
    return {
      valid: false,
      error: `This file is ${formatBytes(file.size)}, which exceeds the ${maxSizeMb} MB browser editing limit. Try compressing or resizing it first.`,
    };
  }

  return { valid: true };
}

export function getPresetAspectRatio(preset: CropPresetId): number | null {
  switch (preset) {
    case '16:9':
      return 16 / 9;
    case '4:3':
      return 4 / 3;
    case '1:1':
      return 1;
    case '9:16':
      return 9 / 16;
    default:
      return null;
  }
}

export function getExportFileName(originalName: string, format: 'png' | 'jpeg'): string {
  const cleanBase = originalName
    .replace(/\.[^/.]+$/, '')
    .replace(/[^a-zA-Z0-9_-]+/g, '-')
    .replace(/^-+|-+$/g, '');
  const base = cleanBase || 'screenshot';
  const ext = format === 'jpeg' ? 'jpg' : 'png';
  return `${base}-edited.${ext}`;
}
