import { useEffect, useState } from 'react';
import { Loader2, Sunrise, Sunset } from 'lucide-react';
import { localizeDigits, type AyanamsaId } from '../shared/astronomy.ts';
import { computeDailyPanjika, type DailyPanjika } from '../shared/panjika.ts';
import { AYANAMSA_OPTIONS, NAKSHATRAS, type Language } from '../shared/i18n.ts';

interface PanjikaDayStripProps {
  date: string;
  time: string;
  tzOffsetHours: number;
  lat: number;
  lon: number;
  ayanamsa: AyanamsaId;
  customOffsetArcmin: number;
  lang: Language;
  useOdiaDigits: boolean;
  onUseSunrise: (sunriseTime: string) => void;
}

const LABELS = {
  or: {
    heading: 'ଦୈନିକ ପଞ୍ଜିକା ସମୟ (ସୂର୍ଯ୍ୟୋଦୟ, ସୂର୍ଯ୍ୟାସ୍ତ ଓ ନକ୍ଷତ୍ର)',
    sunrise: 'ସୂର୍ଯ୍ୟୋଦୟ',
    sunset: 'ସୂର୍ଯ୍ୟାସ୍ତ',
    dayLength: 'ଦିନମାନ',
    useSunrise: 'ସୂର୍ଯ୍ୟୋଦୟ ସମୟ ଦିଅନ୍ତୁ',
    nakHeading: 'ଦିନର ନକ୍ଷତ୍ର (ଆରମ୍ଭରୁ ଶେଷ)',
    colNak: 'ନକ୍ଷତ୍ର',
    colStart: 'ଆରମ୍ଭ ସମୟ',
    colEnd: 'ଶେଷ ସମୟ',
    colMark: 'ସୂଚନା',
    atSunrise: 'ସୂର୍ଯ୍ୟୋଦୟେ',
    atSelected: 'ଚକ୍ର ସମୟେ',
    polarNote: 'ଅତ୍ୟଧିକ ଅକ୍ଷାଂଶ ଯୋଗୁଁ ଏହି ଦିନ ସୂର୍ଯ୍ୟୋଦୟ କିମ୍ବା ସୂର୍ଯ୍ୟାସ୍ତ ନାହିଁ।',
    computing: 'ପଞ୍ଜିକା ସମୟ ଗଣନା ଚାଲିଛି...',
    footerHint: 'ବିରଜା / ଅୟନାଂଶ ସ୍ଲାଇଡର ବଦଳାଇଲେ ନକ୍ଷତ୍ରର ଆରମ୍ଭ ଓ ଶେଷ ସମୟ ସଙ୍ଗେ ସଙ୍ଗେ ବଦଳିବ।',
  },
  en: {
    heading: 'Daily Panjika Timing (Sunrise, Sunset & Nakshatra)',
    sunrise: 'Sunrise',
    sunset: 'Sunset',
    dayLength: 'Daylight Duration',
    useSunrise: 'Use Sunrise Time',
    nakHeading: 'Nakshatra of the Day (Start to End)',
    colNak: 'Nakshatra',
    colStart: 'Start Time',
    colEnd: 'End Time',
    colMark: 'Reference',
    atSunrise: 'At Sunrise',
    atSelected: 'At Chart Time',
    polarNote: 'No standard sunrise or sunset occurs at this high latitude on this date.',
    computing: 'Computing Panjika timing...',
    footerHint: 'Nakshatra start and end times update live with your ayanamsa and Biraja calibration offset.',
  },
} as const;

