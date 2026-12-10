import {
  ArrowRight,
  Crop,
  Download,
  Droplets,
  Eraser,
  Grid2x2,
  Highlighter,
  ImagePlus,
  Layers,
  Paintbrush,
  Square,
  Sticker,
  Type,
} from 'lucide-react';
import type { RoutePath } from '../types/editor';

interface FeaturesPageProps {
  onNavigate: (route: RoutePath) => void;
}

const FEATURE_GROUPS = [
  {
    icon: Type,
    title: 'Text & Manual Replacement',
    summary:
      'Insert multiple editable text boxes with full control over font family, size, color, bold, italic, underline, background fill, alignment, letter spacing, line height, opacity, and rotation.',
    guideTitle: 'How to edit screenshot text manually',
    guideBody:
      'Because a screenshot is a flattened pixel image, original text cannot be automatically detected or edited. Instead, select the Brush or Rectangle tool, match the background color behind the old text, paint or draw over it cleanly, then add your new sentence with the Text tool.',
  },
  {
    icon: Droplets,
    title: 'Area Blur Tool',
    summary:
      'Drag a blur box over sensitive blocks such as emails, names, account balances, or order numbers, and fine-tune blur intensity in the right-hand inspector.',
    guideTitle: 'How to blur sensitive screenshot information',
    guideBody:
      'Choose Blur from the left toolbar and drag across the sensitive text or image region. Adjust the intensity slider until the underlying detail is unreadable, or move and resize the blur box anytime before exporting.',
  },
  {
    icon: Grid2x2,
    title: 'Mosaic Pixelate Tool',
    summary:
      'Apply crisp square pixelation blocks over phone numbers, license keys, or faces where mosaic redaction is preferred over smooth blur.',
    guideTitle: 'When to choose Pixelate over Blur',
    guideBody:
      'Use Pixelate for high-contrast text like API tokens or phone numbers. Increasing the block size combines nearby pixels into uniform squares directly inside your browser.',
  },
  {
    icon: ArrowRight,
    title: 'Arrows, Lines, Shapes & Highlights',
    summary:
      'Draw crisp directional arrows, straight lines, rectangles, rounded rectangles, circles, ellipses, and translucent highlight strokes.',
    guideTitle: 'How to add arrows and highlight areas',
    guideBody:
      'Select Arrow or Highlight, drag directly on the canvas, and adjust stroke thickness, border color, fill color, corner radius, or opacity. Use Bring Forward or Send Backward to manage overlapping callouts.',
  },
  {
    icon: Crop,
    title: 'Crop, Resize, Rotate & Flip',
    summary:
      'Trim screenshots freely or snap to 16:9, 4:3, 1:1, and 9:16 ratios. Rotate 90° left or right, flip horizontally or vertically, or resize with locked aspect ratio.',
    guideTitle: 'How to crop and resize screenshots cleanly',
    guideBody:
      'Open the Crop tool, choose Free or a preset aspect ratio, position the crop frame over the area you want to keep, and click Apply Crop. Dimensions update immediately without stretching the image.',
  },
  {
    icon: Download,
    title: 'Stickers, Overlays & Clean Export',
    summary:
      'Insert secondary PNG/JPG images or built-in vector stickers (step numbers, checkmarks, warning badges), then download as PNG or JPG.',
    guideTitle: 'How to download edited screenshots without UI clutter',
    guideBody:
      'Click Download in the top toolbar, pick PNG for lossless sharpness or JPG with a custom quality slider, and save directly to your device. Selection handles and toolbars are automatically excluded.',
  },
];

