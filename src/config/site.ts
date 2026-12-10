export const SITE_CONFIG = {
  name: 'Screenshot Doctor',
  tagline: 'Upload. Edit. Download. Done.',
  canonicalOrigin: 'https://screenshotdoctor.app',
  maxUploadMb: Number(import.meta.env.VITE_MAX_UPLOAD_MB || 15),
  privacyStatement:
    'Your screenshots stay on your device. Screenshot Doctor processes images locally in your browser. We do not require an account or upload your screenshots to our servers.',
};

export interface FontOption {
  label: string;
  value: string;
  category: 'Sans' | 'Display' | 'Serif' | 'Mono';
}

export const EDITOR_FONTS: FontOption[] = [
  { label: 'DM Sans', value: 'DM Sans', category: 'Sans' },
  { label: 'Plus Jakarta Sans', value: 'Plus Jakarta Sans', category: 'Sans' },
  { label: 'Arial', value: 'Arial, Helvetica, sans-serif', category: 'Sans' },
  { label: 'Verdana', value: 'Verdana, Geneva, sans-serif', category: 'Sans' },
  { label: 'Trebuchet MS', value: 'Trebuchet MS, sans-serif', category: 'Sans' },
  { label: 'Oswald', value: 'Oswald', category: 'Display' },
  { label: 'Impact', value: 'Impact, Charcoal, sans-serif', category: 'Display' },
  { label: 'Lora', value: 'Lora', category: 'Serif' },
  { label: 'Georgia', value: 'Georgia, serif', category: 'Serif' },
  { label: 'Times New Roman', value: 'Times New Roman, serif', category: 'Serif' },
  { label: 'JetBrains Mono', value: 'JetBrains Mono', category: 'Mono' },
  { label: 'Courier New', value: 'Courier New, monospace', category: 'Mono' },
];

export const COLOR_SWATCHES = [
  '#0f172a',
  '#ffffff',
  '#2563eb',
  '#dc2626',
  '#16a34a',
  '#d97706',
  '#7c3aed',
  '#64748b',
];

export const HIGHLIGHT_SWATCHES = [
  '#facc15',
  '#4ade80',
  '#38bdf8',
  '#fb7185',
  '#c084fc',
];

export const FAQ_ITEMS = [
  {
    question: 'Are my screenshots uploaded to any server?',
    answer:
      'No. All image loading, editing, blurring, pixelation, cropping, and exporting happen directly inside your browser using the HTML5 Canvas API. Your files never leave your device.',
  },
  {
    question: 'Can Screenshot Doctor edit existing text inside a screenshot automatically?',
    answer:
      'No. Screenshots are flat raster images, and Screenshot Doctor does not use AI or OCR. To change existing text manually, cover the original area with the Brush or Rectangle tool matched to the background color, then place new text on top using the Text tool.',
  },
  {
    question: 'Do I need to create an account or pay to download?',
    answer:
      'No registration, login, email verification, or subscription is required. You can open the editor, upload an image, make your edits, and download the PNG or JPG file immediately.',
  },
  {
    question: 'What happens to my edits if I close or refresh the tab?',
    answer:
      'Editing state is held temporarily in browser memory during your active session. We do not save your screenshots in databases, localStorage, or IndexedDB, so closing or refreshing the page ends your session and discards unsaved edits.',
  },
  {
    question: 'Which image formats and file sizes are supported?',
    answer:
      'You can upload PNG, JPG, JPEG, and WEBP images up to 15 MB by default, and export your finished screenshot as a crisp PNG or a quality-adjusted JPG at original resolution.',
  },
];