export function PanjikaDayStrip({
  date,
  time,
  tzOffsetHours,
  lat,
  lon,
  ayanamsa,
  customOffsetArcmin,
  lang,
  useOdiaDigits,
  onUseSunrise,
}: PanjikaDayStripProps) {
  const [data, setData] = useState<DailyPanjika | null>(null);
  const [loading, setLoading] = useState<boolean>(false);
  const [err, setErr] = useState<string | null>(null);

  const l = LABELS[lang];
  const d = (val: string | number) => localizeDigits(val, useOdiaDigits);
  const ayanMeta = AYANAMSA_OPTIONS.find((a) => a.id === ayanamsa);
  const customOffsetDeg = ayanamsa === 'biraja_custom' ? customOffsetArcmin / 60 : 0;

  useEffect(() => {
    const validCoords =
      /^\d{4}-\d{2}-\d{2}$/.test(date) &&
      /^\d{2}:\d{2}(:\d{2})?$/.test(time) &&
      Number.isFinite(lat) &&
      lat >= -90 &&
      lat <= 90 &&
      Number.isFinite(lon) &&
      lon >= -180 &&
      lon <= 180 &&
      Number.isFinite(tzOffsetHours) &&
      tzOffsetHours >= -14 &&
      tzOffsetHours <= 14;

    if (!validCoords) {
      return;
    }

    let cancelled = false;
    const timer = window.setTimeout(() => {
      setLoading(true);
      setErr(null);
      computeDailyPanjika({
        date,
        time,
        tzOffsetHours,
        lat,
        lon,
        ayanamsa,
        customOffsetDeg,
      })
        .then((res) => {
          if (!cancelled) setData(res);
        })
        .catch((e) => {
          if (!cancelled) {
            setErr(e instanceof Error ? e.message : 'Unable to compute Panjika timing.');
          }
        })
        .finally(() => {
          if (!cancelled) setLoading(false);
        });
    }, 120);

    return () => {
      cancelled = true;
      window.clearTimeout(timer);
    };
  }, [date, time, tzOffsetHours, lat, lon, ayanamsa, customOffsetDeg]);

  const formatDateTime = (rowDate: string, rowTime: string) => {
    if (rowDate === date) {
      return d(rowTime);
    }
    return `${d(rowDate)} ${d(rowTime)}`;
  };

  const tzSign = tzOffsetHours >= 0 ? '+' : '';

  return (
    <section id="panjika-timing" className="w-full space-y-3">
      <div className="flex flex-wrap items-baseline justify-between gap-2">
        <h2 className="text-lg font-semibold text-slate-900 font-display-odia">
          {l.heading}
        </h2>
        <div className="text-xs text-slate-500 font-data flex flex-wrap items-center gap-x-2 gap-y-1">
          <span>
            {d(date)} · UTC{tzSign}
            {d(tzOffsetHours)}
          </span>
          {ayanMeta && (
            <>
              <span aria-hidden="true">·</span>
              <span className="font-sans">
                {lang === 'or' ? ayanMeta.or : ayanMeta.en}
                {ayanamsa === 'biraja_custom' && customOffsetArcmin !== 0
                  ? ` (${d(`${customOffsetArcmin > 0 ? '+' : ''}${customOffsetArcmin.toFixed(1)}′`)})`
                  : ''}
              </span>
            </>
          )}
          {loading && <Loader2 className="w-3.5 h-3.5 animate-spin text-[#C2410C]" />}
        </div>
      </div>

      <div className="bg-white border border-slate-200 rounded-md overflow-hidden">
        {/* Top Sunrise / Sunset / Daylight Duration Row */}
        <div className="grid grid-cols-1 sm:grid-cols-3 gap-px bg-slate-200 border-b border-slate-200">
          <div className="bg-white p-4 flex items-start justify-between gap-3">
            <div>
              <div className="text-xs text-slate-500 flex items-center gap-1.5">
                <Sunrise className="w-3.5 h-3.5 text-[#C2410C]" />
                <span>{l.sunrise}</span>
              </div>
              <div className="mt-1 text-lg font-semibold font-data text-slate-900">
                {data?.sunriseTime ? d(data.sunriseTime) : loading ? '…' : '—'}
              </div>
            </div>
            {data?.sunriseTime && (
              <button
                type="button"
                onClick={() => onUseSunrise(data.sunriseTime!)}
                className="px-2.5 py-1.5 text-[11px] font-semibold text-[#C2410C] bg-orange-50 hover:bg-orange-100 border border-[#C2410C]/30 rounded transition-colors cursor-pointer whitespace-nowrap shrink-0"
              >
                {l.useSunrise}
              </button>
            )}
          </div>

          <div className="bg-white p-4">
            <div className="text-xs text-slate-500 flex items-center gap-1.5">
              <Sunset className="w-3.5 h-3.5 text-[#1E3A8A]" />
              <span>{l.sunset}</span>
            </div>
            <div className="mt-1 text-lg font-semibold font-data text-slate-900">
              {data?.sunsetTime ? d(data.sunsetTime) : loading ? '…' : '—'}
            </div>
          </div>

          <div className="bg-white p-4">
            <div className="text-xs text-slate-500">{l.dayLength}</div>
            <div className="mt-1 text-lg font-semibold font-data text-slate-900">
              {data?.dayDurationFormatted ? d(data.dayDurationFormatted) : loading ? '…' : '—'}
            </div>
          </div>
        </div>

        {/* Polar / Error Notice */}
        {err && (
          <div className="px-4 py-3 text-xs text-red-700 bg-red-50 border-b border-red-200">
            {err}
          </div>
        )}
        {data?.polarNoRiseOrSet && !err && (
          <div className="px-4 py-2.5 text-xs text-amber-800 bg-amber-50 border-b border-amber-200">
            {l.polarNote}
          </div>
        )}

        {/* Nakshatra of the Day Table (Start Time → End Time) */}
        <div className="overflow-x-auto">
          <table className="w-full text-left border-collapse min-w-[600px]">
            <thead>
              <tr className="border-b border-slate-200 bg-slate-50 text-xs sm:text-[13px] font-semibold text-slate-600">
                <th className="py-2.5 px-4 whitespace-nowrap">{l.colNak}</th>
                <th className="py-2.5 px-3 whitespace-nowrap">{l.colStart}</th>
                <th className="py-2.5 px-3 whitespace-nowrap">{l.colEnd}</th>
                <th className="py-2.5 px-4 text-right whitespace-nowrap">{l.colMark}</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100 text-[13px] sm:text-sm">
              {data && data.nakshatras.length > 0 ? (
                data.nakshatras.map((span) => {
                  const nak = NAKSHATRAS[span.index];
                  const marks: string[] = [];
                  if (span.isAtSunrise) marks.push(l.atSunrise);
                  if (span.isAtSelectedTime) marks.push(l.atSelected);
                  return (
                    <tr
                      key={`${span.index}-${span.startDate}-${span.startTime}`}
                      className={
                        span.isAtSelectedTime
                          ? 'bg-orange-50/50'
                          : 'hover:bg-slate-50'
                      }
                    >
                      <td className="py-2.5 px-4 font-semibold text-slate-900 whitespace-nowrap">
                        {lang === 'or' ? nak.or : nak.en}
                        <span className="ml-2 text-xs font-data font-normal text-slate-500">
                          (#{d(span.index + 1)})
                        </span>
                      </td>
                      <td className="py-2.5 px-3 font-data text-slate-700 whitespace-nowrap">
                        {formatDateTime(span.startDate, span.startTime)}
                      </td>
                      <td className="py-2.5 px-3 font-data text-slate-700 whitespace-nowrap">
                        {formatDateTime(span.endDate, span.endTime)}
                      </td>
                      <td className="py-2.5 px-4 text-right text-xs text-slate-600 whitespace-nowrap">
                        {marks.length > 0 ? (
                          <span className={span.isAtSelectedTime ? 'text-[#C2410C] font-semibold' : 'text-slate-700 font-medium'}>
                            {marks.join(' · ')}
                          </span>
                        ) : (
                          '—'
                        )}
                      </td>
                    </tr>
                  );
                })
              ) : (
                <tr>
                  <td colSpan={4} className="py-4 px-4 text-center text-xs text-slate-500">
                    {l.computing}
                  </td>
                </tr>
              )}
            </tbody>
          </table>
        </div>
      </div>

      <p className="text-xs text-slate-500">{l.footerHint}</p>
    </section>
  );
}
