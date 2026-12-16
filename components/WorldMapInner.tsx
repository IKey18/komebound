'use client';

import 'leaflet/dist/leaflet.css';
import { MapContainer, TileLayer, Marker, Popup, useMap } from 'react-leaflet';
import L from 'leaflet';
import Link from 'next/link';
import { useEffect } from 'react';
import { Race } from '@/lib/races';
import Flag from './Flag';
import { RACE_COORDS } from '@/lib/race-coords';
import { Sport, SPORT_LABELS } from '@/lib/types';
import Icon, { SPORT_ICONS } from './ui/Icon';
import { button, card } from './ui/styles';

/** Dark enough to read on the light map. The legend and the popup name the sport as well. */
const SPORT_COLOR: Record<Sport, string> = {
  triathlon: '#1d5fa6',
  marathon: '#4f7a12',
  hyrox: '#c2560c',
  ultramarathon: '#7a2e6e',
  other: '#555c57',
};

function createIcon(color: string): L.DivIcon {
  return L.divIcon({
    className: 'kb-marker',
    html: `<span style="
      display:block;width:14px;height:14px;border-radius:50%;
      background:${color};
      border:2px solid #ffffff;
      box-shadow:0 0 0 1px #202421;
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
    <div className={`${card} relative overflow-hidden`}>
      <div className="h-[420px] sm:h-[520px] w-full kb-leaflet">
        <MapContainer
          center={[20, 0]}
          zoom={2}
          minZoom={2}
          maxZoom={10}
          worldCopyJump
          scrollWheelZoom
          style={{ height: '100%', width: '100%' }}
        >
          {/* OSM's standard tiles need no API key; .kb-tiles in globals.css mutes them. */}
          <TileLayer
            attribution='&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a> contributors'
            url="https://tile.openstreetmap.org/{z}/{x}/{y}.png"
            maxZoom={19}
            className="kb-tiles"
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
                      <span className="text-xs font-bold text-muted">
                        {race.country} · {race.month}月
                      </span>
                      <Icon name={SPORT_ICONS[race.sport]} size={16} className="ml-auto" />
                    </div>
                    <div className="mb-1 font-display text-xl font-bold leading-tight text-ink">
                      {race.name}
                    </div>
                    <div className="text-xs text-muted mb-2">{race.city}</div>
                    <p className="!my-0 !mb-3 text-xs leading-relaxed text-ink line-clamp-3">
                      {race.description}
                    </p>
                    <div className="flex gap-1.5">
                      <Link
                        href={`/races/${race.slug}`}
                        className={`${button('primary', 'sm')} flex-1 !text-ink`}
                      >
                        詳細を見る
                      </Link>
                      <Link
                        href={`/?race=${encodeURIComponent(race.name)}&sport=${race.sport}`}
                        className={`${button('secondary', 'sm')} flex-1 !text-ink`}
                      >
                        プランを作る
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
      <div className="absolute right-3 top-3 z-[400] space-y-1 rounded-md border border-line bg-surface px-3 py-2">
        {(['triathlon', 'marathon', 'hyrox', 'ultramarathon'] as Sport[]).map((s) => (
          <div
            key={s}
            className="flex items-center gap-2 text-xs font-bold text-ink"
          >
            <span className="w-2 h-2 rounded-full" style={{ backgroundColor: SPORT_COLOR[s] }} />
            <span>{SPORT_LABELS[s]}</span>
          </div>
        ))}
      </div>
    </div>
  );
}
