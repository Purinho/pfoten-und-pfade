import { describe, expect, it } from 'vitest';
import { createZoneHerbNodes } from '../herbs';
import { findGridPath, resolveScentTarget } from '../pathfinding';
import { getZone, isTileWalkable } from '../world';

describe('pathfinding and scent trail resolution', () => {
  it('finds a walkable A* path from spawn to exit in camp', () => {
    const camp = getZone('camp');
    const exit = camp.exits[0];
    const path = findGridPath(camp, camp.spawn, { col: exit.col, row: exit.row });

    expect(path.length).toBeGreaterThan(3);
    for (const pt of path) {
      expect(isTileWalkable(camp, pt.col, pt.row)).toBe(true);
    }
    const last = path[path.length - 1];
    expect(Math.hypot(last.col - exit.col, last.row - exit.row)).toBeLessThan(1.5);
  });

  it('connects forest spawn to every spawned herb node', () => {
    const forest = getZone('forest');
    const nodes = createZoneHerbNodes(forest);

    for (const node of nodes) {
      const path = findGridPath(forest, forest.spawn, { col: node.col, row: node.row });
      expect(path.length).toBeGreaterThan(0);
    }
  });

  it('routes cross-zone scent targets from camp to forest exit and in-zone in forest', () => {
    const camp = getZone('camp');
    const forest = getZone('forest');
    const forestNodes = createZoneHerbNodes(forest);

    const campTarget = resolveScentTarget(camp, 'burdock', [], camp.spawn);
    expect(campTarget).not.toBeNull();
    expect(campTarget?.isCrossZone).toBe(true);
    expect(campTarget?.label).toBe('Zum Wald');

    const forestTarget = resolveScentTarget(forest, 'burdock', forestNodes, forest.spawn);
    expect(forestTarget).not.toBeNull();
    expect(forestTarget?.isCrossZone).toBe(false);

    const meadowSign = resolveScentTarget(forest, 'catmint', forestNodes, forest.spawn);
    expect(meadowSign?.isCrossZone).toBe(true);
    expect(meadowSign?.label).toBe('Richtung Wiese');

    const riverSign = resolveScentTarget(forest, 'star_herb', forestNodes, forest.spawn);
    expect(riverSign?.isCrossZone).toBe(true);
    expect(riverSign?.label).toBe('Richtung Flussufer');
  });

  it('guards NaN coordinates and routes to remote unharvested herb nodes', () => {
    const forest = getZone('forest');
    expect(findGridPath(forest, { col: Number.NaN, row: 5 }, forest.spawn)).toEqual([]);
    expect(resolveScentTarget(forest, 'burdock', [], { col: Number.NaN, row: 5 })).toBeNull();

    const roadNodes = createZoneHerbNodes(getZone('road'));
    const remoteBurdock = resolveScentTarget(forest, 'burdock', roadNodes, forest.spawn);
    expect(remoteBurdock?.isCrossZone).toBe(true);
    expect(remoteBurdock?.label).toBe('Zur Straße');

    // When all forest burdock are harvested and only forest nodes were passed, route to road exit
    const depletedForestNodes = createZoneHerbNodes(forest).map((n) =>
      n.herbId === 'burdock' ? { ...n, harvested: true } : n,
    );
    const fallbackBurdock = resolveScentTarget(forest, 'burdock', depletedForestNodes, forest.spawn);
    expect(fallbackBurdock?.isCrossZone).toBe(true);
    expect(fallbackBurdock?.label).toBe('Zur Straße');
  });
});
