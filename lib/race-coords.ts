/**
 * Approximate race-venue coordinates [longitude, latitude] (GeoJSON order).
 * Used by the world-map view. Accuracy: city-level (good enough for visual markers).
 */
export const RACE_COORDS: Record<string, [number, number]> = {
  // IRONMAN Full Distance
  'ironman-world-championship-kona': [-155.99, 19.64],     // Kona, Hawaii
  'ironman-world-championship-nice': [7.27, 43.70],         // Nice, France
  'ironman-texas': [-95.45, 30.16],                          // The Woodlands, TX
  'ironman-lake-placid': [-73.98, 44.28],                    // Lake Placid, NY
  'ironman-wisconsin': [-89.40, 43.07],                      // Madison, WI
  'ironman-maryland': [-76.07, 38.56],                       // Cambridge, MD
  'ironman-florida': [-85.81, 30.18],                        // Panama City Beach, FL
  'ironman-arizona': [-111.91, 33.42],                       // Tempe, AZ
  'ironman-chattanooga': [-85.31, 35.04],                    // Chattanooga, TN
  'ironman-california': [-121.49, 38.58],                    // Sacramento, CA
  'ironman-cozumel': [-86.92, 20.42],                        // Cozumel, Mexico
  'ironman-frankfurt': [8.68, 50.11],                        // Frankfurt
  'ironman-hamburg': [10.00, 53.55],                         // Hamburg
  'ironman-copenhagen': [12.57, 55.68],                      // Copenhagen
  'ironman-tallinn': [24.75, 59.44],                         // Tallinn
  'ironman-kalmar': [16.36, 56.66],                          // Kalmar
  'ironman-emilia-romagna': [12.35, 44.26],                  // Cervia, Italy
  'ironman-wales': [-4.70, 51.67],                           // Tenby, Wales
  'ironman-switzerland': [7.63, 46.76],                      // Thun
  'ironman-vitoria': [-2.67, 42.85],                         // Vitoria-Gasteiz
  'ironman-lanzarote': [-13.55, 28.96],                      // Lanzarote
  'ironman-france': [7.27, 43.70],                           // Nice
  'ironman-austria': [14.31, 46.62],                         // Klagenfurt
  'ironman-barcelona': [2.66, 41.62],                        // Calella
  'ironman-cascais': [-9.42, 38.70],                         // Cascais, Portugal
  'ironman-vichy': [3.42, 46.13],                            // Vichy
  'ironman-les-sables-dolonne': [-1.78, 46.50],              // Les Sables d'Olonne
  'ironman-cairns': [145.77, -16.92],                        // Cairns, AU
  'ironman-australia': [152.91, -31.43],                     // Port Macquarie, AU
  'ironman-western-australia': [115.34, -33.66],             // Busselton, AU
  'ironman-new-zealand': [176.08, -38.69],                   // Taupo, NZ
  'ironman-south-hokkaido': [140.74, 41.79],                 // South Hokkaido, JP
  'ironman-vietnam': [108.25, 16.07],                        // Da Nang
  'ironman-malaysia': [99.81, 6.35],                         // Langkawi
  'ironman-philippines': [120.27, 14.79],                    // Subic Bay
  'ironman-brazil': [-48.55, -27.59],                        // Florianopolis
  'ironman-south-africa': [25.61, -33.96],                   // Gqeberha (Port Elizabeth)

  // Marathons
  'berlin-marathon': [13.41, 52.52],
  'london-marathon': [-0.13, 51.51],
  'boston-marathon': [-71.06, 42.36],
  'nyc-marathon': [-74.01, 40.71],
  'chicago-marathon': [-87.63, 41.88],
  'honolulu-marathon': [-157.86, 21.31],

  // Ultra
  'utmb-mont-blanc': [6.87, 45.92],                          // Chamonix

  // HYROX
  'hyrox-singapore': [103.82, 1.35],
  // Added in v0.4.0
  'sydney-marathon': [151.21, -33.87],                      // Sydney
  'gold-coast-marathon': [153.43, -28.00],                  // Gold Coast, QLD
  'valencia-marathon': [-0.38, 39.47],                      // Valencia
  'amsterdam-marathon': [4.86, 52.34],                      // Olympic Stadium, Amsterdam
  'seoul-marathon': [126.98, 37.57],                        // Gwanghwamun, Seoul
  'taipei-marathon': [121.56, 25.04],                       // Taipei City Hall
  'singapore-marathon': [103.86, 1.29],                     // Marina Bay
  'hong-kong-marathon': [114.17, 22.30],                    // Tsim Sha Tsui
  'comrades-marathon': [30.38, -29.60],                     // Pietermaritzburg
  'western-states-100': [-120.24, 39.20],                   // Olympic Valley, CA
  'lavaredo-ultra-trail': [12.14, 46.54],                   // Cortina d'Ampezzo
};
