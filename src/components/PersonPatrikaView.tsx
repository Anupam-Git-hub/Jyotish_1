import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import {
  AlertTriangle,
  CheckCircle2,
  Download,
  FileText,
  Loader2,
  Plus,
  Printer,
  Save,
  Trash2,
} from 'lucide-react';
import { toJpeg } from 'html-to-image';
import { jsPDF } from 'jspdf';
import {
  localizeDigits,
  type AyanamsaId,
  type ChartQueryInput,
  type ChartResponse,
  type NodeDisplayMode,
} from '../shared/astronomy.ts';
import { computeSwissChart } from '../shared/swissEngine.ts';
import { computeVimshottariDasha } from '../shared/vimshottari.ts';
import {
  createProfileId,
  loadPersonProfiles,
  persistPersonProfiles,
  type PersonProfile,
} from '../shared/profiles.ts';
import {
  AYANAMSA_OPTIONS,
  CITY_PRESETS,
  UI_TEXT,
  type Language,
} from '../shared/i18n.ts';
import { PATRIKA_TEXT } from '../shared/patrikaI18n.ts';
import { JanmaPatrikaSheet } from './JanmaPatrikaSheet.tsx';

function getDefaultNowIst(): { date: string; time: string } {
  const istMs = Date.now() + 5.5 * 3600 * 1000;
  const ist = new Date(istMs);
  return {
    date: ist.toISOString().slice(0, 10),
    time: ist.toISOString().slice(11, 19),
  };
}

function makeDefaultProfile(lang: Language): PersonProfile {
  const now = getDefaultNowIst();
  return {
    id: createProfileId(),
    name: '',
    fatherName: '',
    motherName: '',
    date: now.date,
    time: now.time,
    tzOffsetHours: '5.5',
    placeLabel: lang === 'or' ? 'ଭୁବନେଶ୍ୱର' : 'Bhubaneswar',
    lat: '20.2961',
    lon: '85.8245',
    ayanamsa: 'lahiri',
    customOffsetArcmin: 0,
    updatedAt: new Date().toISOString(),
  };
}

function toBirthUtcMs(profile: PersonProfile): number {
  const [y, mo, day] = profile.date.split('-').map(Number);
  const timeParts = (profile.time.length === 5 ? `${profile.time}:00` : profile.time)
    .split(':')
    .map(Number);
  const hh = timeParts[0] || 0;
  const mm = timeParts[1] || 0;
  const ss = timeParts[2] || 0;
  const tzMs = Number(profile.tzOffsetHours) * 3600 * 1000;
  return Date.UTC(y, mo - 1, day, hh, mm, ss) - tzMs;
}

function sanitizeFileSlug(name: string): string {
  const cleaned = name
    .trim()
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-+|-+$/g, '');
  return cleaned || 'person';
}

interface PersonPatrikaViewProps {
  lang: Language;
  onChangeLang: (lang: Language) => void;
  useOdiaDigits: boolean;
  onChangeOdiaDigits: (val: boolean) => void;
  nodeMode: NodeDisplayMode;
  onChangeNodeMode: (mode: NodeDisplayMode) => void;
  showHouseNumbers: boolean;
  onToggleHouseNumbers: () => void;
  onProfilesCountChange: (count: number) => void;
  generateTrigger: number;
}

