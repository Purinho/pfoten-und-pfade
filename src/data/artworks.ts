import type { HerbId, PredatorKind, ZoneId } from '../engine';

export type ArtworkCategory = 'herbs' | 'predators' | 'cats' | 'zones';

export const AVAILABLE_HERB_ARTWORKS: ReadonlySet<string> = new Set([
  'burdock',
  'sorrel',
  'horsetail',
  'catmint',
  'willow_bark',
  'star_herb',
]);
export const AVAILABLE_PREDATOR_ARTWORKS: ReadonlySet<string> = new Set([
  'fox',
  'badger',
  'dog',
  'kit_sparring',
]);
export const AVAILABLE_CAT_ARTWORKS: ReadonlySet<string> = new Set([
  'player_cat',
  'mentor_silberstreif',
  'stray_nebelpfote',
  'stray_birkenschweif',
  'stray_schilfherz',
  'stray_felskrall',
  'stray_eichenfell',
  'kit_portrait',
]);
export const AVAILABLE_ZONE_ARTWORKS: ReadonlySet<string> = new Set([
  'camp',
  'forest',
  'river',
  'meadow',
  'road',
  'border',
]);

function getDefaultBaseUrl(): string {
  try {
    const env = (import.meta as ImportMeta & { env?: { BASE_URL?: string } }).env;
    return env?.BASE_URL ?? '/';
  } catch {
    return '/';
  }
}

export function normalizeBaseUrl(baseUrl?: string): string {
  const raw = (baseUrl ?? getDefaultBaseUrl()).trim();
  if (raw.length === 0) {
    return '/';
  }
  return raw.endsWith('/') ? raw : `${raw}/`;
}

export function resolveArtworkUrl(
  category: ArtworkCategory,
  id: string,
  available: ReadonlySet<string>,
  baseUrl?: string,
): string | null {
  if (!id || !available.has(id)) {
    return null;
  }
  return `${normalizeBaseUrl(baseUrl)}artworks/${category}/${id}.jpg`;
}

export function normalizeCatPortraitId(catId: string): string {
  if (catId.startsWith('comp_grad_')) {
    return 'kit_portrait';
  }
  if (catId.startsWith('comp_')) {
    return catId.slice('comp_'.length);
  }
  return catId;
}

export function getHerbArtworkUrl(herbId: HerbId): string | null {
  return resolveArtworkUrl('herbs', herbId, AVAILABLE_HERB_ARTWORKS);
}

export function getPredatorArtworkUrl(
  predatorKind: PredatorKind | 'kit_sparring',
): string | null {
  return resolveArtworkUrl('predators', predatorKind, AVAILABLE_PREDATOR_ARTWORKS);
}

export function getCatArtworkUrl(catId: string): string | null {
  const normalizedId = normalizeCatPortraitId(catId);
  return resolveArtworkUrl('cats', normalizedId, AVAILABLE_CAT_ARTWORKS);
}

export function getZoneArtworkUrl(zoneId: ZoneId): string | null {
  return resolveArtworkUrl('zones', zoneId, AVAILABLE_ZONE_ARTWORKS);
}
