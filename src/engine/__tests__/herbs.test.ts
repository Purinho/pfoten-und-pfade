import { describe, expect, it } from 'vitest';
import {
  HERB_CATALOG,
  createInitialHerbInventory,
  createZoneHerbNodes,
  findNearestHerbNode,
  getHerbDefinition,
} from '../herbs';
import { getZone, isPositionWalkable } from '../world';

describe('herbs catalog and world nodes', () => {
  it('contains all 6 herbs including rare star_herb', () => {
    expect(HERB_CATALOG.length).toBe(6);
    const star = getHerbDefinition('star_herb');
    expect(star.name).toBe('Sternenkraut');
    expect(star.rare).toBe(true);

    const inv = createInitialHerbInventory();
    expect(Object.keys(inv).length).toBe(6);
    expect(Object.values(inv).every((count) => count === 0)).toBe(true);
  });

  it('spawns walkable herb nodes in forest and none in camp', () => {
    const camp = getZone('camp');
    const forest = getZone('forest');

    expect(createZoneHerbNodes(camp)).toEqual([]);

    const nodes = createZoneHerbNodes(forest);
    expect(nodes.length).toBeGreaterThanOrEqual(6);
    for (const node of nodes) {
      expect(isPositionWalkable(forest, node.col, node.row)).toBe(true);
    }

    const first = nodes[0];
    expect(findNearestHerbNode(nodes, first.col, first.row)?.id).toBe(first.id);
    const harvested = nodes.map((n, i) => (i === 0 ? { ...n, harvested: true } : n));
    expect(findNearestHerbNode(harvested, first.col, first.row, 0.5)).toBeNull();
  });

  it('spawns walkable nodes across all outer biomes and gates rare star_herb', () => {
    const seenHerbs = new Set<string>();
    for (const zoneId of ['forest', 'river', 'meadow', 'road'] as const) {
      const zone = getZone(zoneId);
      const nodes = createZoneHerbNodes(zone);
      expect(nodes.length).toBeGreaterThan(0);
      for (const node of nodes) {
        expect(isPositionWalkable(zone, node.col, node.row)).toBe(true);
        seenHerbs.add(node.herbId);
      }
    }
    expect(seenHerbs.size).toBe(6);

    const river = getZone('river');
    const withStar = createZoneHerbNodes(river, { includeStarHerb: true });
    const withoutStar = createZoneHerbNodes(river, { includeStarHerb: false });
    expect(withStar.some((n) => n.herbId === 'star_herb')).toBe(true);
    expect(withoutStar.some((n) => n.herbId === 'star_herb')).toBe(false);

    // NaN / negative radius safety
    expect(findNearestHerbNode(withStar, Number.NaN, 10)).toBeNull();
    expect(findNearestHerbNode(withStar, 10, 10, -1)).toBeNull();
  });

  it('never spawns herb nodes on river_water or road_asphalt tiles', () => {
    for (const zoneId of ['river', 'road'] as const) {
      const zone = getZone(zoneId);
      const nodes = createZoneHerbNodes(zone);
      for (const node of nodes) {
        const tile = zone.tiles[Math.floor(node.row)]?.[Math.floor(node.col)];
        expect(tile).not.toBe('river_water');
        expect(tile).not.toBe('road_asphalt');
      }
    }
  });
});
