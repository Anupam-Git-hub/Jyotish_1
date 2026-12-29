import { useEffect, useState } from 'react';
import { Loader2, AlertTriangle } from 'lucide-react';
import { localizeDigits, type ChartResponse } from '../shared/astronomy.ts';
import { BODY_LABELS, NAKSHATRAS, RASHIS, type Language } from '../shared/i18n.ts';
import {
  computeExtendedPanjika,
  type ExtendedPanjikaReport,
} from '../shared/extendedPanchanga.ts';

interface Props {
  chart: ChartResponse | null;
  lang: Language;
  useOdiaDigits: boolean;
}

export function ExtendedPanchangaView({ chart, lang, useOdiaDigits }: Props) {
  const [report, setReport] = useState<ExtendedPanjikaReport | null>(null);
  const [loading, setLoading] = useState(false);

  const d = (v: string | number) => localizeDigits(v, useOdiaDigits);
  const or = lang === 'or';

  useEffect(() => {
    if (!chart) return;
    let alive = true;
    setLoading(true);
    computeExtendedPanjika({
      date: chart.input.date,
      time: chart.input.time,
      tzOffsetHours: chart.input.tzOffsetHours,
      lat: chart.input.lat,
      lon: chart.input.lon,
      ayanamsa: chart.input.ayanamsa,
      customOffsetDeg: chart.input.customOffsetDeg,
    })
      .then((res) => {
        if (alive) setReport(res);
      })
      .finally(() => {
        if (alive) setLoading(false);
      });
    return () => {
      alive = false;
    };
  }, [chart]);

  if (!chart) {
    return (
      <div className="bg-white border border-slate-200 rounded-md p-8 text-center text-sm text-slate-500">
        {or ? 'ପ୍ରଥମେ ଲଗ୍ନ ଚକ୍ର ଗଣନା କରନ୍ତୁ।' : 'Generate a chart first to compute exact Panchanga & Muhurta.'}
      </div>
    );
  }

  return (
    <div className="space-y-8">
      <section className="border-b border-slate-200 pb-5 flex flex-wrap items-end justify-between gap-4">
        <div>
          <p className="text-xs font-medium text-slate-500">
            {or ? 'ପଞ୍ଚାଙ୍ଗ ଅନ୍ତ ସମୟ · ଇଷ୍ଟକାଳ (ଦଣ୍ଡ-ପଳ) · ମୁହୂର୍ତ୍ତ · ଅଵକହଡ଼ା · ଘାତ ଚକ୍ର' : 'Exact Panchanga End-Times · Ishtakala · Muhurta · Avakahada · Ghataka'}
          </p>
          <h1 className="mt-1 text-2xl font-bold text-slate-900 font-display-odia">
            {or ? 'ସୂକ୍ଷ୍ମ ପଞ୍ଚାଙ୍ଗ, ମୁହୂର୍ତ୍ତ ଓ ଘାତ ଚକ୍ର' : 'Exact Panchanga, Muhurta & Ghataka Chakra'}
          </h1>
        </div>
        {loading && (
          <div className="flex items-center gap-2 text-xs text-slate-500">
            <Loader2 className="w-4 h-4 animate-spin text-[#C2410C]" />
            <span>{or ? 'ଗଣନା ଚାଲିଛି...' : 'Computing...'}</span>
          </div>
        )}
      </section>

      {/* Five Angas with exact root-found end times */}
      {report && (
        <section className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-5 gap-px bg-slate-200 border border-slate-200 rounded-md overflow-hidden">
          <div className="bg-white p-4">
            <div className="text-[11px] text-slate-500">{or ? 'ବାର (Vara)' : 'Weekday (Vara)'}</div>
            <div className="mt-1 text-base font-bold text-slate-900 font-display-odia">
              {or ? report.weekdayOr : report.weekdayEn}
            </div>
            <div className="mt-1 text-[11px] text-slate-500">
              {or ? 'ହୋରା ଅଧିପତି: ' : 'Birth Hora: '}
              <span className="font-medium text-slate-800">
                {or ? BODY_LABELS[report.horaLordAtBirth].or : BODY_LABELS[report.horaLordAtBirth].en}
              </span>
            </div>
          </div>

          <div className="bg-white p-4">
            <div className="text-[11px] text-slate-500">{or ? 'ତିଥି (Tithi)' : 'Tithi'}</div>
            <div className="mt-1 text-base font-bold text-[#C2410C] font-display-odia">
              {report.tithi.paksha === 'shukla' ? (or ? 'ଶୁକ୍ଳ ' : 'Shukla ') : (or ? 'କୃଷ୍ଣ ' : 'Krishna ')}
              {or ? report.tithi.nameOr : report.tithi.nameEn}
            </div>
            <div className="mt-1 text-[11px] font-data text-slate-500">
              {or ? 'ଶେଷ: ' : 'Ends: '}
              {d(`${report.tithi.endDate} ${report.tithi.endTime}`)}
            </div>
          </div>

          <div className="bg-white p-4">
            <div className="text-[11px] text-slate-500">{or ? 'ନକ୍ଷତ୍ର (Nakshatra)' : 'Nakshatra'}</div>
            <div className="mt-1 text-base font-bold text-slate-900 font-display-odia">
              {or ? NAKSHATRAS[report.nakshatra.index].or : NAKSHATRAS[report.nakshatra.index].en}
            </div>
            <div className="mt-1 text-[11px] font-data text-slate-500">
              {or ? 'ଶେଷ: ' : 'Ends: '}
              {d(`${report.nakshatra.endDate} ${report.nakshatra.endTime}`)}
            </div>
          </div>

          <div className="bg-white p-4">
            <div className="text-[11px] text-slate-500">{or ? 'ନିତ୍ୟ ଯୋଗ (Yoga)' : 'Nitya Yoga'}</div>
            <div className="mt-1 text-base font-bold text-slate-900 font-display-odia">
              {or ? report.yoga.nameOr : report.yoga.nameEn}
            </div>
            <div className="mt-1 text-[11px] font-data text-slate-500">
              {or ? 'ଶେଷ: ' : 'Ends: '}
              {d(`${report.yoga.endDate} ${report.yoga.endTime}`)}
            </div>
          </div>

          <div className="bg-white p-4">
            <div className="text-[11px] text-slate-500">{or ? 'କରଣ (Karana)' : 'Karana'}</div>
            <div className="mt-1 text-base font-bold text-slate-900 font-display-odia">
              {or ? report.karana.nameOr : report.karana.nameEn}
            </div>
            <div className="mt-1 text-[11px] font-data text-slate-500">
              {or ? 'ଶେଷ: ' : 'Ends: '}
              {d(`${report.karana.endDate} ${report.karana.endTime}`)}
            </div>
          </div>
        </section>
      )}

      {/* Sunrise Comparison, Odia Ishtakala & Topocentric Moon */}
      {report && (
        <section className="grid grid-cols-1 lg:grid-cols-2 gap-6 items-start">
          <div className="bg-white border border-slate-200 rounded-md p-5 space-y-4">
            <h2 className="text-base font-semibold text-slate-900 font-display-odia">
              {or ? 'ସୂର୍ଯ୍ୟୋଦୟ ତୁଳନା ଓ ଇଷ୍ଟକାଳ (ଦଣ୍ଡ-ପଳ)' : 'Sunrise Models & Odia Ishtakala'}
            </h2>
            <div className="grid grid-cols-2 gap-4 text-xs">
              <div>
                <div className="text-slate-500">{or ? 'ଦୃକ୍ / IMD (ଉର୍ଦ୍ଧ୍ୱ କିରଣ + ପ୍ରତିସରଣ)' : 'Upper Limb + Refraction (IMD/Drik)'}</div>
                <div className="mt-1 font-data font-semibold text-slate-900 text-sm">
                  {report.sunriseUpper ? d(report.sunriseUpper) : '—'} / {report.sunsetUpper ? d(report.sunsetUpper) : '—'}
                </div>
              </div>
              <div>
                <div className="text-slate-500">{or ? 'ବିମ୍ବ କେନ୍ଦ୍ର (ପ୍ରତିସରଣ ଶୂନ୍ୟ)' : 'Disk Center (No Refraction)'}</div>
                <div className="mt-1 font-data font-semibold text-slate-700 text-sm">
                  {report.sunriseCenter ? d(report.sunriseCenter) : '—'} / {report.sunsetCenter ? d(report.sunsetCenter) : '—'}
                </div>
              </div>
            </div>
            <div className="border-t border-slate-100 pt-3 flex flex-wrap items-center justify-between gap-2 text-xs">
              <span className="text-slate-600">
                {or ? 'ସୂର୍ଯ୍ୟୋଦୟ ଅନ୍ତର:' : 'Model Difference:'}{' '}
                <span className="font-data font-semibold text-slate-900">
                  {report.sunriseDiffSec !== null ? d(`${report.sunriseDiffSec}s`) : '—'}
                </span>
              </span>
              <span className="text-slate-600">
                {or ? 'ଇଷ୍ଟକାଳ (ଜନ୍ମ):' : 'Ishtakala (Birth):'}{' '}
                <span className="font-data font-semibold text-[#C2410C]">
                  {report.ishtakalaDanda !== null
                    ? d(`${report.ishtakalaDanda} D · ${report.ishtakalaPala} P · ${report.ishtakalaVipala} V`)
                    : '—'}
                </span>
              </span>
            </div>
          </div>

          <div className="bg-white border border-slate-200 rounded-md p-5 space-y-4">
            <h2 className="text-base font-semibold text-slate-900 font-display-odia">
              {or ? 'ଭୂ-କେନ୍ଦ୍ରିକ ବନାମ ସ୍ଥାନ-କେନ୍ଦ୍ରିକ ଚନ୍ଦ୍ର (Parallax)' : 'Geocentric vs Topocentric Moon'}
            </h2>
            <div className="grid grid-cols-2 gap-4 text-xs">
              <div>
                <div className="text-slate-500">{or ? 'ଭୂ-କେନ୍ଦ୍ରିକ (Geocentric)' : 'Geocentric Moon'}</div>
                <div className="mt-1 font-data font-semibold text-slate-900 text-sm">
                  {d(`${report.topoMoon.geoMoonLon.toFixed(4)}°`)}
                </div>
                <div className="text-[11px] text-slate-500 mt-0.5">
                  {or ? NAKSHATRAS[report.topoMoon.geoNakshatra].or : NAKSHATRAS[report.topoMoon.geoNakshatra].en} ({d(report.topoMoon.geoPada)})
                </div>
              </div>
              <div>
                <div className="text-slate-500">{or ? 'ସ୍ଥାନ-କେନ୍ଦ୍ରିକ (Topocentric)' : 'Topocentric Moon'}</div>
                <div className="mt-1 font-data font-semibold text-slate-900 text-sm">
                  {d(`${report.topoMoon.topoMoonLon.toFixed(4)}°`)}
                </div>
                <div className="text-[11px] text-slate-500 mt-0.5">
                  {or ? NAKSHATRAS[report.topoMoon.topoNakshatra].or : NAKSHATRAS[report.topoMoon.topoNakshatra].en} ({d(report.topoMoon.topoPada)})
                </div>
              </div>
            </div>
            <div className="border-t border-slate-100 pt-3 flex flex-wrap items-center justify-between gap-2 text-xs">
              <span className="font-data text-slate-700">
                Δ {d(`${report.topoMoon.diffArcmin >= 0 ? '+' : ''}${report.topoMoon.diffArcmin.toFixed(2)}′`)}
              </span>
              <span className="font-data text-slate-700">
                {or ? 'ଦଶା ଅନ୍ତର: ' : 'Dasha balance Δ: '}
                <span className="font-semibold text-slate-900">
                  {d(`${report.topoMoon.dashaBalanceShiftDays >= 0 ? '+' : ''}${report.topoMoon.dashaBalanceShiftDays.toFixed(1)} d`)}
                </span>
              </span>
            </div>
            {report.topoMoon.padaChanged && (
              <div className="p-2.5 bg-amber-50 border border-amber-200 rounded text-[11px] text-amber-900 flex items-center gap-2">
                <AlertTriangle className="w-3.5 h-3.5 shrink-0" />
                <span>
                  {report.topoMoon.nakshatraChanged
                    ? or ? 'ସ୍ଥାନ-କେନ୍ଦ୍ରିକ ଗଣନାରେ ନକ୍ଷତ୍ର ବଦଳିଯାଉଛି!' : 'Topocentric parallax shifts the Nakshatra boundary!'
                    : or ? 'ସ୍ଥାନ-କେନ୍ଦ୍ରିକ ଗଣନାରେ ପାଦ ବଦଳିଯାଉଛି।' : 'Topocentric parallax shifts the Nakshatra Pada.'}
                </span>
              </div>
            )}
          </div>
        </section>
      )}

      {/* Muhurtas */}
      {report && (
        <section className="space-y-3">
          <h2 className="text-lg font-semibold text-slate-900 font-display-odia">
            {or ? 'ଦୈନିକ ମୁହୂର୍ତ୍ତ ଓ ଅଶୁଭ କାଳ' : 'Daily Muhurtas & Inauspicious Windows'}
          </h2>
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-5 gap-3">
            {report.muhurtas.map((m) => (
              <div key={m.id} className="bg-white border border-slate-200 rounded-md p-4">
                <div className="text-xs font-medium text-slate-500">
                  {or ? m.labelOr : m.labelEn}
                </div>
                <div className="mt-1.5 font-data text-sm font-semibold text-slate-900">
                  {d(m.startTime)} – {d(m.endTime)}
                </div>
                <div className={`mt-1 text-[11px] font-medium ${m.nature === 'auspicious' ? 'text-emerald-700' : 'text-rose-700'}`}>
                  {m.nature === 'auspicious' ? (or ? 'ଶୁଭ ସମୟ' : 'Auspicious') : (or ? 'ବର୍ଜ୍ୟ ସମୟ' : 'Avoid for starts')}
                </div>
              </div>
            ))}
          </div>
        </section>
      )}

      {/* Avakahada & Traditional Odia Ghataka Chakra */}
      {report && (
        <section className="grid grid-cols-1 lg:grid-cols-2 gap-6 items-start">
          <div className="bg-white border border-slate-200 rounded-md overflow-hidden">
            <div className="px-4 py-3 border-b border-slate-200 bg-slate-50">
              <h2 className="text-sm font-semibold text-slate-900 font-display-odia">
                {or ? 'ଅବକହଡ଼ା ଚକ୍ର' : 'Avakahada Chakra'}
              </h2>
            </div>
            <div className="divide-y divide-slate-100 text-xs">
              {([
                [or ? 'ବର୍ଣ୍ଣ' : 'Varna', or ? report.avakahada.varnaOr : report.avakahada.varnaEn],
                [or ? 'ବଶ୍ୟ' : 'Vashya', or ? report.avakahada.vashyaOr : report.avakahada.vashyaEn],
                [or ? 'ଯୋନି' : 'Yoni', or ? report.avakahada.yoniOr : report.avakahada.yoniEn],
                [or ? 'ଗଣ' : 'Gana', or ? report.avakahada.ganaOr : report.avakahada.ganaEn],
                [or ? 'ନାଡ଼ୀ' : 'Nadi', or ? report.avakahada.nadiOr : report.avakahada.nadiEn],
                [or ? 'ପାଦ / ପାୟା' : 'Paya', or ? report.avakahada.payaOr : report.avakahada.payaEn],
                [or ? 'ତତ୍ତ୍ୱ' : 'Element (Tatwa)', or ? report.avakahada.tatwaOr : report.avakahada.tatwaEn],
                [or ? 'ରଜ୍ଜୁ' : 'Rajju', or ? report.avakahada.rajjuOr : report.avakahada.rajjuEn],
                [or ? 'ରାଶି ଅଧିପତି' : 'Rashi Lord', or ? BODY_LABELS[report.avakahada.rashiLord].or : BODY_LABELS[report.avakahada.rashiLord].en],
                [or ? 'ନକ୍ଷତ୍ର ଅଧିପତି' : 'Nakshatra Lord', report.avakahada.nakshatraLord],
              ] as const).map(([label, val]) => (
                <div key={label} className="px-4 py-2 flex items-center justify-between gap-4">
                  <span className="text-slate-500">{label}</span>
                  <span className="font-semibold text-slate-900 text-right">{val}</span>
                </div>
              ))}
            </div>
          </div>

          <div className="bg-white border border-slate-200 rounded-md overflow-hidden">
            <div className="px-4 py-3 border-b border-slate-200 bg-slate-50">
              <h2 className="text-sm font-semibold text-slate-900 font-display-odia">
                {or ? 'ପାରମ୍ପରିକ ଓଡ଼ିଆ ଘାତ ଚକ୍ର' : 'Traditional Odia Ghataka Chakra'}
              </h2>
            </div>
            <div className="divide-y divide-slate-100 text-xs">
              {([
                [or ? 'ଚନ୍ଦ୍ର ରାଶି' : 'Moon Rashi', or ? RASHIS[report.ghataka.moonRashiIndex].or : RASHIS[report.ghataka.moonRashiIndex].en],
                [or ? 'ଘାତ ମାସ' : 'Ghataka Masa', or ? report.ghataka.ghatakaMasaOr : report.ghataka.ghatakaMasaEn],
                [or ? 'ଘାତ ତିଥି' : 'Ghataka Tithi', d(report.ghataka.ghatakaTithi)],
                [or ? 'ଘାତ ବାର' : 'Ghataka Vara', or ? report.ghataka.ghatakaVaraOr : report.ghataka.ghatakaVaraEn],
                [or ? 'ଘାତ ନକ୍ଷତ୍ର' : 'Ghataka Nakshatra', or ? NAKSHATRAS[report.ghataka.ghatakaNakshatraIndex].or : NAKSHATRAS[report.ghataka.ghatakaNakshatraIndex].en],
                [or ? 'ଘାତ ଚନ୍ଦ୍ର ରାଶି' : 'Ghataka Rashi', or ? RASHIS[report.ghataka.ghatakaRashiIndex].or : RASHIS[report.ghataka.ghatakaRashiIndex].en],
                [or ? 'ଘାତ ଲଗ୍ନ' : 'Ghataka Lagna', or ? RASHIS[report.ghataka.ghatakaLagnaIndex].or : RASHIS[report.ghataka.ghatakaLagnaIndex].en],
                [or ? 'ଘାତ ଯୋଗ' : 'Ghataka Yoga', or ? report.ghataka.ghatakaYogaOr : report.ghataka.ghatakaYogaEn],
                [or ? 'ଘାତ କରଣ' : 'Ghataka Karana', or ? report.ghataka.ghatakaKaranaOr : report.ghataka.ghatakaKaranaEn],
              ] as const).map(([label, val]) => (
                <div key={label} className="px-4 py-2 flex items-center justify-between gap-4">
                  <span className="text-slate-500">{label}</span>
                  <span className="font-semibold text-slate-900 text-right">{val}</span>
                </div>
              ))}
            </div>
          </div>
        </section>
      )}
    </div>
  );
}
