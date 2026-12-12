import { X } from 'lucide-react';

interface ShortcutsModalProps {
  isOpen: boolean;
  onClose: () => void;
}

const SHORTCUTS = [
  { keys: 'V', action: 'Select & Move tool' },
  { keys: 'T', action: 'Add Text tool' },
  { keys: 'B', action: 'Brush tool' },
  { keys: 'E', action: 'Eraser tool' },
  { keys: 'U', action: 'Blur Area tool' },
  { keys: 'P', action: 'Pixelate tool' },
  { keys: 'A', action: 'Arrow tool' },
  { keys: 'L', action: 'Line tool' },
  { keys: 'R', action: 'Rectangle tool' },
  { keys: 'C', action: 'Circle tool' },
  { keys: 'H', action: 'Highlight tool' },
  { keys: 'X', action: 'Crop tool' },
  { keys: 'Ctrl / Cmd + Z', action: 'Undo' },
  { keys: 'Ctrl / Cmd + Shift + Z', action: 'Redo' },
  { keys: 'Delete / Backspace', action: 'Delete selected object' },
  { keys: '+ / -', action: 'Zoom in / out' },
  { keys: '0', action: 'Fit screenshot to screen' },
  { keys: 'Space + Drag', action: 'Pan around canvas' },
];

export function ShortcutsModal({ isOpen, onClose }: ShortcutsModalProps) {
  if (!isOpen) return null;

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-labelledby="shortcuts-modal-title"
      className="fixed inset-0 z-50 flex items-end sm:items-center justify-center bg-slate-950/50 p-2 pb-[max(0.5rem,env(safe-area-inset-bottom))] sm:p-4 backdrop-blur-xs"
    >
      <div className="max-h-[88vh] max-h-[88dvh] w-full max-w-lg overflow-y-auto overscroll-contain touch-pan-y sd-scroll-area rounded-2xl sm:rounded-xl border border-slate-200 bg-white p-4 sm:p-6 pb-[max(1rem,env(safe-area-inset-bottom))] shadow-xl dark:border-slate-800 dark:bg-slate-900">
        <div className="flex items-center justify-between border-b border-slate-100 pb-3 dark:border-slate-800">
          <h2 id="shortcuts-modal-title" className="font-display text-lg font-bold text-slate-900 dark:text-white">
            Keyboard Shortcuts
          </h2>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close shortcuts dialog"
            className="rounded-lg p-1.5 text-slate-500 hover:bg-slate-100 cursor-pointer dark:text-slate-400 dark:hover:bg-slate-800"
          >
            <X className="h-4 w-4" />
          </button>
        </div>

        <div className="mt-4 divide-y divide-slate-100 dark:divide-slate-800">
          {SHORTCUTS.map((item) => (
            <div key={item.keys} className="flex items-center justify-between py-2 text-sm">
              <span className="text-slate-700 dark:text-slate-300">{item.action}</span>
              <kbd className="rounded border border-slate-200 bg-slate-50 px-2 py-0.5 font-mono text-xs text-slate-800 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-200">
                {item.keys}
              </kbd>
            </div>
          ))}
        </div>
      </div>
    </div>
  );
}
