'use client';

import 'leaflet/dist/leaflet.css';
import { MapContainer, TileLayer, Marker, Popup, useMap, ZoomControl } from 'react-leaflet';
import L from 'leaflet';
import Link from 'next/link';
import { useEffect } from 'react';
import { Race } from '@/lib/races';
import Flag from './Flag';
import { RACE_COORDS } from '@/lib/race-coords';
import { distanceLabel } from '@/lib/race-filter';
import { placeLabel } from '@/lib/race-places';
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

/** Several races in one city, possibly of different sports: a neutral pin with the number. */
function countIcon(count: number): L.DivIcon {
  return L.divIcon({
    className: 'kb-marker',
    html: `<span style="
      display:flex;align-items:center;justify-content:center;width:20px;height:20px;border-radius:50%;
      background:#202421;color:#ffffff;font:700 12px/1 var(--font-geist-sans),sans-serif;
      border:2px solid #ffffff;box-shadow:0 0 0 1px #202421;
    ">${count}</span>`,
    iconSize: [20, 20],
    iconAnchor: [10, 10],
    popupAnchor: [0, -10],
  });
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
  // Races in the same city share one marker; stacked markers would hide all but the top one.
  const cities: Race[][] = [];
  for (const race of placed) {
    const [lng, lat] = RACE_COORDS[race.slug];
    const city = cities.find(([first]) => {
      const [lng0, lat0] = RACE_COORDS[first.slug];
      return Math.abs(lng - lng0) < 0.2 && Math.abs(lat - lat0) < 0.2;
    });
    if (city) city.push(race);
    else cities.push([race]);
  }

  return (
    <div className={`${card} relative isolate overflow-hidden`}>
      <div className="h-[420px] sm:h-[520px] w-full kb-leaflet">
        <MapContainer
          center={[20, 0]}
          zoom={2}
          // One step further out on phones, so Japan and the US are on the first view.
          minZoom={window.innerWidth < 640 ? 1 : 2}
          maxZoom={10}
          worldCopyJump
          zoomControl={false}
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
          {/* Popups open upwards, so the bottom corner stays clear of them. */}
          <ZoomControl position="bottomleft" />
          <FitBounds races={placed} />

          {cities.map((group) => {
            const [lng, lat] = RACE_COORDS[group[0].slug];
            return (
              <Marker
                key={group.map((r) => r.slug).join(',')}
                position={[lat, lng]}
                icon={group.length > 1 ? countIcon(group.length) : iconFor(group[0].sport)}
                title={group.map((r) => r.name).join(' / ')}
              >
                <Popup className="kb-popup" maxWidth={280} minWidth={240}>
                  <div className="space-y-4 text-sm">
                    {group.map((race) => (
                      <MapRace key={race.slug} race={race} />
                    ))}
                  </div>
                </Popup>
              </Marker>
            );
          })}
        </MapContainer>
      </div>

      {/* Legend: below the map, where it cannot cover a popup's buttons. */}
      <div className="flex flex-wrap gap-x-5 gap-y-1.5 border-t border-line px-4 py-3">
        {(['triathlon', 'marathon', 'hyrox', 'ultramarathon'] as Sport[]).map((s) => (
          <div
            key={s}
            className="flex items-center gap-2 text-xs font-bold text-ink"
          >
            <span className="w-2 h-2 rounded-full" style={{ backgroundColor: SPORT_COLOR[s] }} />
            <span>{SPORT_LABELS[s]}</span>
          </div>
        ))}
        {cities.some((c) => c.length > 1) && (
          <div className="flex items-center gap-2 text-xs font-bold text-ink">
            <span className="h-2 w-2 rounded-full bg-ink" />
            <span>同じ街で複数</span>
          </div>
        )}
      </div>
    </div>
  );
}

function MapRace({ race }: { race: Race }) {
  return (
    <div>
      <div className="pr-4 font-display text-xl font-bold leading-tight text-ink">{race.name}</div>
      <div className="mt-1 flex items-center gap-2 font-bold text-ink">
        <Flag country={race.country} size={12} />
        {placeLabel(race)}
      </div>
      <div className="mt-1 flex flex-wrap items-center gap-x-3 text-muted">
        <span>{race.month}月</span>
        <span className="inline-flex items-center gap-1.5">
          <Icon name={SPORT_ICONS[race.sport]} size={16} />
          {SPORT_LABELS[race.sport]}
        </span>
        <span>{distanceLabel(race)}</span>
      </div>
      <div className="mt-3 flex gap-1.5">
        <Link href={`/races/${race.slug}`} className={`${button('primary', 'sm')} flex-1 !px-2 !text-ink`}>
          詳細を見る
        </Link>
        <Link
          href={`/?race=${encodeURIComponent(race.name)}&sport=${race.sport}`}
          className={`${button('secondary', 'sm')} flex-1 !px-2 !text-ink`}
        >
          プランを作る
        </Link>
      </div>
    </div>
  );
}