export function PersonPatrikaView({
  lang,
  onChangeLang,
  useOdiaDigits,
  onChangeOdiaDigits,
  nodeMode,
  onChangeNodeMode,
  showHouseNumbers,
  onToggleHouseNumbers,
  onProfilesCountChange,
  generateTrigger,
}: PersonPatrikaViewProps) {
  const t = UI_TEXT[lang];
  const pt = PATRIKA_TEXT[lang];
  const d = (val: string | number) => localizeDigits(val, useOdiaDigits);

  const [profiles, setProfiles] = useState<PersonProfile[]>(() => loadPersonProfiles());
  const [draft, setDraft] = useState<PersonProfile>(() => makeDefaultProfile(lang));
  const [renderedProfile, setRenderedProfile] = useState<PersonProfile | null>(null);
  const [chart, setChart] = useState<ChartResponse | null>(null);
  const [computing, setComputing] = useState<boolean>(false);
  const [exporting, setExporting] = useState<'jpg' | 'pdf' | null>(null);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const [noticeMsg, setNoticeMsg] = useState<string | null>(null);

  const sheetRef = useRef<HTMLDivElement | null>(null);
  const noticeTimerRef = useRef<number | null>(null);

  const showNotice = useCallback((msg: string) => {
    setNoticeMsg(msg);
    if (noticeTimerRef.current) window.clearTimeout(noticeTimerRef.current);
    noticeTimerRef.current = window.setTimeout(() => setNoticeMsg(null), 3500);
  }, []);

  useEffect(() => {
    onProfilesCountChange(profiles.length);
  }, [profiles.length, onProfilesCountChange]);

  useEffect(() => {
    return () => {
      if (noticeTimerRef.current) window.clearTimeout(noticeTimerRef.current);
    };
  }, []);

  const validateProfile = useCallback(
    (p: PersonProfile): boolean => {
      const latNum = Number(p.lat);
      const lonNum = Number(p.lon);
      const tzNum = Number(p.tzOffsetHours);
      if (
        !/^\d{4}-\d{2}-\d{2}$/.test(p.date) ||
        !/^\d{2}:\d{2}(:\d{2})?$/.test(p.time) ||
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
        setErrorMsg(pt.validationError);
        return false;
      }
      return true;
    },
    [pt.validationError]
  );

  const runCalculation = useCallback(
    async (target: PersonProfile) => {
      if (!validateProfile(target)) return;
      setErrorMsg(null);
      setComputing(true);
      try {
        const input: ChartQueryInput = {
          date: target.date,
          time: target.time.length === 5 ? `${target.time}:00` : target.time,
          tzOffsetHours: Number(target.tzOffsetHours),
          lat: Number(target.lat),
          lon: Number(target.lon),
          ayanamsa: target.ayanamsa,
          customOffsetDeg:
            target.ayanamsa === 'biraja_custom' ? target.customOffsetArcmin / 60 : 0,
          includeNodes: true,
          forceOffline: false,
        };
        const result = await computeSwissChart(input);
        setChart(result);
        setRenderedProfile({ ...target });
      } catch (err) {
        setErrorMsg(err instanceof Error ? err.message : t.errorServer);
      } finally {
        setComputing(false);
      }
    },
    [t.errorServer, validateProfile]
  );

  // Initial computation on entering Person Patrika view
  useEffect(() => {
    runCalculation(draft);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  // Re-run when header primary button triggers generation
  const lastTriggerRef = useRef(generateTrigger);
  useEffect(() => {
    if (generateTrigger !== lastTriggerRef.current) {
      lastTriggerRef.current = generateTrigger;
      runCalculation(draft);
    }
  }, [draft, generateTrigger, runCalculation]);

  const dasha = useMemo(() => {
    if (!chart || !renderedProfile) return null;
    const moon = chart.bodies.find((b) => b.id === 'moon');
    if (!moon) return null;
    return computeVimshottariDasha(moon.siderealLon, toBirthUtcMs(renderedProfile));
  }, [chart, renderedProfile]);

  const handleCitySelect = (
    labelOr: string,
    labelEn: string,
    lat: number,
    lon: number,
    tzOffsetHours: number
  ) => {
    setDraft((prev) => ({
      ...prev,
      placeLabel: lang === 'or' ? labelOr : labelEn,
      lat: lat.toFixed(4),
      lon: lon.toFixed(4),
      tzOffsetHours: String(tzOffsetHours),
    }));
  };

  const handleSaveProfile = () => {
    if (!validateProfile(draft)) return;
    setErrorMsg(null);
    const updatedProfile: PersonProfile = {
      ...draft,
      time: draft.time.length === 5 ? `${draft.time}:00` : draft.time,
      updatedAt: new Date().toISOString(),
    };
    const nextList = [
      updatedProfile,
      ...profiles.filter((p) => p.id !== updatedProfile.id),
    ];
    if (persistPersonProfiles(nextList)) {
      setProfiles(nextList);
      setDraft(updatedProfile);
      showNotice(pt.profileSavedMsg);
      runCalculation(updatedProfile);
    } else {
      setErrorMsg(pt.profileSaveErrorMsg);
    }
  };

  const handleLoadProfile = (profile: PersonProfile) => {
    setDraft({ ...profile });
    setErrorMsg(null);
    showNotice(pt.profileLoadedMsg);
    runCalculation(profile);
  };

  const handleDeleteProfile = (id: string) => {
    const nextList = profiles.filter((p) => p.id !== id);
    if (persistPersonProfiles(nextList)) {
      setProfiles(nextList);
      showNotice(pt.profileDeletedMsg);
      if (draft.id === id) {
        setDraft((p) => ({ ...p, id: createProfileId() }));
      }
    }
  };

  const handleNewProfile = () => {
    const fresh = makeDefaultProfile(lang);
    setDraft(fresh);
    setErrorMsg(null);
    runCalculation(fresh);
  };

  const captureSheetJpeg = useCallback(async (): Promise<string> => {
    const node = sheetRef.current;
    if (!node) throw new Error('Patrika sheet not ready');
    try {
      return await toJpeg(node, {
        quality: 0.95,
        pixelRatio: 2,
        backgroundColor: '#FBF9F5',
        cacheBust: false,
      });
    } catch {
      // Cross-origin Google Fonts CSS rules can block font inlining in some browsers;
      // fall back cleanly to system Odia fonts (Noto Sans Oriya / Nirmala UI).
      return await toJpeg(node, {
        quality: 0.95,
        pixelRatio: 2,
        backgroundColor: '#FBF9F5',
        skipFonts: true,
        cacheBust: false,
      });
    }
  }, []);

  const handleExportJpg = async () => {
    if (!renderedProfile || !chart) return;
    setExporting('jpg');
    setErrorMsg(null);
    try {
      const dataUrl = await captureSheetJpeg();
      const a = document.createElement('a');
      a.href = dataUrl;
      a.download = `${sanitizeFileSlug(renderedProfile.name)}-janma-patrika-${renderedProfile.date}.jpg`;
      a.click();
      showNotice(pt.exportDoneJpg);
    } catch {
      setErrorMsg(pt.exportError);
    } finally {
      setExporting(null);
    }
  };

  const handleExportPdf = async () => {
    if (!renderedProfile || !chart || !sheetRef.current) return;
    setExporting('pdf');
    setErrorMsg(null);
    try {
      const dataUrl = await captureSheetJpeg();
      const img = new Image();
      img.src = dataUrl;
      await new Promise<void>((resolve, reject) => {
        img.onload = () => resolve();
        img.onerror = () => reject(new Error('Failed to load rendered image'));
      });

      const pdf = new jsPDF({
        orientation: 'portrait',
        unit: 'mm',
        format: 'a4',
      });
      const pageW = pdf.internal.pageSize.getWidth();
      const pageH = pdf.internal.pageSize.getHeight();
      const margin = 8;
      const contentW = pageW - margin * 2;
      const contentH = pageH - margin * 2;

      const scaledH = (img.height * contentW) / img.width;

      if (scaledH <= contentH) {
        // Fits on a single ceremonial A4 page cleanly centered
        pdf.addImage(dataUrl, 'JPEG', margin, margin, contentW, scaledH);
      } else {
        // Clean fit-to-width multi-page slicing so expanded Antardashas stay crisp
        const canvas = document.createElement('canvas');
        const ctx = canvas.getContext('2d');
        if (!ctx) throw new Error('Canvas unavailable');
        const pxPerMm = img.width / contentW;
        const slicePxH = Math.floor(contentH * pxPerMm);
        let offsetPx = 0;
        let pageIndex = 0;

        while (offsetPx < img.height) {
          const currentSliceH = Math.min(slicePxH, img.height - offsetPx);
          canvas.width = img.width;
          canvas.height = currentSliceH;
          ctx.fillStyle = '#FBF9F5';
          ctx.fillRect(0, 0, canvas.width, canvas.height);
          ctx.drawImage(
            img,
            0,
            offsetPx,
            img.width,
            currentSliceH,
            0,
            0,
            img.width,
            currentSliceH
          );
          if (pageIndex > 0) pdf.addPage();
          const sliceMmH = currentSliceH / pxPerMm;
          pdf.addImage(
            canvas.toDataURL('image/jpeg', 0.94),
            'JPEG',
            margin,
            margin,
            contentW,
            sliceMmH
          );
          offsetPx += currentSliceH;
          pageIndex += 1;
        }
      }

      pdf.save(
        `${sanitizeFileSlug(renderedProfile.name)}-janma-patrika-${renderedProfile.date}.pdf`
      );
      showNotice(pt.exportDonePdf);
    } catch {
      setErrorMsg(pt.exportError);
    } finally {
      setExporting(null);
    }
  };

  const handlePrintA4 = () => {
    window.print();
  };

  const handleFormSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    runCalculation(draft);
  };

  return (
    <div className="patrika-print-root space-y-8">
      {/* Intro Heading & Quick Display Controls */}
      <section className="no-print flex flex-col gap-5 border-b border-slate-200 pb-6">
        <div className="max-w-3xl">
          <p className="text-xs font-medium text-[#9A3412]">{pt.patrikaEyebrow}</p>
          <h1 className="mt-2 text-[clamp(1.65rem,3vw,2.35rem)] font-bold leading-tight text-slate-900 font-display-odia [text-wrap:balance]">
            {pt.patrikaHeroTitle}
          </h1>
          <p className="mt-2 text-sm text-slate-600 max-w-2xl leading-relaxed">
            {pt.patrikaHeroSubtitle}
          </p>
        </div>

        <div className="flex flex-wrap items-center justify-between gap-4">
          <div className="flex flex-wrap items-center gap-4">
            {/* Language Toggle */}
            <div className="flex items-center gap-2">
              <span className="text-xs text-slate-500 whitespace-nowrap">{t.langToggleLabel}</span>
              <div className="inline-flex p-0.5 bg-slate-200/80 rounded-md">
                <button
                  type="button"
                  onClick={() => onChangeLang('or')}
                  className={`px-3 py-1.5 text-xs font-semibold rounded transition-colors cursor-pointer whitespace-nowrap ${
                    lang === 'or' ? 'bg-white text-slate-900 shadow-xs' : 'text-slate-600 hover:text-slate-900'
                  }`}
                >
                  ଓଡ଼ିଆ
                </button>
                <button
                  type="button"
                  onClick={() => onChangeLang('en')}
                  className={`px-3 py-1.5 text-xs font-semibold rounded transition-colors cursor-pointer whitespace-nowrap ${
                    lang === 'en' ? 'bg-white text-slate-900 shadow-xs' : 'text-slate-600 hover:text-slate-900'
                  }`}
                >
                  English
                </button>
              </div>
            </div>

            {/* Numerals Toggle */}
            <div className="flex items-center gap-2">
              <span className="text-xs text-slate-500 whitespace-nowrap">{t.digitToggleLabel}</span>
              <div className="inline-flex p-0.5 bg-slate-200/80 rounded-md">
                <button
                  type="button"
                  onClick={() => onChangeOdiaDigits(false)}
                  className={`px-3 py-1.5 text-xs font-semibold font-data rounded transition-colors cursor-pointer whitespace-nowrap ${
                    !useOdiaDigits ? 'bg-white text-slate-900 shadow-xs' : 'text-slate-600 hover:text-slate-900'
                  }`}
                >
                  123
                </button>
                <button
                  type="button"
                  onClick={() => onChangeOdiaDigits(true)}
                  className={`px-3 py-1.5 text-xs font-semibold rounded transition-colors cursor-pointer whitespace-nowrap ${
                    useOdiaDigits ? 'bg-white text-slate-900 shadow-xs' : 'text-slate-600 hover:text-slate-900'
                  }`}
                >
                  ୧୨୩
                </button>
              </div>
            </div>

            {/* Node Display Toggle */}
            <div className="flex items-center gap-2">
              <span className="text-xs text-slate-500 whitespace-nowrap">{t.nodeViewLabel}</span>
              <div className="inline-flex p-0.5 bg-slate-200/80 rounded-md">
                {(['both', 'mean', 'true'] as const).map((mode) => (
                  <button
                    key={mode}
                    type="button"
                    onClick={() => onChangeNodeMode(mode)}
                    className={`px-3 py-1.5 text-xs font-semibold rounded transition-colors cursor-pointer whitespace-nowrap ${
                      nodeMode === mode ? 'bg-white text-[#1E3A8A] shadow-xs' : 'text-slate-600 hover:text-slate-900'
                    }`}
                  >
                    {mode === 'both' ? t.nodeBoth : mode === 'mean' ? t.nodeMean : t.nodeTrue}
                  </button>
                ))}
              </div>
            </div>

            {/* House Numbers Toggle */}
            <button
              type="button"
              onClick={onToggleHouseNumbers}
              className={`px-3 py-1.5 text-xs font-medium rounded-md border transition-colors cursor-pointer whitespace-nowrap ${
                showHouseNumbers
                  ? 'bg-white border-slate-400 text-slate-900'
                  : 'bg-transparent border-slate-300 text-slate-600 hover:text-slate-900'
              }`}
            >
              {t.houseToggle}:{' '}
              {showHouseNumbers ? (lang === 'or' ? 'ଅଛି' : 'On') : lang === 'or' ? 'ନାହିଁ' : 'Off'}
            </button>
          </div>

          {/* Export Actions Toolbar */}
          {chart && renderedProfile && (
            <div className="flex flex-wrap items-center gap-2">
              <button
                type="button"
                onClick={handleExportJpg}
                disabled={exporting !== null}
                className="px-3.5 py-2 text-xs font-semibold text-white bg-[#9A3412] hover:bg-[#7C2D12] disabled:opacity-60 rounded-md transition-colors cursor-pointer inline-flex items-center gap-1.5 whitespace-nowrap"
              >
                {exporting === 'jpg' ? (
                  <Loader2 className="w-3.5 h-3.5 animate-spin" />
                ) : (
                  <Download className="w-3.5 h-3.5" />
                )}
                <span>{exporting === 'jpg' ? pt.exportingJpg : pt.exportJpgBtn}</span>
              </button>

              <button
                type="button"
                onClick={handleExportPdf}
                disabled={exporting !== null}
                className="px-3.5 py-2 text-xs font-semibold text-[#9A3412] bg-white border border-[#9A3412]/50 hover:bg-orange-50 disabled:opacity-60 rounded-md transition-colors cursor-pointer inline-flex items-center gap-1.5 whitespace-nowrap"
              >
                {exporting === 'pdf' ? (
                  <Loader2 className="w-3.5 h-3.5 animate-spin" />
                ) : (
                  <FileText className="w-3.5 h-3.5" />
                )}
                <span>{exporting === 'pdf' ? pt.exportingPdf : pt.exportPdfBtn}</span>
              </button>

              <button
                type="button"
                onClick={handlePrintA4}
                disabled={exporting !== null}
                className="px-3.5 py-2 text-xs font-medium text-slate-700 bg-white border border-slate-300 hover:border-slate-400 rounded-md transition-colors cursor-pointer inline-flex items-center gap-1.5 whitespace-nowrap"
              >
                <Printer className="w-3.5 h-3.5" />
                <span>{pt.printA4Btn}</span>
              </button>
            </div>
          )}
        </div>
      </section>

      {/* Main Split Workspace: Left Personal Form + Profiles | Right Traditional Patrika Sheet */}
      <div className="grid grid-cols-1 lg:grid-cols-[360px_1fr] gap-8 items-start">
        {/* Left Form & Saved Profiles Column */}
        <div className="no-print space-y-6">
          <form
            id="patrika-form"
            onSubmit={handleFormSubmit}
            className="bg-white border border-slate-200 rounded-md p-5 space-y-4"
          >
            <div className="flex items-center justify-between border-b border-slate-100 pb-3">
              <h2 className="text-base font-semibold text-slate-900 font-display-odia">
                {pt.formHeading}
              </h2>
              <button
                type="button"
                onClick={handleNewProfile}
                className="inline-flex items-center gap-1 text-xs font-medium text-[#9A3412] hover:text-[#7C2D12] cursor-pointer whitespace-nowrap"
              >
                <Plus className="w-3.5 h-3.5" />
                <span>{pt.newProfileBtn}</span>
              </button>
            </div>

            {/* Person Name */}
            <div>
              <label
                htmlFor="patrika-name"
                className="block text-xs font-medium text-slate-700 mb-1"
              >
                {pt.fieldName}
              </label>
              <input
                id="patrika-name"
                type="text"
                value={draft.name}
                onChange={(e) => setDraft((p) => ({ ...p, name: e.target.value }))}
                placeholder={pt.fieldNamePlaceholder}
                className="w-full px-3 py-2 text-sm bg-white border border-slate-300 rounded-md focus-visible:outline-2 focus-visible:outline-[#9A3412]"
              />
            </div>

            {/* Father's Name */}
            <div>
              <label
                htmlFor="patrika-father"
                className="block text-xs font-medium text-slate-700 mb-1"
              >
                {pt.fieldFatherName}
              </label>
              <input
                id="patrika-father"
                type="text"
                value={draft.fatherName}
                onChange={(e) => setDraft((p) => ({ ...p, fatherName: e.target.value }))}
                placeholder={pt.fieldFatherPlaceholder}
                className="w-full px-3 py-2 text-sm bg-white border border-slate-300 rounded-md focus-visible:outline-2 focus-visible:outline-[#9A3412]"
              />
            </div>

            {/* Mother's Name */}
            <div>
              <label
                htmlFor="patrika-mother"
                className="block text-xs font-medium text-slate-700 mb-1"
              >
                {pt.fieldMotherName}
              </label>
              <input
                id="patrika-mother"
                type="text"
                value={draft.motherName}
                onChange={(e) => setDraft((p) => ({ ...p, motherName: e.target.value }))}
                placeholder={pt.fieldMotherPlaceholder}
                className="w-full px-3 py-2 text-sm bg-white border border-slate-300 rounded-md focus-visible:outline-2 focus-visible:outline-[#9A3412]"
              />
            </div>

            {/* Date & Time of Birth */}
            <div className="grid grid-cols-2 gap-3">
              <div>
                <label
                  htmlFor="patrika-dob"
                  className="block text-xs font-medium text-slate-700 mb-1"
                >
                  {t.dateLabel}
                </label>
                <input
                  id="patrika-dob"
                  type="date"
                  value={draft.date}
                  onChange={(e) => setDraft((p) => ({ ...p, date: e.target.value }))}
                  required
                  className="w-full px-3 py-2 text-sm font-data bg-white border border-slate-300 rounded-md focus-visible:outline-2 focus-visible:outline-[#9A3412]"
                />
              </div>
              <div>
                <label
                  htmlFor="patrika-tob"
                  className="block text-xs font-medium text-slate-700 mb-1"
                >
                  {t.timeLabel}
                </label>
                <input
                  id="patrika-tob"
                  type="time"
                  step="1"
                  value={draft.time}
                  onChange={(e) => setDraft((p) => ({ ...p, time: e.target.value }))}
                  required
                  className="w-full px-3 py-2 text-sm font-data bg-white border border-slate-300 rounded-md focus-visible:outline-2 focus-visible:outline-[#9A3412]"
                />
              </div>
            </div>

            {/* Place of Birth Label + City Presets */}
            <div>
              <label
                htmlFor="patrika-place"
                className="block text-xs font-medium text-slate-700 mb-1"
              >
                {pt.fieldPlaceName}
              </label>
              <input
                id="patrika-place"
                type="text"
                value={draft.placeLabel}
                onChange={(e) => setDraft((p) => ({ ...p, placeLabel: e.target.value }))}
                placeholder={pt.fieldPlacePlaceholder}
                className="w-full px-3 py-2 text-sm bg-white border border-slate-300 rounded-md focus-visible:outline-2 focus-visible:outline-[#9A3412]"
              />
            </div>

            <div>
              <span className="block text-xs font-medium text-slate-500 mb-2">
                {t.cityPresetsLabel}
              </span>
              <div className="flex flex-wrap gap-1.5">
                {CITY_PRESETS.map((city) => {
                  const isActive =
                    Math.abs(Number(draft.lat) - city.lat) < 0.01 &&
                    Math.abs(Number(draft.lon) - city.lon) < 0.01;
                  return (
                    <button
                      key={city.id}
                      type="button"
                      onClick={() =>
                        handleCitySelect(
                          city.label.or,
                          city.label.en,
                          city.lat,
                          city.lon,
                          city.tzOffsetHours
                        )
                      }
                      className={`px-2.5 py-1 text-xs rounded border transition-colors cursor-pointer whitespace-nowrap ${
                        isActive
                          ? 'bg-orange-50 border-[#9A3412] text-[#9A3412] font-semibold'
                          : 'bg-slate-50 border-slate-200 text-slate-600 hover:border-slate-300 hover:text-slate-900'
                      }`}
                    >
                      {lang === 'or' ? city.label.or : city.label.en}
                    </button>
                  );
                })}
              </div>
            </div>

            {/* Latitude, Longitude & Timezone */}
            <div className="grid grid-cols-3 gap-2">
              <div>
                <label
                  htmlFor="patrika-lat"
                  className="block text-[11px] font-medium text-slate-700 mb-1"
                >
                  {t.latLabel}
                </label>
                <input
                  id="patrika-lat"
                  type="number"
                  step="0.0001"
                  min="-90"
                  max="90"
                  value={draft.lat}
                  onChange={(e) => setDraft((p) => ({ ...p, lat: e.target.value }))}
                  required
                  className="w-full px-2.5 py-2 text-xs font-data bg-white border border-slate-300 rounded-md focus-visible:outline-2 focus-visible:outline-[#9A3412]"
                />
              </div>
              <div>
                <label
                  htmlFor="patrika-lon"
                  className="block text-[11px] font-medium text-slate-700 mb-1"
                >
                  {t.lonLabel}
                </label>
                <input
                  id="patrika-lon"
                  type="number"
                  step="0.0001"
                  min="-180"
                  max="180"
                  value={draft.lon}
                  onChange={(e) => setDraft((p) => ({ ...p, lon: e.target.value }))}
                  required
                  className="w-full px-2.5 py-2 text-xs font-data bg-white border border-slate-300 rounded-md focus-visible:outline-2 focus-visible:outline-[#9A3412]"
                />
              </div>
              <div>
                <label
                  htmlFor="patrika-tz"
                  className="block text-[11px] font-medium text-slate-700 mb-1"
                >
                  UTC+h
                </label>
                <input
                  id="patrika-tz"
                  type="number"
                  step="0.25"
                  min="-14"
                  max="14"
                  value={draft.tzOffsetHours}
                  onChange={(e) =>
                    setDraft((p) => ({ ...p, tzOffsetHours: e.target.value }))
                  }
                  required
                  className="w-full px-2.5 py-2 text-xs font-data bg-white border border-slate-300 rounded-md focus-visible:outline-2 focus-visible:outline-[#9A3412]"
                />
              </div>
            </div>

            {/* Ayanamsa */}
            <div>
              <label
                htmlFor="patrika-ayanamsa"
                className="block text-xs font-medium text-slate-700 mb-1"
              >
                {t.ayanamsaLabel}
              </label>
              <select
                id="patrika-ayanamsa"
                value={draft.ayanamsa}
                onChange={(e) =>
                  setDraft((p) => ({ ...p, ayanamsa: e.target.value as AyanamsaId }))
                }
                className="w-full px-3 py-2 text-sm bg-white border border-slate-300 rounded-md focus-visible:outline-2 focus-visible:outline-[#9A3412]"
              >
                {AYANAMSA_OPTIONS.map((opt) => (
                  <option key={opt.id} value={opt.id}>
                    {lang === 'or' ? opt.or : opt.en}
                  </option>
                ))}
              </select>
            </div>

            {draft.ayanamsa === 'biraja_custom' && (
              <div className="p-3 bg-slate-50 border border-slate-200 rounded-md space-y-1.5">
                <div className="flex items-center justify-between text-xs">
                  <span className="font-medium text-slate-700">{t.customOffsetLabel}</span>
                  <span className="font-data text-slate-900">
                    {d(
                      `${draft.customOffsetArcmin >= 0 ? '+' : ''}${draft.customOffsetArcmin.toFixed(1)}′`
                    )}
                  </span>
                </div>
                <input
                  type="range"
                  min="-120"
                  max="120"
                  step="0.5"
                  value={draft.customOffsetArcmin}
                  onChange={(e) =>
                    setDraft((p) => ({ ...p, customOffsetArcmin: Number(e.target.value) }))
                  }
                  className="w-full calibration-slider"
                />
              </div>
            )}

            {/* Status / Error Feedback */}
            {errorMsg && (
              <div
                role="alert"
                className="p-3 text-xs text-red-800 bg-red-50 border border-red-200 rounded-md flex items-start gap-2"
              >
                <AlertTriangle className="w-4 h-4 shrink-0 mt-0.5 text-red-600" />
                <span>{errorMsg}</span>
              </div>
            )}

            {noticeMsg && !errorMsg && (
              <div
                aria-live="polite"
                className="p-2.5 text-xs text-emerald-800 bg-emerald-50 border border-emerald-200 rounded-md flex items-center gap-2"
              >
                <CheckCircle2 className="w-4 h-4 shrink-0 text-emerald-700" />
                <span>{noticeMsg}</span>
              </div>
            )}

            {/* Primary Form Buttons */}
            <div className="flex gap-2 pt-1">
              <button
                type="submit"
                disabled={computing}
                className="flex-1 py-2.5 px-4 text-sm font-semibold text-white bg-[#C2410C] hover:bg-[#9A3412] disabled:opacity-60 rounded-md transition-colors cursor-pointer flex items-center justify-center gap-2"
              >
                {computing && <Loader2 className="w-4 h-4 animate-spin" />}
                <span>{computing ? pt.generatingPatrikaBtn : pt.generatePatrikaBtn}</span>
              </button>
              <button
                type="button"
                onClick={handleSaveProfile}
                disabled={computing}
                className="py-2.5 px-3.5 text-xs font-semibold text-slate-800 bg-white border border-slate-300 hover:border-slate-400 rounded-md transition-colors cursor-pointer inline-flex items-center gap-1.5 whitespace-nowrap"
              >
                <Save className="w-3.5 h-3.5" />
                <span>{pt.saveProfileBtn}</span>
              </button>
            </div>
          </form>

          {/* Local Browser Saved Profiles */}
          <section className="bg-white border border-slate-200 rounded-md p-5 space-y-3">
            <div className="flex items-center justify-between border-b border-slate-100 pb-2.5">
              <h3 className="text-sm font-semibold text-slate-900 font-display-odia">
                {pt.savedProfilesTitle}
              </h3>
              <span className="text-xs font-data text-slate-500">
                {d(profiles.length)}
              </span>
            </div>

            {profiles.length === 0 ? (
              <p className="text-xs text-slate-500 leading-relaxed">
                {pt.savedProfilesEmpty}
              </p>
            ) : (
              <ul className="divide-y divide-slate-100 max-h-[280px] overflow-y-auto">
                {profiles.map((p) => {
                  const isCurrent = renderedProfile?.id === p.id;
                  return (
                    <li
                      key={p.id}
                      className="py-2.5 flex items-center justify-between gap-3"
                    >
                      <button
                        type="button"
                        onClick={() => handleLoadProfile(p)}
                        className="text-left min-w-0 flex-1 cursor-pointer group"
                      >
                        <span
                          className={`block text-sm font-medium truncate ${
                            isCurrent
                              ? 'text-[#9A3412]'
                              : 'text-slate-900 group-hover:text-[#9A3412]'
                          }`}
                        >
                          {p.name.trim() || pt.docTitle}
                        </span>
                        <span className="block text-xs font-data text-slate-500 truncate">
                          {d(p.date)} · {d(p.time)} · {p.placeLabel || pt.unspecifiedValue}
                        </span>
                      </button>
                      <button
                        type="button"
                        onClick={() => handleDeleteProfile(p.id)}
                        aria-label={`${pt.savedDeleteBtn} ${p.name}`}
                        className="p-2 text-slate-400 hover:text-red-700 rounded transition-colors cursor-pointer shrink-0"
                      >
                        <Trash2 className="w-4 h-4" />
                      </button>
                    </li>
                  );
                })}
              </ul>
            )}
          </section>
        </div>

        {/* Right Traditional Janma Patrika Preview & Export Stage */}
        <div
          id="patrika-sheet"
          className="flex flex-col items-center w-full"
        >
          {chart && renderedProfile && dasha ? (
            <JanmaPatrikaSheet
              profile={renderedProfile}
              chart={chart}
              dasha={dasha}
              lang={lang}
              useOdiaDigits={useOdiaDigits}
              showHouseNumbers={showHouseNumbers}
              nodeMode={nodeMode}
              sheetRef={sheetRef}
            />
          ) : (
            <div className="w-full max-w-[820px] min-h-[420px] bg-white border border-slate-200 rounded-md flex flex-col items-center justify-center p-8 text-center text-sm text-slate-500 gap-3">
              <Loader2 className="w-6 h-6 animate-spin text-[#9A3412]" />
              <span>{t.swissComputing}</span>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
