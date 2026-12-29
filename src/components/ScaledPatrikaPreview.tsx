import React, { useEffect, useRef, useState } from 'react';
import { Maximize2, Minimize2 } from 'lucide-react';
import type { Language } from '../shared/i18n.ts';

export const PATRIKA_BASE_WIDTH = 794;
export const PATRIKA_BASE_HEIGHT = 1123; // Minimum A4 portrait ratio (210:297)

interface ScaledPatrikaPreviewProps {
  lang: Language;
  children: React.ReactNode;
}

/**
 * Scales the 794px-wide A4 Janma Patrika sheet proportionally to fit
 * mobile and desktop preview columns with zero clipping, dynamically
 * tracking actual sheet height as auto-resizing boxes grow.
 */
export function ScaledPatrikaPreview({
  lang,
  children,
}: ScaledPatrikaPreviewProps) {
  const containerRef = useRef<HTMLDivElement | null>(null);
  const innerRef = useRef<HTMLDivElement | null>(null);
  const [containerWidth, setContainerWidth] = useState<number>(PATRIKA_BASE_WIDTH);
  const [sheetHeight, setSheetHeight] = useState<number>(PATRIKA_BASE_HEIGHT);
  const [zoomMode, setZoomMode] = useState<'fit' | 'actual'>('fit');

  useEffect(() => {
    const outer = containerRef.current;
    const inner = innerRef.current;
    if (!outer) return;

    const measure = () => {
      const w = outer.clientWidth;
      if (w > 0) setContainerWidth(w);
      if (inner) {
        const h = Math.max(PATRIKA_BASE_HEIGHT, Math.ceil(inner.scrollHeight));
        setSheetHeight(h);
      }
    };

    measure();
    if (typeof ResizeObserver !== 'undefined') {
      const ro = new ResizeObserver(measure);
      ro.observe(outer);
      if (inner) ro.observe(inner);
      return () => ro.disconnect();
    }
    window.addEventListener('resize', measure);
    return () => window.removeEventListener('resize', measure);
  }, []);

  const fitScale = Math.min(1, Math.max(0.25, containerWidth / PATRIKA_BASE_WIDTH));
  const isScaledDown = fitScale < 0.96;
  const activeScale = zoomMode === 'fit' ? fitScale : 1;
  const scaledWidth = Math.round(PATRIKA_BASE_WIDTH * activeScale);
  const scaledHeight = Math.round(sheetHeight * activeScale);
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
          <div className="inline-flex p-0.5 bg-[#FEF3C7] border border-[#EA580C]/35 rounded-md">
            <button
              type="button"
              onClick={() => setZoomMode('fit')}
              className={`min-h-[30px] px-2.5 py-1 text-[11px] font-semibold rounded inline-flex items-center gap-1 cursor-pointer transition-colors ${
                zoomMode === 'fit'
                  ? 'bg-white text-[#991B1B] shadow-xs'
                  : 'text-[#9A3412]'
              }`}
            >
              <Minimize2 className="w-3 h-3" />
              <span>{lang === 'or' ? 'ଫିଟ୍' : 'Fit'}</span>
            </button>
            <button
              type="button"
              onClick={() => setZoomMode('actual')}
              className={`min-h-[30px] px-2.5 py-1 text-[11px] font-semibold rounded inline-flex items-center gap-1 cursor-pointer transition-colors ${
                zoomMode === 'actual'
                  ? 'bg-white text-[#991B1B] shadow-xs'
                  : 'text-[#9A3412]'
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
            ? 'overflow-x-auto touch-scroll-x pb-2'
            : 'overflow-hidden'
        }`}
        style={
          zoomMode === 'fit'
            ? { height: `${scaledHeight}px` }
            : undefined
        }
      >
        <div
          ref={innerRef}
          className="patrika-scale-inner"
          style={{
            width: `${PATRIKA_BASE_WIDTH}px`,
            minHeight: `${PATRIKA_BASE_HEIGHT}px`,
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
