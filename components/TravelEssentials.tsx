import { COUNTRY_INFO_AS_OF, MOFA_URL } from '@/lib/countries';
import { RaceTravel } from '@/lib/travel';
import Icon, { IconName } from './ui/Icon';
import { link } from './ui/styles';

function formatOffset(hours: number): string {
  if (hours === 0) return '時差なし';
  const abs = Math.abs(hours);
  const value = Number.isInteger(abs) ? String(abs) : abs.toFixed(1);
  return `日本より${value}時間${hours > 0 ? '進んでいる' : '遅い'}`;
}

interface TileProps {
  icon: IconName;
  label: string;
  value: React.ReactNode;
  note?: React.ReactNode;
  wide?: boolean;
}

function Tile({ icon, label, value, note, wide }: TileProps) {
  return (
    <div className={`break-inside-avoid border-t border-line py-4 ${wide ? 'sm:col-span-2' : ''}`}>
      <dt className="mb-1 flex items-center gap-2 text-sm text-muted">
        <Icon name={icon} />
        {label}
      </dt>
      <dd className="text-base font-bold leading-snug text-ink">
        {value}
        {note && <span className="mt-1 block text-sm font-normal leading-relaxed text-muted">{note}</span>}
      </dd>
    </div>
  );
}


function OfficialLink({ href, children }: { href: string; children: string }) {
  return (
    <a
      href={href}
      target="_blank"
      rel="noopener noreferrer"
      className={`${link} inline-flex min-h-[44px] items-center gap-1 sm:min-h-[32px]`}
    >
      {children}
      <Icon name="external" size={14} />
    </a>
  );
}

interface Props {
  travel: RaceTravel;
  /** What the time difference was evaluated at, e.g. "レース当日" or "9月の開催時期". */
  whenLabel: string;
  /** Time difference, flight and arrival are measured from Japan; hidden for other departures. */
  fromJapan?: boolean;
  /** The entry rule is the one for Japanese nationals; hidden for other passports. */
  japanesePassport?: boolean;
}

/**
 * Static, verifiable travel facts for a race in the directory: time difference (DST-aware
 * at race time), flight distance, entry requirement, money, power, emergency number.
 */
export default function TravelEssentials({ travel, whenLabel, fromJapan = true, japanesePassport = true }: Props) {
  const { country, jetLag, distanceKm, flightHours, arrivalDays, race } = travel;

  return (
    <div>
      <dl className="grid grid-cols-1 gap-x-8 border-b border-line sm:grid-cols-2 lg:grid-cols-4">
        {fromJapan && jetLag && (
          <Tile
            icon="clock"
            label="時差"
            value={formatOffset(jetLag.offsetHours)}
            note={
              jetLag.direction === 'none'
                ? `${whenLabel}の値。時差ボケの心配はほぼなし`
                : `${whenLabel}の値（夏時間を反映）。体内時計を約${jetLag.shiftHours}時間${
                    jetLag.direction === 'advance' ? '前倒し' : '後ろ倒し'
                  }`
            }
          />
        )}
        {fromJapan && distanceKm !== undefined && flightHours !== undefined && race.country !== 'Japan' && (
          <Tile
            icon="plane"
            label="移動"
            value={`約${(Math.round(distanceKm / 100) * 100).toLocaleString('ja-JP')}km`}
            note={`成田から直行便換算で約${flightHours}時間（乗り継ぎ便は長くなる）`}
          />
        )}
        {fromJapan && (
          <Tile
            icon="calendar"
            label="推奨現地入り"
            value={`レースの${arrivalDays}日前`}
            note={race.sport === 'triathlon' ? 'バイクの組み立てと前日チェックインを含む' : '時差と移動疲れを抜く日数'}
          />
        )}
        {country && (
          <Tile
            icon="coin"
            label="通貨"
            value={`${country.currency.code} · ${country.currency.nameJa}`}
            note="カードは国際ブランド2枚（Visa / Mastercard）が安心"
          />
        )}
        {!country && (
          <Tile
            icon="passport"
            label="入国・通貨・電源"
            wide
            value="この国の渡航情報は、まだ確認していません"
            note={
              <>
                {japanesePassport
                  ? 'ビザや渡航認証が不要という意味ではありません。申し込む前に確かめてください。'
                  : 'お持ちのパスポートでの入国条件は、渡航先の大使館で確かめてください。'}
                {japanesePassport && <OfficialLink href={MOFA_URL}>外務省の海外安全ホームページで確認</OfficialLink>}
              </>
            }
          />
        )}
        {country && japanesePassport && (
          <Tile
            icon="passport"
            label="入国（日本国籍）"
            wide
            value={country.entry.summary}
            note={
              <OfficialLink href={country.entry.url}>公式サイトで確認</OfficialLink>
            }
          />
        )}
        {country && (
          <Tile
            icon="plug"
            label="電源"
            value={`${country.plugs.join(' / ')} 型 · ${country.voltage}`}
            note={country.japanesePlugFits ? '日本のプラグがそのまま使える' : '変換プラグが必要'}
          />
        )}
        {country && <Tile icon="medical" label="緊急通報" value={country.emergency} />}
        {country && (
          <Tile
            icon="car"
            label="通行"
            value={country.drivesOnLeft ? '左側通行（日本と同じ）' : '右側通行'}
            note={country.drivesOnLeft ? undefined : 'バイク練習・レンタカーは逆走に注意'}
          />
        )}
        {country && <Tile icon="tip" label="チップ" value={country.tipping} wide />}
      </dl>
      <p className="mt-3 text-xs text-muted">
        {country
          ? `${COUNTRY_INFO_AS_OF}時点の目安です。入国条件は変わることがあるため、出発前に必ず公式サイトで確認してください。`
          : '時差と移動は、開催地の位置から計算した目安です。'}
        {race.country !== 'Japan' && country && (
          <>
            危険情報は同じ国でも地域ごとに違います。開催地の情報は
            <a href={MOFA_URL} target="_blank" rel="noopener noreferrer" className={link}>
              外務省の海外安全ホームページ
            </a>
            で確認してください。
          </>
        )}
      </p>
    </div>
  );
}
