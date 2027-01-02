import type { Season, ZoneId } from './types';

export type BorderPointId = 'meadow_border' | 'road_border' | 'river_border';

export interface BorderPoint {
  id: BorderPointId;
  zoneId: ZoneId;
  col: number;
  row: number;
  label: string;
  daysSinceMarked: number;
}

export interface TerritoryState {
  borderPoints: BorderPoint[];
  isSummerStorm: boolean;
  stormSurvivedCount: number;
  markedTodayIds: BorderPointId[];
}

export const PATROL_CYCLE_DAYS = 3;

export function createInitialTerritoryState(): TerritoryState {
  return {
    borderPoints: [
      {
        id: 'meadow_border',
        zoneId: 'meadow',
        col: 18,
        row: 9,
        label: 'Grenzpunkt Wiese',
        daysSinceMarked: 0,
      },
      {
        id: 'road_border',
        zoneId: 'road',
        col: 25,
        row: 14,
        label: 'Grenzpunkt Straße',
        daysSinceMarked: 0,
      },
      {
        id: 'river_border',
        zoneId: 'river',
        col: 19,
        row: 23,
        label: 'Grenzpunkt Fluss',
        daysSinceMarked: 0,
      },
    ],
    isSummerStorm: false,
    stormSurvivedCount: 0,
    markedTodayIds: [],
  };
}

export function canLeaveCamp(territory: TerritoryState): boolean {
  return !territory.isSummerStorm;
}

export function markBorderPoint(
  territory: TerritoryState,
  pointId: BorderPointId,
): { territory: TerritoryState; allThreeMarkedToday: boolean } {
  const exists = territory.borderPoints.some((bp) => bp.id === pointId);
  if (!exists) {
    return {
      territory,
      allThreeMarkedToday:
        territory.borderPoints.length > 0 &&
        territory.markedTodayIds.length >= territory.borderPoints.length,
    };
  }

  const borderPoints = territory.borderPoints.map((bp) =>
    bp.id === pointId ? { ...bp, daysSinceMarked: 0 } : bp,
  );
  const markedTodayIds = territory.markedTodayIds.includes(pointId)
    ? territory.markedTodayIds
    : [...territory.markedTodayIds, pointId];

  return {
    territory: {
      ...territory,
      borderPoints,
      markedTodayIds,
    },
    allThreeMarkedToday:
      borderPoints.length > 0 &&
      markedTodayIds.length >= borderPoints.length,
  };
}

export function findNearestBorderPoint(
  territory: TerritoryState,
  zoneId: ZoneId,
  col: number,
  row: number,
  radius: number = 1.9,
): BorderPoint | null {
  if (
    !Number.isFinite(col) ||
    !Number.isFinite(row) ||
    !Number.isFinite(radius) ||
    radius < 0
  ) {
    return null;
  }
  let best: BorderPoint | null = null;
  let bestDist = Number.POSITIVE_INFINITY;

  for (const bp of territory.borderPoints) {
    if (bp.zoneId !== zoneId) continue;
    const dist = Math.hypot(col - bp.col, row - bp.row);
    if (dist <= radius && dist < bestDist) {
      best = bp;
      bestDist = dist;
    }
  }

  return best;
}

export function advanceTerritoryDay(
  territory: TerritoryState,
  nextSeason: Season,
  nextDay: number,
): {
  territory: TerritoryState;
  stormStarted: boolean;
  stormEnded: boolean;
  overdueCount: number;
} {
  const safeDay = Number.isFinite(nextDay) ? Math.floor(nextDay) : 1;
  const borderPoints = territory.borderPoints.map((bp) => ({
    ...bp,
    daysSinceMarked: bp.daysSinceMarked + 1,
  }));
  const overdueCount = borderPoints.filter(
    (bp) => bp.daysSinceMarked >= PATROL_CYCLE_DAYS,
  ).length;

  const wasStorm = territory.isSummerStorm;
  // Per backlog.md: storms occur ONLY in summer!
  const isSummerStorm = nextSeason === 'summer' && safeDay % 4 === 0;
  const stormSurvivedCount = wasStorm
    ? territory.stormSurvivedCount + 1
    : territory.stormSurvivedCount;

  return {
    territory: {
      borderPoints,
      isSummerStorm,
      stormSurvivedCount,
      markedTodayIds: [],
    },
    stormStarted: !wasStorm && isSummerStorm,
    stormEnded: wasStorm && !isSummerStorm,
    overdueCount,
  };
}
