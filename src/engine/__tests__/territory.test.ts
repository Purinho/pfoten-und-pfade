import { describe, expect, it } from 'vitest';
import {
  PATROL_CYCLE_DAYS,
  advanceTerritoryDay,
  canLeaveCamp,
  createInitialTerritoryState,
  findNearestBorderPoint,
  markBorderPoint,
  type BorderPointId,
} from '../territory';
import { getZone, isPositionWalkable } from '../world';

describe('territory patrol and summer-only storms', () => {
  it('tracks 3 border markers and triggers storms only in summer', () => {
    let terr = createInitialTerritoryState();
    expect(terr.borderPoints.length).toBe(3);

    // Non-summer seasons never trigger storms (backlog.md)
    for (const season of ['spring', 'autumn', 'winter'] as const) {
      for (const day of [4, 8, 12, 16, 20]) {
        const res = advanceTerritoryDay(terr, season, day);
        expect(res.territory.isSummerStorm).toBe(false);
      }
    }

    // Summer day divisible by 4 triggers storm
    const storm = advanceTerritoryDay(terr, 'summer', 12);
    expect(storm.territory.isSummerStorm).toBe(true);
    expect(storm.stormStarted).toBe(true);

    const calm = advanceTerritoryDay(storm.territory, 'summer', 13);
    expect(calm.territory.isSummerStorm).toBe(false);
    expect(calm.stormEnded).toBe(true);
    expect(calm.territory.stormSurvivedCount).toBe(1);

    // Patrol overdue check after PATROL_CYCLE_DAYS
    let overdue = terr;
    for (let i = 0; i < PATROL_CYCLE_DAYS; i += 1) {
      overdue = advanceTerritoryDay(overdue, 'spring', i + 2).territory;
    }
    expect(overdue.borderPoints.every((bp) => bp.daysSinceMarked >= PATROL_CYCLE_DAYS)).toBe(true);

    // Marking all 3 in one day
    overdue = markBorderPoint(overdue, 'meadow_border').territory;
    overdue = markBorderPoint(overdue, 'road_border').territory;
    const done = markBorderPoint(overdue, 'river_border');
    expect(done.allThreeMarkedToday).toBe(true);
  });

  it('enforces camp lockout during summer storms and validates border points', () => {
    const terr = createInitialTerritoryState();
    expect(canLeaveCamp(terr)).toBe(true);

    const storm = advanceTerritoryDay(terr, 'summer', 20);
    expect(storm.territory.isSummerStorm).toBe(true);
    expect(canLeaveCamp(storm.territory)).toBe(false);

    // Storm ending on autumn transition increments stormSurvivedCount
    const autumn = advanceTerritoryDay(storm.territory, 'autumn', 21);
    expect(autumn.territory.isSummerStorm).toBe(false);
    expect(autumn.stormEnded).toBe(true);
    expect(autumn.territory.stormSurvivedCount).toBe(1);
    expect(canLeaveCamp(autumn.territory)).toBe(true);

    // Rejects unknown border point id
    const invalidMark = markBorderPoint(terr, 'unknown_border' as BorderPointId);
    expect(invalidMark.territory.markedTodayIds.length).toBe(0);
    expect(invalidMark.allThreeMarkedToday).toBe(false);

    // All 3 border points sit on walkable positions in their zones
    for (const bp of terr.borderPoints) {
      const zone = getZone(bp.zoneId);
      expect(isPositionWalkable(zone, bp.col, bp.row)).toBe(true);
      expect(findNearestBorderPoint(terr, bp.zoneId, bp.col, bp.row)?.id).toBe(bp.id);
    }

    // NaN safety on findNearestBorderPoint
    expect(findNearestBorderPoint(terr, 'meadow', Number.NaN, 9)).toBeNull();
    expect(findNearestBorderPoint(terr, 'meadow', 18, 9, -1)).toBeNull();

    // Empty borderPoints never reports allThreeMarkedToday = true
    const emptyTerr = { ...terr, borderPoints: [], markedTodayIds: [] };
    expect(markBorderPoint(emptyTerr, 'meadow_border').allThreeMarkedToday).toBe(false);

    // Float day is floored before % 4 === 0 storm check
    const floatStorm = advanceTerritoryDay(terr, 'summer', 12.6);
    expect(floatStorm.territory.isSummerStorm).toBe(true);
    expect(floatStorm.stormStarted).toBe(true);
  });
});
