import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import {
  AlertTriangle,
  ArrowDownToLine,
  CheckCircle2,
  Download,
  FileImage,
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
  type BodyId,
  type ChartResponse,
  type NodeDisplayMode,
} from '../shared/astronomy.ts';
import { computeSwissChart } from '../shared/swissEngine.ts';
import {
  AYANAMSA_OPTIONS,
  CITY_PRESETS,
  NAKSHATRAS,
  RASHIS,
  type Language,
} from '../shared/i18n.ts';
import { DASHA_LORD_LABELS } from '../shared/patrikaI18n.ts';
import { computeVimshottariDasha } from '../shared/vimshottari.ts';
import { PATRIKA_LABELS_OR } from '../shared/patrikaLabels.or.ts';
import { PATRIKA_LABELS_EN } from '../shared/patrikaLabels.en.ts';
import {
  createProfileId,
  loadPersonProfiles,
  persistPersonProfiles,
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
  nodeMode: NodeDisplayMode;
  onChangeNodeMode: (mode: NodeDisplayMode) => void;
  showHouseNumbers: boolean;
  onToggleHouseNumbers: () => void;
  onProfilesCountChange: (count: number) => void;
  generateTrigger: number;
}

function getDefaultChartEpoch(): { date: string; time: string } {
  const istMs = Date.now() + 5.5 * 3600 * 1000;
  const ist = new Date(istMs);
  return {
    date: ist.toISOString().slice(0, 10),
    time: '06:30:00',
  };
}

