import type { GridPoint } from './iso';
import type { PlayerState } from './player';
import type { ZoneMap } from './world';

export interface VehicleEntity {
  id: string;
  laneCol: number;
  row: number;
  speed: number;
  direction: 1 | -1;
  halfWidth: number;
  halfLength: number;
  colorInt: number;
}

export interface VehicleStepResult {
  vehicles: VehicleEntity[];
  hitPlayer: boolean;
  knockbackPos: GridPoint | null;
}

export function createRoadVehicles(): VehicleEntity[] {
  return [
    {
      id: 'car_south_1',
      laneCol: 12.2,
      row: 3,
      speed: 4.8,
      direction: 1,
      halfWidth: 0.95,
      halfLength: 1.35,
      colorInt: 0x8f4c3f,
    },
    {
      id: 'car_south_2',
      laneCol: 12.2,
      row: 18,
      speed: 4.8,
      direction: 1,
      halfWidth: 0.95,
      halfLength: 1.35,
      colorInt: 0x62736d,
    },
    {
      id: 'car_north_1',
      laneCol: 17.2,
      row: 24,
      speed: 5.4,
      direction: -1,
      halfWidth: 0.95,
      halfLength: 1.4,
      colorInt: 0x4d5f78,
    },
    {
      id: 'car_north_2',
      laneCol: 17.2,
      row: 9,
      speed: 5.4,
      direction: -1,
      halfWidth: 0.95,
      halfLength: 1.4,
      colorInt: 0xa48c58,
    },
  ];
}

export function stepVehicles(
  vehicles: readonly VehicleEntity[],
  zone: ZoneMap,
  player: PlayerState,
  dtSeconds: number,
): VehicleStepResult {
  const dt = Number.isFinite(dtSeconds) ? Math.max(0, Math.min(dtSeconds, 0.1)) : 0;
  const minRow = -2;
  const maxRow = zone.height + 2;
  const span = maxRow - minRow;
  const playerHasValidPos = Number.isFinite(player.col) && Number.isFinite(player.row);
  const minSafeRow = Math.min(3, Math.floor(zone.height / 2));
  const maxSafeRow = Math.max(minSafeRow, zone.height - 3);

  let hitPlayer = false;
  let knockbackPos: GridPoint | null = null;

  const nextVehicles = vehicles.map((v) => {
    let row = v.row + v.direction * v.speed * dt;
    if (span > 0 && Number.isFinite(row)) {
      while (row > maxRow) row -= span;
      while (row < minRow) row += span;
    }

    if (playerHasValidPos) {
      const hitCol = Math.abs(player.col - v.laneCol) <= v.halfWidth;
      const hitRow = Math.abs(player.row - row) <= v.halfLength;
      if (hitCol && hitRow) {
        hitPlayer = true;
        // Push cat onto nearest safe shoulder or median strip
        knockbackPos = {
          col: v.direction === 1 ? 9.5 : 14.8,
          row: Math.max(minSafeRow, Math.min(maxSafeRow, player.row)),
        };
      }
    }

    return { ...v, row };
  });

  return {
    vehicles: nextVehicles,
    hitPlayer,
    knockbackPos,
  };
}
