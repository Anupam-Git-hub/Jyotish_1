import { useEffect } from 'react';
import {
  Download,
  Image as ImageIcon,
  Loader2,
  Printer,
  Share2,
  X,
} from 'lucide-react';
import type { Language } from '../shared/i18n.ts';

interface SheetExportPreviewModalProps {
  open: boolean;
  title: string;
  lang: Language;
  colorMode: 'color' | 'bw';
  onChangeColorMode: (mode: 'color' | 'bw') => void;
  previewDataUrl: string | null;
  loading: boolean;
  exporting: 'idle' | 'jpg' | 'pdf' | 'share';
  onClose: () => void;
  onDownloadJpg: () => void;
  onDownloadPdf: () => void;
  onShare?: () => void;
  onPrint: () => void;
}

export function SheetExportPreviewModal({
  open,
  title,
  lang,
  colorMode,
  onChangeColorMode,
  previewDataUrl,
  loading,
  exporting,
  onClose,
  onDownloadJpg,
  onDownloadPdf,
  onShare,
  onPrint,
}: SheetExportPreviewModalProps) {
  const or = lang === 'or';

  useEffect(() => {
    if (!open) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [open, onClose]);

  if (!open) return null;

  return (
    <div
      className="no-print fixed inset-0 z-50 flex items-center justify-center bg-slate-950/65 p-3 sm:p-5"
      role="dialog"
      aria-modal="true"
      aria-label={title}
      onClick={(e) => {
        if (e.target === e.currentTarget) onClose();
      }}
    >
      <div className="w-full max-w-4xl max-h-[94dvh] bg-white border border-slate-200 rounded-xl shadow-2xl flex flex-col overflow-hidden">
        {/* Modal Header */}
        <div className="flex flex-wrap items-center justify-between gap-2.5 px-3.5 sm:px-4 py-2.5 sm:py-3 border-b border-orange-200/80 bg-[#FFFBEB]">
          <div className="flex flex-wrap items-center gap-2.5 sm:gap-3">
            <h2 className="text-sm sm:text-base font-bold text-[#991B1B] font-display-odia">
              {title}
            </h2>
            <div
              className="inline-flex p-0.5 bg-orange-100/80 border border-orange-300/70 rounded-md"
              role="group"
              aria-label={or ? 'ରଙ୍ଗ ବିକଳ୍ପ' : 'Print Color Option'}
            >
              <button
                type="button"
                disabled={loading || exporting !== 'idle'}
                onClick={() => onChangeColorMode('color')}
                className={`px-3 py-1.5 text-xs font-semibold rounded transition-colors cursor-pointer whitespace-nowrap min-h-[34px] ${
                  colorMode === 'color'
                    ? 'bg-[#EA580C] text-white shadow-xs'
                    : 'text-[#991B1B] hover:bg-white/60'
                }`}
              >
                {or ? 'ରଙ୍ଗୀନ (Color)' : 'Color'}
              </button>
              <button
                type="button"
                disabled={loading || exporting !== 'idle'}
                onClick={() => onChangeColorMode('bw')}
                className={`px-3 py-1.5 text-xs font-semibold rounded transition-colors cursor-pointer whitespace-nowrap min-h-[34px] ${
                  colorMode === 'bw'
                    ? 'bg-slate-900 text-white shadow-xs'
                    : 'text-slate-700 hover:bg-white/60'
                }`}
              >
                {or ? 'କଳା-ଧଳା (B&W)' : 'Black & White'}
              </button>
            </div>
          </div>

          <button
            type="button"
            onClick={onClose}
            aria-label={or ? 'ବନ୍ଦ କରନ୍ତୁ' : 'Close'}
            className="p-2 text-slate-600 hover:text-slate-900 hover:bg-orange-100 rounded-md cursor-pointer transition-colors"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        {/* Scrollable Sheet Image Preview */}
        <div className="flex-1 overflow-auto bg-slate-200/80 p-3 sm:p-6 flex items-start justify-center min-h-[240px] [-webkit-overflow-scrolling:touch]">
          {loading || !previewDataUrl ? (
            <div className="my-auto flex flex-col items-center gap-2.5 text-slate-700 py-14">
              <Loader2 className="w-7 h-7 animate-spin text-[#B91C1C]" />
              <span className="text-xs font-medium">
                {or ? 'ପ୍ରିଭ୍ୟୁ ପ୍ରସ୍ତୁତ ହେଉଛି...' : 'Rendering preview...'}
              </span>
            </div>
          ) : (
            <img
              src={previewDataUrl}
              alt={title}
              className="max-w-full w-auto max-h-none shadow-lg border border-slate-300 bg-white rounded-xs"
            />
          )}
        </div>

        {/* Modal Footer Actions */}
        <div className="flex flex-wrap items-center justify-between gap-2 px-3.5 sm:px-4 pt-2.5 pb-[max(0.75rem,env(safe-area-inset-bottom))] border-t border-slate-200 bg-white">
          <button
            type="button"
            onClick={onClose}
            className="min-h-[34px] px-3 py-1.5 text-xs font-medium text-slate-700 bg-slate-100 hover:bg-slate-200 rounded-md cursor-pointer"
          >
            {or ? 'ବନ୍ଦ କରନ୍ତୁ' : 'Close'}
          </button>

          <div className="flex flex-wrap items-center gap-1.5 sm:gap-2">
            {onShare && (
              <button
                type="button"
                disabled={loading || exporting !== 'idle'}
                onClick={onShare}
                className="min-h-[34px] px-3 py-1.5 text-xs font-semibold text-[#991B1B] bg-[#FEF3C7] border border-[#EA580C]/50 hover:bg-[#FDE68A] disabled:opacity-50 rounded-md inline-flex items-center gap-1.5 cursor-pointer"
              >
                {exporting === 'share' ? (
                  <Loader2 className="w-3.5 h-3.5 animate-spin" />
                ) : (
                  <Share2 className="w-3.5 h-3.5" />
                )}
                <span>{or ? 'ସେୟାର୍' : 'Share'}</span>
              </button>
            )}

            <button
              type="button"
              disabled={loading || exporting !== 'idle'}
              onClick={onDownloadJpg}
              className="min-h-[34px] px-3 py-1.5 text-xs font-medium text-slate-700 bg-white border border-slate-300 hover:border-slate-400 disabled:opacity-50 rounded-md inline-flex items-center gap-1.5 cursor-pointer"
            >
              {exporting === 'jpg' ? (
                <Loader2 className="w-3.5 h-3.5 animate-spin" />
              ) : (
                <ImageIcon className="w-3.5 h-3.5" />
              )}
              <span>{or ? 'JPG ଡାଉନଲୋଡ୍' : 'Download JPG'}</span>
            </button>

            <button
              type="button"
              disabled={loading || exporting !== 'idle'}
              onClick={onDownloadPdf}
              className="min-h-[34px] px-3 py-1.5 text-xs font-semibold text-white bg-[#B91C1C] hover:bg-[#991B1B] disabled:opacity-50 rounded-md inline-flex items-center gap-1.5 cursor-pointer"
            >
              {exporting === 'pdf' ? (
                <Loader2 className="w-3.5 h-3.5 animate-spin" />
              ) : (
                <Download className="w-3.5 h-3.5" />
              )}
              <span>{or ? 'PDF ଡାଉନଲୋଡ୍' : 'Download PDF'}</span>
            </button>

            <button
              type="button"
              disabled={loading || exporting !== 'idle'}
              onClick={onPrint}
              className="min-h-[34px] px-3 py-1.5 text-xs font-medium text-slate-700 bg-white border border-slate-300 hover:border-slate-400 disabled:opacity-50 rounded-md inline-flex items-center gap-1.5 cursor-pointer"
            >
              <Printer className="w-3.5 h-3.5" />
              <span>{or ? 'ପ୍ରିଣ୍ଟ' : 'Print'}</span>
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}