const EXTRA_TOOLS = [
  { icon: Paintbrush, name: 'Smooth Freehand Brush', desc: 'Adjustable size, color, and opacity for covering or sketching.' },
  { icon: Eraser, name: 'Annotation Eraser', desc: 'Remove added drawings, text, and shapes without affecting the workspace.' },
  { icon: Layers, name: 'Layer Ordering & Undo/Redo', desc: 'Bring forward, send backward, duplicate, and step through bounded edit history.' },
  { icon: Highlighter, name: 'Translucent Highlighter', desc: 'Mark up key phrases without obscuring the text underneath.' },
  { icon: Square, name: 'Vector Shapes', desc: 'Rectangles, rounded cards, circles, and ellipses with optional transparent fill.' },
  { icon: ImagePlus, name: 'Overlay Images & Stickers', desc: 'Place logos, secondary captures, and step indicators directly on canvas.' },
  { icon: Sticker, name: 'Curated Vector Stickers', desc: 'Crisp resolution-independent SVG badges ready for documentation.' },
];

export function FeaturesPage({ onNavigate }: FeaturesPageProps) {
  return (
    <div className="mx-auto max-w-7xl px-4 py-14 sm:px-6 lg:px-8">
      <div className="max-w-3xl">
        <h1 className="font-display text-3xl font-extrabold tracking-tight text-slate-900 sm:text-4xl dark:text-white">
          Features &amp; Practical Editing Guides
        </h1>
        <p className="mt-4 text-base leading-relaxed text-slate-600 sm:text-lg dark:text-slate-400">
          Every tool in Screenshot Doctor runs manually in your browser so you retain full control
          over typography, redaction, callouts, and image export.
        </p>
      </div>

      <div className="mt-12 grid grid-cols-1 gap-6 md:grid-cols-2">
        {FEATURE_GROUPS.map(({ icon: Icon, title, summary, guideTitle, guideBody }) => (
          <article
            key={title}
            className="flex flex-col justify-between rounded-xl border border-slate-200 bg-white p-6 dark:border-slate-800 dark:bg-slate-900"
          >
            <div>
              <div className="inline-flex h-10 w-10 items-center justify-center rounded-lg bg-blue-50 text-blue-600 dark:bg-blue-950 dark:text-blue-400">
                <Icon className="h-5 w-5" />
              </div>
              <h2 className="font-display mt-4 text-xl font-bold text-slate-900 dark:text-white">
                {title}
              </h2>
              <p className="mt-2 text-sm leading-relaxed text-slate-600 dark:text-slate-400">
                {summary}
              </p>
            </div>

            <div className="mt-6 border-t border-slate-100 pt-4 dark:border-slate-800">
              <h3 className="text-sm font-semibold text-slate-900 dark:text-white">{guideTitle}</h3>
              <p className="mt-1.5 text-sm leading-relaxed text-slate-600 dark:text-slate-400">
                {guideBody}
              </p>
            </div>
          </article>
        ))}
      </div>

      <section className="mt-14 rounded-xl border border-slate-200 bg-white p-6 sm:p-8 dark:border-slate-800 dark:bg-slate-900">
        <h2 className="font-display text-xl font-bold text-slate-900 dark:text-white">
          Additional Workspace Capabilities
        </h2>
        <div className="mt-6 grid grid-cols-1 gap-6 sm:grid-cols-2 lg:grid-cols-3">
          {EXTRA_TOOLS.map(({ icon: Icon, name, desc }) => (
            <div key={name} className="flex items-start gap-3">
              <Icon className="mt-0.5 h-5 w-5 shrink-0 text-blue-600 dark:text-blue-400" />
              <div>
                <h3 className="text-sm font-semibold text-slate-900 dark:text-white">{name}</h3>
                <p className="mt-1 text-xs leading-relaxed text-slate-600 dark:text-slate-400">
                  {desc}
                </p>
              </div>
            </div>
          ))}
        </div>

        <div className="mt-8 flex justify-start">
          <button
            type="button"
            onClick={() => onNavigate('/editor')}
            className="inline-flex items-center gap-2 rounded-lg bg-blue-600 px-5 py-2.5 text-sm font-semibold text-white transition-colors hover:bg-blue-700 cursor-pointer"
          >
            <span>Open the Editor</span>
            <ArrowRight className="h-4 w-4" />
          </button>
        </div>
      </section>
    </div>
  );
}
