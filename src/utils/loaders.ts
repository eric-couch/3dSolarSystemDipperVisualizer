/**
 * Utility functions for loading JSON data files
 */

export async function loadJSON<T>(path: string): Promise<T> {
  try {
    const response = await fetch(path);
    if (!response.ok) {
      throw new Error(`Failed to load ${path}: ${response.statusText}`);
    }
    return await response.json() as T;
  } catch (error) {
    console.error(`Error loading JSON from ${path}:`, error);
    throw error;
  }
}

export interface StarData {
  id: number;
  name: string;
  commonName: string;
  ra: number;
  dec: number;
  mag: number;
  constellation: string;
}

export interface ConstellationData {
  name: string;
  commonName: string;
  lines: number[][];
}

export interface ConstellationFile {
  constellations: ConstellationData[];
}

/**
 * Load star catalog from JSON file
 */
export async function loadStarCatalog(): Promise<StarData[]> {
  const basePath = import.meta.env.BASE_URL || '/';
  return loadJSON<StarData[]>(`${basePath}sky/starCatalog.json`);
}

/**
 * Load constellation lines from JSON file
 */
export async function loadConstellationLines(): Promise<ConstellationData[]> {
  const basePath = import.meta.env.BASE_URL || '/';
  const data = await loadJSON<ConstellationFile>(`${basePath}sky/constellationLines.json`);
  return data.constellations;
}
