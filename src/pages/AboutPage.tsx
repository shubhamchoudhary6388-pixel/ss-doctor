import { ArrowRight, Lock, Monitor, Sliders } from 'lucide-react';
import { SITE_CONFIG } from '../config/site';
import type { RoutePath } from '../types/editor';

interface AboutPageProps {
  onNavigate: (route: RoutePath) => void;
}

export function AboutPage({ onNavigate }: AboutPageProps) {
  return (
    <div className="mx-auto max-w-4xl px-4 py-14 sm:px-6 lg:px-8">
      <h1 className="font-display text-3xl font-extrabold tracking-tight text-slate-900 sm:text-4xl dark:text-white">
        About Screenshot Doctor
      </h1>
      <p className="mt-4 text-base leading-relaxed text-slate-600 sm:text-lg dark:text-slate-400">
        Screenshot Doctor was built around a simple premise: quick screenshot edits should not
        require creating an account, uploading private files to remote servers, or navigating
        bloated desktop software.
      </p>

      <div className="mt-10 grid grid-cols-1 gap-6 md:grid-cols-3">
        <div className="rounded-xl border border-slate-200 bg-white p-6 dark:border-slate-800 dark:bg-slate-900">
          <Lock className="h-5 w-5 text-blue-600 dark:text-blue-400" />
          <h2 className="font-display mt-3 text-base font-bold text-slate-900 dark:text-white">
            Browser-Only Processing
          </h2>
          <p className="mt-2 text-sm leading-relaxed text-slate-600 dark:text-slate-400">
            Every canvas operation, blur pass, pixelation block, crop, and export executes locally on
            your device.
          </p>
        </div>

        <div className="rounded-xl border border-slate-200 bg-white p-6 dark:border-slate-800 dark:bg-slate-900">
          <Sliders className="h-5 w-5 text-blue-600 dark:text-blue-400" />
          <h2 className="font-display mt-3 text-base font-bold text-slate-900 dark:text-white">
            Manual Control First
          </h2>
          <p className="mt-2 text-sm leading-relaxed text-slate-600 dark:text-slate-400">
            No opaque automated filters or generative alterations. You decide exactly what changes
            and where every element sits.
          </p>
        </div>

        <div className="rounded-xl border border-slate-200 bg-white p-6 dark:border-slate-800 dark:bg-slate-900">
          <Monitor className="h-5 w-5 text-blue-600 dark:text-blue-400" />
          <h2 className="font-display mt-3 text-base font-bold text-slate-900 dark:text-white">
            Open Access
          </h2>
          <p className="mt-2 text-sm leading-relaxed text-slate-600 dark:text-slate-400">
            No mandatory subscription, login screen, or email verification wall between you and
            downloading your image.
          </p>
        </div>
      </div>

      <section className="mt-10 rounded-xl border border-slate-200 bg-white p-6 sm:p-8 dark:border-slate-800 dark:bg-slate-900">
        <h2 className="font-display text-xl font-bold text-slate-900 dark:text-white">
          Our Privacy Commitment
        </h2>
        <p className="mt-3 text-sm leading-relaxed text-slate-600 dark:text-slate-400">
          {SITE_CONFIG.privacyStatement} Temporary editing projects exist only in active browser
          memory and are never persisted to remote databases or browser storage.
        </p>
        <div className="mt-6">
          <button
            type="button"
            onClick={() => onNavigate('/editor')}
            className="inline-flex items-center gap-2 rounded-lg bg-blue-600 px-5 py-2.5 text-sm font-semibold text-white transition-colors hover:bg-blue-700 cursor-pointer"
          >
            <span>Start Editing</span>
            <ArrowRight className="h-4 w-4" />
          </button>
        </div>
      </section>
    </div>
  );
}
