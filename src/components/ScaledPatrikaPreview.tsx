import React, { useEffect, useRef, useState } from 'react';
import { Maximize2, Minimize2 } from 'lucide-react';
import type { Language } from '../shared/i18n.ts';

export const PATRIKA_BASE_WIDTH = 794;
export const PATRIKA_BASE_HEIGHT = 1123; // Exact A4 portrait ratio (210:297)

interface ScaledPatrikaPreviewProps {
  lang: Language;
  children: React.ReactNode;
}

/**
 * Scales the fixed 794x1123 A4 Janma Patrika sheet proportionally to fit
 * Android smartphone and tablet screens with zero clipping, while keeping
 * the inner sheet DOM unscaled for crisp JPG/PDF export and A4 printing.
 */
export function ScaledPatrikaPreview({
  lang,
  children,
}: ScaledPatrikaPreviewProps) {
  const containerRef = useRef<HTMLDivElement | null>(null);
  const [containerWidth, setContainerWidth] = useState<number>(PATRIKA_BASE_WIDTH);
  const [zoomMode, setZoomMode] = useState<'fit' | 'actual'>('fit');

  useEffect(() => {
    const el = containerRef.current;
    if (!el) return;

    const measure = () => {
      const w = el.clientWidth;
      if (w > 0) setContainerWidth(w);
    };

    measure();
    if (typeof ResizeObserver !== 'undefined') {
      const ro = new ResizeObserver(measure);
      ro.observe(el);
      return () => ro.disconnect();
    }
    window.addEventListener('resize', measure);
    return () => window.removeEventListener('resize', measure);
  }, []);

  const fitScale = Math.min(1, Math.max(0.25, containerWidth / PATRIKA_BASE_WIDTH));
  const isScaledDown = fitScale < 0.96;
  const activeScale = zoomMode === 'fit' ? fitScale : 1;
  const scaledWidth = Math.round(PATRIKA_BASE_WIDTH * activeScale);
  const scaledHeight = Math.round(PATRIKA_BASE_HEIGHT * activeScale);
  const offsetLeft =
    containerWidth > scaledWidth ? Math.floor((containerWidth - scaledWidth) / 2) : 0;

  return (
    <div className="w-full min-w-0 space-y-2 print:space-y-0">
      {/* Compact mobile/tablet Fit vs 100% zoom toggle */}
      {isScaledDown && (
        <div className="no-print flex items-center justify-between gap-2 px-1">
          <span className="text-[11px] font-medium text-slate-500">
            {lang === 'or'
              ? `A4 ପ୍ରିଭ୍ୟୁ (${Math.round(activeScale * 100)}%)`
              : `A4 Preview (${Math.round(activeScale * 100)}%)`}
          </span>
          <div className="inline-flex p-0.5 bg-slate-200/80 rounded-md">
            <button
              type="button"
              onClick={() => setZoomMode('fit')}
              className={`px-2.5 py-1 text-[11px] font-semibold rounded inline-flex items-center gap-1 cursor-pointer transition-colors ${
                zoomMode === 'fit'
                  ? 'bg-white text-[#9A3412] shadow-xs'
                  : 'text-slate-600'
              }`}
            >
              <Minimize2 className="w-3 h-3" />
              <span>{lang === 'or' ? 'ଫିଟ୍' : 'Fit'}</span>
            </button>
            <button
              type="button"
              onClick={() => setZoomMode('actual')}
              className={`px-2.5 py-1 text-[11px] font-semibold rounded inline-flex items-center gap-1 cursor-pointer transition-colors ${
                zoomMode === 'actual'
                  ? 'bg-white text-[#9A3412] shadow-xs'
                  : 'text-slate-600'
              }`}
            >
              <Maximize2 className="w-3 h-3" />
              <span>100%</span>
            </button>
          </div>
        </div>
      )}

      {/* Measured preview stage */}
      <div
        ref={containerRef}
        className={`patrika-scale-outer w-full ${
          zoomMode === 'actual' && isScaledDown
            ? 'overflow-x-auto pb-2'
            : 'overflow-hidden'
        }`}
        style={
          zoomMode === 'fit'
            ? { height: `${scaledHeight}px` }
            : undefined
        }
      >
        <div
          className="patrika-scale-inner"
          style={{
            width: `${PATRIKA_BASE_WIDTH}px`,
            height: `${PATRIKA_BASE_HEIGHT}px`,
            transform: activeScale < 1 ? `scale(${activeScale})` : 'none',
            transformOrigin: 'top left',
            marginLeft: zoomMode === 'fit' ? `${offsetLeft}px` : '0px',
          }}
        >
          {children}
        </div>
      </div>
    </div>
  );
}
