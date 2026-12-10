import { SITE_CONFIG } from '../config/site';
import type { RoutePath } from '../types/editor';

interface PrivacyPolicyPageProps {
  onNavigate: (route: RoutePath) => void;
}

export function PrivacyPolicyPage({ onNavigate }: PrivacyPolicyPageProps) {
  return (
    <div className="mx-auto max-w-3xl px-4 py-14 sm:px-6 lg:px-8">
      <h1 className="font-display text-3xl font-extrabold tracking-tight text-slate-900 sm:text-4xl dark:text-white">
        Privacy Policy
      </h1>
      <p className="mt-3 text-sm text-slate-500 dark:text-slate-400">
        Effective Date: December 2026
      </p>

      <div className="mt-8 space-y-8 text-sm leading-relaxed text-slate-700 dark:text-slate-300">
        <section className="rounded-xl border border-slate-200 bg-white p-6 dark:border-slate-800 dark:bg-slate-900">
          <h2 className="font-display text-lg font-bold text-slate-900 dark:text-white">
            1. Local Browser Image Processing
          </h2>
          <p className="mt-2">{SITE_CONFIG.privacyStatement}</p>
          <p className="mt-2">
            When you select or drop a screenshot into Screenshot Doctor, the file is read locally
            using the HTML5 File API and edited inside your browser via the HTML5 Canvas API.
            Uploaded images are never transmitted to our servers or third-party image processing
            APIs.
          </p>
        </section>

        <section>
          <h2 className="font-display text-lg font-bold text-slate-900 dark:text-white">
            2. No Accounts &amp; No Image Storage
          </h2>
          <p className="mt-2">
            Screenshot Doctor does not require registration, login, email addresses, or user
            profiles. We do not store uploaded screenshots or editing projects in remote databases,
            cloud buckets, `localStorage`, or `IndexedDB`. Editing state remains in temporary
            browser memory while your session is active. You can clear your current work using the
            Reset Canvas button or end your editing session by closing the browser tab.
          </p>
        </section>

        <section>
          <h2 className="font-display text-lg font-bold text-slate-900 dark:text-white">
            3. Analytics &amp; Permissions
          </h2>
          <p className="mt-2">
            We do not inspect, log, or run content analytics on the screenshots you edit. The
            application requests only standard browser file-picker access when you choose to upload
            an image or insert an overlay image.
          </p>
        </section>

        <section>
          <h2 className="font-display text-lg font-bold text-slate-900 dark:text-white">
            4. Advertising (Google AdSense)
          </h2>
          <p className="mt-2">
            Screenshot Doctor is supported by non-intrusive display advertising when Google AdSense
            is enabled. Third-party vendors, including Google, may use cookies or device
            identifiers to serve ads based on your prior visits to this or other websites, subject
            to applicable consent requirements in your region. Advertisements never have access to
            the images you load inside the canvas editor.
          </p>
        </section>

        <section>
          <h2 className="font-display text-lg font-bold text-slate-900 dark:text-white">
            5. Questions
          </h2>
          <p className="mt-2">
            If you have questions about how Screenshot Doctor handles privacy, please reach out via
            the{' '}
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
