import { ShieldCheck } from 'lucide-react';
import { EditorWorkspace } from '../components/editor/EditorWorkspace';
import { AdvertisementSlot } from '../components/layout/AdvertisementSlot';
import { SITE_CONFIG } from '../config/site';

export function EditorPage() {
  return (
    <div className="mx-auto max-w-[1600px] px-1.5 py-2 sm:px-4 sm:py-4 lg:px-6">
      {/* Reserved AdSense Placement Outside Main Editing Workspace */}
      <AdvertisementSlot placement="editor-top" className="mb-2 sm:mb-4" />

      <EditorWorkspace />

      <div className="mt-4 flex flex-wrap items-center justify-between gap-3 rounded-xl border border-slate-200 bg-white px-4 py-3 text-xs text-slate-600 dark:border-slate-800 dark:bg-slate-900 dark:text-slate-400">
        <div className="flex items-center gap-2">
          <ShieldCheck className="h-4 w-4 shrink-0 text-emerald-600 dark:text-emerald-400" />
          <span>{SITE_CONFIG.privacyStatement}</span>
        </div>
        <span className="text-[11px] text-slate-500">
          Close or refresh this tab anytime to end your session.
        </span>
      </div>

      {/* Optional AdSense Placement Below Editor */}
      <AdvertisementSlot placement="editor-bottom" className="mt-6" />
    </div>
  );
}
