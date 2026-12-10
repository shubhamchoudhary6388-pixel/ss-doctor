import type { RoutePath } from '../types/editor';

interface TermsPageProps {
  onNavigate: (route: RoutePath) => void;
}

export function TermsPage({ onNavigate }: TermsPageProps) {
  return (
    <div className="mx-auto max-w-3xl px-4 py-14 sm:px-6 lg:px-8">
      <h1 className="font-display text-3xl font-extrabold tracking-tight text-slate-900 sm:text-4xl dark:text-white">
        Terms and Conditions
      </h1>
      <p className="mt-3 text-sm text-slate-500 dark:text-slate-400">
        Effective Date: December 2026
      </p>

      <div className="mt-8 space-y-7 text-sm leading-relaxed text-slate-700 dark:text-slate-300">
        <section>
          <h2 className="font-display text-lg font-bold text-slate-900 dark:text-white">
            1. Service Description
          </h2>
          <p className="mt-2">
            Screenshot Doctor provides a free, client-side web utility for manually editing,
            annotating, blurring, pixelating, cropping, and exporting images in your web browser.
          </p>
        </section>

        <section>
          <h2 className="font-display text-lg font-bold text-slate-900 dark:text-white">
            2. User Responsibility &amp; Acceptable Use
          </h2>
          <p className="mt-2">
            You retain all rights and responsibility for the screenshots and images you edit using
            Screenshot Doctor. You agree not to use the tool to create deceptive, unlawful, or
            fraudulent documents, or to infringe the intellectual property or privacy rights of
            others.
          </p>
        </section>

        <section>
          <h2 className="font-display text-lg font-bold text-slate-900 dark:text-white">
            3. Local Session Volatility
          </h2>
          <p className="mt-2">
            Because Screenshot Doctor operates strictly in browser memory without cloud accounts or
            persistent image storage, unsaved edits are discarded if you close, reload, or reset
            the browser tab. Please download your finished screenshot before leaving the editor.
          </p>
        </section>

        <section>
          <h2 className="font-display text-lg font-bold text-slate-900 dark:text-white">
            4. Disclaimer of Warranties
          </h2>
          <p className="mt-2">
            Screenshot Doctor is provided on an &ldquo;as is&rdquo; and &ldquo;as available&rdquo;
            basis without warranties of any kind. Browser memory limits, font availability, and
            device hardware capabilities may affect performance on very large images.
          </p>
        </section>

        <section>
          <h2 className="font-display text-lg font-bold text-slate-900 dark:text-white">
            5. Contact
          </h2>
          <p className="mt-2">
            Questions or feedback regarding these terms may be submitted through our{' '}
            <a
              href="/contact"
              onClick={(e) => {
                e.preventDefault();
                onNavigate('/contact');
              }}
              className="font-medium text-blue-600 underline hover:text-blue-700 dark:text-blue-400"
            >
              Contact / Feedback page
            </a>
            .
          </p>
        </section>
      </div>
    </div>
  );
}
