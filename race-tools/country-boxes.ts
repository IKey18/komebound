/**
 * Rough boxes [west, south, east, north], outlying islands with races included. Enough to
 * catch swapped, mistyped or stale coordinates, not to tell neighbours apart.
 */
export const COUNTRY_BOXES: Record<string, [number, number, number, number]> = {
  USA: [-161, 18, -66, 50],
  France: [-5.5, 41, 10, 51.5],
  Spain: [-18.5, 27.5, 4.5, 44],
  Germany: [5.5, 47, 15.5, 55.5],
  Italy: [6.5, 35.5, 19, 47.5],
  Austria: [9, 46, 17.5, 49.5],
  Portugal: [-31.5, 32, -6, 42.5],
  Denmark: [8, 54.5, 15.5, 58],
  Sweden: [10.5, 55, 24.5, 69.5],
  Estonia: [21.5, 57.5, 28.5, 60],
  Netherlands: [3, 50.5, 7.5, 54],
  Switzerland: [5.5, 45.5, 10.6, 48],
  UK: [-8.7, 49.8, 2, 61],
  Australia: [112.5, -44, 154, -10],
  'New Zealand': [166, -47.5, 179, -34],
  Mexico: [-118.5, 14, -86, 33],
  Brazil: [-74, -34, -34, 5.5],
  'South Africa': [16, -35, 33, -22],
  Singapore: [103.5, 1.1, 104.1, 1.5],
  Malaysia: [99.5, 0.8, 119.5, 7.5],
  Vietnam: [102, 8, 110, 23.5],
  Philippines: [116, 4, 127, 21],
  'South Korea': [124.5, 33, 132, 38.7],
  Taiwan: [118, 21.5, 122.5, 26.5],
  'Hong Kong': [113.8, 22.1, 114.5, 22.6],
  Japan: [122.5, 24, 146, 46],
};
