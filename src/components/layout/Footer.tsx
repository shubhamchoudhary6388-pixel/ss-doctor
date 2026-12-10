import { Moon, Sun } from 'lucide-react';
import { SITE_CONFIG } from '../../config/site';
import type { RoutePath } from '../../types/editor';
import { useTheme } from './ThemeContext';

interface FooterProps {
  onNavigate: (route: RoutePath) => void;
}

export function Footer({ onNavigate }: FooterProps) {
  const { theme, toggleTheme } = useTheme();
  const currentYear = new Date().getFullYear();

  const handleLink = (e: React.MouseEvent, route: RoutePath) => {
    e.preventDefault();
    onNavigate(route);
  };

  return (
    <footer className="border-t border-slate-200 bg-white dark:border-slate-800 dark:bg-slate-950">
      <div className="mx-auto max-w-7xl px-4 py-12 sm:px-6 lg:px-8">
        <div className="grid grid-cols-1 gap-10 md:grid-cols-12">
          <div className="md:col-span-5">
            <a
              href="/"
              onClick={(e) => handleLink(e, '/')}
              className="font-display text-lg font-bold tracking-tight text-slate-900 dark:text-white"
            >
              {SITE_CONFIG.name}
            </a>
            <p className="mt-3 max-w-md text-sm leading-relaxed text-slate-600 dark:text-slate-400">
              {SITE_CONFIG.tagline} A fast, manual screenshot editor that runs directly inside your
              browser. No accounts, no server uploads, and no persistent storage of your images.
            </p>
            <div className="mt-5 flex items-center gap-3">
              <button
                type="button"
                onClick={toggleTheme}
                aria-label={`Switch to ${theme === 'light' ? 'dark' : 'light'} theme`}
                className="inline-flex items-center gap-2 rounded-lg border border-slate-200 bg-slate-50 px-3 py-2 text-xs font-medium text-slate-700 transition-colors hover:bg-slate-100 cursor-pointer dark:border-slate-800 dark:bg-slate-900 dark:text-slate-300 dark:hover:bg-slate-800"
              >
                {theme === 'light' ? (
                  <>
                    <Moon className="h-3.5 w-3.5" />
                    <span>Dark Theme</span>
                  </>
                ) : (
                  <>
                    <Sun className="h-3.5 w-3.5" />
                    <span>Light Theme</span>
                  </>
                )}
              </button>
            </div>
          </div>

          <div className="md:col-span-3">
            <h2 className="text-sm font-semibold text-slate-900 dark:text-white">Product</h2>
            <ul className="mt-3 space-y-2.5 text-sm text-slate-600 dark:text-slate-400">
              <li>
                <a
                  href="/editor"
                  onClick={(e) => handleLink(e, '/editor')}
                  className="hover:text-slate-900 dark:hover:text-white"
                >
                  Open Screenshot Editor
                </a>
              </li>
              <li>
                <a
                  href="/features"
                  onClick={(e) => handleLink(e, '/features')}
                  className="hover:text-slate-900 dark:hover:text-white"
                >
                  Features & Guides
                </a>
              </li>
              <li>
                <a
                  href="/how-it-works"
                  onClick={(e) => handleLink(e, '/how-it-works')}
                  className="hover:text-slate-900 dark:hover:text-white"
                >
                  How It Works
                </a>
              </li>
              <li>
                <a
                  href="/about"
                  onClick={(e) => handleLink(e, '/about')}
                  className="hover:text-slate-900 dark:hover:text-white"
                >
                  About
                </a>
              </li>
            </ul>
          </div>

          <div className="md:col-span-4">
            <h2 className="text-sm font-semibold text-slate-900 dark:text-white">
              Privacy & Support
            </h2>
            <ul className="mt-3 space-y-2.5 text-sm text-slate-600 dark:text-slate-400">
              <li>
                <a
                  href="/privacy"
                  onClick={(e) => handleLink(e, '/privacy')}
                  className="hover:text-slate-900 dark:hover:text-white"
                >
                  Privacy Policy
                </a>
              </li>
              <li>
                <a
                  href="/terms"
                  onClick={(e) => handleLink(e, '/terms')}
                  className="hover:text-slate-900 dark:hover:text-white"
                >
                  Terms and Conditions
                </a>
              </li>
              <li>
                <a
                  href="/contact"
                  onClick={(e) => handleLink(e, '/contact')}
                  className="hover:text-slate-900 dark:hover:text-white"
                >
                  Contact / Feedback
                </a>
              </li>
            </ul>
            <p className="mt-4 text-xs leading-relaxed text-slate-500 dark:text-slate-500">
              {SITE_CONFIG.privacyStatement}
            </p>
          </div>
        </div>

        <div className="mt-10 flex flex-col items-start justify-between gap-4 border-t border-slate-200 pt-6 text-xs text-slate-500 sm:flex-row sm:items-center dark:border-slate-800 dark:text-slate-400">
          <p>&copy; {currentYear} Screenshot Doctor. All rights reserved.</p>
          <p>Client-side browser editing · No account required</p>
        </div>
      </div>
    </footer>
  );
}
