import { SITE_CONFIG } from '../config/site';
import type { RoutePath } from '../types/editor';

export interface RouteSeoMetadata {
  title: string;
  description: string;
  path: RoutePath;
}

export const ROUTE_SEO_MAP: Record<RoutePath, RouteSeoMetadata> = {
  '/': {
    title: 'Screenshot Doctor – Privacy-First Online Screenshot Editor',
    description:
      'Edit screenshots directly in your browser. Add text, blur sensitive information, pixelate details, draw arrows, crop, and download with zero signup or uploads.',
    path: '/',
  },
  '/editor': {
    title: 'Screenshot Editor – Screenshot Doctor',
    description:
      'Free browser-based screenshot editor. Upload PNG, JPG, or WEBP images locally to annotate, blur private info, replace text manually, crop, and download.',
    path: '/editor',
  },
  '/features': {
    title: 'Features & Editing Guides – Screenshot Doctor',
    description:
      'Explore manual text editing, area blur, pixelation, arrows, highlights, cropping, and local PNG/JPG export inside Screenshot Doctor.',
    path: '/features',
  },
  '/how-it-works': {
    title: 'How It Works – Screenshot Doctor',
    description:
      'Learn how to upload a screenshot, replace text manually, hide sensitive details with blur or pixelate, and export without creating an account.',
    path: '/how-it-works',
  },
  '/about': {
    title: 'About – Screenshot Doctor',
    description:
      'Screenshot Doctor is a privacy-first, account-free online screenshot editor built to process every edit directly inside your browser.',
    path: '/about',
  },
  '/privacy': {
    title: 'Privacy Policy – Screenshot Doctor',
    description:
      'Read how Screenshot Doctor keeps your screenshots on your device with zero server uploads, zero accounts, and browser-memory-only editing.',
    path: '/privacy',
  },
  '/terms': {
    title: 'Terms and Conditions – Screenshot Doctor',
    description:
      'Terms of use for Screenshot Doctor, a free client-side browser screenshot editing utility.',
    path: '/terms',
  },
  '/contact': {
    title: 'Contact & Feedback – Screenshot Doctor',
    description:
      'Send feedback, report browser issues, or suggest editing tools for Screenshot Doctor.',
    path: '/contact',
  },
};

export function applySeoMetadata(route: RoutePath): void {
  const meta = ROUTE_SEO_MAP[route] || ROUTE_SEO_MAP['/'];
  document.title = meta.title;

  const setMeta = (selector: string, content: string) => {
    const el = document.querySelector(selector);
    if (el) el.setAttribute('content', content);
  };

  setMeta('meta[name="description"]', meta.description);
  setMeta('meta[property="og:title"]', meta.title);
  setMeta('meta[property="og:description"]', meta.description);
  setMeta('meta[name="twitter:title"]', meta.title);
  setMeta('meta[name="twitter:description"]', meta.description);

  const canonical = document.querySelector('link[rel="canonical"]');
  if (canonical) {
    const origin =
      typeof window !== 'undefined' && window.location.origin.startsWith('http')
        ? SITE_CONFIG.canonicalOrigin
        : SITE_CONFIG.canonicalOrigin;
    canonical.setAttribute('href', `${origin}${meta.path}`);
  }
}
