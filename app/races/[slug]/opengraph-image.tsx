import { ImageResponse } from 'next/og';
import { BRAND, displayFont, Wordmark } from '@/lib/brand-image';
import { placeLabel } from '@/lib/race-places';
import { RACES } from '@/lib/races';
import { SPORT_LABELS } from '@/lib/types';
import { raceTravel, typicalRaceDate } from '@/lib/travel';

export const runtime = 'edge';
export const alt = 'KomeBound レース遠征ガイド';
export const size = { width: 1200, height: 630 };
export const contentType = 'image/png';

type Params = { slug: string };

function offsetLabel(hours: number | undefined): string {
  if (hours === undefined) return '—';
  if (hours === 0) return 'なし';
  return `${hours > 0 ? '+' : '−'}${Math.abs(hours)}時間`;
}

export default async function RaceOG({ params }: { params: Params | Promise<Params> }) {
  const { slug } = await params;
  const race = RACES.find((r) => r.slug === slug);
  if (!race) return new Response('Not found', { status: 404 });

  const travel = raceTravel(race, typicalRaceDate(race));
  const stats = race.ended
    ? [{ label: '開催', value: '終了' }]
    : [
        { label: '開催', value: `${race.month}月` },
        { label: '時差', value: offsetLabel(travel.jetLag?.offsetHours) },
        ...(travel.flightHours !== undefined && race.country !== 'Japan'
          ? [{ label: '直行便換算', value: `約${travel.flightHours}時間` }]
          : []),
        ...(travel.country?.currency ? [{ label: '通貨', value: travel.country.currency.code }] : []),
        { label: '現地入り', value: `${travel.arrivalDays}日前` },
      ];
  const nameSize = race.name.length > 34 ? 84 : race.name.length > 22 ? 104 : 128;

  return new ImageResponse(
    (
      <div
        style={{
          width: '100%',
          height: '100%',
          display: 'flex',
          flexDirection: 'column',
          justifyContent: 'space-between',
          padding: '60px 80px',
          background: BRAND.forest,
          color: BRAND.white,
        }}
      >
        <Wordmark size={48} />
        <div style={{ display: 'flex', flexDirection: 'column' }}>
          <div style={{ display: 'flex', fontFamily: 'Display', fontWeight: 700, fontSize: nameSize, lineHeight: 1 }}>
            {race.name}
          </div>
          <div style={{ display: 'flex', fontSize: 34, marginTop: 24, color: BRAND.mutedOnDark }}>
            {placeLabel(race)} / {SPORT_LABELS[race.sport]}
          </div>
        </div>
        <div style={{ display: 'flex', borderTop: `2px solid ${BRAND.line}`, paddingTop: 28 }}>
          {stats.map((s) => (
            <div key={s.label} style={{ display: 'flex', flexDirection: 'column', marginRight: 72 }}>
              <span style={{ fontSize: 24, color: BRAND.mutedOnDark }}>{s.label}</span>
              <div style={{ display: 'flex', alignItems: 'flex-end', marginTop: 6, color: BRAND.lime }}>
                {/* Figures in the display font, Japanese units small beside them. */}
                {s.value.split(/([^\u3000-\u9fff]+)/).filter(Boolean).map((part) =>
                  /[\u3000-\u9fff]/.test(part) ? (
                    <span key={part} style={{ fontSize: 28, margin: '0 4px 4px' }}>{part}</span>
                  ) : (
                    <span key={part} style={{ fontFamily: 'Display', fontWeight: 700, fontSize: 56, lineHeight: 1 }}>{part}</span>
                  ),
                )}
              </div>
            </div>
          ))}
        </div>
      </div>
    ),
    { ...size, fonts: await displayFont(`KOMEBOUND.0123456789${race.name}${stats.map((s) => s.value).join('')}`) },
  );
}
