import { ImageResponse } from 'next/og';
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
  const stats = [
    { label: '時差', value: offsetLabel(travel.jetLag?.offsetHours) },
    ...(travel.flightHours !== undefined && race.country !== 'Japan'
      ? [{ label: '直行便換算', value: `約${travel.flightHours}時間` }]
      : []),
    ...(travel.country ? [{ label: '通貨', value: travel.country.currency.code }] : []),
    { label: '現地入り', value: `${travel.arrivalDays}日前` },
  ];
  const nameSize = race.name.length > 34 ? 60 : race.name.length > 22 ? 72 : 88;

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
          background: '#09090b',
          backgroundImage:
            'radial-gradient(ellipse at top left, rgba(163, 230, 53, 0.18), transparent 60%), radial-gradient(ellipse at bottom right, rgba(34, 211, 238, 0.14), transparent 60%)',
          color: '#fafafa',
          fontFamily: 'sans-serif',
        }}
      >
        <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between' }}>
          <div
            style={{
              display: 'flex',
              alignItems: 'center',
              gap: 14,
              padding: '10px 22px',
              borderRadius: 999,
              border: '1px solid rgba(163, 230, 53, 0.5)',
              background: 'rgba(163, 230, 53, 0.08)',
              fontSize: 22,
              letterSpacing: '0.2em',
              color: '#bef264',
            }}
          >
            <div style={{ width: 12, height: 12, borderRadius: 999, background: '#a3e635' }} />
            RACE TRAVEL GUIDE
          </div>
          <div style={{ display: 'flex', fontSize: 34, letterSpacing: '0.2em' }}>
            <span>KOME</span>
            <span style={{ color: '#a3e635' }}>BOUND</span>
          </div>
        </div>

        <div style={{ display: 'flex', flexDirection: 'column', gap: 18 }}>
          <div style={{ display: 'flex', alignItems: 'center', gap: 18, fontSize: 30, color: '#a1a1aa' }}>
            <span style={{ fontSize: 44 }}>{race.countryFlag}</span>
            <span>
              {race.city} · {travel.country?.nameJa ?? race.country} · {race.month}月 · {SPORT_LABELS[race.sport]}
            </span>
          </div>
          <div style={{ fontSize: nameSize, lineHeight: 1.05, letterSpacing: '-0.02em' }}>{race.name}</div>
          <div style={{ fontSize: 30, color: '#d4d4d8' }}>日本からの遠征ガイド — 時差・入国・準備タイムライン</div>
        </div>

        <div style={{ display: 'flex', gap: 16 }}>
          {stats.map((s) => (
            <div
              key={s.label}
              style={{
                display: 'flex',
                flexDirection: 'column',
                gap: 6,
                padding: '16px 26px',
                borderRadius: 16,
                border: '1px solid #27272a',
                background: 'rgba(24, 24, 27, 0.7)',
              }}
            >
              <span style={{ fontSize: 20, color: '#a1a1aa', letterSpacing: '0.1em' }}>{s.label}</span>
              <span style={{ fontSize: 34, color: '#bef264' }}>{s.value}</span>
            </div>
          ))}
        </div>
      </div>
    ),
    size,
  );
}
