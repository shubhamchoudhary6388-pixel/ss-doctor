import {
  ArrowRight,
  ChevronDown,
  Crop,
  Download,
  Droplets,
  Eraser,
  Grid2x2,
  Highlighter,
  ImagePlus,
  Lock,
  MousePointer,
  Paintbrush,
  ShieldCheck,
  Square,
  Sticker,
  Type,
  Upload,
} from 'lucide-react';
import { useState } from 'react';
import { AdvertisementSlot } from '../components/layout/AdvertisementSlot';
import { FAQ_ITEMS, SITE_CONFIG } from '../config/site';
import type { RoutePath } from '../types/editor';

interface HomePageProps {
  onNavigate: (route: RoutePath) => void;
}

type ShowcaseTabId = 'redact' | 'text' | 'annotate' | 'crop';

const SHOWCASE_TABS: Array<{
  id: ShowcaseTabId;
  label: string;
  title: string;
  description: string;
  points: string[];
}> = [
  {
    id: 'redact',
    label: 'Blur & Pixelate',
    title: 'Hide sensitive information before sharing',
    description:
      'Drag a blur or pixelate region directly over email addresses, phone numbers, API tokens, or customer names. Adjust intensity or block size at any time.',
    points: [
      'Adjustable Gaussian-style blur intensity and mosaic block size',
      'Reposition or delete redaction boxes independently from the original image',
      'Processed on pixel buffers directly in browser memory',
    ],
  },
  {
    id: 'text',
    label: 'Manual Text',
    title: 'Add or manually replace text cleanly',
    description:
      'Insert sharp, readable labels or manually cover outdated text with a matched background rectangle and place new formatted text on top.',
    points: [
      'Curated sans, serif, display, and monospace fonts loaded reliably for export',
      'Font size, bold, italic, underline, alignment, letter spacing, and line height',
      'Background fill, opacity, rotation, and object duplication controls',
    ],
  },
  {
    id: 'annotate',
    label: 'Arrows & Shapes',
    title: 'Direct attention with crisp vector callouts',
    description:
      'Draw crisp arrows, lines, rectangles, rounded boxes, circles, freehand brush strokes, and semi-transparent highlighter marks.',
    points: [
      'Customizable stroke width, border color, fill color, and corner radius',
      'Bring forward or send backward across annotation layers',
      'Built-in numbered step badges, checkmarks, and warning stickers',
    ],
  },
  {
    id: 'crop',
    label: 'Crop & Export',
    title: 'Trim, transform, and download at full quality',
    description:
      'Crop freely or lock common aspect ratios like 16:9, 4:3, 1:1, or 9:16. Rotate, flip, resize, and export as PNG or quality-tuned JPG.',
    points: [
      'Preserves original screenshot dimensions unless you resize or crop',
      'No editor handles, selection boxes, or toolbars appear in exported files',
      'Instant local download using the HTML5 Canvas API',
    ],
  },
];

const TOOL_LIST = [
  { name: 'Select & Move', icon: MousePointer },
  { name: 'Add Text', icon: Type },
  { name: 'Brush', icon: Paintbrush },
  { name: 'Eraser', icon: Eraser },
  { name: 'Blur Area', icon: Droplets },
  { name: 'Pixelate', icon: Grid2x2 },
  { name: 'Arrows & Lines', icon: ArrowRight },
  { name: 'Rectangles & Circles', icon: Square },
  { name: 'Highlighter', icon: Highlighter },
  { name: 'Crop & Rotate', icon: Crop },
  { name: 'Insert Image', icon: ImagePlus },
  { name: 'Stickers', icon: Sticker },
];

