import { useState } from 'react';
import { Loader2, CheckCircle2, AlertTriangle } from 'lucide-react';
import { localizeDigits, type ChartResponse } from '../shared/astronomy.ts';
import { computeSwissChart } from '../shared/swissEngine.ts';
import { CITY_PRESETS, NAKSHATRAS, RASHIS, type Language } from '../shared/i18n.ts';
import { computeKundaliMatch, type MatchingReport } from '../shared/matching.ts';

interface PersonInput {
  name: string;
  date: string;
  time: string;
  lat: string;
  lon: string;
  tzOffsetHours: string;
}

interface Props {
  activeChart: ChartResponse | null;
  lang: Language;
  useOdiaDigits: boolean;
}

export function KundaliMatchingView({ activeChart, lang, useOdiaDigits }: Props) {
  const [bride, setBride] = useState<PersonInput>({
    name: '',
    date: '1994-05-14',
    time: '10:15:00',
    lat: '20.2961',
    lon: '85.8245',
    tzOffsetHours: '5.5',
  });
  const [groom, setGroom] = useState<PersonInput>({
    name: '',
    date: activeChart?.input.date ?? '1990-01-01',
    time: activeChart?.input.time ?? '06:30:00',
    lat: String(activeChart?.input.lat ?? 20.2961),
    lon: String(activeChart?.input.lon ?? 85.8245),
    tzOffsetHours: String(activeChart?.input.tzOffsetHours ?? 5.5),
  });
  const [result, setResult] = useState<{
    report: MatchingReport;
    brideChart: ChartResponse;
    groomChart: ChartResponse;
  } | null>(null);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const d = (v: string | number) => localizeDigits(v, useOdiaDigits);
  const or = lang === 'or';

  const copyFromActive = (target: 'bride' | 'groom') => {
    if (!activeChart) return;
    const next: PersonInput = {
      name: '',
      date: activeChart.input.date,
      time: activeChart.input.time,
      lat: String(activeChart.input.lat),
      lon: String(activeChart.input.lon),
      tzOffsetHours: String(activeChart.input.tzOffsetHours),
    };
    if (target === 'bride') setBride(next);
    else setGroom(next);
  };

  const handleCompute = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);
    setLoading(true);
    try {
      const [bc, gc] = await Promise.all([
        computeSwissChart({
          date: bride.date,
          time: bride.time.length === 5 ? `${bride.time}:00` : bride.time,
          tzOffsetHours: Number(bride.tzOffsetHours),
          lat: Number(bride.lat),
          lon: Number(bride.lon),
          ayanamsa: 'lahiri',
          customOffsetDeg: 0,
          includeNodes: true,
          forceOffline: false,
        }),
        computeSwissChart({
          date: groom.date,
          time: groom.time.length === 5 ? `${groom.time}:00` : groom.time,
          tzOffsetHours: Number(groom.tzOffsetHours),
          lat: Number(groom.lat),
          lon: Number(groom.lon),
          ayanamsa: 'lahiri',
          customOffsetDeg: 0,
          includeNodes: true,
          forceOffline: false,
        }),
      ]);
      const report = computeKundaliMatch(bc, gc);
      setResult({ report, brideChart: bc, groomChart: gc });
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Unable to compute matching.');
    } finally {
      setLoading(false);
    }
  };

  const renderPersonForm = (
    title: string,
    person: PersonInput,
    setPerson: (p: PersonInput) => void,
    target: 'bride' | 'groom'
  ) => (
    <div className="bg-white border border-slate-200 rounded-md p-5 space-y-4">
      <div className="flex items-center justify-between gap-2 border-b border-slate-100 pb-3">
        <h2 className="text-base font-semibold text-slate-900 font-display-odia">{title}</h2>
        {activeChart && (
          <button
            type="button"
            onClick={() => copyFromActive(target)}
            className="text-xs font-medium text-[#C2410C] hover:text-[#9A3412] cursor-pointer whitespace-nowrap"
          >
            {or ? 'ବର୍ତ୍ତମାନ ଚକ୍ରରୁ ଆଣନ୍ତୁ' : 'Use active chart'}
          </button>
        )}
      </div>

      <input
        type="text"
        value={person.name}
        onChange={(e) => setPerson({ ...person, name: e.target.value })}
        placeholder={or ? 'ନାମ (ଇଚ୍ଛାଧୀନ)' : 'Name (optional)'}
        className="w-full px-3 py-2 text-sm bg-white border border-slate-300 rounded-md"
      />

      <div className="grid grid-cols-2 gap-3">
        <div>
          <label className="block text-xs text-slate-600 mb-1">{or ? 'ଜନ୍ମ ତାରିଖ' : 'Birth Date'}</label>
          <input
            type="date"
            required
            value={person.date}
            onChange={(e) => setPerson({ ...person, date: e.target.value })}
            className="w-full px-2.5 py-2 text-xs font-data bg-white border border-slate-300 rounded-md"
          />
        </div>
        <div>
          <label className="block text-xs text-slate-600 mb-1">{or ? 'ଜନ୍ମ ସମୟ' : 'Birth Time'}</label>
          <input
            type="time"
            step="1"
            required
            value={person.time}
            onChange={(e) => setPerson({ ...person, time: e.target.value })}
            className="w-full px-2.5 py-2 text-xs font-data bg-white border border-slate-300 rounded-md"
          />
        </div>
      </div>

      <div>
        <label className="block text-xs text-slate-600 mb-1">{or ? 'ସ୍ଥାନ ଚୟନ' : 'City Preset'}</label>
        <select
          onChange={(e) => {
            const c = CITY_PRESETS.find((x) => x.id === e.target.value);
            if (c) setPerson({ ...person, lat: c.lat.toFixed(4), lon: c.lon.toFixed(4), tzOffsetHours: String(c.tzOffsetHours) });
          }}
          defaultValue="bhubaneswar"
          className="w-full px-2.5 py-2 text-xs bg-white border border-slate-300 rounded-md"
        >
          {CITY_PRESETS.map((c) => (
            <option key={c.id} value={c.id}>
              {or ? c.label.or : c.label.en}
            </option>
          ))}
        </select>
      </div>

      <div className="grid grid-cols-3 gap-2">
        <div>
          <label className="block text-[11px] text-slate-500 mb-1">{or ? 'ଅକ୍ଷାଂଶ' : 'Lat'}</label>
          <input
            type="number"
            step="0.0001"
            value={person.lat}
            onChange={(e) => setPerson({ ...person, lat: e.target.value })}
            className="w-full px-2 py-1.5 text-xs font-data bg-white border border-slate-300 rounded-md"
          />
        </div>
        <div>
          <label className="block text-[11px] text-slate-500 mb-1">{or ? 'ରେଖାଂଶ' : 'Lon'}</label>
          <input
            type="number"
            step="0.0001"
            value={person.lon}
            onChange={(e) => setPerson({ ...person, lon: e.target.value })}
            className="w-full px-2 py-1.5 text-xs font-data bg-white border border-slate-300 rounded-md"
          />
        </div>
        <div>
          <label className="block text-[11px] text-slate-500 mb-1">UTC+</label>
          <input
            type="number"
            step="0.25"
            value={person.tzOffsetHours}
            onChange={(e) => setPerson({ ...person, tzOffsetHours: e.target.value })}
            className="w-full px-2 py-1.5 text-xs font-data bg-white border border-slate-300 rounded-md"
          />
        </div>
      </div>
    </div>
  );

  const bMoon = result?.brideChart.bodies.find((b) => b.id === 'moon');
  const gMoon = result?.groomChart.bodies.find((b) => b.id === 'moon');

  return (
    <div className="space-y-8">
      <section className="border-b border-slate-200 pb-5">
        <p className="text-xs font-medium text-slate-500">
          {or ? 'ଅଷ୍ଟକୂଟ (୩୬ ଗୁଣ) · ଦଶକୂଟ · ଉଭୟ ମାଙ୍ଗଳିକ ଦୋଷ ତୁଳନା' : 'Ashtakoota (36 Guna) · Dashakoota · Dual Mangalika Check'}
        </p>
        <h1 className="mt-1 text-2xl font-bold text-slate-900 font-display-odia">
          {or ? 'ବିବାହ ମେଳକ (କୁଣ୍ଡଳୀ ମିଳନ)' : 'Kundali Milan (Compatibility Matching)'}
        </h1>
      </section>

      <form onSubmit={handleCompute} className="space-y-5">
        <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
          {renderPersonForm(or ? 'କନ୍ୟା ବିବରଣୀ (Bride)' : 'Bride Details', bride, setBride, 'bride')}
          {renderPersonForm(or ? 'ବର ବିବରଣୀ (Groom)' : 'Groom Details', groom, setGroom, 'groom')}
        </div>

        {error && (
          <div className="p-3 bg-red-50 border border-red-200 text-xs text-red-800 rounded-md">{error}</div>
        )}

        <button
          type="submit"
          disabled={loading}
          className="px-6 py-2.5 text-sm font-semibold text-white bg-[#C2410C] hover:bg-[#9A3412] disabled:opacity-60 rounded-md cursor-pointer inline-flex items-center gap-2"
        >
          {loading && <Loader2 className="w-4 h-4 animate-spin" />}
          <span>{or ? 'ମେଳକ ଗଣନା କରନ୍ତୁ' : 'Compute Match'}</span>
        </button>
      </form>

      {result && bMoon && gMoon && (
        <div className="space-y-6">
          {/* Score Summary */}
          <section className="bg-white border border-slate-200 rounded-md p-6 flex flex-wrap items-center justify-between gap-6">
            <div>
              <div className="text-xs text-slate-500">{or ? 'ମୋଟ ଅଷ୍ଟକୂଟ ଗୁଣ' : 'Total Ashtakoota Score'}</div>
              <div className="mt-1 flex items-baseline gap-2">
                <span className="text-4xl font-bold font-data text-[#C2410C]">
                  {d(result.report.totalScore)}
                </span>
                <span className="text-lg font-data text-slate-400">/ {d(36)}</span>
              </div>
              <div className="mt-1 text-xs font-semibold text-slate-700">
                {result.report.verdict === 'excellent'
                  ? or ? 'ଅତ୍ୟନ୍ତ ଉତ୍ତମ ମିଳନ' : 'Excellent Match'
                  : result.report.verdict === 'good'
                    ? or ? 'ଉତ୍ତମ ମିଳନ' : 'Good Match'
                    : result.report.verdict === 'average'
                      ? or ? 'ମଧ୍ୟମ ମିଳନ (ଦୋଷ ବିଚାର କରନ୍ତୁ)' : 'Moderate Match (Review Doshas)'
                      : or ? 'ସତର୍କତା ଆବଶ୍ୟକ' : 'Caution Advised'}
              </div>
            </div>

            <div className="text-xs space-y-1 text-slate-700">
              <div>
                <span className="text-slate-500">{or ? 'କନ୍ୟା:' : 'Bride:'}</span>{' '}
                <span className="font-semibold">
                  {or ? RASHIS[bMoon.rashiIndex].or : RASHIS[bMoon.rashiIndex].en} ·{' '}
                  {or ? NAKSHATRAS[bMoon.nakshatraIndex].or : NAKSHATRAS[bMoon.nakshatraIndex].en} ({d(bMoon.pada)})
                </span>
              </div>
              <div>
                <span className="text-slate-500">{or ? 'ବର:' : 'Groom:'}</span>{' '}
                <span className="font-semibold">
                  {or ? RASHIS[gMoon.rashiIndex].or : RASHIS[gMoon.rashiIndex].en} ·{' '}
                  {or ? NAKSHATRAS[gMoon.nakshatraIndex].or : NAKSHATRAS[gMoon.nakshatraIndex].en} ({d(gMoon.pada)})
                </span>
              </div>
            </div>
          </section>

          {/* Dual Mangalika Comparison */}
          <section className={`p-4 rounded-md border flex items-start gap-3 text-xs ${result.report.mangalikaCompatible ? 'bg-emerald-50 border-emerald-200 text-emerald-900' : 'bg-amber-50 border-amber-200 text-amber-900'}`}>
            {result.report.mangalikaCompatible ? (
              <CheckCircle2 className="w-4 h-4 shrink-0 mt-0.5 text-emerald-700" />
            ) : (
              <AlertTriangle className="w-4 h-4 shrink-0 mt-0.5 text-amber-700" />
            )}
            <div className="space-y-1">
              <div className="font-semibold">{or ? result.report.mangalikaNoteOr : result.report.mangalikaNoteEn}</div>
              <div>
                {or ? 'କନ୍ୟା ମାଙ୍ଗଳିକ:' : 'Bride:'} <strong className="uppercase">{result.report.brideMangalika.netStatus}</strong>
                {' · '}
                {or ? 'ବର ମାଙ୍ଗଳିକ:' : 'Groom:'} <strong className="uppercase">{result.report.groomMangalika.netStatus}</strong>
              </div>
            </div>
          </section>

          {/* Ashtakoota Table */}
          <section className="overflow-x-auto bg-white border border-slate-200 rounded-md">
            <table className="w-full text-xs text-left border-collapse min-w-[640px]">
              <thead className="bg-slate-50 text-slate-600 border-b border-slate-200">
                <tr>
                  <th className="py-2.5 px-3 font-semibold">{or ? 'କୂଟ' : 'Koota'}</th>
                  <th className="py-2.5 px-3 font-semibold">{or ? 'କନ୍ୟା' : 'Bride'}</th>
                  <th className="py-2.5 px-3 font-semibold">{or ? 'ବର' : 'Groom'}</th>
                  <th className="py-2.5 px-3 font-semibold text-right">{or ? 'ପ୍ରାପ୍ତ / ମୋଟ' : 'Score'}</th>
                  <th className="py-2.5 px-3 font-semibold">{or ? 'ଟିପ୍ପଣୀ / ପରିହାର' : 'Note / Cancellation'}</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {result.report.kootas.map((k) => (
                  <tr key={k.id}>
                    <td className="py-2 px-3 font-semibold text-slate-900">{or ? k.nameOr : k.nameEn}</td>
                    <td className="py-2 px-3 text-slate-700">{k.brideVal}</td>
                    <td className="py-2 px-3 text-slate-700">{k.groomVal}</td>
                    <td className="py-2 px-3 text-right font-data font-semibold text-slate-900">
                      {d(k.score)} / {d(k.maxScore)}
                    </td>
                    <td className={`py-2 px-3 ${k.dosha && !k.cancelled ? 'text-rose-700 font-medium' : k.cancelled ? 'text-amber-700 font-medium' : 'text-slate-600'}`}>
                      {or ? k.noteOr : k.noteEn}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </section>

          {/* Extra Dashakoota Checks */}
          <section className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3">
            {result.report.extras.map((ex) => (
              <div key={ex.id} className="bg-white border border-slate-200 rounded-md p-4">
                <div className="text-xs font-semibold text-slate-900">{or ? ex.nameOr : ex.nameEn}</div>
                <div className={`mt-1 text-xs font-medium ${ex.favorable ? 'text-emerald-700' : 'text-amber-700'}`}>
                  {or ? ex.detailOr : ex.detailEn}
                </div>
              </div>
            ))}
          </section>
        </div>
      )}
    </div>
  );
}
