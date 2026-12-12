import { AlertCircle, FileImage, ShieldCheck, Sparkles, Upload } from 'lucide-react';
import { useState, type DragEvent } from 'react';
import { SITE_CONFIG } from '../../config/site';

interface UploadEmptyStateProps {
  isLoading: boolean;
  errorMessage: string | null;
  onSelectFile: (file: File) => void;
  onBrowseClick: () => void;
  onLoadSample: () => void;
}

export function UploadEmptyState({
  isLoading,
  errorMessage,
  onSelectFile,
  onBrowseClick,
  onLoadSample,
}: UploadEmptyStateProps) {
  const [isDragging, setIsDragging] = useState(false);

  const handleDragOver = (e: DragEvent<HTMLDivElement>) => {
    e.preventDefault();
    e.stopPropagation();
    if (!isDragging) setIsDragging(true);
  };

  const handleDragLeave = (e: DragEvent<HTMLDivElement>) => {
    e.preventDefault();
    e.stopPropagation();
    setIsDragging(false);
  };

  const handleDrop = (e: DragEvent<HTMLDivElement>) => {
    e.preventDefault();
    e.stopPropagation();
    setIsDragging(false);
    const file = e.dataTransfer.files?.[0];
    if (file) {
      onSelectFile(file);
    }
  };

  return (
    <div className="flex w-full items-center justify-center p-2 sm:p-6">
      <div
        onDragOver={handleDragOver}
        onDragLeave={handleDragLeave}
        onDrop={handleDrop}
        className={`w-full max-w-xl rounded-2xl border-2 border-dashed p-4 text-center transition-colors sm:p-8 ${
          isDragging
            ? 'border-blue-600 bg-blue-50/70 dark:border-blue-400 dark:bg-blue-950/30'
            : 'border-slate-300 bg-white dark:border-slate-700 dark:bg-slate-900'
        }`}
      >
        <div className="mx-auto flex h-11 w-11 sm:h-14 sm:w-14 items-center justify-center rounded-xl bg-blue-50 text-blue-600 dark:bg-blue-950 dark:text-blue-400">
          {isLoading ? (
            <FileImage className="h-6 w-6 sm:h-7 sm:w-7 animate-pulse" />
          ) : (
            <Upload className="h-6 w-6 sm:h-7 sm:w-7" />
          )}
        </div>

        <h1 className="font-display mt-3 sm:mt-4 text-lg font-bold text-slate-900 sm:text-2xl dark:text-white">
          {isLoading ? 'Loading your screenshot...' : 'Upload a screenshot to start editing'}
        </h1>

        <p className="mt-1.5 sm:mt-2 text-xs sm:text-sm text-slate-600 dark:text-slate-400">
          Drag and drop a PNG, JPG, JPEG, or WEBP file here, or choose one from your device. Max{' '}
          {SITE_CONFIG.maxUploadMb} MB.
        </p>

        {errorMessage && (
          <div
            role="alert"
            className="mt-3 sm:mt-4 flex items-start gap-2 rounded-lg border border-red-200 bg-red-50 px-3 py-2.5 text-left text-xs text-red-700 dark:border-red-900/60 dark:bg-red-950/40 dark:text-red-300"
          >
            <AlertCircle className="mt-0.5 h-4 w-4 shrink-0" />
            <span>{errorMessage}</span>
          </div>
        )}

        <div className="mt-4 sm:mt-6 flex flex-wrap items-center justify-center gap-2.5 sm:gap-3">
          <button
            type="button"
            disabled={isLoading}
            onClick={onBrowseClick}
            className="inline-flex items-center gap-2 rounded-lg bg-blue-600 px-4 py-2 sm:px-5 sm:py-2.5 text-xs sm:text-sm font-semibold text-white transition-colors hover:bg-blue-700 disabled:opacity-50 cursor-pointer"
          >
            <Upload className="h-4 w-4" />
            <span>Browse Files</span>
          </button>

          <button
            type="button"
            disabled={isLoading}
            onClick={onLoadSample}
            className="inline-flex items-center gap-2 rounded-lg border border-slate-300 bg-slate-50 px-3.5 py-2 sm:px-4 sm:py-2.5 text-xs sm:text-sm font-medium text-slate-800 transition-colors hover:bg-slate-100 disabled:opacity-50 cursor-pointer dark:border-slate-700 dark:bg-slate-800 dark:text-slate-200 dark:hover:bg-slate-700"
          >
            <Sparkles className="h-4 w-4 text-blue-600 dark:text-blue-400" />
            <span>Load Sample Screenshot</span>
          </button>
        </div>

        <div className="mt-6 flex items-center justify-center gap-2 text-xs text-slate-500 dark:text-slate-400">
          <ShieldCheck className="h-4 w-4 shrink-0 text-emerald-600 dark:text-emerald-400" />
          <span>Processed 100% locally in your browser · Never uploaded</span>
        </div>
      </div>
    </div>
  );
}
