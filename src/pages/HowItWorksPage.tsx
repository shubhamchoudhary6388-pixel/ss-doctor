import { ArrowRight, CheckCircle2, Info } from 'lucide-react';
import type { RoutePath } from '../types/editor';

interface HowItWorksPageProps {
  onNavigate: (route: RoutePath) => void;
}

export function HowItWorksPage({ onNavigate }: HowItWorksPageProps) {
  return (
    <div className="mx-auto max-w-4xl px-4 py-14 sm:px-6 lg:px-8">
      <h1 className="font-display text-3xl font-extrabold tracking-tight text-slate-900 sm:text-4xl dark:text-white">
        How Screenshot Doctor Works
      </h1>
      <p className="mt-4 text-base leading-relaxed text-slate-600 sm:text-lg dark:text-slate-400">
        Screenshot Doctor gives you manual, predictable editing tools that run exclusively in your
        browser. There is no account signup, no cloud upload, and no automatic guessing.
      </p>

      {/* Step-by-Step Workflow */}
      <section className="mt-10 space-y-6">
        <div className="rounded-xl border border-slate-200 bg-white p-6 dark:border-slate-800 dark:bg-slate-900">
          <h2 className="font-display text-lg font-bold text-slate-900 dark:text-white">
            Step 1: Upload or drop a screenshot locally
          </h2>
          <p className="mt-2 text-sm leading-relaxed text-slate-600 dark:text-slate-400">
            Drag and drop a PNG, JPG, JPEG, or WEBP file (up to 15 MB) onto the canvas, or browse
            from your device. Your browser reads the image directly into memory at its natural
            aspect ratio without sending bytes over the network.
          </p>
        </div>

        <div className="rounded-xl border border-slate-200 bg-white p-6 dark:border-slate-800 dark:bg-slate-900">
          <h2 className="font-display text-lg font-bold text-slate-900 dark:text-white">
            Step 2: Redact, annotate, crop, and adjust
          </h2>
          <p className="mt-2 text-sm leading-relaxed text-slate-600 dark:text-slate-400">
            Select Blur or Pixelate to cover private details, add Arrows or Highlights to draw
            attention, crop unnecessary margins, or drop in step stickers. Zoom in for fine detail
            work and use Undo or Redo whenever you change your mind.
          </p>
        </div>

        <div className="rounded-xl border border-slate-200 bg-white p-6 dark:border-slate-800 dark:bg-slate-900">
          <h2 className="font-display text-lg font-bold text-slate-900 dark:text-white">
            Step 3: Export and close your session
          </h2>
          <p className="mt-2 text-sm leading-relaxed text-slate-600 dark:text-slate-400">
            Click Download, choose PNG or JPG with your preferred quality level, and save your
            edited screenshot. When you close the browser tab or reset the canvas, temporary editing
            state is discarded.
          </p>
        </div>
      </section>

      {/* Honest Manual Text Replacement Guide */}
      <section className="mt-12 rounded-xl border border-blue-200 bg-blue-50/60 p-6 sm:p-8 dark:border-blue-900/60 dark:bg-blue-950/30">
        <div className="flex items-start gap-3">
          <Info className="mt-0.5 h-5 w-5 shrink-0 text-blue-600 dark:text-blue-400" />
          <div>
            <h2 className="font-display text-xl font-bold text-slate-900 dark:text-white">
              Manual Text Replacement Workflow
            </h2>
            <p className="mt-2 text-sm leading-relaxed text-slate-700 dark:text-slate-300">
              Because screenshots are flat bitmap images rather than editable documents, Screenshot
              Doctor does not claim to automatically detect original text or identify fonts. Here is
              the straightforward manual workflow:
            </p>
          </div>
        </div>

        <ol className="mt-6 space-y-3 text-sm text-slate-800 dark:text-slate-200">
          <li className="flex items-start gap-3">
            <CheckCircle2 className="mt-0.5 h-4 w-4 shrink-0 text-blue-600 dark:text-blue-400" />
            <span>
              <strong>1. Cover the original text:</strong> Select the Rectangle or Brush tool and
              set its fill color to match the background behind the text you want to replace.
            </span>
          </li>
          <li className="flex items-start gap-3">
            <CheckCircle2 className="mt-0.5 h-4 w-4 shrink-0 text-blue-600 dark:text-blue-400" />
            <span>
              <strong>2. Insert replacement text:</strong> Choose the Text tool, click on the
              canvas, and type your updated wording.
            </span>
          </li>
          <li className="flex items-start gap-3">
            <CheckCircle2 className="mt-0.5 h-4 w-4 shrink-0 text-blue-600 dark:text-blue-400" />
            <span>
              <strong>3. Match typography and alignment:</strong> Use the right-hand inspector to
              adjust font family, size, color, weight, letter spacing, and position until it blends
              naturally.
            </span>
          </li>
        </ol>

        <div className="mt-6">
          <button
            type="button"
            onClick={() => onNavigate('/editor')}
            className="inline-flex items-center gap-2 rounded-lg bg-blue-600 px-5 py-2.5 text-sm font-semibold text-white transition-colors hover:bg-blue-700 cursor-pointer"
          >
            <span>Try It in the Editor</span>
            <ArrowRight className="h-4 w-4" />
          </button>
        </div>
      </section>
    </div>
  );
}