export function HomePage({ onNavigate }: HomePageProps) {
  const [activeTab, setActiveTab] = useState<ShowcaseTabId>('redact');
  const [openFaq, setOpenFaq] = useState<number | null>(0);

  const activeShowcase =
    SHOWCASE_TABS.find((t) => t.id === activeTab) || SHOWCASE_TABS[0];

  return (
    <div>
      {/* Hero Section */}
      <section className="border-b border-slate-200 bg-white dark:border-slate-800 dark:bg-slate-950">
        <div className="mx-auto max-w-7xl px-4 py-14 sm:px-6 lg:px-8 lg:py-20">
          <div className="grid grid-cols-1 items-center gap-12 lg:grid-cols-12">
            <div className="lg:col-span-6">
              <p className="text-sm font-medium text-blue-600 dark:text-blue-400">
                Upload. Edit. Download. Done.
              </p>
              <h1
                className="font-display mt-3 text-4xl font-extrabold tracking-tight text-slate-900 sm:text-5xl dark:text-white"
                style={{ textWrap: 'balance' }}
              >
                Your Screenshot. Your Rules. Your Editor.
              </h1>
              <p className="mt-5 max-w-xl text-base leading-relaxed text-slate-600 sm:text-lg dark:text-slate-300">
                Edit screenshots effortlessly. Add text, blur private information, draw arrows,
                highlight details and download your edited image — all directly in your browser.
              </p>

              <div className="mt-8 flex flex-wrap items-center gap-4">
                <button
                  type="button"
                  onClick={() => onNavigate('/editor')}
                  className="inline-flex items-center gap-2 rounded-lg bg-blue-600 px-6 py-3 text-sm font-semibold text-white transition-colors hover:bg-blue-700 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-blue-600 cursor-pointer whitespace-nowrap"
                >
                  <span>Start Editing Free</span>
                  <ArrowRight className="h-4 w-4" />
                </button>
                <button
                  type="button"
                  onClick={() => onNavigate('/features')}
                  className="inline-flex items-center gap-2 rounded-lg border border-slate-300 bg-white px-6 py-3 text-sm font-semibold text-slate-800 transition-colors hover:bg-slate-50 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-blue-600 cursor-pointer whitespace-nowrap dark:border-slate-700 dark:bg-slate-900 dark:text-slate-200 dark:hover:bg-slate-800"
                >
                  Explore Features
                </button>
              </div>

              <div className="mt-8 flex flex-wrap items-center gap-x-4 gap-y-2 text-xs text-slate-500 dark:text-slate-400">
                <span>No account required</span>
                <span aria-hidden="true">·</span>
                <span>Zero server uploads</span>
                <span aria-hidden="true">·</span>
                <span>PNG, JPG &amp; WEBP export</span>
              </div>
            </div>

            {/* Interactive Workspace Visual Preview */}
            <div className="lg:col-span-6">
              <div className="overflow-hidden rounded-xl border border-slate-200 bg-slate-100 shadow-sm dark:border-slate-800 dark:bg-slate-900">
                {/* Mock Editor Top Bar */}
                <div className="flex items-center justify-between border-b border-slate-200 bg-white px-4 py-2.5 dark:border-slate-800 dark:bg-slate-950">
                  <div className="flex items-center gap-2">
                    <span className="text-xs font-semibold text-slate-800 dark:text-slate-200">
                      invoice-capture.png
                    </span>
                    <span className="font-mono text-[11px] text-slate-400 tabular-nums">
                      1200 × 760
                    </span>
                  </div>
                  <div className="flex items-center gap-2">
                    <span className="font-mono text-[11px] text-slate-500 tabular-nums dark:text-slate-400">
                      100%
                    </span>
                    <button
                      type="button"
                      onClick={() => onNavigate('/editor')}
                      className="rounded-md bg-blue-600 px-2.5 py-1 text-xs font-medium text-white hover:bg-blue-700 cursor-pointer"
                    >
                      Open Workspace
                    </button>
                  </div>
                </div>

                {/* Mock Workspace Body */}
                <div className="grid grid-cols-12">
                  {/* Left mini tool dock */}
                  <div className="col-span-2 flex flex-col items-center gap-2 border-r border-slate-200 bg-white py-3 dark:border-slate-800 dark:bg-slate-950">
                    <span className="flex h-7 w-7 items-center justify-center rounded-md bg-blue-50 text-blue-600 dark:bg-blue-950 dark:text-blue-400">
                      <MousePointer className="h-3.5 w-3.5" />
                    </span>
                    <span className="flex h-7 w-7 items-center justify-center rounded-md text-slate-500 dark:text-slate-400">
                      <Type className="h-3.5 w-3.5" />
                    </span>
                    <span className="flex h-7 w-7 items-center justify-center rounded-md text-slate-500 dark:text-slate-400">
                      <Droplets className="h-3.5 w-3.5" />
                    </span>
                    <span className="flex h-7 w-7 items-center justify-center rounded-md text-slate-500 dark:text-slate-400">
                      <Grid2x2 className="h-3.5 w-3.5" />
                    </span>
                    <span className="flex h-7 w-7 items-center justify-center rounded-md text-slate-500 dark:text-slate-400">
                      <ArrowRight className="h-3.5 w-3.5" />
                    </span>
                  </div>

                  {/* Center preview screenshot with sample edits */}
                  <div className="col-span-10 p-4 sm:p-5">
                    <div className="relative rounded-lg border border-slate-200 bg-white p-4 shadow-xs dark:border-slate-700 dark:bg-slate-950">
                      <div className="flex items-center justify-between border-b border-slate-100 pb-3 dark:border-slate-800">
                        <div>
                          <div className="text-xs font-semibold text-slate-900 dark:text-white">
                            Account Summary
                          </div>
                          <div className="text-[11px] text-slate-500">
                            Billing &amp; Contact Verification
                          </div>
                        </div>
                        <span className="rounded bg-blue-600 px-2 py-0.5 text-[10px] font-semibold text-white">
                          Step 1: Verify
                        </span>
                      </div>

                      <div className="mt-4 space-y-3">
                        <div className="flex items-center justify-between rounded-md bg-slate-50 px-3 py-2 dark:bg-slate-900">
                          <span className="text-xs text-slate-500">Email</span>
                          {/* Simulated Blur Redaction */}
                          <span
                            aria-label="Blurred email example"
                            className="rounded bg-slate-300/80 px-3 py-0.5 text-xs font-medium text-transparent select-none blur-[3px] dark:bg-slate-700"
                          >
                            alex.morgan@example.com
                          </span>
                        </div>

                        <div className="flex items-center justify-between rounded-md bg-slate-50 px-3 py-2 dark:bg-slate-900">
                          <span className="text-xs text-slate-500">Phone</span>
                          {/* Simulated Pixelated Redaction */}
                          <span
                            aria-label="Pixelated phone example"
                            className="inline-grid grid-cols-6 gap-0.5 rounded border border-blue-500/70 p-0.5"
                          >
                            <span className="h-2.5 w-3 bg-slate-400" />
                            <span className="h-2.5 w-3 bg-slate-600" />
                            <span className="h-2.5 w-3 bg-slate-300" />
                            <span className="h-2.5 w-3 bg-slate-500" />
                            <span className="h-2.5 w-3 bg-slate-700" />
                            <span className="h-2.5 w-3 bg-slate-400" />
                          </span>
                        </div>

                        <div className="relative flex items-center justify-between rounded-md border border-amber-400/80 bg-amber-50/70 px-3 py-2 dark:border-amber-500/50 dark:bg-amber-950/30">
                          <span className="text-xs font-medium text-slate-800 dark:text-slate-200">
                            Total Due (Updated)
                          </span>
                          <span className="font-mono text-xs font-semibold text-slate-900 tabular-nums dark:text-white">
                            $510.00
                          </span>
                        </div>
                      </div>

                      <div className="mt-4 flex items-center justify-between border-t border-slate-100 pt-3 text-[11px] text-slate-500 dark:border-slate-800 dark:text-slate-400">
                        <span>Manual blur, pixelate &amp; replacement text</span>
                        <span className="font-medium text-blue-600 dark:text-blue-400">
                          Local Canvas
                        </span>
                      </div>
                    </div>
                  </div>
                </div>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* AdSense Placement 1: Below Hero */}
      <AdvertisementSlot placement="home-hero-below" className="py-6" />

      {/* Feature Overview (Asymmetric Grid) */}
      <section className="mx-auto max-w-7xl px-4 py-14 sm:px-6 lg:px-8">
        <div className="max-w-2xl">
          <h2 className="font-display text-2xl font-bold tracking-tight text-slate-900 sm:text-3xl dark:text-white">
            Focused tools for everyday screenshot cleanup
          </h2>
          <p className="mt-3 text-base text-slate-600 dark:text-slate-400">
            Designed for clear documentation, bug reports, client previews, and social sharing—with
            manual control over every pixel and label.
          </p>
        </div>

        <div className="mt-10 grid grid-cols-1 gap-6 md:grid-cols-12">
          <div className="rounded-xl border border-slate-200 bg-white p-6 md:col-span-7 dark:border-slate-800 dark:bg-slate-900">
            <h3 className="font-display text-lg font-semibold text-slate-900 dark:text-white">
              01. Manual redaction with blur and pixelation
            </h3>
            <p className="mt-2 text-sm leading-relaxed text-slate-600 dark:text-slate-400">
              Protect email addresses, phone numbers, internal URLs, and account identifiers before
              sharing screenshots. Drag to select any region and choose smooth blur or crisp mosaic
              pixelation with adjustable strength.
            </p>
          </div>

          <div className="rounded-xl border border-slate-200 bg-white p-6 md:col-span-5 dark:border-slate-800 dark:bg-slate-900">
            <h3 className="font-display text-lg font-semibold text-slate-900 dark:text-white">
              02. Full typography &amp; text replacement
            </h3>
            <p className="mt-2 text-sm leading-relaxed text-slate-600 dark:text-slate-400">
              Cover outdated text manually with a background brush or rectangle, then add
              replacement text with custom font, size, alignment, spacing, and opacity.
            </p>
          </div>

          <div className="rounded-xl border border-slate-200 bg-white p-6 md:col-span-5 dark:border-slate-800 dark:bg-slate-900">
            <h3 className="font-display text-lg font-semibold text-slate-900 dark:text-white">
              03. Vector arrows, shapes &amp; highlights
            </h3>
            <p className="mt-2 text-sm leading-relaxed text-slate-600 dark:text-slate-400">
              Guide readers with clean arrows, lines, rounded rectangles, circles, translucent
              highlighter strokes, and built-in step stickers.
            </p>
          </div>

          <div className="rounded-xl border border-slate-200 bg-white p-6 md:col-span-7 dark:border-slate-800 dark:bg-slate-900">
            <h3 className="font-display text-lg font-semibold text-slate-900 dark:text-white">
              04. Crop, rotate, resize &amp; instant local export
            </h3>
            <p className="mt-2 text-sm leading-relaxed text-slate-600 dark:text-slate-400">
              Trim margins with freeform or aspect-ratio presets, flip or rotate 90°, undo or redo
              steps freely, and export clean PNG or JPG files straight from your browser canvas.
            </p>
          </div>
        </div>
      </section>

      {/* How It Works */}
      <section className="border-y border-slate-200 bg-white py-14 dark:border-slate-800 dark:bg-slate-950">
        <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
          <div className="flex flex-col justify-between gap-4 sm:flex-row sm:items-end">
            <div>
              <h2 className="font-display text-2xl font-bold tracking-tight text-slate-900 sm:text-3xl dark:text-white">
                How Screenshot Doctor works
              </h2>
              <p className="mt-2 text-base text-slate-600 dark:text-slate-400">
                Three direct steps with zero account setup or waiting on remote uploads.
              </p>
            </div>
            <button
              type="button"
              onClick={() => onNavigate('/how-it-works')}
              className="text-sm font-semibold text-blue-600 hover:text-blue-700 cursor-pointer whitespace-nowrap dark:text-blue-400"
            >
              Read full guide &rarr;
            </button>
          </div>

          <div className="mt-10 grid grid-cols-1 gap-8 md:grid-cols-3">
            <div className="space-y-3">
              <div className="inline-flex h-10 w-10 items-center justify-center rounded-lg bg-blue-50 text-blue-600 dark:bg-blue-950 dark:text-blue-400">
                <Upload className="h-5 w-5" />
              </div>
              <h3 className="font-display text-lg font-semibold text-slate-900 dark:text-white">
                1. Drop your screenshot
              </h3>
              <p className="text-sm leading-relaxed text-slate-600 dark:text-slate-400">
                Upload any PNG, JPG, JPEG, or WEBP screenshot up to 15 MB, or load our built-in
                sample screenshot to test the workspace immediately.
              </p>
            </div>

            <div className="space-y-3">
              <div className="inline-flex h-10 w-10 items-center justify-center rounded-lg bg-blue-50 text-blue-600 dark:bg-blue-950 dark:text-blue-400">
                <Paintbrush className="h-5 w-5" />
              </div>
              <h3 className="font-display text-lg font-semibold text-slate-900 dark:text-white">
                2. Edit manually on canvas
              </h3>
              <p className="text-sm leading-relaxed text-slate-600 dark:text-slate-400">
                Blur private areas, pixelate sensitive numbers, cover and replace text, add arrows,
                highlight sections, and adjust layer order with undo/redo support.
              </p>
            </div>

            <div className="space-y-3">
              <div className="inline-flex h-10 w-10 items-center justify-center rounded-lg bg-blue-50 text-blue-600 dark:bg-blue-950 dark:text-blue-400">
                <Download className="h-5 w-5" />
              </div>
              <h3 className="font-display text-lg font-semibold text-slate-900 dark:text-white">
                3. Download finished image
              </h3>
              <p className="text-sm leading-relaxed text-slate-600 dark:text-slate-400">
                Export as PNG or JPG with adjustable quality at original resolution. Close the tab
                when you are done to clear temporary editing memory.
              </p>
            </div>
          </div>
        </div>
      </section>

      {/* Editing Tool Showcase */}
      <section className="mx-auto max-w-7xl px-4 py-14 sm:px-6 lg:px-8">
        <div className="grid grid-cols-1 gap-10 lg:grid-cols-12">
          <div className="lg:col-span-5">
            <h2 className="font-display text-2xl font-bold tracking-tight text-slate-900 sm:text-3xl dark:text-white">
              Every tool you expect, nothing you do not
            </h2>
            <p className="mt-3 text-sm leading-relaxed text-slate-600 dark:text-slate-400">
              Select a workflow below to inspect how Screenshot Doctor handles common editing tasks.
            </p>

            <div
              role="tablist"
              aria-label="Editing workflow showcase"
              className="mt-6 flex flex-wrap gap-2"
            >
              {SHOWCASE_TABS.map((tab) => {
                const isActive = tab.id === activeTab;
                return (
                  <button
                    key={tab.id}
                    type="button"
                    role="tab"
                    aria-selected={isActive}
                    onClick={() => setActiveTab(tab.id)}
                    className={`rounded-lg px-3.5 py-2 text-xs font-semibold transition-colors cursor-pointer whitespace-nowrap ${
                      isActive
                        ? 'bg-slate-900 text-white dark:bg-blue-600'
                        : 'border border-slate-200 bg-white text-slate-700 hover:bg-slate-100 dark:border-slate-800 dark:bg-slate-900 dark:text-slate-300 dark:hover:bg-slate-800'
                    }`}
                  >
                    {tab.label}
                  </button>
                );
              })}
            </div>

            <div className="mt-6 rounded-xl border border-slate-200 bg-white p-6 dark:border-slate-800 dark:bg-slate-900">
              <h3 className="font-display text-lg font-semibold text-slate-900 dark:text-white">
                {activeShowcase.title}
              </h3>
              <p className="mt-2 text-sm leading-relaxed text-slate-600 dark:text-slate-400">
                {activeShowcase.description}
              </p>
              <ul className="mt-4 space-y-2 text-sm text-slate-700 dark:text-slate-300">
                {activeShowcase.points.map((pt) => (
                  <li key={pt} className="flex items-start gap-2">
                    <span className="mt-1.5 h-1.5 w-1.5 shrink-0 rounded-full bg-blue-600 dark:bg-blue-400" />
                    <span>{pt}</span>
                  </li>
                ))}
              </ul>
            </div>
          </div>

          <div className="lg:col-span-7">
            <div className="rounded-xl border border-slate-200 bg-white p-6 dark:border-slate-800 dark:bg-slate-900">
              <div className="flex items-center justify-between border-b border-slate-100 pb-4 dark:border-slate-800">
                <span className="font-display text-sm font-semibold text-slate-900 dark:text-white">
                  Complete Browser Toolset
                </span>
                <button
                  type="button"
                  onClick={() => onNavigate('/editor')}
                  className="text-xs font-semibold text-blue-600 hover:text-blue-700 cursor-pointer dark:text-blue-400"
                >
                  Launch Editor &rarr;
                </button>
              </div>
              <div className="mt-5 grid grid-cols-2 gap-3 sm:grid-cols-3">
                {TOOL_LIST.map(({ name, icon: Icon }) => (
                  <button
                    key={name}
                    type="button"
                    onClick={() => onNavigate('/editor')}
                    className="flex items-center gap-3 rounded-lg border border-slate-200 bg-slate-50/70 px-3.5 py-3 text-left text-sm font-medium text-slate-800 transition-colors hover:border-blue-300 hover:bg-blue-50/50 cursor-pointer dark:border-slate-800 dark:bg-slate-950/60 dark:text-slate-200 dark:hover:border-blue-700 dark:hover:bg-blue-950/30"
                  >
                    <Icon className="h-4 w-4 shrink-0 text-blue-600 dark:text-blue-400" />
                    <span className="truncate">{name}</span>
                  </button>
                ))}
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* AdSense Placement 2: Mid-page */}
      <AdvertisementSlot placement="home-mid" className="pb-10" />

      {/* Privacy-First Architecture */}
      <section className="border-y border-slate-200 bg-slate-900 py-14 text-white dark:border-slate-800">
        <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
          <div className="grid grid-cols-1 items-center gap-10 lg:grid-cols-12">
            <div className="lg:col-span-7">
              <div className="inline-flex items-center gap-2 text-sm font-medium text-blue-400">
                <ShieldCheck className="h-4 w-4" />
                <span>Privacy-First Architecture</span>
              </div>
              <h2 className="font-display mt-3 text-2xl font-bold tracking-tight text-white sm:text-3xl">
                {SITE_CONFIG.privacyStatement}
              </h2>
              <p className="mt-4 text-sm leading-relaxed text-slate-300 sm:text-base">
                Sensitive screenshots—invoices, internal dashboards, customer tickets, and IDs—never
                touch an external API. Temporary canvas state lives in memory only while your tab
                is open, and closes when you reset or leave the page.
              </p>
            </div>
            <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:col-span-5">
              <div className="rounded-xl border border-slate-800 bg-slate-950/70 p-5">
                <Lock className="h-5 w-5 text-blue-400" />
                <h3 className="mt-3 text-sm font-semibold text-white">Zero Server Uploads</h3>
                <p className="mt-1 text-xs leading-relaxed text-slate-400">
                  Files are read via the local HTML5 File API and rendered directly on canvas.
                </p>
              </div>
              <div className="rounded-xl border border-slate-800 bg-slate-950/70 p-5">
                <ShieldCheck className="h-5 w-5 text-blue-400" />
                <h3 className="mt-3 text-sm font-semibold text-white">No Accounts or Tracking</h3>
                <p className="mt-1 text-xs leading-relaxed text-slate-400">
                  No signups, no email gates, and no image content analytics.
                </p>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* FAQ Section */}
      <section className="mx-auto max-w-4xl px-4 py-14 sm:px-6 lg:px-8">
        <h2 className="font-display text-center text-2xl font-bold tracking-tight text-slate-900 sm:text-3xl dark:text-white">
          Frequently asked questions
        </h2>
        <div className="mt-8 divide-y divide-slate-200 rounded-xl border border-slate-200 bg-white dark:divide-slate-800 dark:border-slate-800 dark:bg-slate-900">
          {FAQ_ITEMS.map((item, idx) => {
            const isOpen = openFaq === idx;
            return (
              <div key={item.question}>
                <button
                  type="button"
                  aria-expanded={isOpen}
                  onClick={() => setOpenFaq(isOpen ? null : idx)}
                  className="flex w-full items-center justify-between gap-4 px-6 py-4 text-left text-sm font-semibold text-slate-900 transition-colors hover:bg-slate-50 cursor-pointer sm:text-base dark:text-white dark:hover:bg-slate-800/50"
                >
                  <span>{item.question}</span>
                  <ChevronDown
                    className={`h-4 w-4 shrink-0 text-slate-500 transition-transform ${
                      isOpen ? 'rotate-180' : ''
                    }`}
                  />
                </button>
                {isOpen && (
                  <div className="px-6 pb-5 text-sm leading-relaxed text-slate-600 dark:text-slate-400">
                    {item.answer}
                  </div>
                )}
              </div>
            );
          })}
        </div>
      </section>

      {/* AdSense Placement 3: Near Bottom */}
      <AdvertisementSlot placement="home-bottom" className="pb-10" />

      {/* Final Call To Action */}
      <section className="border-t border-slate-200 bg-white py-14 dark:border-slate-800 dark:bg-slate-950">
        <div className="mx-auto max-w-3xl px-4 text-center sm:px-6 lg:px-8">
          <h2 className="font-display text-2xl font-bold tracking-tight text-slate-900 sm:text-3xl dark:text-white">
            Ready to clean up your screenshot?
          </h2>
          <p className="mt-3 text-base text-slate-600 dark:text-slate-400">
            Open the browser editor, drop your image, and download your finished screenshot in
            seconds.
          </p>
          <div className="mt-7">
            <button
              type="button"
              onClick={() => onNavigate('/editor')}
              className="inline-flex items-center gap-2 rounded-lg bg-blue-600 px-7 py-3.5 text-sm font-semibold text-white transition-colors hover:bg-blue-700 cursor-pointer"
            >
              <span>Start Editing Free</span>
              <ArrowRight className="h-4 w-4" />
            </button>
          </div>
        </div>
      </section>
    </div>
  );
}
