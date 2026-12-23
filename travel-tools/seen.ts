import type { TravelData } from './files';

/**
 * Records that a page was read again and still says the same. Returns the places it touches.
 * What has changed is edited in the file; this only moves the day.
 */
export function markSeen(data: TravelData, page: string, today: string, pageUpdatedOn?: string): string[] {
  const touched = new Set<string>();
  const visit = (place: string, value: unknown) => {
    if (typeof value !== 'object' || value === null) return;
    const fact = value as { source?: string; checkedOn?: string; pageUpdatedOn?: string };
    if (fact.source === page && fact.checkedOn) {
      fact.checkedOn = today;
      if (pageUpdatedOn && 'pageUpdatedOn' in fact) fact.pageUpdatedOn = pageUpdatedOn;
      touched.add(place);
    }
    for (const child of Object.values(value)) visit(place, child);
  };
  for (const place of data.places) visit(place.nameJa, place);
  for (const group of [data.areas, data.security]) for (const entry of Object.values(group)) visit(entry.nameJa, entry);
  return [...touched];
}

/** Every address in the data once, with the places that use it. */
export function travelLinks({ places, areas, security }: TravelData): Map<string, string[]> {
  const links = new Map<string, string[]>();
  const visit = (place: string, value: unknown) => {
    if (typeof value === 'string') {
      if (/^https?:\/\//.test(value) && !links.get(value)?.includes(place)) links.set(value, [...(links.get(value) ?? []), place]);
    } else if (typeof value === 'object' && value !== null) for (const child of Object.values(value)) visit(place, child);
  };
  for (const entry of [...places, ...Object.values(areas), ...Object.values(security)]) visit(entry.nameJa, entry);
  return links;
}
