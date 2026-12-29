import { Fragment, useEffect, useMemo, useState } from 'react';
import { ChevronDown, ChevronRight, Loader2 } from 'lucide-react';
import { localizeDigits, type ChartResponse } from '../shared/astronomy.ts';
import { BODY_LABELS, RASHIS, type Language } from '../shared/i18n.ts';
import {
  computeAshtottariDasha,
  computeCharaDasha,
  computeGocharaReport,
  computeYoginiDasha,
  type GenericDashaPeriod,
  type GocharaReport,
} from '../shared/transitsAndDashas.ts';

interface Props {
  chart: ChartResponse | null;
  lang: Language;
  useOdiaDigits: boolean;
}

function getNowIst() {
  const ist = new Date(Date.now() + 5.5 * 3600000);
  return { date: ist.toISOString().slice(0, 10), time: ist.toISOString().slice(11, 19) };
}

export function TransitsAndDashasView({ chart, lang, useOdiaDigits }: Props) {
  const initialNow = useMemo(() => getNowIst(), []);
  const [transitDate, setTransitDate] = useState(initialNow.date);
  const [transitTime, setTransitTime] = useState(initialNow.time);
  const [gochara, setGochara] = useState<GocharaReport | null>(null);
  const [loading, setLoading] = useState(false);
  const [dashaTab, setDashaTab] = useState<'yogini' | 'ashtottari' | 'chara'>('yogini');
  const [expandedId, setExpandedId] = useState<string | null>(null);

  const d = (v: string | number) => localizeDigits(v, useOdiaDigits);
  const or = lang === 'or';

  useEffect(() => {
    if (!chart) return;
    let alive = true;
    setLoading(true);
    computeGocharaReport(chart, transitDate, transitTime)
      .then((r) => {
        if (alive) setGochara(r);
      })
      .finally(() => {
        if (alive) setLoading(false);
      });
    return () => {
      alive = false;
    };
  }, [chart, transitDate, transitTime]);

  const yogini = useMemo(() => (chart ? computeYoginiDasha(chart) : null), [chart]);
  const ashtottari = useMemo(() => (chart ? computeAshtottariDasha(chart) : null), [chart]);
  const chara = useMemo(() => (chart ? computeCharaDasha(chart) : null), [chart]);

  if (!chart) {
    return (
      <div className="bg-white border border-slate-200 rounded-md p-8 text-center text-sm text-slate-500">
        {or ? 'ପ୍ରଥମେ ଲଗ୍ନ ଚକ୍ର ଗଣନା କରନ୍ତୁ।' : 'Generate a chart first to compute Transits & Additional Dashas.'}
      </div>
    );
  }

  const activePeriods: GenericDashaPeriod[] =
    dashaTab === 'yogini'
      ? yogini?.periods ?? []
      : dashaTab === 'ashtottari'
        ? ashtottari?.periods ?? []
        : chara?.periods ?? [];

  return (
    <div className="space-y-8">
      {/* Header & Transit Date Controls */}
      <section className="border-b border-slate-200 pb-5 flex flex-wrap items-end justify-between gap-4">
        <div>
          <p className="text-xs font-medium text-slate-500">
            {or ? 'ଗୋଚର · ବେଧ · କକ୍ଷ୍ୟା · ସାଢ଼େସାତୀ · ଯୋଗିନୀ · ଅଷ୍ଟୋତ୍ତରୀ · ଚର ଦଶା' : 'Gochara · Vedha · Kaksha · Sade Sati · Yogini · Ashtottari · Chara'}
          </p>
          <h1 className="mt-1 text-2xl font-bold text-slate-900 font-display-odia">
            {or ? 'ଗୋଚର (Transit), ସାଢ଼େସାତୀ ଓ ଅନ୍ୟାନ୍ୟ ଦଶା' : 'Live Transits, Sade Sati & Extra Dashas'}
          </h1>
        </div>
        <div className="flex flex-wrap items-center gap-2">
          <input
            type="date"
            value={transitDate}
            onChange={(e) => setTransitDate(e.target.value)}
            aria-label="Transit date"
            className="px-2.5 py-1.5 text-xs font-data bg-white border border-slate-300 rounded-md"
          />
          <input
            type="time"
            step="1"
            value={transitTime}
            onChange={(e) => setTransitTime(e.target.value)}
            aria-label="Transit time"
            className="px-2.5 py-1.5 text-xs font-data bg-white border border-slate-300 rounded-md"
          />
          <button
            type="button"
            onClick={() => {
              const now = getNowIst();
              setTransitDate(now.date);
              setTransitTime(now.time);
            }}
            className="px-3 py-1.5 text-xs font-semibold text-[#C2410C] bg-white border border-slate-300 hover:border-[#C2410C] rounded-md cursor-pointer"
          >
            {or ? 'ବର୍ତ୍ତମାନ' : 'Now'}
          </button>
          {loading && <Loader2 className="w-4 h-4 animate-spin text-[#C2410C]" />}
        </div>
      </section>

      {/* Live Gochara Table */}
      {gochara && (
        <section className="space-y-3">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <h2 className="text-lg font-semibold text-slate-900 font-display-odia">
              {or ? 'ଗୋଚର ଫଳ, ବେଧ ଓ ଅଷ୍ଟକବର୍ଗ ବିନ୍ଦୁ' : 'Gochara Positions, Vedha & SAV/Kaksha'}
            </h2>
            <span className="text-xs text-slate-600">
              {or ? 'ଶନି ସ୍ଥିତି: ' : 'Saturn Phase: '}
              <span className={`font-semibold ${gochara.saturnPhaseNow === 'none' ? 'text-emerald-700' : 'text-[#C2410C]'}`}>
                {gochara.saturnPhaseNow === 'none'
                  ? or ? 'ସାଢ଼େସାତୀ / ଢୈୟା ନାହିଁ' : 'No Sade Sati / Dhaiya'
                  : gochara.saturnPhaseNow === 'rising'
                    ? or ? 'ସାଢ଼େସାତୀ — ଆରୋହ' : 'Sade Sati — Rising (12th)'
                    : gochara.saturnPhaseNow === 'peak'
                      ? or ? 'ସାଢ଼େସାତୀ — ଶିଖର' : 'Sade Sati — Peak (1st)'
                      : gochara.saturnPhaseNow === 'setting'
                        ? or ? 'ସାଢ଼େସାତୀ — ଅବରୋହ' : 'Sade Sati — Setting (2nd)'
                        : gochara.saturnPhaseNow === 'kantaka4'
                          ? or ? 'ଢୈୟା / କଣ୍ଟକ ଶନି' : 'Kantaka Shani (4th)'
                          : or ? 'ଅଷ୍ଟମ ଶନି' : 'Ashtama Shani (8th)'}
              </span>
            </span>
          </div>

          <div className="overflow-x-auto bg-white border border-slate-200 rounded-md">
            <table className="w-full text-xs text-left border-collapse min-w-[740px]">
              <thead className="bg-slate-50 text-slate-600 border-b border-slate-200">
                <tr>
                  <th className="py-2.5 px-3 font-semibold">{or ? 'ଗ୍ରହ' : 'Planet'}</th>
                  <th className="py-2.5 px-3 font-semibold">{or ? 'ଗୋଚର ରାଶି' : 'Transit Sign'}</th>
                  <th className="py-2.5 px-3 font-semibold text-right">{or ? 'ଚନ୍ଦ୍ରରୁ' : 'From Moon'}</th>
                  <th className="py-2.5 px-3 font-semibold text-right">{or ? 'ଲଗ୍ନରୁ' : 'From Lagna'}</th>
                  <th className="py-2.5 px-3 font-semibold">{or ? 'ବେଧ ସ୍ଥିତି' : 'Vedha'}</th>
                  <th className="py-2.5 px-3 font-semibold text-right">BAV / SAV</th>
                  <th className="py-2.5 px-3 font-semibold">{or ? 'କକ୍ଷ୍ୟା' : 'Kaksha'}</th>
                  <th className="py-2.5 px-3 font-semibold">{or ? 'ପରିଣାମ' : 'Result'}</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {gochara.entries.map((e) => (
                  <tr key={e.id} className="hover:bg-slate-50/70">
                    <td className="py-2 px-3 font-medium text-slate-900 whitespace-nowrap">
                      {or ? BODY_LABELS[e.id].or : BODY_LABELS[e.id].en}
                      {e.retrograde ? <span className="ml-1 text-[#C2410C] font-semibold">({or ? 'ବ' : 'R'})</span> : null}
                    </td>
                    <td className="py-2 px-3 font-data text-slate-700 whitespace-nowrap">
                      {or ? RASHIS[e.transitSign].or : RASHIS[e.transitSign].shortEn} {d(e.degInSign.toFixed(2))}°
                    </td>
                    <td className="py-2 px-3 text-right font-data text-slate-900 font-semibold">{d(e.houseFromMoon)}</td>
                    <td className="py-2 px-3 text-right font-data text-slate-600">{d(e.houseFromLagna)}</td>
                    <td className="py-2 px-3 whitespace-nowrap">
                      {e.vedhaBlockedBy ? (
                        <span className="text-amber-700 font-medium">
                          {or ? 'ଅବରୋଧ: ' : 'Blocked by '}
                          {or ? BODY_LABELS[e.vedhaBlockedBy].or : BODY_LABELS[e.vedhaBlockedBy].abbrEn}
                        </span>
                      ) : e.vedhaExempt ? (
                        <span className="text-emerald-700">{or ? 'ବେଧ ମୁକ୍ତ' : 'Exempt'}</span>
                      ) : (
                        <span className="text-slate-400">—</span>
                      )}
                    </td>
                    <td className="py-2 px-3 text-right font-data text-slate-700">
                      <span className="font-semibold text-slate-900">{d(e.bavBindu)}</span> / {d(e.savBindu)}
                    </td>
                    <td className="py-2 px-3 whitespace-nowrap">
                      <span className={e.kakshaGivesBindu ? 'text-emerald-700 font-medium' : 'text-slate-500'}>
                        {e.kakshaLord === 'lagna'
                          ? (or ? 'ଲଗ୍ନ' : 'Asc')
                          : or ? BODY_LABELS[e.kakshaLord].abbrOr : BODY_LABELS[e.kakshaLord].abbrEn}
                        {' '}
                        {e.kakshaGivesBindu ? '✓ (+1)' : '(0)'}
                      </span>
                    </td>
                    <td className="py-2 px-3 whitespace-nowrap font-semibold">
                      {e.netStatus === 'benefic' ? (
                        <span className="text-emerald-700">{or ? 'ଶୁଭ' : 'Favorable'}</span>
                      ) : e.netStatus === 'obstructed' ? (
                        <span className="text-amber-700">{or ? 'ବେଧଗ୍ରସ୍ତ' : 'Obstructed'}</span>
                      ) : e.netStatus === 'neutral' ? (
                        <span className="text-slate-600">{or ? 'ମଧ୍ୟମ' : 'Supportive BAV'}</span>
                      ) : (
                        <span className="text-rose-700">{or ? 'ପ୍ରତିକୂଳ' : 'Challenging'}</span>
                      )}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </section>
      )}

      {/* Sade Sati / Dhaiya / Ashtama Shani Timeline */}
      {gochara && (
        <section className="space-y-3">
          <h2 className="text-lg font-semibold text-slate-900 font-display-odia">
            {or ? 'ସାଢ଼େସାତୀ, ଢୈୟା ଓ ଅଷ୍ଟମ ଶନି ସମୟସୀମା (±୧୫ ବର୍ଷ)' : 'Sade Sati, Dhaiya & Ashtama Shani Timeline (±15 Years)'}
          </h2>
          <div className="overflow-x-auto bg-white border border-slate-200 rounded-md">
            <table className="w-full text-xs text-left border-collapse min-w-[540px]">
              <thead className="bg-slate-50 text-slate-600 border-b border-slate-200">
                <tr>
                  <th className="py-2 px-3 font-semibold">{or ? 'ପର୍ଯ୍ୟାୟ' : 'Phase'}</th>
                  <th className="py-2 px-3 font-semibold">{or ? 'ଶନି ରାଶି' : 'Saturn Sign'}</th>
                  <th className="py-2 px-3 font-semibold">{or ? 'ଆରମ୍ଭ' : 'Start'}</th>
                  <th className="py-2 px-3 font-semibold">{or ? 'ଶେଷ' : 'End'}</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {gochara.saturnTimeline.map((sp, i) => (
                  <tr key={`${sp.phase}-${i}`} className={sp.isCurrent ? 'bg-orange-50/70' : ''}>
                    <td className="py-2 px-3 font-medium text-slate-900">
                      {or ? sp.labelOr : sp.labelEn}
                      {sp.isCurrent && (
                        <span className="ml-2 text-[#C2410C] font-semibold">
                          · {or ? 'ବର୍ତ୍ତମାନ' : 'Current'}
                        </span>
                      )}
                    </td>
                    <td className="py-2 px-3 text-slate-700">
                      {or ? RASHIS[sp.saturnSign].or : RASHIS[sp.saturnSign].en}
                    </td>
                    <td className="py-2 px-3 font-data text-slate-700">{d(sp.startDate)}</td>
                    <td className="py-2 px-3 font-data text-slate-700">{d(sp.endDate)}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </section>
      )}

      {/* Additional Classical Dasha Systems */}
      <section className="space-y-4">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <h2 className="text-lg font-semibold text-slate-900 font-display-odia">
            {or ? 'ଅନ୍ୟାନ୍ୟ ଶାସ୍ତ୍ରୀୟ ଦଶା ପ୍ରଣାଳୀ' : 'Additional Classical Dasha Systems'}
          </h2>
          <div className="inline-flex p-0.5 bg-slate-200/80 rounded-md" role="tablist">
            {([
              { id: 'yogini', label: or ? 'ଯୋଗିନୀ (୩୬ ବର୍ଷ)' : 'Yogini (36y)' },
              { id: 'ashtottari', label: or ? 'ଅଷ୍ଟୋତ୍ତରୀ (୧୦୮ ବର୍ଷ)' : 'Ashtottari (108y)' },
              { id: 'chara', label: or ? 'ଜୈମିନୀ ଚର ଦଶା' : 'Jaimini Chara' },
            ] as const).map((t) => (
              <button
                key={t.id}
                type="button"
                role="tab"
                aria-selected={dashaTab === t.id}
                onClick={() => {
                  setDashaTab(t.id);
                  setExpandedId(null);
                }}
                className={`px-3 py-1.5 text-xs font-semibold rounded transition-colors cursor-pointer whitespace-nowrap ${
                  dashaTab === t.id ? 'bg-white text-[#C2410C] shadow-xs' : 'text-slate-600 hover:text-slate-900'
                }`}
              >
                {t.label}
              </button>
            ))}
          </div>
        </div>

        {dashaTab === 'ashtottari' && ashtottari && (
          <p className={`text-xs px-3 py-2 rounded-md border ${ashtottari.applicable ? 'bg-emerald-50 border-emerald-200 text-emerald-900' : 'bg-amber-50 border-amber-200 text-amber-900'}`}>
            {or ? ashtottari.reasonOr : ashtottari.reasonEn}
          </p>
        )}

        <div className="overflow-x-auto bg-white border border-slate-200 rounded-md">
          <table className="w-full text-xs text-left border-collapse min-w-[520px]">
            <thead className="bg-slate-50 text-slate-600 border-b border-slate-200">
              <tr>
                <th className="py-2 px-3 font-semibold">{or ? 'ଦଶା' : 'Mahadasha'}</th>
                <th className="py-2 px-3 font-semibold text-right">{or ? 'ବର୍ଷ' : 'Years'}</th>
                <th className="py-2 px-3 font-semibold">{or ? 'ଆରମ୍ଭ' : 'Start'}</th>
                <th className="py-2 px-3 font-semibold">{or ? 'ଶେଷ' : 'End'}</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {activePeriods.map((p) => {
                const open = expandedId === p.id;
                return (
                  <Fragment key={p.id}>
                    <tr
                      onClick={() => setExpandedId(open ? null : p.id)}
                      className={`cursor-pointer hover:bg-slate-50/80 ${p.isCurrent ? 'bg-orange-50/60' : ''}`}
                    >
                      <td className="py-2 px-3 font-medium text-slate-900 flex items-center gap-1.5">
                        {open ? <ChevronDown className="w-3.5 h-3.5 text-slate-400" /> : <ChevronRight className="w-3.5 h-3.5 text-slate-400" />}
                        <span>{or ? p.labelOr : p.labelEn}</span>
                        {p.isCurrent && <span className="text-[#C2410C] font-semibold">· {or ? 'ଚାଲୁଛି' : 'Current'}</span>}
                      </td>
                      <td className="py-2 px-3 text-right font-data text-slate-600">{d(p.years)}</td>
                      <td className="py-2 px-3 font-data text-slate-700">{d(p.startDate)}</td>
                      <td className="py-2 px-3 font-data text-slate-700">{d(p.endDate)}</td>
                    </tr>
                    {open &&
                      p.subPeriods.map((sp) => (
                        <tr key={sp.id} className={`text-[11px] bg-slate-50/70 ${sp.isCurrent ? 'font-semibold text-[#C2410C]' : 'text-slate-600'}`}>
                          <td className="py-1.5 pl-9 pr-3">
                            {or ? sp.labelOr : sp.labelEn}
                            {sp.isCurrent ? ` · ${or ? 'ବର୍ତ୍ତମାନ' : 'Now'}` : ''}
                          </td>
                          <td className="py-1.5 px-3 text-right font-data">{d(sp.years.toFixed(2))}</td>
                          <td className="py-1.5 px-3 font-data">{d(sp.startDate)}</td>
                          <td className="py-1.5 px-3 font-data">{d(sp.endDate)}</td>
                        </tr>
                      ))}
                  </Fragment>
                );
              })}
            </tbody>
          </table>
        </div>
      </section>
    </div>
  );
}
