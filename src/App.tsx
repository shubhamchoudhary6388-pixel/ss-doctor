import { lazy, Suspense, useCallback, useEffect, useState } from 'react';
import { OpenChatSection } from './components/chat/OpenChatSection';
import { Footer } from './components/layout/Footer';
import { Header } from './components/layout/Header';
import { ThemeProvider } from './components/layout/ThemeContext';
import { HomePage } from './pages/HomePage';
import type { RoutePath } from './types/editor';
import { applySeoMetadata } from './utils/seo';

// Lazy-load non-initial routes so the landing page loads fast
const EditorPage = lazy(() =>
  import('./pages/EditorPage').then((m) => ({ default: m.EditorPage })),
);
const FeaturesPage = lazy(() =>
  import('./pages/FeaturesPage').then((m) => ({ default: m.FeaturesPage })),
);
const HowItWorksPage = lazy(() =>
  import('./pages/HowItWorksPage').then((m) => ({ default: m.HowItWorksPage })),
);
const AboutPage = lazy(() =>
  import('./pages/AboutPage').then((m) => ({ default: m.AboutPage })),
);
const PrivacyPolicyPage = lazy(() =>
  import('./pages/PrivacyPolicyPage').then((m) => ({ default: m.PrivacyPolicyPage })),
);
const TermsPage = lazy(() =>
  import('./pages/TermsPage').then((m) => ({ default: m.TermsPage })),
);
const ContactPage = lazy(() =>
  import('./pages/ContactPage').then((m) => ({ default: m.ContactPage })),
);

const VALID_ROUTES: RoutePath[] = [
  '/',
  '/editor',
  '/features',
  '/how-it-works',
  '/about',
  '/privacy',
  '/terms',
  '/contact',
];

function parseRouteFromLocation(): RoutePath {
  if (typeof window === 'undefined') return '/';
  const raw = window.location.pathname.replace(/\/+$/, '') || '/';
  if ((VALID_ROUTES as string[]).includes(raw)) {
    return raw as RoutePath;
  }
  return '/';
}

function PageFallback() {
  return (
    <div className="mx-auto flex min-h-[60vh] max-w-7xl items-center justify-center px-4 text-sm text-slate-500 dark:text-slate-400">
      Loading view...
    </div>
  );
}

export default function App() {
  const [route, setRoute] = useState<RoutePath>(parseRouteFromLocation);

  const navigate = useCallback((nextRoute: RoutePath) => {
    setRoute(nextRoute);
    if (typeof window !== 'undefined' && window.location.pathname !== nextRoute) {
      window.history.pushState({}, '', nextRoute);
    }
    window.scrollTo({ top: 0, behavior: 'auto' });
  }, []);

  useEffect(() => {
    const onPopState = () => {
      setRoute(parseRouteFromLocation());
    };
    window.addEventListener('popstate', onPopState);
    return () => window.removeEventListener('popstate', onPopState);
  }, []);

  useEffect(() => {
    applySeoMetadata(route);
  }, [route]);

  return (
    <ThemeProvider>
      <div className="flex min-h-screen flex-col bg-slate-50 text-slate-900 dark:bg-slate-950 dark:text-slate-100">
        <Header currentRoute={route} onNavigate={navigate} />

        <main className="flex-1">
          <Suspense fallback={<PageFallback />}>
            {route === '/' && <HomePage onNavigate={navigate} />}
            {route === '/editor' && <EditorPage />}
            {route === '/features' && <FeaturesPage onNavigate={navigate} />}
            {route === '/how-it-works' && <HowItWorksPage onNavigate={navigate} />}
            {route === '/about' && <AboutPage onNavigate={navigate} />}
            {route === '/privacy' && <PrivacyPolicyPage onNavigate={navigate} />}
            {route === '/terms' && <TermsPage onNavigate={navigate} />}
            {route === '/contact' && <ContactPage />}
          </Suspense>
        </main>

        <OpenChatSection />
        <Footer onNavigate={navigate} />
      </div>
    </ThemeProvider>
  );
}
