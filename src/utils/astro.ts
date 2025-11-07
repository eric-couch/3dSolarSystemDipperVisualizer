/**
 * Astronomical calculations for coordinate transformations and time conversions
 * Location: Kansas City, USA (lat 39.0997° N, lon -94.5786°)
 */

export const KANSAS_CITY = {
  latitude: 39.0997,   // degrees
  longitude: -94.5786, // degrees
  timezone: 'America/Chicago'
};

export interface Star {
  id: number;
  name: string;
  commonName: string;
  ra: number;  // Right Ascension in hours
  dec: number; // Declination in degrees
  mag: number; // Magnitude
  constellation: string;
}

export interface HorizontalCoords {
  altitude: number;  // degrees above horizon
  azimuth: number;   // degrees from North through East
  isAboveHorizon: boolean;
}

/**
 * Convert JavaScript Date to Julian Date
 */
export function dateToJulian(date: Date): number {
  const time = date.getTime();
  return (time / 86400000.0) + 2440587.5;
}

/**
 * Calculate Greenwich Mean Sidereal Time (GMST) in hours
 * Based on the IAU 1982 formula
 */
export function calculateGMST(date: Date): number {
  const jd = dateToJulian(date);
  const t = (jd - 2451545.0) / 36525.0;
  
  // GMST at 0h UT
  let gmst = 280.46061837 + 360.98564736629 * (jd - 2451545.0) + 
             0.000387933 * t * t - (t * t * t) / 38710000.0;
  
  // Normalize to 0-360 degrees
  gmst = gmst % 360;
  if (gmst < 0) gmst += 360;
  
  // Convert to hours
  return gmst / 15.0;
}

/**
 * Calculate Local Sidereal Time (LST) in hours
 */
export function calculateLST(date: Date, longitude: number): number {
  const gmst = calculateGMST(date);
  const lst = gmst + (longitude / 15.0);
  
  // Normalize to 0-24 hours
  let normalizedLst = lst % 24;
  if (normalizedLst < 0) normalizedLst += 24;
  
  return normalizedLst;
}

/**
 * Convert equatorial coordinates (RA, Dec) to horizontal coordinates (Alt, Az)
 * @param ra Right Ascension in hours
 * @param dec Declination in degrees
 * @param lst Local Sidereal Time in hours
 * @param lat Observer's latitude in degrees
 */
export function equatorialToHorizontal(
  ra: number,
  dec: number,
  lst: number,
  lat: number
): HorizontalCoords {
  // Convert to radians
  const decRad = (dec * Math.PI) / 180;
  const latRad = (lat * Math.PI) / 180;
  
  // Calculate Hour Angle in degrees
  let ha = (lst - ra) * 15.0; // Convert hours to degrees
  const haRad = (ha * Math.PI) / 180;
  
  // Calculate altitude
  const sinAlt = Math.sin(decRad) * Math.sin(latRad) + 
                 Math.cos(decRad) * Math.cos(latRad) * Math.cos(haRad);
  const alt = Math.asin(sinAlt);
  const altitude = (alt * 180) / Math.PI;
  
  // Calculate azimuth
  const cosAlt = Math.cos(alt);
  const sinAz = -(Math.cos(decRad) * Math.sin(haRad)) / cosAlt;
  const cosAz = (Math.sin(decRad) - Math.sin(alt) * Math.sin(latRad)) / 
                (cosAlt * Math.cos(latRad));
  
  let azimuth = Math.atan2(sinAz, cosAz) * 180 / Math.PI;
  
  // Normalize azimuth to 0-360 degrees (North = 0, East = 90)
  if (azimuth < 0) azimuth += 360;
  
  return {
    altitude,
    azimuth,
    isAboveHorizon: altitude > 0
  };
}

/**
 * Check if a star is circumpolar at a given latitude
 * Northern Hemisphere: dec > 90° - lat
 * Southern Hemisphere: dec < -90° + lat
 */
export function isCircumpolar(dec: number, lat: number): boolean {
  if (lat >= 0) {
    // Northern Hemisphere
    return dec > (90 - lat);
  } else {
    // Southern Hemisphere
    return dec < (-90 + lat);
  }
}

/**
 * Check if a star never rises at a given latitude
 * Northern Hemisphere: dec < -90° + lat
 * Southern Hemisphere: dec > 90° - lat
 */
export function neverRises(dec: number, lat: number): boolean {
  if (lat >= 0) {
    // Northern Hemisphere
    return dec < (-90 + lat);
  } else {
    // Southern Hemisphere
    return dec > (90 - lat);
  }
}

/**
 * Get the circumpolar declination threshold for a given latitude
 */
export function getCircumpolarThreshold(lat: number): number {
  return 90 - Math.abs(lat);
}

/**
 * Convert horizontal coordinates (Alt, Az) to Cartesian coordinates on unit sphere
 * Useful for positioning objects in 3D scene
 */
export function horizontalToCartesian(alt: number, az: number, radius: number = 1) {
  const altRad = (alt * Math.PI) / 180;
  const azRad = (az * Math.PI) / 180;
  
  // In Three.js: Y is up, X is east, Z is south (from viewer)
  // Azimuth: 0° = North, 90° = East, 180° = South, 270° = West
  const x = radius * Math.cos(altRad) * Math.sin(azRad);
  const y = radius * Math.sin(altRad);
  const z = -radius * Math.cos(altRad) * Math.cos(azRad);
  
  return { x, y, z };
}

/**
 * Convert equatorial coordinates (RA, Dec) to Cartesian on celestial sphere
 * For visualization purposes (not tied to observer location)
 */
export function equatorialToCartesian(ra: number, dec: number, radius: number = 1) {
  const raRad = (ra * 15 * Math.PI) / 180;  // Convert hours to degrees to radians
  const decRad = (dec * Math.PI) / 180;
  
  // Celestial sphere coordinates
  const x = radius * Math.cos(decRad) * Math.cos(raRad);
  const y = radius * Math.sin(decRad);
  const z = radius * Math.cos(decRad) * Math.sin(raRad);
  
  return { x, y, z };
}

/**
 * Calculate the Sun's position (RA, Dec) for a given date
 * Simplified calculation using mean longitude
 */
export function getSunPosition(date: Date, latitude: number, longitude: number): HorizontalCoords {
  const jd = dateToJulian(date);
  const n = jd - 2451545.0; // Days since J2000.0
  
  // Mean longitude of the Sun (simplified)
  const L = (280.460 + 0.9856474 * n) % 360;
  
  // Mean anomaly
  const g = ((357.528 + 0.9856003 * n) % 360) * Math.PI / 180;
  
  // Ecliptic longitude
  const lambda = (L + 1.915 * Math.sin(g) + 0.020 * Math.sin(2 * g)) % 360;
  
  // Obliquity of the ecliptic
  const epsilon = 23.439 - 0.0000004 * n;
  const epsilonRad = epsilon * Math.PI / 180;
  const lambdaRad = lambda * Math.PI / 180;
  
  // Convert to equatorial coordinates
  const raRad = Math.atan2(Math.cos(epsilonRad) * Math.sin(lambdaRad), Math.cos(lambdaRad));
  const decRad = Math.asin(Math.sin(epsilonRad) * Math.sin(lambdaRad));
  
  const ra = (raRad * 180 / Math.PI) / 15; // Convert to hours
  const dec = decRad * 180 / Math.PI;
  
  // Convert to horizontal coordinates
  const lst = calculateLST(date, longitude);
  return equatorialToHorizontal(ra, dec, lst, latitude);
}

