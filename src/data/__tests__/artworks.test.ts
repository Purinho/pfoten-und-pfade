import { describe, expect, it } from 'vitest';
import {
  AVAILABLE_CAT_ARTWORKS,
  AVAILABLE_HERB_ARTWORKS,
  AVAILABLE_PREDATOR_ARTWORKS,
  AVAILABLE_ZONE_ARTWORKS,
  getCatArtworkUrl,
  getHerbArtworkUrl,
  getPredatorArtworkUrl,
  getZoneArtworkUrl,
  normalizeCatPortraitId,
  resolveArtworkUrl,
} from '../artworks';

describe('artwork fallback registry', () => {
  it('exposes all 24 artworks across herbs, predators, cats, and zones', () => {
    expect(AVAILABLE_HERB_ARTWORKS.size).toBe(6);
    expect(AVAILABLE_PREDATOR_ARTWORKS.size).toBe(4);
    expect(AVAILABLE_CAT_ARTWORKS.size).toBe(8);
    expect(AVAILABLE_ZONE_ARTWORKS.size).toBe(6);

    for (const herbId of [
      'burdock',
      'sorrel',
      'horsetail',
      'catmint',
      'willow_bark',
      'star_herb',
    ] as const) {
      expect(getHerbArtworkUrl(herbId)).toMatch(
        new RegExp(`/artworks/herbs/${herbId}\\.jpg$`),
      );
    }

    for (const predatorId of ['fox', 'badger', 'dog', 'kit_sparring'] as const) {
      expect(getPredatorArtworkUrl(predatorId)).toMatch(
        new RegExp(`/artworks/predators/${predatorId}\\.jpg$`),
      );
    }

    for (const catId of [
      'player_cat',
      'mentor_silberstreif',
      'stray_nebelpfote',
      'stray_birkenschweif',
      'stray_schilfherz',
      'stray_felskrall',
      'stray_eichenfell',
      'kit_portrait',
    ] as const) {
      expect(getCatArtworkUrl(catId)).toMatch(
        new RegExp(`/artworks/cats/${catId}\\.jpg$`),
      );
    }
    expect(getCatArtworkUrl('comp_stray_nebelpfote')).toMatch(
      /\/artworks\/cats\/stray_nebelpfote\.jpg$/,
    );
    expect(getCatArtworkUrl('comp_grad_1')).toMatch(
      /\/artworks\/cats\/kit_portrait\.jpg$/,
    );
    expect(getCatArtworkUrl('unknown_cat')).toBeNull();

    for (const zoneId of [
      'camp',
      'forest',
      'river',
      'meadow',
      'road',
      'border',
    ] as const) {
      expect(getZoneArtworkUrl(zoneId)).toMatch(
        new RegExp(`/artworks/zones/${zoneId}\\.jpg$`),
      );
    }
  });

  it('joins BASE_URL cleanly without double slashes when artwork exists', () => {
    const herbs = new Set(['burdock']);
    expect(resolveArtworkUrl('herbs', 'burdock', herbs, '/')).toBe(
      '/artworks/herbs/burdock.jpg',
    );
    expect(resolveArtworkUrl('herbs', 'burdock', herbs, '/pfoten-und-pfade/')).toBe(
      '/pfoten-und-pfade/artworks/herbs/burdock.jpg',
    );
    expect(resolveArtworkUrl('herbs', 'burdock', herbs, '/pfoten-und-pfade')).toBe(
      '/pfoten-und-pfade/artworks/herbs/burdock.jpg',
    );
    expect(resolveArtworkUrl('herbs', 'missing_id', herbs, '/')).toBeNull();
  });

  it('normalizes companion and graduated kit IDs to base portrait IDs', () => {
    expect(normalizeCatPortraitId('comp_stray_nebelpfote')).toBe('stray_nebelpfote');
    expect(normalizeCatPortraitId('stray_nebelpfote')).toBe('stray_nebelpfote');
    expect(normalizeCatPortraitId('comp_grad_1')).toBe('kit_portrait');
    expect(normalizeCatPortraitId('comp_grad_alpha')).toBe('kit_portrait');
    expect(normalizeCatPortraitId('kit_portrait')).toBe('kit_portrait');
    expect(normalizeCatPortraitId('mentor_silberstreif')).toBe('mentor_silberstreif');
  });
});
