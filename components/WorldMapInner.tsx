'use client';

import 'leaflet/dist/leaflet.css';
import { MapContainer, TileLayer, Marker, Popup, useMap } from 'react-leaflet';
import L from 'leaflet';
import Link from 'next/link';
import { useEffect } from 'react';
import { Race, SPORT_ICON } from '@/lib/races';
import Flag from './Flag';
import { RACE_COORDS } from '@/lib/race-coords';
import { Sport, SPORT_LABELS } from '@/lib/types';

const SPORT_COLOR: Record<Sport, string> = {
  triathlon: '#22d3ee',
  marathon: '#a3e635',
  hyrox: '#fbbf24',
  ultramarathon: '#c084fc',
  other: '#a1a1aa',
};

function createIcon(color: string): L.DivIcon {
  return L.divIcon({
    className: 'kb-marker',
    html: `<span style="
      display:block;width:14px;height:14px;border-radius:50%;
      background:${color};
      border:2px solid #09090b;
      box-shadow:0 0 0 1px ${color}66, 0 0 12px ${color}99;
    "></span>`,
    iconSize: [14, 14],
    iconAnchor: [7, 7],
    popupAnchor: [0, -8],
  });
}

const iconCache = new Map<Sport, L.DivIcon>();
function iconFor(sport: Sport): L.DivIcon {
  if (!iconCache.has(sport)) {
    iconCache.set(sport, createIcon(SPORT_COLOR[sport]));
  }
  return iconCache.get(sport)!;
}

// Auto-fit bounds to all races on mount
function FitBounds({ races }: { races: Race[] }) {
  const map = useMap();
  const slugKey = races.map((r) => r.slug).join(',');
  useEffect(() => {
    const points = slugKey
      .split(',')
      .map((slug) => RACE_COORDS[slug])
      .filter(Boolean)
      .map(([lng, lat]) => [lat, lng] as [number, number]);
    if (points.length > 0) {
      map.fitBounds(points, { padding: [40, 40], maxZoom: 4 });
    }
  }, [map, slugKey]);
  return null;
}

interface Props {
  races: Race[];
}

export default function WorldMapInner({ races }: Props) {
  const placed = races.filter((r) => RACE_COORDS[r.slug]);

  return (
    <div className="relative bg-zinc-900/60 border border-zinc-800 rounded-xl overflow-hidden">
      <div className="h-[420px] sm:h-[520px] w-full kb-leaflet">
        <MapContainer
          center={[20, 0]}
          zoom={2}
          minZoom={2}
          maxZoom={10}
          worldCopyJump
          scrollWheelZoom
          style={{ height: '100%', width: '100%', background: '#0a0a0b' }}
        >
          {/* CARTO's free dark tiles now require an API key; OSM's standard tiles don't, so
              they are darkened with a CSS filter (.kb-dark-tiles in globals.css). */}
          <TileLayer
            attribution='&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a> contributors'
            url="https://tile.openstreetmap.org/{z}/{x}/{y}.png"
            maxZoom={19}
            className="kb-dark-tiles"
          />
          <FitBounds races={placed} />

          {placed.map((race) => {
            const [lng, lat] = RACE_COORDS[race.slug];
            return (
              <Marker key={race.slug} position={[lat, lng]} icon={iconFor(race.sport)}>
                <Popup className="kb-popup" maxWidth={280} minWidth={240}>
                  <div className="text-xs">
                    <div className="flex items-center gap-2 mb-2">
                      <Flag country={race.country} size={12} />
                      <span className="text-[10px] uppercase tracking-[0.16em] font-bold text-zinc-500">
                        {race.country} · {race.monthLabel}
                      </span>
                      <span className="text-sm ml-auto">{SPORT_ICON[race.sport]}</span>
                    </div>
                    <div className="text-sm font-black text-white leading-tight mb-1">
                      {race.name}
                    </div>
                    <div className="text-[11px] text-zinc-500 mb-2">{race.city}</div>
                    <p className="text-[11px] text-zinc-300 leading-relaxed mb-3 line-clamp-3">
                      {race.description}
                    </p>
                    <div className="flex gap-1.5">
                      <Link
                        href={`/races/${race.slug}`}
                        className="flex-1 text-center px-2 py-1.5 rounded bg-lime-400 hover:bg-lime-300 text-zinc-950 text-[10px] uppercase tracking-[0.16em] font-black"
                      >
                        詳細 →
                      </Link>
                      <Link
                        href={`/?race=${encodeURIComponent(race.name)}&sport=${race.sport}`}
                        className="flex-1 text-center px-2 py-1.5 rounded border border-zinc-700 text-[10px] uppercase tracking-[0.16em] font-bold text-zinc-300 hover:border-lime-400/60 hover:text-white"
                      >
                        プラン
                      </Link>
                    </div>
                  </div>
                </Popup>
              </Marker>
            );
          })}
        </MapContainer>
      </div>

      {/* Legend */}
      <div className="absolute top-3 right-3 z-[400] flex flex-col gap-1.5">
        {(['triathlon', 'marathon', 'hyrox', 'ultramarathon'] as Sport[]).map((s) => (
          <div
            key={s}
            className="flex items-center gap-1.5 px-2 py-1 rounded-full bg-zinc-950/85 backdrop-blur border border-zinc-800 text-[10px] uppercase tracking-[0.16em] font-bold text-zinc-400"
          >
            <span className="w-2 h-2 rounded-full" style={{ backgroundColor: SPORT_COLOR[s] }} />
            <span>{SPORT_LABELS[s]}</span>
          </div>
        ))}
      </div>
    </div>
  );
}
