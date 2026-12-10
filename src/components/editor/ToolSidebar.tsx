import {
  ArrowUpRight,
  Circle,
  Crop,
  Droplets,
  Eraser,
  Grid2x2,
  Highlighter,
  ImagePlus,
  Minus,
  MousePointer,
  Paintbrush,
  Square,
  Sticker,
  Type,
  type LucideIcon,
} from 'lucide-react';
import type { EditorToolId } from '../../types/editor';

export interface ToolItem {
  id: EditorToolId;
  label: string;
  shortcut?: string;
  icon: LucideIcon;
}

export const EDITOR_TOOLS: ToolItem[] = [
  { id: 'select', label: 'Select', shortcut: 'V', icon: MousePointer },
  { id: 'text', label: 'Text', shortcut: 'T', icon: Type },
  { id: 'brush', label: 'Brush', shortcut: 'B', icon: Paintbrush },
  { id: 'eraser', label: 'Eraser', shortcut: 'E', icon: Eraser },
  { id: 'blur', label: 'Blur', shortcut: 'U', icon: Droplets },
  { id: 'pixelate', label: 'Pixelate', shortcut: 'P', icon: Grid2x2 },
  { id: 'arrow', label: 'Arrow', shortcut: 'A', icon: ArrowUpRight },
  { id: 'line', label: 'Line', shortcut: 'L', icon: Minus },
  { id: 'rect', label: 'Rectangle', shortcut: 'R', icon: Square },
  { id: 'circle', label: 'Circle', shortcut: 'C', icon: Circle },
  { id: 'highlight', label: 'Highlight', shortcut: 'H', icon: Highlighter },
  { id: 'crop', label: 'Crop', shortcut: 'X', icon: Crop },
  { id: 'image', label: 'Image', icon: ImagePlus },
  { id: 'sticker', label: 'Sticker', icon: Sticker },
];

interface ToolSidebarProps {
  activeTool: EditorToolId;
  disabled: boolean;
  onSelectTool: (tool: EditorToolId) => void;
}

export function ToolSidebar({ activeTool, disabled, onSelectTool }: ToolSidebarProps) {
  return (
    <>
      {/* Desktop Left Sidebar */}
      <aside
        aria-label="Editing tools"
        className="hidden md:flex w-[84px] shrink-0 flex-col gap-0.5 overflow-y-auto border-r border-slate-200 bg-white p-1.5 dark:border-slate-800 dark:bg-slate-950"
      >
        {EDITOR_TOOLS.map(({ id, label, shortcut, icon: Icon }) => {
          const isActive = activeTool === id;
          return (
            <button
              key={id}
              type="button"
              disabled={disabled}
              onClick={() => onSelectTool(id)}
              aria-label={shortcut ? `${label} (${shortcut})` : label}
              aria-pressed={isActive}
              title={shortcut ? `${label} (${shortcut})` : label}
              className={`flex flex-col items-center justify-center gap-0.5 rounded-lg px-1 py-1.5 text-[11px] font-medium transition-colors cursor-pointer disabled:opacity-40 disabled:pointer-events-none ${
                isActive
                  ? 'bg-blue-600 text-white shadow-xs'
                  : 'text-slate-600 hover:bg-slate-100 hover:text-slate-900 dark:text-slate-300 dark:hover:bg-slate-900 dark:hover:text-white'
              }`}
            >
              <Icon className="h-4 w-4 shrink-0" />
              <span className="leading-tight truncate max-w-full">{label}</span>
            </button>
          );
        })}
      </aside>

      {/* Mobile Bottom Horizontal Scrollable Tool Bar */}
      <nav
        aria-label="Mobile editing tools"
        className="order-last md:order-first flex md:hidden items-center gap-1.5 overflow-x-auto border-t border-slate-200 bg-white px-2.5 py-2 dark:border-slate-800 dark:bg-slate-950"
      >
        {EDITOR_TOOLS.map(({ id, label, icon: Icon }) => {
          const isActive = activeTool === id;
          return (
            <button
              key={id}
              type="button"
              disabled={disabled}
              onClick={() => onSelectTool(id)}
              aria-label={label}
              aria-pressed={isActive}
              className={`flex min-w-[58px] shrink-0 flex-col items-center justify-center gap-1 rounded-lg px-2 py-2 text-[11px] font-medium transition-colors cursor-pointer disabled:opacity-40 ${
                isActive
                  ? 'bg-blue-600 text-white'
                  : 'text-slate-600 hover:bg-slate-100 dark:text-slate-300 dark:hover:bg-slate-900'
              }`}
            >
              <Icon className="h-4 w-4" />
              <span className="leading-none whitespace-nowrap">{label}</span>
            </button>
          );
        })}
      </nav>
    </>
  );
}
