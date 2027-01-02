import { describe, expect, it } from 'vitest';
import {
  findNearestInteractable,
  findTriggeredExit,
  getZone,
  isInCover,
  isPositionWalkable,
  isTileWalkable,
} from '../world';

describe('world zones', () => {
  it('defines camp (26x26) and forest (32x32) with valid walkable spawns', () => {
    const camp = getZone('camp');
    const forest = getZone('forest');

    expect(camp.width).toBe(26);
    expect(camp.height).toBe(26);
    expect(forest.width).toBe(32);
    expect(forest.height).toBe(32);

    expect(camp.tiles.length).toBe(26);
    expect(camp.tiles[0].length).toBe(26);
    expect(forest.tiles.length).toBe(32);
    expect(forest.tiles[0].length).toBe(32);

    expect(isPositionWalkable(camp, camp.spawn.col, camp.spawn.row)).toBe(true);
    expect(isPositionWalkable(forest, forest.spawn.col, forest.spawn.row)).toBe(true);
  });

  it('keeps perimeter cave walls and water non-walkable', () => {
    const camp = getZone('camp');
    const forest = getZone('forest');

    expect(isTileWalkable(camp, 0, 0)).toBe(false);
    expect(isTileWalkable(camp, -1, 5)).toBe(false);
    expect(isTileWalkable(camp, camp.width, 5)).toBe(false);

    // Find at least one water tile in forest and verify it blocks movement
    let waterTileFound = false;
    for (let row = 0; row < forest.height; row += 1) {
      for (let col = 0; col < forest.width; col += 1) {
        if (forest.tiles[row][col] === 'water') {
          waterTileFound = true;
          expect(isTileWalkable(forest, col, row)).toBe(false);
        }
      }
    }
    expect(waterTileFound).toBe(true);
  });

  it('lands every exit safely on a walkable tile outside destination exit triggers', () => {
    const zones = [
      getZone('camp'),
      getZone('forest'),
      getZone('river'),
      getZone('meadow'),
      getZone('road'),
    ];

    for (const zone of zones) {
      expect(zone.width).toBeGreaterThanOrEqual(25);
      expect(zone.height).toBeGreaterThanOrEqual(25);
      expect(isPositionWalkable(zone, zone.spawn.col, zone.spawn.row)).toBe(true);
      expect(zone.exits.length).toBeGreaterThan(0);
      for (const exit of zone.exits) {
        const targetZone = getZone(exit.targetZone);
        expect(isPositionWalkable(targetZone, exit.targetCol, exit.targetRow)).toBe(true);
        expect(findTriggeredExit(targetZone, exit.targetCol, exit.targetRow)).toBeNull();
      }
    }
  });

  it('detects cover near bushes and finds nearest interactables', () => {
    const camp = getZone('camp');
    const bush = camp.props.find((p) => p.providesCover);
    expect(bush).toBeDefined();
    expect(isInCover(camp, bush!.col, bush!.row)).toBe(true);
    expect(isInCover(camp, camp.spawn.col, camp.spawn.row)).toBe(false);
    // Symmetric cover bounds around an isolated bush (col, row)
    const isolatedBush = camp.props.find(
      (p) =>
        p.providesCover &&
        camp.props.every(
          (other) =>
            other === p ||
            !other.providesCover ||
            Math.hypot(other.col - p.col, other.row - p.row) > 2.5,
        ),
    );
    expect(isolatedBush).toBeDefined();
    expect(isInCover(camp, isolatedBush!.col + 0.9, isolatedBush!.row)).toBe(false);
    expect(isInCover(camp, isolatedBush!.col - 0.9, isolatedBush!.row)).toBe(false);
    expect(isInCover(camp, isolatedBush!.col + 1.0, isolatedBush!.row + 1.0)).toBe(false);
    expect(isInCover(camp, isolatedBush!.col - 1.0, isolatedBush!.row - 1.0)).toBe(false);

    const bed = camp.interactables.find((i) => i.kind === 'moss_bed');
    expect(bed).toBeDefined();
    expect(findNearestInteractable(camp, bed!.col, bed!.row)?.id).toBe(bed!.id);
  });

  it('guards NaN/Infinity inputs safely and resolves border zone to road', () => {
    const camp = getZone('camp');
    expect(isTileWalkable(camp, Number.NaN, 5)).toBe(false);
    expect(isTileWalkable(camp, 5, Number.POSITIVE_INFINITY)).toBe(false);
    expect(isPositionWalkable(camp, Number.NaN, 5)).toBe(false);
    expect(isPositionWalkable(camp, camp.spawn.col, camp.spawn.row, -1)).toBe(false);
    expect(isInCover(camp, Number.NaN, 5)).toBe(false);
    expect(findNearestInteractable(camp, Number.NaN, 5)).toBeNull();
    expect(findTriggeredExit(camp, Number.NaN, 5)).toBeNull();

    const border = getZone('border');
    expect(border.id).toBe('road');
  });
});
