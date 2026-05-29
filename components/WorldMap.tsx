'use client';

import { useState } from 'react';
import Link from 'next/link';
// eslint-disable-next-line @typescript-eslint/ban-ts-comment
// @ts-ignore — react-simple-maps lacks bundled TS types
import { ComposableMap, Geographies, Geography, Marker, ZoomableGroup } from 'react-simple-maps';
import { Race, SPORT_ICON } from '@/lib/races';
import { RACE_COORDS } from '@/lib/race-coords';
import { Sport, SPORT_LABELS } from '@/lib/types';

// Pinned topology URL (110m resolution, ~120KB)
const TOPO_URL = 'https://cdn.jsdelivr.net/npm/world-atlas@2/countries-110m.json';

const SPORT_COLOR: Record<Sport, string> = {
  triathlon: '#22d3ee',     // cyan-400
  marathon: '#a3e635',      // lime-400
  hyrox: '#fbbf24',         // amber-400
  ultramarathon: '#c084fc', // violet-400
  other: '#a1a1aa',
};

interface Props {
  races: Race[];
}

export default function WorldMap({ races }: Props) {
  const [hovered, setHovered] = useState<Race | null>(null);
  const [pinned, setPinned] = useState<Race | null>(null);

  const visible = hovered || pinned;
  const placedRaces = races.filter((r) => RACE_COORDS[r.slug]);

  return (
    <div className="relative bg-zinc-900/60 border border-zinc-800 rounded-xl overflow-hidden">
      {/* Map */}
      <div className="aspect-[2/1] w-full">
        <ComposableMap
          projectionConfig={{ scale: 155 }}
          width={800}
          height={400}
          style={{ width: '100%', height: '100%' }}
        >
          <ZoomableGroup minZoom={1} maxZoom={4} center={[15, 25]}>
            <Geographies geography={TOPO_URL}>
              {/* eslint-disable-next-line @typescript-eslint/no-explicit-any */}
              {({ geographies }: { geographies: any[] }) =>
                geographies.map((geo) => (
                  <Geography
                    key={geo.rsmKey}
                    geography={geo}
                    style={{
                      default: {
                        fill: '#1f1f23',
                        stroke: '#3f3f46',
                        strokeWidth: 0.4,
                        outline: 'none',
                      },
                      hover: { fill: '#27272a', outline: 'none' },
                      pressed: { fill: '#27272a', outline: 'none' },
                    }}
                  />
                ))
              }
            </Geographies>

            {placedRaces.map((race) => {
              const [lng, lat] = RACE_COORDS[race.slug];
              const isHi = visible?.slug === race.slug;
              return (
                <Marker
                  key={race.slug}
                  coordinates={[lng, lat]}
                  onMouseEnter={() => setHovered(race)}
                  onMouseLeave={() => setHovered(null)}
                  onClick={() => setPinned(pinned?.slug === race.slug ? null : race)}
                  style={{
                    default: { cursor: 'pointer' },
                    hover: { cursor: 'pointer' },
                    pressed: { cursor: 'pointer' },
                  }}
                >
                  <circle
                    r={isHi ? 6 : 4}
                    fill={SPORT_COLOR[race.sport]}
                    fillOpacity={isHi ? 1 : 0.85}
                    stroke="#09090b"
                    strokeWidth={1}
                  />
                  {isHi && (
                    <circle
                      r={10}
                      fill={SPORT_COLOR[race.sport]}
                      fillOpacity={0.2}
                      stroke={SPORT_COLOR[race.sport]}
                      strokeOpacity={0.5}
                      strokeWidth={0.5}
                    />
                  )}
                </Marker>
              );
            })}
          </ZoomableGroup>
        </ComposableMap>
      </div>

      {/* Legend */}
      <div className="absolute top-3 left-3 flex flex-wrap gap-2 text-[10px] uppercase tracking-[0.16em] font-bold pointer-events-none">
        {(['triathlon', 'marathon', 'hyrox', 'ultramarathon'] as Sport[]).map((s) => (
          <div
            key={s}
            className="flex items-center gap-1.5 px-2 py-1 rounded-full bg-zinc-950/80 backdrop-blur border border-zinc-800 text-zinc-400"
          >
            <span
              className="w-2 h-2 rounded-full"
              style={{ backgroundColor: SPORT_COLOR[s] }}
            />
            <span>{SPORT_LABELS[s]}</span>
          </div>
        ))}
      </div>

      <div className="absolute top-3 right-3 px-2.5 py-1 rounded-full bg-zinc-950/80 backdrop-blur border border-zinc-800 text-[10px] uppercase tracking-[0.16em] font-bold text-zinc-500 pointer-events-none">
        {placedRaces.length} races · drag/zoom
      </div>

      {/* Hover/Pinned card */}
      {visible && (
        <div
          className="absolute bottom-3 left-3 right-3 sm:left-3 sm:right-auto sm:max-w-sm p-4 rounded-xl bg-zinc-950/95 backdrop-blur border border-lime-400/40 shadow-2xl shadow-black/40"
          style={{ borderColor: SPORT_COLOR[visible.sport] + '66' }}
        >
          <div className="flex items-start justify-between gap-3 mb-2">
            <div className="flex items-center gap-2 min-w-0">
              <span className="text-xl">{visible.countryFlag}</span>
              <span className="text-[10px] uppercase tracking-[0.18em] font-bold text-zinc-400">
                {visible.country}
              </span>
            </div>
            <div className="flex items-center gap-1.5">
              <span className="text-xs opacity-80">{SPORT_ICON[visible.sport]}</span>
              <span className="text-[10px] uppercase tracking-[0.18em] font-bold text-zinc-500">
                {visible.monthLabel}
              </span>
            </div>
          </div>

          <h3 className="text-base font-black tracking-tight text-white leading-tight mb-1">
            {visible.name}
          </h3>
          <p className="text-[11px] text-zinc-500 mb-3">{visible.city}</p>
          <p className="text-xs text-zinc-400 leading-relaxed mb-4 line-clamp-3">
            {visible.description}
          </p>
          <div className="flex gap-2">
            <Link
              href={`/races/${visible.slug}`}
              className="flex-1 text-center px-3 py-2 rounded-md bg-lime-400 hover:bg-lime-300 text-zinc-950 text-[11px] uppercase tracking-[0.16em] font-black"
            >
              詳細 →
            </Link>
            <Link
              href={`/?race=${encodeURIComponent(visible.name)}&sport=${visible.sport}`}
              className="flex-1 text-center px-3 py-2 rounded-md border border-zinc-700 text-[11px] uppercase tracking-[0.16em] font-bold text-zinc-300 hover:border-lime-400/60 hover:text-white transition"
            >
              プラン作成
            </Link>
          </div>
        </div>
      )}
    </div>
  );
}
