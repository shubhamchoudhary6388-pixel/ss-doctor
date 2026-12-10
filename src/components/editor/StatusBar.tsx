import type { EditorToolId, ImageMetadata } from '../../types/editor';
import { formatBytes } from '../../utils/imageValidation';
import { EDITOR_TOOLS } from './ToolSidebar';

interface StatusBarProps {
  activeTool: EditorToolId;
  zoom: number;
  imageMeta: ImageMetadata | null;
}

export function StatusBar({ activeTool, zoom, imageMeta }: StatusBarProps) {
  const toolLabel = EDITOR_TOOLS.find((t) => t.id === activeTool)?.label || 'Select';

  return (
    <div className="flex flex-wrap items-center justify-between gap-3 border-t border-slate-200 bg-white px-3 py-1.5 text-xs text-slate-600 sm:px-4 dark:border-slate-800 dark:bg-slate-950 dark:text-slate-400">
      <div className="flex flex-wrap items-center gap-x-4 gap-y-1">
        <span>
          Tool: <strong className="font-medium text-slate-900 dark:text-white">{toolLabel}</strong>
        </span>
        <span className="font-mono tabular-nums">
          Zoom: <strong className="font-medium text-slate-900 dark:text-white">{Math.round(zoom * 100)}%</strong>
        </span>
        {imageMeta && (
          <span className="font-mono tabular-nums">
            Canvas:{' '}
            <strong className="font-medium text-slate-900 dark:text-white">
              {imageMeta.currentWidth} × {imageMeta.currentHeight} px
            </strong>
          </span>
        )}
      </div>

      <div className="flex items-center gap-2 truncate">
        {imageMeta ? (
          <span className="truncate font-mono text-[11px] tabular-nums">
            {imageMeta.fileName} · Original {imageMeta.originalWidth}×{imageMeta.originalHeight} ·{' '}
            {formatBytes(imageMeta.fileSizeBytes)}
          </span>
        ) : (
          <span className="text-[11px]">No image loaded · Browser memory only</span>
        )}
      </div>
    </div>
  );
}
