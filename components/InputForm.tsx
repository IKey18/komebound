'use client';

import { useState, useEffect, useRef, FormEvent } from 'react';
import Link from 'next/link';
import { useRouter, useSearchParams } from 'next/navigation';
import { BriefingInput, isSport, Sport, SPORT_LABELS } from '@/lib/types';
import { ACTIVE_RACES, Race } from '@/lib/races';
import { matchesText } from '@/lib/race-filter';
import { placeLabel } from '@/lib/race-places';
import Flag from '@/components/Flag';
import LoadingScreen from '@/components/LoadingScreen';
import Icon, { SPORT_ICONS } from '@/components/ui/Icon';
import { button, field, label as labelClass, link } from '@/components/ui/styles';
import { requestBriefing } from '@/lib/generate-client';
import { MOFA_URL } from '@/lib/countries';
import { namedDanger } from '@/lib/danger-name';
import DangerNotice from '@/components/DangerNotice';
import { findRaceByName } from '@/lib/travel';
import { applyProgress, EMPTY_PROGRESS, LiveProgress } from '@/lib/generate-events';

const PASSPORT_COUNTRIES = [
  '日本', 'アメリカ', 'イギリス', 'ドイツ', 'フランス',
  'オーストラリア', 'カナダ', '韓国', '中国', 'シンガポール', 'その他',
];

const DEPARTURE_COUNTRIES = [
  '日本', 'アメリカ', 'イギリス', 'ドイツ', 'フランス',
  'オーストラリア', 'カナダ', '韓国', 'シンガポール',
];

const SPORT_OPTIONS: { value: Sport; label: string }[] = [
  { value: 'triathlon', label: 'トライアスロン' },
  { value: 'marathon', label: 'マラソン' },
  { value: 'hyrox', label: 'HYROX' },
  { value: 'ultramarathon', label: 'ウルトラ' },
  { value: 'other', label: 'その他' },
];

