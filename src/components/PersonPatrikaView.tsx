import React, { useEffect, useMemo, useRef, useState } from 'react';
import {
  AlertTriangle,
  CheckCircle2,
  Download,
  Eye,
  FileImage,
  Loader2,
  Plus,
  Printer,
  RotateCcw,
  Save,
  Share2,
  Trash2,
} from 'lucide-react';
import { toJpeg } from 'html-to-image';
import { jsPDF } from 'jspdf';
import { SheetExportPreviewModal } from './SheetExportPreviewModal.tsx';
import {
  dataUrlToBlob,
  downloadDataUrl,
  downloadPdfBlob,
  shareFileOrDownload,
} from '../shared/downloadHelper.ts';
import {
  localizeDigits,
  type AyanamsaId,
  type NodeDisplayMode,
} from '../shared/astronomy.ts';
import { computeSwissChart } from '../shared/swissEngine.ts';
import {
  AYANAMSA_OPTIONS,
  CITY_PRESETS,
  RASHIS,
  type Language,
} from '../shared/i18n.ts';
import { PATRIKA_LABELS_OR } from '../shared/patrikaLabels.or.ts';
import { PATRIKA_LABELS_EN } from '../shared/patrikaLabels.en.ts';
import {
  MANUAL_PLANET_LABELS,
  MANUAL_PLANET_ORDER,
  createEmptyManualChart,
  createProfileId,
  loadPersonProfiles,
  persistPersonProfiles,
  type ManualLagnaChartState,
  type ManualPlanetId,
  type PersonProfile,
} from '../shared/profiles.ts';
import { JanmaPatrikaSheet } from './JanmaPatrikaSheet.tsx';
import {
  PATRIKA_BASE_HEIGHT,
  PATRIKA_BASE_WIDTH,
  ScaledPatrikaPreview,
} from './ScaledPatrikaPreview.tsx';

interface PersonPatrikaViewProps {
  lang: Language;
  onChangeLang: (lang: Language) => void;
  useOdiaDigits: boolean;
  onChangeOdiaDigits: (val: boolean) => void;
  nodeMode?: NodeDisplayMode;
  onChangeNodeMode?: (mode: NodeDisplayMode) => void;
  showHouseNumbers: boolean;
  onToggleHouseNumbers: () => void;
  onProfilesCountChange: (count: number) => void;
  generateTrigger?: number;
}

function getTodayIso(): string {
  const istMs = Date.now() + 5.5 * 3600 * 1000;
  return new Date(istMs).toISOString().slice(0, 10);
}

function makeBlankProfile(): PersonProfile {
  return {
    id: createProfileId(),
    date: getTodayIso(),
    time: '06:30:00',
    tzOffsetHours: '5.5',
    lat: '20.2961',
    lon: '85.8245',
    ayanamsa: 'lahiri',
    customOffsetArcmin: 0,

    birthCentury: '',
    birthYearAd: '',
    birthDateText: '',
    birthWeekday: '',
    birthMonth: '',
    birthTithi: '',
    birthTimeText: '',
    birthLagnaText: '',
    birthNakshatraText: '',
    birthRashiText: '',
    birthGana: '',
    birthSamvatYear: '',
    birthMahadasha: '',
    gotra: '',
    placeLabel: '',
    motherName: '',
    fatherName: '',
    auspiciousName: '',
    gender: '',
    shishuRishta: '',
    remedies: '',
    ganakaName: '',
    chartMode: 'manual',
    manualChart: createEmptyManualChart(),

    name: '',
    updatedAt: new Date().toISOString(),
  };
}

type ManualFieldKey =
  | 'birthCentury'
  | 'birthYearAd'
  | 'birthDateText'
  | 'birthWeekday'
  | 'birthMonth'
  | 'birthTithi'
  | 'birthTimeText'
  | 'birthLagnaText'
  | 'birthNakshatraText'
  | 'birthRashiText'
  | 'birthGana'
  | 'birthSamvatYear'
  | 'birthMahadasha'
  | 'gotra'
  | 'placeLabel'
  | 'motherName'
  | 'fatherName'
  | 'auspiciousName';

/**
 * Find the first Rashi index (0..11) containing the given manual planet, or null if unplaced.
 */
function findPlanetRashi(
  planetsByRashi: Record<number, ManualPlanetId[]>,
  planetId: ManualPlanetId
): number | null {
  for (let i = 0; i < 12; i++) {
    if ((planetsByRashi[i] ?? []).includes(planetId)) return i;
  }
  return null;
}