function makeBlankProfile(date: string, time: string): PersonProfile {
  return {
    id: createProfileId(),
    date,
    time,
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
    remedies: '',
    ganakaName: '',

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
  | 'auspiciousName'
  | 'gender';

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
  const initialNow = useMemo(() => getDefaultChartEpoch(), []);
  // Strictly select pure Odia OR pure English labels from separate files
  const L = lang === 'or' ? PATRIKA_LABELS_OR : PATRIKA_LABELS_EN;
  const d = (val: string | number) => localizeDigits(val, useOdiaDigits);

  const [savedProfiles, setSavedProfiles] = useState<PersonProfile[]>(() =>
    loadPersonProfiles()
  );
  const [profile, setProfile] = useState<PersonProfile>(() =>
    makeBlankProfile(initialNow.date, initialNow.time)
  );
  const [chart, setChart] = useState<ChartResponse | null>(null);
  const [computing, setComputing] = useState<boolean>(false);
  const [exportState, setExportState] = useState<'idle' | 'jpg' | 'pdf'>('idle');
  const [statusMsg, setStatusMsg] = useState<{
    kind: 'ok' | 'err';
    text: string;
  } | null>(null);
  const [selectedBodyId, setSelectedBodyId] = useState<BodyId | null>(null);

  const sheetRef = useRef<HTMLDivElement | null>(null);

  // Sync saved count badge in drawer
  useEffect(() => {
    onProfilesCountChange(savedProfiles.length);
  }, [savedProfiles.length, onProfilesCountChange]);

  const computeChart = useCallback(
    async (target: PersonProfile) => {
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

      setComputing(true);
      setStatusMsg(null);
      try {
        const customOffsetDeg =
          target.ayanamsa === 'biraja_custom'
            ? target.customOffsetArcmin / 60
            : 0;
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
        setChart(result);
        setSelectedBodyId(null);
      } catch (err) {
        setStatusMsg({
          kind: 'err',
          text: err instanceof Error ? err.message : L.validationError,
        });
      } finally {
        setComputing(false);
      }
    },
    [L.validationError]
  );

  // Compute initial Swiss Ephemeris Lagna chart on mount
  useEffect(() => {
    computeChart(profile);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  // Recompute when header primary button is clicked
  useEffect(() => {
    if (generateTrigger > 0) {
      computeChart(profile);
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [generateTrigger]);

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

  const handleNew = () => {
    const now = getDefaultChartEpoch();
    const blank = makeBlankProfile(now.date, now.time);
    setProfile(blank);
    setStatusMsg(null);
    computeChart(blank);
  };

  const handleFillFromChart = () => {
    if (!chart) return;
    const moon = chart.bodies.find((b) => b.id === 'moon');
    const [yy, mm, dd] = chart.input.date.split('-').map(Number);
    const weekdayIdx = new Date(Date.UTC(yy, mm - 1, dd)).getUTCDay();
    const weekdaysOr = [
      'ରବିବାର',
      'ସୋମବାର',
      'ମଙ୍ଗଳବାର',
      'ବୁଧବାର',
      'ଗୁରୁବାର',
      'ଶୁକ୍ରବାର',
      'ଶନିବାର',
    ];
    const weekdaysEn = [
      'Sunday',
      'Monday',
      'Tuesday',
      'Wednesday',
      'Thursday',
      'Friday',
      'Saturday',
    ];
    const formattedDate = `${String(dd).padStart(2, '0')}/${String(mm).padStart(2, '0')}/${yy}`;
    const formattedTime = chart.input.time.slice(0, 8);
    const lagnaRashi = RASHIS[chart.lagna.rashiIndex];
    const moonRashi = moon ? RASHIS[moon.rashiIndex] : null;
    const moonNak = moon ? NAKSHATRAS[moon.nakshatraIndex] : null;
    const birthMs = Date.parse(chart.utcIso);
    const startLord =
      moon && Number.isFinite(birthMs)
        ? computeVimshottariDasha(moon.siderealLon, birthMs).startingLord
        : null;

    setProfile((prev) => ({
      ...prev,
      birthDateText: d(formattedDate),
      birthTimeText: d(formattedTime),
      birthWeekday: lang === 'or' ? weekdaysOr[weekdayIdx] : weekdaysEn[weekdayIdx],
      birthLagnaText: lang === 'or' ? lagnaRashi.or : lagnaRashi.en,
      birthNakshatraText: moonNak
        ? `${lang === 'or' ? moonNak.or : moonNak.en} (${d(moon?.pada ?? 1)})`
        : prev.birthNakshatraText,
      birthRashiText: moonRashi
        ? lang === 'or' ? moonRashi.or : moonRashi.en
        : prev.birthRashiText,
      birthMahadasha: startLord
        ? lang === 'or'
          ? DASHA_LORD_LABELS[startLord].or
          : DASHA_LORD_LABELS[startLord].en
        : prev.birthMahadasha,
    }));
    setStatusMsg({ kind: 'ok', text: L.fillFromChartDone });
  };

  const handleLoad = (item: PersonProfile) => {
    setProfile(item);
    setStatusMsg({ kind: 'ok', text: L.profileLoadedMsg });
    computeChart(item);
  };

  const handleDelete = (id: string) => {
    const nextList = savedProfiles.filter((item) => item.id !== id);
    persistPersonProfiles(nextList);
    setSavedProfiles(nextList);
    setStatusMsg({ kind: 'ok', text: L.profileDeletedMsg });
  };

  const handleFormSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    computeChart(profile);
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

  const captureSheetJpeg = async (): Promise<string> => {
    const node = sheetRef.current;
    if (!node) throw new Error('Patrika sheet unavailable');
    if (typeof document !== 'undefined' && document.fonts?.ready) {
      await document.fonts.ready;
    }
    const baseOpts = {
      width: PATRIKA_BASE_WIDTH,
      height: PATRIKA_BASE_HEIGHT,
      quality: 0.96,
      pixelRatio: 2,
      backgroundColor: '#FBF9F5',
      cacheBust: true,
    };
    try {
      return await toJpeg(node, baseOpts);
    } catch {
      return await toJpeg(node, { ...baseOpts, skipFonts: true });
    }
  };

  const handleDownloadJpg = async () => {
    setExportState('jpg');
    setStatusMsg(null);
    try {
      const dataUrl = await captureSheetJpeg();
      const a = document.createElement('a');
      a.href = dataUrl;
      a.download = `${makeFileSlug()}.jpg`;
      a.click();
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
      const dataUrl = await captureSheetJpeg();
      const img = new Image();
      img.src = dataUrl;
      await new Promise<void>((resolve, reject) => {
        img.onload = () => resolve();
        img.onerror = () => reject(new Error('Image load failed'));
      });

      // Fit strictly onto ONE single A4 portrait page (210mm x 297mm)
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
      pdf.save(`${makeFileSlug()}.pdf`);
      setStatusMsg({ kind: 'ok', text: L.exportDonePdf });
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

        <div className="flex flex-wrap items-center justify-between gap-4">
          <div className="flex flex-wrap items-center gap-3.5">
            {/* Distinct Odia / English Sheet Toggle */}
            <div className="flex items-center gap-2">
              <span className="text-xs text-slate-500 whitespace-nowrap">
                {L.sheetLangLabel}
              </span>
              <div className="inline-flex p-0.5 bg-slate-200/80 rounded-md">
                <button
                  type="button"
                  onClick={() => onChangeLang('or')}
                  className={`px-3 py-1.5 text-xs font-semibold rounded transition-colors cursor-pointer ${
                    lang === 'or'
                      ? 'bg-white text-[#9A3412] shadow-xs'
                      : 'text-slate-600 hover:text-slate-900'
                  }`}
                >
                  ଓଡ଼ିଆ
                </button>
                <button
                  type="button"
                  onClick={() => onChangeLang('en')}
                  className={`px-3 py-1.5 text-xs font-semibold rounded transition-colors cursor-pointer ${
                    lang === 'en'
                      ? 'bg-white text-[#9A3412] shadow-xs'
                      : 'text-slate-600 hover:text-slate-900'
                  }`}
                >
                  English
                </button>
              </div>
            </div>

            {/* Numerals Toggle */}
            <div className="flex items-center gap-2">
              <span className="text-xs text-slate-500 whitespace-nowrap">
                {L.numeralLabel}
              </span>
              <div className="inline-flex p-0.5 bg-slate-200/80 rounded-md">
                <button
                  type="button"
                  onClick={() => onChangeOdiaDigits(false)}
                  className={`px-2.5 py-1.5 text-xs font-semibold font-data rounded transition-colors cursor-pointer ${
                    !useOdiaDigits
                      ? 'bg-white text-slate-900 shadow-xs'
                      : 'text-slate-600 hover:text-slate-900'
                  }`}
                >
                  123
                </button>
                <button
                  type="button"
                  onClick={() => onChangeOdiaDigits(true)}
                  className={`px-2.5 py-1.5 text-xs font-semibold rounded transition-colors cursor-pointer ${
                    useOdiaDigits
                      ? 'bg-white text-slate-900 shadow-xs'
                      : 'text-slate-600 hover:text-slate-900'
                  }`}
                >
                  ୧୨୩
                </button>
              </div>
            </div>

            {/* Node Mode Toggle */}
            <div className="flex flex-wrap items-center gap-2 max-w-full">
              <span className="text-xs text-slate-500 whitespace-nowrap">
                {L.nodeLabel}
              </span>
              <div className="inline-flex flex-wrap p-0.5 bg-slate-200/80 rounded-md max-w-full">
                {(['both', 'mean', 'true'] as const).map((mode) => (
                  <button
                    key={mode}
                    type="button"
                    onClick={() => onChangeNodeMode(mode)}
                    className={`px-2.5 py-1.5 text-xs font-semibold rounded transition-colors cursor-pointer ${
                      nodeMode === mode
                        ? 'bg-white text-[#1E3A8A] shadow-xs'
                        : 'text-slate-600 hover:text-slate-900'
                    }`}
                  >
                    {mode === 'both'
                      ? L.nodeBoth
                      : mode === 'mean'
                        ? L.nodeMean
                        : L.nodeTrue}
                  </button>
                ))}
              </div>
            </div>

            <button
              type="button"
              onClick={onToggleHouseNumbers}
              className={`px-3 py-1.5 text-xs font-medium rounded-md border transition-colors cursor-pointer ${
                showHouseNumbers
                  ? 'bg-white border-slate-400 text-slate-900'
                  : 'bg-transparent border-slate-300 text-slate-600 hover:text-slate-900'
              }`}
            >
              {L.houseLabel}: {showHouseNumbers ? L.onWord : L.offWord}
            </button>
          </div>

          {/* Export Actions */}
          <div className="flex flex-wrap items-center gap-2">
            <button
              type="button"
              onClick={handleDownloadJpg}
              disabled={!chart || exportState !== 'idle'}
              className="px-3 py-1.5 text-xs font-medium text-slate-700 bg-white border border-slate-300 hover:border-slate-400 disabled:opacity-50 rounded-md inline-flex items-center gap-1.5 cursor-pointer"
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
              disabled={!chart || exportState !== 'idle'}
              className="px-3 py-1.5 text-xs font-semibold text-white bg-[#9A3412] hover:bg-[#7C2D12] disabled:opacity-50 rounded-md inline-flex items-center gap-1.5 cursor-pointer"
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
              onClick={() => window.print()}
              disabled={!chart}
              className="px-3 py-1.5 text-xs font-medium text-slate-700 bg-white border border-slate-300 hover:border-slate-400 disabled:opacity-50 rounded-md inline-flex items-center gap-1.5 cursor-pointer"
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

      {/* Main Split: Manual Form + Lagna Inputs (LEFT) | Single-Page A4 Sheet Preview (RIGHT) */}
      <section className="grid grid-cols-1 xl:grid-cols-[410px_1fr] gap-6 items-start print:block print:gap-0">
        {/* LEFT Column (Hidden on Print) */}
        <div id="patrika-form" className="no-print space-y-5">
          {/* 1. Manual Fields Card */}
          <div className="bg-white border border-slate-200 rounded-md p-3.5 sm:p-5 space-y-4">
            <div className="flex flex-wrap items-center justify-between gap-2 border-b border-slate-100 pb-3">
              <h2 className="text-sm font-semibold text-slate-900 font-display-odia">
                {L.formManualHeading}
              </h2>
              <div className="flex flex-wrap items-center gap-1.5">
                <button
                  type="button"
                  onClick={handleFillFromChart}
                  disabled={!chart || computing}
                  className="px-2.5 py-1 text-xs font-medium text-[#9A3412] bg-orange-50 border border-[#C2410C]/30 hover:bg-orange-100 disabled:opacity-50 rounded cursor-pointer inline-flex items-center gap-1 whitespace-nowrap"
                >
                  <ArrowDownToLine className="w-3.5 h-3.5" />
                  <span>{L.fillFromChartBtn}</span>
                </button>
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

              {/* 20th field: Remedies (generous textarea) */}
              <div className="sm:col-span-2 pt-1">
                <label
                  htmlFor="manual-remedies"
                  className="block text-xs font-semibold text-[#7C2D12] mb-1 font-display-odia"
                >
                  {L.fieldRemedies}
                </label>
                <textarea
                  id="manual-remedies"
                  rows={6}
                  value={profile.remedies}
                  onChange={(e) =>
                    setProfile((prev) => ({
                      ...prev,
                      remedies: e.target.value,
                    }))
                  }
                  placeholder={L.phRemedies}
                  className="w-full px-3 py-2 text-sm bg-white border border-slate-300 rounded-md focus-visible:outline-2 focus-visible:outline-[#C2410C] resize-y leading-relaxed"
                />
              </div>

              {/* Optional Editable Ganaka / Astrologer Name or Signature Line */}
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

          {/* 2. Separate Swiss Ephemeris Chart Epoch & Place Controls */}
          <form
            onSubmit={handleFormSubmit}
            className="bg-white border border-slate-200 rounded-md p-5 space-y-4"
          >
            <h2 className="text-sm font-semibold text-slate-900 font-display-odia border-b border-slate-100 pb-2.5">
              {L.formChartHeading}
            </h2>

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
                  htmlFor="patrika-date"
                  className="block text-xs font-medium text-slate-700 mb-1"
                >
                  {L.chartDateLabel}
                </label>
                <input
                  id="patrika-date"
                  type="date"
                  value={profile.date}
                  onChange={(e) =>
                    setProfile((prev) => ({ ...prev, date: e.target.value }))
                  }
                  required
                  className="w-full min-w-0 px-2.5 py-2 text-sm font-data bg-white border border-slate-300 rounded-md"
                />
              </div>
              <div className="min-w-0">
                <label
                  htmlFor="patrika-time"
                  className="block text-xs font-medium text-slate-700 mb-1"
                >
                  {L.chartTimeLabel}
                </label>
                <input
                  id="patrika-time"
                  type="time"
                  step="1"
                  value={profile.time}
                  onChange={(e) =>
                    setProfile((prev) => ({ ...prev, time: e.target.value }))
                  }
                  required
                  className="w-full min-w-0 px-2.5 py-2 text-sm font-data bg-white border border-slate-300 rounded-md"
                />
              </div>
            </div>

            <div className="grid grid-cols-2 sm:grid-cols-3 gap-2.5">
              <div className="min-w-0">
                <label
                  htmlFor="patrika-lat"
                  className="block text-xs font-medium text-slate-700 mb-1"
                >
                  {L.chartLatLabel}
                </label>
                <input
                  id="patrika-lat"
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
              <div>
                <label
                  htmlFor="patrika-lon"
                  className="block text-xs font-medium text-slate-700 mb-1"
                >
                  {L.chartLonLabel}
                </label>
                <input
                  id="patrika-lon"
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
                  htmlFor="patrika-tz"
                  className="block text-xs font-medium text-slate-700 mb-1"
                >
                  {L.chartTzLabel}
                </label>
                <input
                  id="patrika-tz"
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
                htmlFor="patrika-ayanamsa"
                className="block text-xs font-medium text-slate-700 mb-1"
              >
                {L.chartAyanamsaLabel}
              </label>
              <select
                id="patrika-ayanamsa"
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
              disabled={computing}
              className="w-full py-2 px-4 text-sm font-semibold text-white bg-[#C2410C] hover:bg-[#9A3412] disabled:opacity-60 rounded-md inline-flex items-center justify-center gap-2 cursor-pointer"
            >
              {computing && <Loader2 className="w-4 h-4 animate-spin" />}
              <span>{computing ? L.updatingChartBtn : L.updateChartBtn}</span>
            </button>
          </form>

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
                          {d(item.date)} · {d(item.time)}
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

        {/* RIGHT Column: Auto-Scaled Single-Page A4 Portrait Janma Patrika Preview */}
        <div className="min-w-0 w-full print:overflow-visible print:p-0 print:m-0">
          {chart ? (
            <ScaledPatrikaPreview lang={lang}>
              <JanmaPatrikaSheet
                profile={profile}
                chart={chart}
                lang={lang}
                useOdiaDigits={useOdiaDigits}
                showHouseNumbers={showHouseNumbers}
                nodeMode={nodeMode}
                selectedBodyId={selectedBodyId}
                onSelectBody={setSelectedBodyId}
                sheetRef={sheetRef}
              />
            </ScaledPatrikaPreview>
          ) : (
            <div className="w-full max-w-[794px] mx-auto aspect-[210/297] bg-[#FBF9F5] border border-slate-200 rounded-md flex items-center justify-center gap-2 text-sm text-slate-500">
              <Loader2 className="w-5 h-5 animate-spin text-[#C2410C]" />
              <span>{L.updatingChartBtn}</span>
            </div>
          )}
        </div>
      </section>
    </div>
  );
}