export default function InputForm() {
  const router = useRouter();
  const searchParams = useSearchParams();
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [progress, setProgress] = useState<LiveProgress>(EMPTY_PROGRESS);
  const [showSuggest, setShowSuggest] = useState(false);
  const [activeIdx, setActiveIdx] = useState(-1);
  const [prefilled, setPrefilled] = useState(false);
  const raceWrapRef = useRef<HTMLDivElement>(null);
  const errorRef = useRef<HTMLDivElement>(null);

  const [form, setForm] = useState<BriefingInput>({
    raceName: '',
    departureCountry: '日本',
    departureCity: '',
    sport: 'triathlon',
    passportCountry: '日本',
    travelDate: '',
  });

  useEffect(() => {
    const onClick = (e: MouseEvent) => {
      if (raceWrapRef.current && !raceWrapRef.current.contains(e.target as Node)) {
        setShowSuggest(false);
      }
    };
    document.addEventListener('mousedown', onClick);
    return () => document.removeEventListener('mousedown', onClick);
  }, []);

  const suggestions = (() => {
    if (!form.raceName.trim()) return [];
    return ACTIVE_RACES.filter((r) => matchesText(r, form.raceName)).slice(0, 6);
  })();
  const suggesting = showSuggest && suggestions.length > 0;
  const matched = findRaceByName(form.raceName);
  const endedRace = matched?.ended ? matched : undefined;
  const danger = namedDanger(form.raceName);
  // Not while suggestions are open: half a name matches nothing yet.
  const unlisted = !matched && !danger && !suggesting && form.raceName.trim().length >= 4;
  // The reader's own calendar day. Set after mount: the page is prerendered, on an earlier day.
  const [today, setToday] = useState<string>();
  useEffect(() => setToday(new Intl.DateTimeFormat('sv-SE').format(new Date())), []);

  useEffect(() => {
    const race = searchParams.get('race');
    const sport = searchParams.get('sport');
    if (race || sport) {
      setForm((f) => ({
        ...f,
        raceName: race ? race : f.raceName,
        sport: isSport(sport) ? sport : f.sport,
      }));
      setPrefilled(true);
    }
  }, [searchParams]);

  const EXAMPLES: { label: string; race: string; sport: Sport }[] = [
    { label: 'IRONMAN Texas', race: 'IRONMAN Texas', sport: 'triathlon' },
    { label: 'Berlin Marathon', race: 'Berlin Marathon', sport: 'marathon' },
    { label: 'HYROX Singapore', race: 'HYROX Singapore', sport: 'hyrox' },
  ];

  const fillExample = (race: string, sport: Sport) => {
    setForm((f) => ({ ...f, raceName: race, sport }));
    setPrefilled(false);
    setShowSuggest(false);
  };

  // The form comes back scrolled to wherever it was, which on phones hides the message.
  useEffect(() => {
    if (error) errorRef.current?.focus();
  }, [error]);

  const pick = (race: Race) => {
    setForm((f) => ({ ...f, raceName: race.name, sport: race.sport }));
    setShowSuggest(false);
    setActiveIdx(-1);
  };

  const handleSubmit = async (e: FormEvent) => {
    e.preventDefault();
    setError(null);
    setProgress(EMPTY_PROGRESS);
    setLoading(true);

    try {
      const { id, briefing } = await requestBriefing(form, (event) =>
        setProgress((p) => applyProgress(p, event)),
      );
      try {
        sessionStorage.setItem(`briefing_${id}`, JSON.stringify(briefing));
      } catch {
        // Storage blocked or full: the result page loads the saved plan from the server.
      }
      router.push(`/briefing/${id}`);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'エラーが発生しました');
      setLoading(false);
    }
  };


  if (loading) {
    return (
      <div className="fixed inset-0 z-50">
        <LoadingScreen raceName={form.raceName} progress={progress} />
      </div>
    );
  }

  return (
    <form onSubmit={handleSubmit} className="space-y-5">
      <div className="grid gap-5 lg:grid-cols-2 lg:gap-6">
      <div
        ref={raceWrapRef}
        onBlur={(e) => {
          if (!e.currentTarget.contains(e.relatedTarget)) setShowSuggest(false);
        }}
      >
        {prefilled && (
          <p className="mb-3 flex items-center gap-2 text-sm font-bold text-moss">
            <Icon name="check" size={16} />
            大会名を自動で入力しました
          </p>
        )}
        <div className="mb-1.5 flex items-center justify-between">
          <label htmlFor="raceName" className={`${labelClass} !mb-0`}>
            レース名 <span className="ml-1 text-xs font-normal text-muted">必須</span>
          </label>
          <Link
            href="/races"
            className={`${link} -my-3 inline-flex min-h-[44px] items-center text-sm`}
          >
            一覧から探す
          </Link>
        </div>
        <div className="relative">
          <input
            id="raceName"
            type="text"
            required
            autoComplete="off"
            role="combobox"
            aria-autocomplete="list"
            aria-expanded={suggesting}
            aria-controls="race-suggestions"
            aria-activedescendant={suggesting && activeIdx >= 0 ? `race-option-${activeIdx}` : undefined}
            placeholder="大会名・開催地"
            className={field}
            value={form.raceName}
            onChange={(e) => {
              setForm({ ...form, raceName: e.target.value });
              setShowSuggest(true);
              setActiveIdx(-1);
            }}
            onFocus={() => setShowSuggest(true)}
            onKeyDown={(e) => {
              if (!suggesting) return;
              if (e.key === 'ArrowDown') {
                e.preventDefault();
                setActiveIdx((i) => Math.min(i + 1, suggestions.length - 1));
              } else if (e.key === 'ArrowUp') {
                e.preventDefault();
                setActiveIdx((i) => Math.max(i - 1, -1));
              } else if (e.key === 'Enter' && activeIdx >= 0) {
                e.preventDefault();
                pick(suggestions[activeIdx]);
              } else if (e.key === 'Escape') {
                setShowSuggest(false);
              }
            }}
          />

          {suggesting && (
            <div className="absolute z-30 left-0 right-0 mt-1 max-h-72 overflow-auto rounded-lg border border-control bg-surface shadow-overlay">
              <ul id="race-suggestions" role="listbox" aria-label="大会の候補">
              {suggestions.map((r, i) => (
                  <li
                    key={r.slug}
                    id={`race-option-${i}`}
                    role="option"
                    aria-selected={activeIdx === i}
                    onMouseEnter={() => setActiveIdx(i)}
                    onMouseDown={(e) => e.preventDefault() /* keep focus in the field */}
                    onClick={() => pick(r)}
                    className={
                      'flex cursor-pointer items-center gap-3 px-3 py-2.5 text-left ' +
                      (activeIdx === i ? 'bg-sunken' : 'hover:bg-sunken')
                    }
                  >
                    <Flag country={r.country} size={14} />
                    <span className="flex-1 min-w-0">
                      <span className="block text-sm font-bold text-ink truncate">
                        {r.name}
                      </span>
                      <span className="block text-xs text-muted">
                        {placeLabel(r)} / {r.month}月
                      </span>
                    </span>
                    <Icon name={SPORT_ICONS[r.sport]} />
                  </li>
              ))}
              </ul>
                <Link
                  href="/races"
                  className="flex border-t border-line min-h-[44px] items-center justify-between px-3 text-sm font-bold text-ink hover:bg-sunken"
                >
                  大会一覧をすべて見る
                  <Icon name="arrowRight" />
                </Link>
            </div>
          )}
        </div>
        <p className="mt-1.5 text-sm text-muted">
          一覧にない大会も、自由に入力できます。
        </p>
        {endedRace && (
          <p role="status" className="mt-3 flex items-start gap-2 text-sm font-bold text-caution">
            <Icon name="alert" className="mt-0.5" />
            <span>
              {endedRace.name}は開催を終了しています。
              <Link href={`/races/${endedRace.slug}`} className="underline underline-offset-4 hover:text-ink">
                詳しく見る
              </Link>
            </span>
          </p>
        )}

        {danger && (
          <div role="status">
            <DangerNotice danger={danger} className="mt-3" />
          </div>
        )}

        {unlisted && (
          <p role="status" className="mt-3 text-sm leading-relaxed text-muted">
            大会一覧に無い大会です。開催地の危険情報は確かめていないので、作成の前に
            <a href={MOFA_URL} target="_blank" rel="noopener noreferrer" className={link}>
              外務省のページ
            </a>
            で確認してください。
          </p>
        )}

        {!form.raceName && (
          <div className="mt-3 flex flex-wrap gap-1.5">
            <span className="text-xs text-muted self-center mr-1">
              例
            </span>
            {EXAMPLES.map((ex) => (
              <button
                key={ex.race}
                type="button"
                onClick={() => fillExample(ex.race, ex.sport)}
                className="inline-flex min-h-[40px] items-center rounded border border-line sm:min-h-[32px] bg-surface px-2.5 text-sm text-ink hover:border-ink"
              >
                {ex.label}
              </button>
            ))}
          </div>
        )}
      </div>

      <div>
        <p id="sport-label" className={labelClass}>
          種目 <span className="ml-1 text-xs font-normal text-muted">必須</span>
        </p>
        <div role="group" aria-labelledby="sport-label" className="grid grid-cols-2 gap-2 sm:grid-cols-[1.4fr_1fr_1fr_1fr_1fr]">
          {SPORT_OPTIONS.map((opt) => {
            const active = form.sport === opt.value;
            return (
              <button
                key={opt.value}
                type="button"
                onClick={() => setForm({ ...form, sport: opt.value })}
                className={
                  'flex min-h-[48px] items-center gap-2 whitespace-nowrap rounded-md border px-3 py-2 text-xs font-bold transition-colors min-[400px]:text-sm ' +
                  'sm:flex-col sm:justify-center sm:gap-1 sm:px-1 sm:!text-xs ' +
                  (active ? 'border-ink bg-lime text-ink' : 'border-control bg-surface text-ink hover:border-ink')
                }
                aria-pressed={active}
              >
                <Icon name={SPORT_ICONS[opt.value]} size={22} />
                {opt.label}
              </button>
            );
          })}
        </div>
        <input type="hidden" name="sport" value={form.sport} />
        <span className="sr-only" aria-live="polite">
          選択中: {SPORT_LABELS[form.sport]}
        </span>
      </div>
      </div>

      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-[1fr_1.2fr_1fr_1.1fr_1.5fr] lg:items-end">
        <div>
          <label htmlFor="departureCountry" className={labelClass}>
            出発国 <span className="ml-1 text-xs font-normal text-muted">必須</span>
          </label>
          <select
            id="departureCountry"
            required
            className={field}
            value={form.departureCountry}
            onChange={(e) => setForm({ ...form, departureCountry: e.target.value })}
          >
            {DEPARTURE_COUNTRIES.map((c) => (
              <option key={c} value={c}>{c}</option>
            ))}
          </select>
        </div>
        <div>
          <label htmlFor="departureCity" className={labelClass}>
            出発都市 <span className="ml-1 text-xs font-normal text-muted">必須</span>
          </label>
          <input
            id="departureCity"
            type="text"
            required
            placeholder="例: 東京, 大阪"
            className={field}
            value={form.departureCity}
            onChange={(e) => setForm({ ...form, departureCity: e.target.value })}
          />
        </div>
        <div>
          <label htmlFor="passportCountry" className={labelClass}>
            パスポート <span className="ml-1 text-xs font-normal text-muted">必須</span>
          </label>
          <select
            id="passportCountry"
            required
            className={field}
            value={form.passportCountry}
            onChange={(e) => setForm({ ...form, passportCountry: e.target.value })}
          >
            {PASSPORT_COUNTRIES.map((c) => (
              <option key={c} value={c}>{c}</option>
            ))}
          </select>
        </div>
        <div>
          <label htmlFor="travelDate" className={labelClass}>
            出発予定日（任意）
          </label>
          <input
            id="travelDate"
            type="date"
            min={today}
            className={field}
            value={form.travelDate}
            onChange={(e) => setForm({ ...form, travelDate: e.target.value })}
          />
        </div>
        <button type="submit" disabled={loading || danger !== undefined} className={`${button('primary', 'lg')} w-full sm:col-span-2 lg:col-span-1 lg:!min-h-[48px] lg:px-3`}>
          {loading ? '作成中…' : danger ? 'プランは作れません' : '遠征プランを作成'}
          {!loading && !danger && <Icon name="arrowRight" size={20} />}
        </button>
      </div>

      {error && (
        <div ref={errorRef} tabIndex={-1} role="alert" className="scroll-my-24 flex items-start gap-3 rounded-md border border-danger bg-danger-soft p-4 text-danger">
          <Icon name="alert" size={20} className="mt-0.5" />
          <div className="min-w-0 flex-1">
            <p className="mb-1 text-sm font-bold">プランを作成できませんでした</p>
            <p className="text-sm leading-relaxed text-ink">{error}</p>
            <button
              type="button"
              onClick={() => setError(null)}
              className="mt-1 inline-flex min-h-[44px] items-center text-sm font-bold underline underline-offset-4"
            >
              閉じる
            </button>
          </div>
        </div>
      )}

      <p className="text-sm text-muted">約60秒で完成します。同じ条件のプランが30日以内に作られていれば、すぐに表示します。</p>
    </form>
  );
}
