import { describe, expect, it } from 'vitest';
import { createInitialPlayerState } from '../player';
import { createRoadVehicles, stepVehicles } from '../road';
import { getZone } from '../world';

describe('run-and-pause road vehicles', () => {
  it('moves and wraps vehicles cleanly along both lanes', () => {
    const road = getZone('road');
    const vehicles = createRoadVehicles();
    const player = createInitialPlayerState(road);

    const moved = stepVehicles(vehicles, road, player, 0.1);
    expect(moved.vehicles[0].row).toBeGreaterThan(vehicles[0].row);
    expect(moved.vehicles[2].row).toBeLessThan(vehicles[2].row);
    expect(moved.hitPlayer).toBe(false);

    // Wrap test near bottom edge
    const wrapping = [{ ...vehicles[0], row: road.height + 1.9 }];
    const wrapped = stepVehicles(wrapping, road, player, 0.1);
    expect(wrapped.vehicles[0].row).toBeLessThan(0);
  });

  it('detects collisions on asphalt lanes and keeps the center median safe', () => {
    const road = getZone('road');
    const vehicles = createRoadVehicles();
    const first = vehicles[0];

    const hitPlayer = {
      ...createInitialPlayerState(road),
      col: first.laneCol,
      row: first.row + first.speed * 0.05,
    };
    const collision = stepVehicles([first], road, hitPlayer, 0.05);
    expect(collision.hitPlayer).toBe(true);
    expect(collision.knockbackPos).not.toBeNull();

    const medianPlayer = {
      ...createInitialPlayerState(road),
      col: 14.8,
      row: first.row,
    };
    const safe = stepVehicles(vehicles, road, medianPlayer, 0.05);
    expect(safe.hitPlayer).toBe(false);
  });

  it('guards NaN dtSeconds and non-finite player coordinates safely', () => {
    const road = getZone('road');
    const vehicles = createRoadVehicles();
    const validPlayer = createInitialPlayerState(road);

    const nanDt = stepVehicles(vehicles, road, validPlayer, Number.NaN);
    expect(nanDt.vehicles[0].row).toBe(vehicles[0].row);
    expect(nanDt.hitPlayer).toBe(false);

    const nanPlayer = { ...validPlayer, col: Number.NaN, row: Number.NaN };
    const nanPos = stepVehicles(vehicles, road, nanPlayer, 0.05);
    expect(nanPos.hitPlayer).toBe(false);
    expect(nanPos.knockbackPos).toBeNull();

    // Non-finite vehicle row must not hang wrap loop
    const infVehicles = [
      { ...vehicles[0], row: Number.POSITIVE_INFINITY },
      { ...vehicles[1], row: Number.NEGATIVE_INFINITY },
    ];
    const infResult = stepVehicles(infVehicles, road, validPlayer, 0.05);
    expect(infResult.vehicles.length).toBe(2);
    expect(infResult.hitPlayer).toBe(false);
  });
});
