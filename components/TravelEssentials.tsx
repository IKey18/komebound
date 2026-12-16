import { COUNTRY_INFO_AS_OF } from '@/lib/countries';
import { RaceTravel } from '@/lib/travel';
import Icon, { IconName } from './ui/Icon';
import { card, link } from './ui/styles';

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
    <div
      className={
        `${card} p-4 ` + (wide ? 'sm:col-span-2' : '')
      }
    >
      <div className="flex items-center gap-2 mb-2">
        <Icon name={icon} />
        <span className="text-xs font-bold text-muted">{label}</span>
      </div>
      <div className="text-sm font-bold text-ink leading-snug">{value}</div>
      {note && <div className="mt-1 text-xs text-muted leading-relaxed">{note}</div>}
    </div>
  );
}

interface Props {
  travel: RaceTravel;
  /** What the time difference was evaluated at, e.g. "レース当日" or "9月の開催時期". */
  whenLabel: string;
}

/**
 * Static, verifiable travel facts for a race in the directory: time difference (DST-aware
 * at race time), flight distance, entry requirement, money, power, emergency number.
 */
export default function TravelEssentials({ travel, whenLabel }: Props) {
  const { country, jetLag, distanceKm, flightHours, arrivalDays, race } = travel;

  return (
    <div>
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3">
        {jetLag && (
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
        {distanceKm !== undefined && flightHours !== undefined && race.country !== 'Japan' && (
          <Tile
            icon="plane"
            label="移動"
            value={`約${(Math.round(distanceKm / 100) * 100).toLocaleString('ja-JP')}km`}
            note={`成田から直行便換算で約${flightHours}時間（乗り継ぎ便は長くなる）`}
          />
        )}
        <Tile
          icon="calendar"
          label="推奨現地入り"
          value={`レースの${arrivalDays}日前`}
          note={race.sport === 'triathlon' ? 'バイクの組み立てと前日チェックインを含む' : '時差と移動疲れを抜く日数'}
        />
        {country && (
          <Tile
            icon="coin"
            label="通貨"
            value={`${country.currency.code} · ${country.currency.nameJa}`}
            note="カードは国際ブランド2枚（Visa / Mastercard）が安心"
          />
        )}
        {country && (
          <Tile
            icon="passport"
            label="入国（日本国籍）"
            wide
            value={country.entry.summary}
            note={
              <a
                href={country.entry.url}
                target="_blank"
                rel="noopener noreferrer"
                className={`${link} inline-flex items-center gap-1`}
              >
                公式サイトで確認
                <Icon name="external" size={14} />
              </a>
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
      </div>
      <p className="mt-3 text-xs text-muted">
        {COUNTRY_INFO_AS_OF}時点の目安です。入国条件は変わることがあるため、出発前に必ず公式サイトで確認してください。
      </p>
    </div>
  );
}