export function PersonPatrikaView({
  lang,
  onChangeLang,
  useOdiaDigits,
  onChangeOdiaDigits,
  showHouseNumbers,
  onToggleHouseNumbers,
  onProfilesCountChange,
}: PersonPatrikaViewProps) {
  const L = lang === 'or' ? PATRIKA_LABELS_OR : PATRIKA_LABELS_EN;
  const d = (val: string | number) => localizeDigits(val, useOdiaDigits);

  const [savedProfiles, setSavedProfiles] = useState<PersonProfile[]>(() =>
    loadPersonProfiles()
  );
  const [profile, setProfile] = useState<PersonProfile>(() => makeBlankProfile());
  const [activeBoxIndex, setActiveBoxIndex] = useState<number | null>(null);
  const [editingCenter, setEditingCenter] = useState<boolean>(false);
  const [computingChart, setComputingChart] = useState<boolean>(false);
  const [exportState, setExportState] = useState<'idle' | 'jpg' | 'pdf' | 'share'>('idle');
  const [exportColorMode, setExportColorMode] = useState<'color' | 'bw'>('color');
  const [sheetCompact, setSheetCompact] = useState<boolean>(false);
  const [sheetOverflow, setSheetOverflow] = useState<boolean>(false);
  const [previewOpen, setPreviewOpen] = useState<boolean>(false);
  const [previewDataUrl, setPreviewDataUrl] = useState<string | null>(null);
  const [previewLoading, setPreviewLoading] = useState<boolean>(false);
  const [statusMsg, setStatusMsg] = useState<{
    kind: 'ok' | 'err';
    text: string;
  } | null>(null);

  const sheetRef = useRef<HTMLDivElement | null>(null);
  const shishuRishtaRef = useRef<HTMLTextAreaElement | null>(null);
  const remediesRef = useRef<HTMLTextAreaElement | null>(null);

  useEffect(() => {
    const resize = (el: HTMLTextAreaElement | null) => {
      if (!el) return;
      el.style.height = 'auto';
      el.style.height = `${Math.max(44, el.scrollHeight)}px`;
    };
    resize(shishuRishtaRef.current);
    resize(remediesRef.current);
  }, [profile.shishuRishta, profile.remedies, profile.id]);

  useEffect(() => {
    onProfilesCountChange(savedProfiles.length);
  }, [savedProfiles.length, onProfilesCountChange]);

  const handleSave = () => {
    const updated: PersonProfile = {
      ...profile,
      name: profile.auspiciousName || profile.fatherName || profile.birthDateText,
      updatedAt: new Date().toISOString(),
    };
    const nextList = [
      updated,
      ...savedProfiles.filter((item) => item.id !== updated.id),
    ];
    const ok = persistPersonProfiles(nextList);
    if (ok) {
      setProfile(updated);
      setSavedProfiles(nextList);
      setStatusMsg({ kind: 'ok', text: L.profileSavedMsg });
    } else {
      setStatusMsg({ kind: 'err', text: L.profileSaveErrorMsg });
    }
  };

  useEffect(() => {
    const node = sheetRef.current;
    if (!node) return;
    const measure = () => {
      const h = Math.ceil(node.scrollHeight);
      if (h > 1134) {
        setSheetCompact(true);
        setSheetOverflow(true);
      } else if (h > 1126) {
        setSheetCompact(true);
        setSheetOverflow(false);
      } else {
        setSheetOverflow(false);
        if (h < 1075) {
          setSheetCompact(false);
        }
      }
    };
    measure();
    if (typeof ResizeObserver !== 'undefined') {
      const ro = new ResizeObserver(measure);
      ro.observe(node);
      return () => ro.disconnect();
    }
    window.addEventListener('resize', measure);
    return () => window.removeEventListener('resize', measure);
  }, [profile, lang]);

  const handleNew = () => {
    setProfile(makeBlankProfile());
    setActiveBoxIndex(null);
    setEditingCenter(false);
    setSheetCompact(false);
    setSheetOverflow(false);
    setStatusMsg(null);
  };

  const handleLoad = (item: PersonProfile) => {
    setProfile(item);
    setActiveBoxIndex(null);
    setEditingCenter(false);
    setSheetCompact(false);
    setSheetOverflow(false);
    setStatusMsg({ kind: 'ok', text: L.profileLoadedMsg });
  };

  const handleDelete = (id: string) => {
    const nextList = savedProfiles.filter((item) => item.id !== id);
    persistPersonProfiles(nextList);
    setSavedProfiles(nextList);
    setStatusMsg({ kind: 'ok', text: L.profileDeletedMsg });
  };

  // Manual Lagna Chart mutations (medium Rahu/Ketu only, no degrees, no retrograde)
  const handleSetLagnaRashi = (rashiIndex: number | null) => {
    setProfile((prev) => ({
      ...prev,
      manualChart: {
        ...prev.manualChart,
        lagnaRashiIndex: rashiIndex,
      },
    }));
  };

  const handleChangeCenterText = (text: string) => {
    setProfile((prev) => ({
      ...prev,
      manualChart: {
        ...prev.manualChart,
        centerText: text,
      },
    }));
  };

  const handleTogglePlanetInBox = (rashiIndex: number, planetId: ManualPlanetId) => {
    setProfile((prev) => {
      const nextPlanets: Record<number, ManualPlanetId[]> = {
        ...prev.manualChart.planetsByRashi,
      };
      const nextCustom = { ...prev.manualChart.customTextByRashi };
      // Clear custom text override for this box when toggling structured planet chips
      delete nextCustom[rashiIndex];

      const current = nextPlanets[rashiIndex] ?? [];
      if (current.includes(planetId)) {
        const filtered = current.filter((p) => p !== planetId);
        if (filtered.length > 0) nextPlanets[rashiIndex] = filtered;
        else delete nextPlanets[rashiIndex];
      } else {
        // Move planet from any previous Rashi so each planet appears once in the chart
        for (let i = 0; i < 12; i++) {
          if (i !== rashiIndex && nextPlanets[i]?.includes(planetId)) {
            const rem = nextPlanets[i].filter((p) => p !== planetId);
            if (rem.length > 0) nextPlanets[i] = rem;
            else delete nextPlanets[i];
          }
        }
        nextPlanets[rashiIndex] = [...current, planetId];
      }

      return {
        ...prev,
        manualChart: {
          ...prev.manualChart,
          planetsByRashi: nextPlanets,
          customTextByRashi: nextCustom,
        },
      };
    });
  };

  const handleAssignPlanetToRashi = (
    planetId: ManualPlanetId,
    rashiIndex: number | null
  ) => {
    setProfile((prev) => {
      const nextPlanets: Record<number, ManualPlanetId[]> = {
        ...prev.manualChart.planetsByRashi,
      };
      const nextCustom = { ...prev.manualChart.customTextByRashi };
      for (let i = 0; i < 12; i++) {
        if (nextPlanets[i]?.includes(planetId)) {
          const rem = nextPlanets[i].filter((p) => p !== planetId);
          if (rem.length > 0) nextPlanets[i] = rem;
          else delete nextPlanets[i];
        }
      }
      if (rashiIndex !== null) {
        delete nextCustom[rashiIndex];
        const existing = nextPlanets[rashiIndex] ?? [];
        nextPlanets[rashiIndex] = Array.from(new Set([...existing, planetId]));
      }
      return {
        ...prev,
        manualChart: {
          ...prev.manualChart,
          planetsByRashi: nextPlanets,
          customTextByRashi: nextCustom,
        },
      };
    });
  };

  const handleChangeBoxCustomText = (rashiIndex: number, text: string) => {
    setProfile((prev) => {
      const nextCustom = { ...prev.manualChart.customTextByRashi };
      if (text.length > 0) nextCustom[rashiIndex] = text;
      else delete nextCustom[rashiIndex];
      return {
        ...prev,
        manualChart: {
          ...prev.manualChart,
          customTextByRashi: nextCustom,
        },
      };
    });
  };

  const handleClearBox = (rashiIndex: number) => {
    setProfile((prev) => {
      const nextPlanets = { ...prev.manualChart.planetsByRashi };
      const nextCustom = { ...prev.manualChart.customTextByRashi };
      delete nextPlanets[rashiIndex];
      delete nextCustom[rashiIndex];
      return {
        ...prev,
        manualChart: {
          ...prev.manualChart,
          planetsByRashi: nextPlanets,
          customTextByRashi: nextCustom,
          lagnaRashiIndex:
            prev.manualChart.lagnaRashiIndex === rashiIndex
              ? null
              : prev.manualChart.lagnaRashiIndex,
        },
      };
    });
  };

  const handleClearChart = () => {
    setProfile((prev) => ({
      ...prev,
      manualChart: createEmptyManualChart(),
    }));
    setActiveBoxIndex(null);
    setEditingCenter(false);
    setStatusMsg({
      kind: 'ok',
      text:
        lang === 'or'
          ? 'ଲଗ୍ନ ଚକ୍ରର ସମସ୍ତ ମାନ ଖାଲି କରାଗଲା।'
          : 'All values inside the Lagna chart have been cleared.',
    });
  };

  // Compute ONLY the Lagna chart automatically via Swiss Ephemeris
  // (medium Rahu/Ketu only, no degrees, no retrograde; never touches any manual text field)
  const handleAutoComputeLagnaChart = async (target: PersonProfile) => {
    const latNum = Number(target.lat);
    const lonNum = Number(target.lon);
    const tzNum = Number(target.tzOffsetHours);
    if (
      !/^\d{4}-\d{2}-\d{2}$/.test(target.date) ||
      !/^\d{2}:\d{2}(:\d{2})?$/.test(target.time) ||
      !Number.isFinite(latNum) ||
      latNum < -90 ||
      latNum > 90 ||
      !Number.isFinite(lonNum) ||
      lonNum < -180 ||
      lonNum > 180 ||
      !Number.isFinite(tzNum) ||
      tzNum < -14 ||
      tzNum > 14
    ) {
      setStatusMsg({ kind: 'err', text: L.validationError });
      return;
    }

    setComputingChart(true);
    setStatusMsg(null);
    try {
      const customOffsetDeg =
        target.ayanamsa === 'biraja_custom' ? target.customOffsetArcmin / 60 : 0;
      const result = await computeSwissChart({
        date: target.date,
        time: target.time.length === 5 ? `${target.time}:00` : target.time,
        tzOffsetHours: tzNum,
        lat: latNum,
        lon: lonNum,
        ayanamsa: target.ayanamsa,
        customOffsetDeg,
        includeNodes: true,
        forceOffline: true,
      });

      const planetsByRashi: Record<number, ManualPlanetId[]> = {};
      const addPlanet = (rashiIdx: number, pid: ManualPlanetId) => {
        if (!planetsByRashi[rashiIdx]) planetsByRashi[rashiIdx] = [];
        planetsByRashi[rashiIdx].push(pid);
      };

      const bodyIdMap: Partial<Record<string, ManualPlanetId>> = {
        sun: 'sun',
        moon: 'moon',
        mars: 'mars',
        mercury: 'mercury',
        jupiter: 'jupiter',
        venus: 'venus',
        saturn: 'saturn',
      };
      for (const b of result.bodies) {
        const mapped = bodyIdMap[b.id];
        if (mapped) addPlanet(b.rashiIndex, mapped);
      }
      // Strictly Medium (Mean) Rahu & Ketu only — never True nodes
      if (result.nodes?.mean) {
        addPlanet(result.nodes.mean.rahu.rashiIndex, 'rahu');
        addPlanet(result.nodes.mean.ketu.rashiIndex, 'ketu');
      }

      const moon = result.bodies.find((b) => b.id === 'moon');
      const nextChart: ManualLagnaChartState = {
        lagnaRashiIndex: result.lagna.rashiIndex,
        centerText: moon ? `${moon.nakshatraIndex + 1}/${moon.rashiIndex + 1}` : '',
        planetsByRashi,
        customTextByRashi: {},
      };

      setProfile((prev) => ({
        ...prev,
        manualChart: nextChart,
      }));
      setActiveBoxIndex(null);
      setEditingCenter(false);
      setStatusMsg({ kind: 'ok', text: L.autoChartUpdatedMsg });
    } catch (err) {
      setStatusMsg({
        kind: 'err',
        text: err instanceof Error ? err.message : L.validationError,
      });
    } finally {
      setComputingChart(false);
    }
  };

  const handleSetChartMode = (mode: 'manual' | 'auto') => {
    setActiveBoxIndex(null);
    setEditingCenter(false);
    const nextProfile: PersonProfile = { ...profile, chartMode: mode };
    setProfile(nextProfile);
    if (mode === 'auto') {
      void handleAutoComputeLagnaChart(nextProfile);
    }
  };

  const makeFileSlug = () => {
    const raw = (profile.auspiciousName || profile.date || 'patrika')
      .trim()
      .toLowerCase()
      .replace(/[^a-z0-9\u0B00-\u0B7F]+/gi, '-')
      .replace(/^-+|-+$/g, '');
    const langTag = lang === 'or' ? 'odia' : 'english';
    return `janma-patrika-${langTag}-${raw || 'sheet'}-${profile.date}`;
  };

  const captureSheetJpeg = async (
    mode: 'color' | 'bw' = exportColorMode
  ): Promise<string> => {
    const node = sheetRef.current;
    if (!node) throw new Error('Patrika sheet unavailable');

    // Close interactive editors before exporting so the exported sheet is spotless
    setActiveBoxIndex(null);
    setEditingCenter(false);
    await new Promise<void>((resolve) =>
      requestAnimationFrame(() => requestAnimationFrame(() => resolve()))
    );
    await new Promise((r) => setTimeout(r, 50));

    if (typeof document !== 'undefined' && document.fonts?.ready) {
      await document.fonts.ready;
    }
    const captureHeight = Math.max(PATRIKA_BASE_HEIGHT, Math.ceil(node.scrollHeight));
    const baseOpts = {
      width: PATRIKA_BASE_WIDTH,
      height: captureHeight,
      quality: 0.95,
      pixelRatio: 2,
      backgroundColor: mode === 'bw' ? '#FFFFFF' : '#FFFBEB',
      cacheBust: true,
      style: {
        margin: '0',
        transform: 'none',
        width: `${PATRIKA_BASE_WIDTH}px`,
      },
      filter: (el: HTMLElement) =>
        !(el instanceof HTMLElement && el.classList.contains('no-print')),
    };
    try {
      return await toJpeg(node, baseOpts);
    } catch {
      try {
        return await toJpeg(node, { ...baseOpts, pixelRatio: 1.25 });
      } catch {
        return await toJpeg(node, {
          ...baseOpts,
          pixelRatio: 1.25,
          skipFonts: true,
        });
      }
    }
  };

  const renderPreview = async (mode: 'color' | 'bw') => {
    setPreviewLoading(true);
    try {
      const dataUrl = await captureSheetJpeg(mode);
      setPreviewDataUrl(dataUrl);
    } catch {
      setStatusMsg({ kind: 'err', text: L.exportError });
      setPreviewOpen(false);
    } finally {
      setPreviewLoading(false);
    }
  };

  const handleOpenPreview = () => {
    setStatusMsg(null);
    setPreviewOpen(true);
    void renderPreview(exportColorMode);
  };

  const handleChangeExportColorMode = (mode: 'color' | 'bw') => {
    setExportColorMode(mode);
    if (previewOpen) {
      void renderPreview(mode);
    }
  };

  const handleDownloadJpg = async () => {
    setExportState('jpg');
    setStatusMsg(null);
    try {
      const dataUrl = await captureSheetJpeg(exportColorMode);
      await downloadDataUrl(dataUrl, `${makeFileSlug()}-${exportColorMode}.jpg`);
      setStatusMsg({ kind: 'ok', text: L.exportDoneJpg });
    } catch {
      setStatusMsg({ kind: 'err', text: L.exportError });
    } finally {
      setExportState('idle');
    }
  };

  const handleDownloadPdf = async () => {
    setExportState('pdf');
    setStatusMsg(null);
    try {
      const dataUrl = await captureSheetJpeg(exportColorMode);
      const img = new Image();
      img.src = dataUrl;
      await new Promise<void>((resolve, reject) => {
        img.onload = () => resolve();
        img.onerror = () => reject(new Error('Image load failed'));
      });

      const pdf = new jsPDF({
        orientation: 'portrait',
        unit: 'mm',
        format: 'a4',
      });
      const pageW = pdf.internal.pageSize.getWidth();
      const pageH = pdf.internal.pageSize.getHeight();
      const margin = 4;
      const maxW = pageW - margin * 2;
      const maxH = pageH - margin * 2;
      const ratio = img.naturalWidth / img.naturalHeight;

      let drawW = maxW;
      let drawH = drawW / ratio;
      if (drawH > maxH) {
        drawH = maxH;
        drawW = drawH * ratio;
      }
      const x = (pageW - drawW) / 2;
      const y = (pageH - drawH) / 2;

      pdf.addImage(dataUrl, 'JPEG', x, y, drawW, drawH, undefined, 'FAST');
      await downloadPdfBlob(
        pdf.output('blob'),
        `${makeFileSlug()}-${exportColorMode}.pdf`
      );
      setStatusMsg({ kind: 'ok', text: L.exportDonePdf });
    } catch {
      setStatusMsg({ kind: 'err', text: L.exportError });
    } finally {
      setExportState('idle');
    }
  };

  const handleShareSheet = async () => {
    setExportState('share');
    setStatusMsg(null);
    try {
      const dataUrl = await captureSheetJpeg(exportColorMode);
      const blob = await dataUrlToBlob(dataUrl);
      const title = profile.auspiciousName.trim() || L.docTitle;
      const result = await shareFileOrDownload(
        blob,
        `${makeFileSlug()}-${exportColorMode}.jpg`,
        title
      );
      if (result === 'shared') {
        setStatusMsg({ kind: 'ok', text: L.shareDoneMsg });
      } else if (result === 'downloaded') {
        setStatusMsg({ kind: 'ok', text: L.shareFallbackDownloadMsg });
      }
    } catch {
      setStatusMsg({ kind: 'err', text: L.exportError });
    } finally {
      setExportState('idle');
    }
  };

  const manualFields: ReadonlyArray<{
    key: ManualFieldKey;
    label: string;
    placeholder: string;
    fullWidth?: boolean;
  }> = [
    { key: 'birthCentury', label: L.fieldBirthCentury, placeholder: L.phBirthCentury },
    { key: 'birthYearAd', label: L.fieldBirthYearAd, placeholder: L.phBirthYearAd },
    { key: 'birthDateText', label: L.fieldBirthDate, placeholder: L.phBirthDate },
    { key: 'birthWeekday', label: L.fieldBirthWeekday, placeholder: L.phBirthWeekday },
    { key: 'birthMonth', label: L.fieldBirthMonth, placeholder: L.phBirthMonth },
    { key: 'birthTithi', label: L.fieldBirthTithi, placeholder: L.phBirthTithi },
    { key: 'birthTimeText', label: L.fieldBirthTime, placeholder: L.phBirthTime },
    { key: 'birthLagnaText', label: L.fieldBirthLagna, placeholder: L.phBirthLagna },
    { key: 'birthNakshatraText', label: L.fieldBirthNakshatra, placeholder: L.phBirthNakshatra },
    { key: 'birthRashiText', label: L.fieldBirthRashi, placeholder: L.phBirthRashi },
    { key: 'birthGana', label: L.fieldBirthGana, placeholder: L.phBirthGana },
    { key: 'birthSamvatYear', label: L.fieldBirthSamvatYear, placeholder: L.phBirthSamvatYear },
    { key: 'birthMahadasha', label: L.fieldBirthMahadasha, placeholder: L.phBirthMahadasha },
    { key: 'gotra', label: L.fieldGotra, placeholder: L.phGotra },
    { key: 'placeLabel', label: L.fieldBirthPlace, placeholder: L.phBirthPlace, fullWidth: true },
    { key: 'motherName', label: L.fieldMotherName, placeholder: L.phMotherName, fullWidth: true },
    { key: 'fatherName', label: L.fieldFatherName, placeholder: L.phFatherName, fullWidth: true },
    { key: 'auspiciousName', label: L.fieldAuspiciousName, placeholder: L.phAuspiciousName, fullWidth: true },
  ];

  const boxSummary = useMemo(() => {
    return Array.from({ length: 12 }, (_, idx) => {
      const custom = (profile.manualChart.customTextByRashi[idx] ?? '').trim();
      const planets = profile.manualChart.planetsByRashi[idx] ?? [];
      const text = custom
        ? custom
        : planets
            .map((pid) =>
              lang === 'or'
                ? MANUAL_PLANET_LABELS[pid].abbrOr
                : MANUAL_PLANET_LABELS[pid].abbrEn
            )
            .join(' ');
      return { idx, text };
    });
  }, [profile.manualChart, lang]);

  return (
    <div className="space-y-6 print:space-y-0">
      {/* Page Title & Toolbar (Hidden on Print) */}
      <section className="no-print flex flex-col gap-5 border-b border-slate-200 pb-6">
        <div className="max-w-3xl">
          <p className="text-xs font-medium text-[#9A3412]">{L.pageEyebrow}</p>
          <h1 className="mt-1.5 text-[clamp(1.6rem,2.8vw,2.2rem)] font-bold leading-tight text-slate-900 font-display-odia">
            {L.pageTitle}
          </h1>
          <p className="mt-1.5 text-sm text-slate-600 max-w-2xl leading-relaxed">
            {L.pageSubtitle}
          </p>
        </div>

        <div className="flex flex-wrap items-center justify-between gap-2 bg-[#FFFBEB] border border-[#EA580C]/40 rounded-lg px-3 py-2">
          {/* Color vs Black & White Option */}
          <div
            className="inline-flex p-0.5 bg-[#FEF3C7] border border-[#EA580C]/35 rounded-md"
            role="group"
            aria-label={lang === 'or' ? 'ରଙ୍ଗ ବିକଳ୍ପ' : 'Color Mode'}
          >
            <button
              type="button"
              onClick={() => handleChangeExportColorMode('color')}
              className={`min-h-[34px] px-3 py-1.5 text-xs font-semibold rounded transition-colors cursor-pointer whitespace-nowrap ${
                exportColorMode === 'color'
                  ? 'bg-[#EA580C] text-white shadow-xs'
                  : 'text-[#9A3412] hover:text-[#7C2D12]'
              }`}
            >
              {L.colorOption}
            </button>
            <button
              type="button"
              onClick={() => handleChangeExportColorMode('bw')}
              className={`min-h-[34px] px-3 py-1.5 text-xs font-semibold rounded transition-colors cursor-pointer whitespace-nowrap ${
                exportColorMode === 'bw'
                  ? 'bg-slate-900 text-white shadow-xs'
                  : 'text-[#9A3412] hover:text-[#7C2D12]'
              }`}
            >
              {L.bwOption}
            </button>
          </div>

          {/* Preview + Export Actions */}
          <div className="flex flex-wrap items-center gap-1.5">
            <button
              type="button"
              onClick={handleOpenPreview}
              disabled={exportState !== 'idle'}
              className="min-h-[34px] px-3 py-1.5 text-xs font-semibold text-[#991B1B] bg-white border border-[#EA580C]/55 hover:bg-[#FEF3C7] disabled:opacity-50 rounded-md inline-flex items-center gap-1.5 cursor-pointer"
            >
              <Eye className="w-3.5 h-3.5" />
              <span>{L.previewBtn}</span>
            </button>

            <button
              type="button"
              onClick={() => void handleShareSheet()}
              disabled={exportState !== 'idle'}
              className="min-h-[34px] px-3 py-1.5 text-xs font-semibold text-[#991B1B] bg-white border border-[#EA580C]/55 hover:bg-[#FEF3C7] disabled:opacity-50 rounded-md inline-flex items-center gap-1.5 cursor-pointer"
            >
              {exportState === 'share' ? (
                <Loader2 className="w-3.5 h-3.5 animate-spin" />
              ) : (
                <Share2 className="w-3.5 h-3.5" />
              )}
              <span>{exportState === 'share' ? L.sharingMsg : L.shareBtn}</span>
            </button>

            <button
              type="button"
              onClick={handleDownloadJpg}
              disabled={exportState !== 'idle'}
              className="min-h-[34px] px-3 py-1.5 text-xs font-medium text-[#7C2D12] bg-white border border-[#EA580C]/45 hover:bg-[#FEF3C7] disabled:opacity-50 rounded-md inline-flex items-center gap-1.5 cursor-pointer"
            >
              {exportState === 'jpg' ? (
                <Loader2 className="w-3.5 h-3.5 animate-spin" />
              ) : (
                <FileImage className="w-3.5 h-3.5" />
              )}
              <span>{exportState === 'jpg' ? L.exportingJpg : L.exportJpgBtn}</span>
            </button>

            <button
              type="button"
              onClick={handleDownloadPdf}
              disabled={exportState !== 'idle'}
              className="min-h-[34px] px-3 py-1.5 text-xs font-semibold text-white bg-[#B91C1C] hover:bg-[#991B1B] disabled:opacity-50 rounded-md inline-flex items-center gap-1.5 cursor-pointer"
            >
              {exportState === 'pdf' ? (
                <Loader2 className="w-3.5 h-3.5 animate-spin" />
              ) : (
                <Download className="w-3.5 h-3.5" />
              )}
              <span>{exportState === 'pdf' ? L.exportingPdf : L.exportPdfBtn}</span>
            </button>

            <button
              type="button"
              onClick={() => {
                setActiveBoxIndex(null);
                setEditingCenter(false);
                setTimeout(() => window.print(), 40);
              }}
              className="min-h-[34px] px-3 py-1.5 text-xs font-medium text-[#7C2D12] bg-white border border-[#EA580C]/45 hover:bg-[#FEF3C7] rounded-md inline-flex items-center gap-1.5 cursor-pointer"
            >
              <Printer className="w-3.5 h-3.5" />
              <span>{L.printA4Btn}</span>
            </button>
          </div>
        </div>

        {statusMsg && (
          <div
            role="status"
            className={`px-3.5 py-2 rounded-md border text-xs flex items-center gap-2 ${
              statusMsg.kind === 'ok'
                ? 'bg-emerald-50 border-emerald-200 text-emerald-900'
                : 'bg-red-50 border-red-200 text-red-900'
            }`}
          >
            {statusMsg.kind === 'ok' ? (
              <CheckCircle2 className="w-4 h-4 shrink-0 text-emerald-700" />
            ) : (
              <AlertTriangle className="w-4 h-4 shrink-0 text-red-700" />
            )}
            <span>{statusMsg.text}</span>
          </div>
        )}
      </section>

      {/* Main Split: Manual Form & Manual Lagna Chart Editor (LEFT) | A4 Sheet Preview (RIGHT) */}
      <section className="grid grid-cols-1 xl:grid-cols-[410px_1fr] gap-6 items-start print:block print:gap-0">
        {/* LEFT Column (Hidden on Print) */}
        <div id="patrika-form" className="no-print space-y-5">
          {/* 1. Manual Details Card */}
          <div className="bg-white border border-slate-200 rounded-md p-3.5 sm:p-5 space-y-4">
            <div className="flex flex-wrap items-center justify-between gap-2 border-b border-slate-100 pb-3">
              <h2 className="text-sm font-semibold text-slate-900 font-display-odia">
                {L.formManualHeading}
              </h2>
              <div className="flex flex-wrap items-center gap-1.5">
                <button
                  type="button"
                  onClick={handleNew}
                  className="px-2.5 py-1 text-xs font-medium text-slate-700 bg-slate-50 border border-slate-200 hover:border-slate-300 rounded cursor-pointer inline-flex items-center gap-1"
                >
                  <Plus className="w-3.5 h-3.5" />
                  <span>{L.newProfileBtn}</span>
                </button>
                <button
                  type="button"
                  onClick={handleSave}
                  className="px-2.5 py-1 text-xs font-semibold text-white bg-[#C2410C] hover:bg-[#9A3412] rounded cursor-pointer inline-flex items-center gap-1"
                >
                  <Save className="w-3.5 h-3.5" />
                  <span>{L.saveProfileBtn}</span>
                </button>
              </div>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              {manualFields.map((field) => (
                <div
                  key={field.key}
                  className={field.fullWidth ? 'sm:col-span-2' : ''}
                >
                  <label
                    htmlFor={`manual-${field.key}`}
                    className="block text-xs font-medium text-slate-700 mb-1 font-display-odia"
                  >
                    {field.label}
                  </label>
                  <input
                    id={`manual-${field.key}`}
                    type="text"
                    value={profile[field.key]}
                    onChange={(e) =>
                      setProfile((prev) => ({
                        ...prev,
                        [field.key]: e.target.value,
                      }))
                    }
                    placeholder={field.placeholder}
                    className="w-full px-2.5 py-1.5 text-sm bg-white border border-slate-300 rounded-md focus-visible:outline-2 focus-visible:outline-[#C2410C]"
                  />
                </div>
              ))}

              {/* Shishu Rishta (First Bottom Auto-Resizing Box) */}
              <div className="sm:col-span-2 pt-1">
                <label
                  htmlFor="manual-shishuRishta"
                  className="block text-xs font-semibold text-[#7C2D12] mb-1 font-display-odia"
                >
                  {L.fieldShishuRishta}
                </label>
                <textarea
                  ref={shishuRishtaRef}
                  id="manual-shishuRishta"
                  rows={1}
                  value={profile.shishuRishta}
                  onChange={(e) =>
                    setProfile((prev) => ({
                      ...prev,
                      shishuRishta: e.target.value,
                    }))
                  }
                  placeholder={L.phShishuRishta}
                  className="w-full px-3 py-2 text-sm bg-white border border-slate-300 rounded-md focus-visible:outline-2 focus-visible:outline-[#C2410C] resize-none overflow-hidden leading-relaxed"
                />
              </div>

              {/* Remedies (Second Bottom Auto-Resizing Box) */}
              <div className="sm:col-span-2">
                <label
                  htmlFor="manual-remedies"
                  className="block text-xs font-semibold text-[#7C2D12] mb-1 font-display-odia"
                >
                  {L.fieldRemedies}
                </label>
                <textarea
                  ref={remediesRef}
                  id="manual-remedies"
                  rows={1}
                  value={profile.remedies}
                  onChange={(e) =>
                    setProfile((prev) => ({
                      ...prev,
                      remedies: e.target.value,
                    }))
                  }
                  placeholder={L.phRemedies}
                  className="w-full px-3 py-2 text-sm bg-white border border-slate-300 rounded-md focus-visible:outline-2 focus-visible:outline-[#C2410C] resize-none overflow-hidden leading-relaxed"
                />
              </div>

              {/* Optional Editable Ganaka / Astrologer Name */}
              <div className="sm:col-span-2">
                <label
                  htmlFor="manual-ganaka"
                  className="block text-xs font-medium text-slate-700 mb-1 font-display-odia"
                >
                  {L.fieldGanaka}
                </label>
                <input
                  id="manual-ganaka"
                  type="text"
                  value={profile.ganakaName}
                  onChange={(e) =>
                    setProfile((prev) => ({
                      ...prev,
                      ganakaName: e.target.value,
                    }))
                  }
                  placeholder={L.phGanaka}
                  className="w-full px-2.5 py-1.5 text-sm bg-white border border-slate-300 rounded-md focus-visible:outline-2 focus-visible:outline-[#C2410C]"
                />
              </div>
            </div>
          </div>

          {/* 2. Lagna Chart Editor (Manual OR Automatic via Swiss Ephemeris — medium Rahu/Ketu only) */}
          <div className="bg-white border border-slate-200 rounded-md p-3.5 sm:p-5 space-y-4">
            <div className="flex flex-wrap items-center justify-between gap-2 border-b border-slate-100 pb-2.5">
              <h2 className="text-sm font-semibold text-slate-900 font-display-odia">
                {L.manualChartHeading}
              </h2>
              <button
                type="button"
                onClick={handleClearChart}
                className="min-h-[32px] px-2.5 py-1 text-xs font-semibold text-[#991B1B] bg-[#FEF3C7] border border-[#EA580C]/45 hover:bg-[#FDE68A] rounded cursor-pointer inline-flex items-center gap-1 transition-colors"
              >
                <RotateCcw className="w-3 h-3" />
                <span>{L.clearChartBtn}</span>
              </button>
            </div>

            {/* Two-option mode toggle for Lagna Chart ONLY */}
            <div className="flex flex-wrap items-center justify-between gap-2">
              <span className="text-xs font-medium text-slate-600 font-display-odia">
                {L.chartModeLabel}
              </span>
              <div className="inline-flex p-0.5 bg-slate-200/80 rounded-md">
                <button
                  type="button"
                  onClick={() => handleSetChartMode('manual')}
                  className={`px-3 py-1 text-xs font-semibold rounded transition-colors cursor-pointer ${
                    profile.chartMode === 'manual'
                      ? 'bg-white text-[#9A3412] shadow-xs'
                      : 'text-slate-600 hover:text-slate-900'
                  }`}
                >
                  {L.chartModeManual}
                </button>
                <button
                  type="button"
                  onClick={() => handleSetChartMode('auto')}
                  className={`px-3 py-1 text-xs font-semibold rounded transition-colors cursor-pointer ${
                    profile.chartMode === 'auto'
                      ? 'bg-white text-[#9A3412] shadow-xs'
                      : 'text-slate-600 hover:text-slate-900'
                  }`}
                >
                  {L.chartModeAuto}
                </button>
              </div>
            </div>

            {profile.chartMode === 'auto' ? (
              <form
                onSubmit={(e) => {
                  e.preventDefault();
                  void handleAutoComputeLagnaChart(profile);
                }}
                className="space-y-3.5"
              >
                <p className="text-xs text-slate-500 leading-relaxed">
                  {L.autoChartHint}
                </p>

                <div>
                  <span className="block text-xs font-medium text-slate-500 mb-1.5">
                    {L.cityPresetsLabel}
                  </span>
                  <div className="flex flex-wrap gap-1.5">
                    {CITY_PRESETS.map((city) => {
                      const isActive =
                        Math.abs(Number(profile.lat) - city.lat) < 0.01 &&
                        Math.abs(Number(profile.lon) - city.lon) < 0.01;
                      return (
                        <button
                          key={city.id}
                          type="button"
                          onClick={() =>
                            setProfile((prev) => ({
                              ...prev,
                              lat: city.lat.toFixed(4),
                              lon: city.lon.toFixed(4),
                              tzOffsetHours: String(city.tzOffsetHours),
                            }))
                          }
                          className={`px-2 py-1 text-xs rounded border cursor-pointer transition-colors ${
                            isActive
                              ? 'bg-orange-50 border-[#C2410C] text-[#9A3412] font-semibold'
                              : 'bg-slate-50 border-slate-200 text-slate-600 hover:text-slate-900'
                          }`}
                        >
                          {lang === 'or' ? city.label.or : city.label.en}
                        </button>
                      );
                    })}
                  </div>
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                  <div className="min-w-0">
                    <label
                      htmlFor="auto-patrika-date"
                      className="block text-xs font-medium text-slate-700 mb-1"
                    >
                      {L.chartDateLabel}
                    </label>
                    <input
                      id="auto-patrika-date"
                      type="date"
                      value={profile.date}
                      onChange={(e) =>
                        setProfile((prev) => ({ ...prev, date: e.target.value }))
                      }
                      required
                      className="w-full min-w-0 px-2.5 py-1.5 text-sm font-data bg-white border border-slate-300 rounded-md"
                    />
                  </div>
                  <div className="min-w-0">
                    <label
                      htmlFor="auto-patrika-time"
                      className="block text-xs font-medium text-slate-700 mb-1"
                    >
                      {L.chartTimeLabel}
                    </label>
                    <input
                      id="auto-patrika-time"
                      type="time"
                      step="1"
                      value={profile.time}
                      onChange={(e) =>
                        setProfile((prev) => ({ ...prev, time: e.target.value }))
                      }
                      required
                      className="w-full min-w-0 px-2.5 py-1.5 text-sm font-data bg-white border border-slate-300 rounded-md"
                    />
                  </div>
                </div>

                <div className="grid grid-cols-2 sm:grid-cols-3 gap-2.5">
                  <div className="min-w-0">
                    <label
                      htmlFor="auto-patrika-lat"
                      className="block text-xs font-medium text-slate-700 mb-1"
                    >
                      {L.chartLatLabel}
                    </label>
                    <input
                      id="auto-patrika-lat"
                      type="number"
                      step="0.0001"
                      min="-90"
                      max="90"
                      value={profile.lat}
                      onChange={(e) =>
                        setProfile((prev) => ({ ...prev, lat: e.target.value }))
                      }
                      required
                      className="w-full px-2 py-1.5 text-xs font-data bg-white border border-slate-300 rounded-md"
                    />
                  </div>
                  <div className="min-w-0">
                    <label
                      htmlFor="auto-patrika-lon"
                      className="block text-xs font-medium text-slate-700 mb-1"
                    >
                      {L.chartLonLabel}
                    </label>
                    <input
                      id="auto-patrika-lon"
                      type="number"
                      step="0.0001"
                      min="-180"
                      max="180"
                      value={profile.lon}
                      onChange={(e) =>
                        setProfile((prev) => ({ ...prev, lon: e.target.value }))
                      }
                      required
                      className="w-full px-2 py-1.5 text-xs font-data bg-white border border-slate-300 rounded-md"
                    />
                  </div>
                  <div className="col-span-2 sm:col-span-1 min-w-0">
                    <label
                      htmlFor="auto-patrika-tz"
                      className="block text-xs font-medium text-slate-700 mb-1"
                    >
                      {L.chartTzLabel}
                    </label>
                    <input
                      id="auto-patrika-tz"
                      type="number"
                      step="0.25"
                      min="-14"
                      max="14"
                      value={profile.tzOffsetHours}
                      onChange={(e) =>
                        setProfile((prev) => ({
                          ...prev,
                          tzOffsetHours: e.target.value,
                        }))
                      }
                      required
                      className="w-full px-2 py-1.5 text-xs font-data bg-white border border-slate-300 rounded-md"
                    />
                  </div>
                </div>

                <div>
                  <label
                    htmlFor="auto-patrika-ayanamsa"
                    className="block text-xs font-medium text-slate-700 mb-1"
                  >
                    {L.chartAyanamsaLabel}
                  </label>
                  <select
                    id="auto-patrika-ayanamsa"
                    value={profile.ayanamsa}
                    onChange={(e) =>
                      setProfile((prev) => ({
                        ...prev,
                        ayanamsa: e.target.value as AyanamsaId,
                      }))
                    }
                    className="w-full px-2.5 py-1.5 text-sm bg-white border border-slate-300 rounded-md"
                  >
                    {AYANAMSA_OPTIONS.map((opt) => (
                      <option key={opt.id} value={opt.id}>
                        {lang === 'or' ? opt.or : opt.en}
                      </option>
                    ))}
                  </select>
                </div>

                {profile.ayanamsa === 'biraja_custom' && (
                  <div className="p-3 bg-slate-50 border border-slate-200 rounded-md space-y-2">
                    <input
                      type="range"
                      min="-300"
                      max="300"
                      step="0.5"
                      value={profile.customOffsetArcmin}
                      onChange={(e) =>
                        setProfile((prev) => ({
                          ...prev,
                          customOffsetArcmin: Number(e.target.value),
                        }))
                      }
                      className="w-full calibration-slider"
                    />
                    <div className="flex items-center justify-between text-xs font-data text-slate-700">
                      <div className="flex items-center gap-1">
                        <input
                          type="number"
                          min="-300"
                          max="300"
                          step="0.5"
                          value={profile.customOffsetArcmin}
                          onChange={(e) => {
                            const raw = Number(e.target.value);
                            if (!Number.isFinite(raw)) return;
                            setProfile((prev) => ({
                              ...prev,
                              customOffsetArcmin: Math.max(-300, Math.min(300, raw)),
                            }));
                          }}
                          className="w-20 px-2 py-1 text-xs bg-white border border-slate-300 rounded"
                        />
                        <span>′</span>
                      </div>
                      <span className="text-slate-500">
                        {d(
                          `${profile.customOffsetArcmin >= 0 ? '+' : ''}${(profile.customOffsetArcmin / 60).toFixed(4)}°`
                        )}
                      </span>
                    </div>
                  </div>
                )}

                <button
                  type="submit"
                  disabled={computingChart}
                  className="w-full py-2 px-4 text-sm font-semibold text-white bg-[#C2410C] hover:bg-[#9A3412] disabled:opacity-60 rounded-md inline-flex items-center justify-center gap-2 cursor-pointer"
                >
                  {computingChart && <Loader2 className="w-4 h-4 animate-spin" />}
                  <span>{computingChart ? L.updatingChartBtn : L.updateChartBtn}</span>
                </button>
              </form>
            ) : (
              <>
                <p className="text-xs text-slate-500 leading-relaxed">
                  {L.manualChartHint}
                </p>

                {/* Lagna Rashi & Optional Center Text */}
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                  <div>
                    <label
                      htmlFor="manual-lagna-rashi"
                      className="block text-xs font-medium text-slate-700 mb-1 font-display-odia"
                    >
                      {L.lagnaRashiLabel}
                    </label>
                    <select
                      id="manual-lagna-rashi"
                      value={
                        profile.manualChart.lagnaRashiIndex === null
                          ? ''
                          : String(profile.manualChart.lagnaRashiIndex)
                      }
                      onChange={(e) =>
                        handleSetLagnaRashi(
                          e.target.value === '' ? null : Number(e.target.value)
                        )
                      }
                      className="w-full px-2.5 py-1.5 text-sm bg-white border border-slate-300 rounded-md"
                    >
                      <option value="">{L.noneOption}</option>
                      {RASHIS.map((r, idx) => (
                        <option key={r.shortEn} value={String(idx)}>
                          {lang === 'or' ? r.or : r.en}
                        </option>
                      ))}
                    </select>
                  </div>

                  <div>
                    <label
                      htmlFor="manual-center-text"
                      className="block text-xs font-medium text-slate-700 mb-1 font-display-odia"
                    >
                      {L.centerBoxLabel}
                    </label>
                    <input
                      id="manual-center-text"
                      type="text"
                      value={profile.manualChart.centerText}
                      onChange={(e) => handleChangeCenterText(e.target.value)}
                      placeholder={L.centerBoxPlaceholder}
                      className="w-full px-2.5 py-1.5 text-sm bg-white border border-slate-300 rounded-md"
                    />
                  </div>
                </div>

                {/* Quick Planet-by-Planet Rashi Assignment */}
                <div className="space-y-2 pt-1">
                  <h3 className="text-xs font-semibold text-slate-700 font-display-odia">
                    {L.planetQuickHeading}
                  </h3>
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                    {MANUAL_PLANET_ORDER.map((pid) => {
                      const lbl = MANUAL_PLANET_LABELS[pid];
                      const assigned = findPlanetRashi(
                        profile.manualChart.planetsByRashi,
                        pid
                      );
                      return (
                        <div
                          key={pid}
                          className="flex items-center justify-between gap-2"
                        >
                          <label
                            htmlFor={`planet-rashi-${pid}`}
                            className="text-xs font-medium text-slate-700 truncate font-display-odia"
                          >
                            {lang === 'or' ? lbl.or : lbl.en}
                          </label>
                          <select
                            id={`planet-rashi-${pid}`}
                            value={assigned === null ? '' : String(assigned)}
                            onChange={(e) =>
                              handleAssignPlanetToRashi(
                                pid,
                                e.target.value === '' ? null : Number(e.target.value)
                              )
                            }
                            className="w-[108px] shrink-0 px-2 py-1 text-xs bg-white border border-slate-300 rounded"
                          >
                            <option value="">—</option>
                            {RASHIS.map((r, idx) => (
                              <option key={r.shortEn} value={String(idx)}>
                                {lang === 'or' ? r.or : r.shortEn}
                              </option>
                            ))}
                          </select>
                        </div>
                      );
                    })}
                  </div>
                </div>

                {/* Direct Edit by Rashi Box */}
                <div className="space-y-2 pt-2 border-t border-slate-100">
                  <h3 className="text-xs font-semibold text-slate-700 font-display-odia">
                    {L.boxEditorHeading}
                  </h3>
                  <div className="grid grid-cols-2 gap-1.5">
                    {boxSummary.map(({ idx, text }) => {
                      const isLagna = profile.manualChart.lagnaRashiIndex === idx;
                      const isActive = activeBoxIndex === idx;
                      return (
                        <button
                          key={idx}
                          type="button"
                          onClick={() => {
                            setEditingCenter(false);
                            setActiveBoxIndex(isActive ? null : idx);
                          }}
                          className={`px-2.5 py-1.5 rounded border text-left transition-colors cursor-pointer ${
                            isActive
                              ? 'bg-orange-50 border-[#C2410C]'
                              : isLagna
                                ? 'bg-orange-50/50 border-[#C2410C]/40'
                                : 'bg-slate-50 border-slate-200 hover:border-slate-300'
                          }`}
                        >
                          <div className="flex items-center justify-between gap-1">
                            <span className="text-[11px] font-bold text-[#7C2D12] font-display-odia">
                              {lang === 'or' ? RASHIS[idx].or : RASHIS[idx].shortEn}
                            </span>
                            {isLagna && (
                              <span className="text-[10px] font-bold text-[#C2410C]">
                                {L.isLagnaTag}
                              </span>
                            )}
                          </div>
                          <div className="text-xs text-slate-800 truncate min-h-[16px]">
                            {text || '—'}
                          </div>
                        </button>
                      );
                    })}
                  </div>
                </div>
              </>
            )}
          </div>

          {/* 3. Saved Patrikas List */}
          <div className="bg-white border border-slate-200 rounded-md p-5 space-y-3">
            <h2 className="text-sm font-semibold text-slate-900 font-display-odia border-b border-slate-100 pb-2">
              {L.savedProfilesTitle} ({d(savedProfiles.length)})
            </h2>
            {savedProfiles.length === 0 ? (
              <p className="text-xs text-slate-500 leading-relaxed">
                {L.savedProfilesEmpty}
              </p>
            ) : (
              <ul className="divide-y divide-slate-100">
                {savedProfiles.map((item) => {
                  const title =
                    item.auspiciousName ||
                    item.name ||
                    item.fatherName ||
                    L.untitledProfile;
                  const active = item.id === profile.id;
                  return (
                    <li
                      key={item.id}
                      className="py-2 flex items-center justify-between gap-2"
                    >
                      <button
                        type="button"
                        onClick={() => handleLoad(item)}
                        className="text-left min-w-0 flex-1 cursor-pointer group"
                      >
                        <span
                          className={`block text-xs font-semibold truncate font-display-odia ${
                            active
                              ? 'text-[#9A3412]'
                              : 'text-slate-800 group-hover:text-[#C2410C]'
                          }`}
                        >
                          {title}
                        </span>
                        <span className="block text-[11px] font-data text-slate-500">
                          {d(item.birthDateText || item.date)}
                        </span>
                      </button>
                      <button
                        type="button"
                        onClick={() => handleDelete(item.id)}
                        aria-label={L.deleteLabel}
                        className="p-1.5 text-slate-400 hover:text-red-600 rounded cursor-pointer"
                      >
                        <Trash2 className="w-3.5 h-3.5" />
                      </button>
                    </li>
                  );
                })}
              </ul>
            )}
          </div>
        </div>

        {/* RIGHT Column: Auto-Scaled A4 Portrait Janma Patrika Preview */}
        <div className="min-w-0 w-full space-y-3 print:space-y-0 print:overflow-visible print:p-0 print:m-0">
          {sheetOverflow && (
            <div
              role="alert"
              className="no-print px-3.5 py-2 rounded-md text-xs font-medium flex items-center gap-2 border border-amber-300 bg-amber-50 text-amber-950"
            >
              <AlertTriangle className="w-4 h-4 shrink-0 text-amber-700" />
              <span>{L.overflowWarning}</span>
            </div>
          )}
          <ScaledPatrikaPreview lang={lang}>
            <JanmaPatrikaSheet
              profile={profile}
              lang={lang}
              useOdiaDigits={useOdiaDigits}
              showHouseNumbers={showHouseNumbers}
              colorMode={exportColorMode}
              compactMode={sheetCompact}
              overflowMode={sheetOverflow}
              chartEditable={profile.chartMode === 'manual'}
              activeBoxIndex={activeBoxIndex}
              editingCenter={editingCenter}
              onSelectBox={setActiveBoxIndex}
              onSelectCenter={setEditingCenter}
              onTogglePlanetInBox={handleTogglePlanetInBox}
              onSetLagnaRashi={handleSetLagnaRashi}
              onChangeBoxCustomText={handleChangeBoxCustomText}
              onClearBox={handleClearBox}
              onChangeCenterText={handleChangeCenterText}
              sheetRef={sheetRef}
            />
          </ScaledPatrikaPreview>
        </div>
      </section>

      <SheetExportPreviewModal
        open={previewOpen}
        title={L.previewTitle}
        lang={lang}
        colorMode={exportColorMode}
        onChangeColorMode={handleChangeExportColorMode}
        previewDataUrl={previewDataUrl}
        loading={previewLoading}
        exporting={exportState}
        onClose={() => setPreviewOpen(false)}
        onShare={() => void handleShareSheet()}
        onDownloadJpg={() => void handleDownloadJpg()}
        onDownloadPdf={() => void handleDownloadPdf()}
        onPrint={() => {
          setPreviewOpen(false);
          setActiveBoxIndex(null);
          setEditingCenter(false);
          setTimeout(() => window.print(), 60);
        }}
      />
    </div>
  );
}
