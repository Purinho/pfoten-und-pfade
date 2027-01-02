import { describe, expect, it } from 'vitest';
import {
  MAX_MOUTH_PREY,
  POUNCE_RANGE,
  POUNCE_STAMINA_COST,
  attemptPounce,
  createForestPrey,
  stepPrey,
} from '../hunting';
import { createInitialPlayerState } from '../player';
import { getZone } from '../world';

describe('hunting and prey simulation', () => {
  it('raises alert faster when upright moving than crouching, and decays when hidden in cover', () => {
    const forest = getZone('forest');
    const prey = createForestPrey(forest);
    const target = prey[0];

    const uprightPlayer = {
      ...createInitialPlayerState(forest),
      col: target.col - 2.2,
      row: target.row,
      isMoving: true,
      isCrouching: false,
      inCover: false,
    };
    const crouchedPlayer = {
      ...uprightPlayer,
      isCrouching: true,
    };
    const coverPlayer = {
      ...uprightPlayer,
      isCrouching: true,
      inCover: true,
    };

    const uprightRes = stepPrey([target], forest, uprightPlayer, 0.1, 1);
    const crouchRes = stepPrey([target], forest, crouchedPlayer, 0.1, 1);
    const coverRes = stepPrey(
      [{ ...target, alertLevel: 0.5 }],
      forest,
      coverPlayer,
      0.1,
      1,
    );

    expect(uprightRes.prey[0].alertLevel).toBeGreaterThan(crouchRes.prey[0].alertLevel);
    expect(coverRes.prey[0].alertLevel).toBeLessThan(0.5);
  });

  it('catches prey on stealth pounce and enforces MAX_MOUTH_PREY = 3 and stamina cost', () => {
    const forest = getZone('forest');
    const prey = createForestPrey(forest);
    const target = prey[0];

    const hunter = {
      ...createInitialPlayerState(forest),
      col: target.col - 1.0,
      row: target.row,
      isCrouching: true,
      stamina: 50,
    };

    const caught = attemptPounce(hunter, prey, target.id, 0);
    expect(caught.caught).toBe(true);
    expect(caught.reason).toBe('caught');
    expect(caught.nextStamina).toBe(50 - POUNCE_STAMINA_COST);
    expect(caught.prey.find((p) => p.id === target.id)?.behavior).toBe('caught');

    const full = attemptPounce(hunter, prey, target.id, MAX_MOUTH_PREY);
    expect(full.caught).toBe(false);
    expect(full.reason).toBe('mouth_full');
    expect(full.nextStamina).toBe(50);

    const tired = attemptPounce({ ...hunter, stamina: 5 }, prey, target.id, 0);
    expect(tired.caught).toBe(false);
    expect(tired.reason).toBe('no_stamina');
  });

  it('misses when rushing an alerted prey and spooks it into fleeing', () => {
    const forest = getZone('forest');
    const prey = createForestPrey(forest);
    const target = { ...prey[0], alertLevel: 0.9 };
    const hunter = {
      ...createInitialPlayerState(forest),
      col: target.col - 1.7,
      row: target.row,
      isCrouching: false,
      stamina: 50,
    };

    const missed = attemptPounce(hunter, [target], target.id, 0);
    expect(missed.caught).toBe(false);
    expect(missed.reason).toBe('missed');
    expect(missed.prey[0].behavior).toBe('fleeing');
  });

  it('rejects out-of-range pounces without spending stamina or spooking prey', () => {
    const forest = getZone('forest');
    const prey = createForestPrey(forest);
    const target = prey[0];
    const hunter = {
      ...createInitialPlayerState(forest),
      col: target.col - (POUNCE_RANGE + 1.5),
      row: target.row,
      isCrouching: true,
      stamina: 50,
    };

    const res = attemptPounce(hunter, prey, target.id, 0);
    expect(res.caught).toBe(false);
    expect(res.reason).toBe('out_of_range');
    expect(res.nextStamina).toBe(50);
    expect(res.prey.find((p) => p.id === target.id)?.behavior).toBe('idle');
  });

  it('respawns caught and fleeing prey for unlimited retries (F4.5) and away from camping player', () => {
    const forest = getZone('forest');
    const target = createForestPrey(forest)[0];
    const campingPlayer = {
      ...createInitialPlayerState(forest),
      col: target.homeCol,
      row: target.homeRow,
      isCrouching: true,
      inCover: true,
    };

    // Caught prey respawns after timer expires
    let caughtList = [{ ...target, behavior: 'caught' as const, stateTimer: 0.05 }];
    const respawnCaught = stepPrey(caughtList, forest, campingPlayer, 0.1, 10);
    expect(respawnCaught.prey[0].behavior).toBe('idle');
    expect(respawnCaught.prey[0].alertLevel).toBe(0);
    expect(
      Math.hypot(
        respawnCaught.prey[0].col - campingPlayer.col,
        respawnCaught.prey[0].row - campingPlayer.row,
      ),
    ).toBeGreaterThanOrEqual(2.5);

    // Fleeing prey also respawns so retries are unlimited
    let fleeingList = [{ ...target, behavior: 'fleeing' as const, stateTimer: 0.05, alertLevel: 1 }];
    const respawnFleeing = stepPrey(fleeingList, forest, campingPlayer, 0.1, 12);
    expect(respawnFleeing.prey[0].behavior).toBe('idle');
    expect(respawnFleeing.prey[0].alertLevel).toBe(0);
  });

  it('calms alert prey back to idle when alertLevel drops below 0.2 and handles NaN inputs', () => {
    const forest = getZone('forest');
    const target = {
      ...createForestPrey(forest)[0],
      behavior: 'alert' as const,
      alertLevel: 0.21,
      stateTimer: 5,
    };
    const hiddenPlayer = {
      ...createInitialPlayerState(forest),
      col: target.col - 2,
      row: target.row,
      isCrouching: true,
      inCover: true,
    };

    const calmed = stepPrey([target], forest, hiddenPlayer, 0.1, 1);
    expect(calmed.prey[0].alertLevel).toBeLessThanOrEqual(0.2);
    expect(calmed.prey[0].behavior).toBe('idle');

    // NaN dt / elapsed should not poison prey state
    const nanSafe = stepPrey([target], forest, hiddenPlayer, Number.NaN, Number.NaN);
    expect(Number.isFinite(nanSafe.prey[0].alertLevel)).toBe(true);
    expect(Number.isFinite(nanSafe.prey[0].col)).toBe(true);
    expect(Number.isFinite(nanSafe.prey[0].row)).toBe(true);

    // NaN mouthPrey / stamina in attemptPounce (within POUNCE_RANGE)
    const nanPounce = attemptPounce(
      { ...hiddenPlayer, col: target.col - 1.0, stamina: Number.NaN },
      [target],
      target.id,
      Number.NaN,
    );
    expect(nanPounce.reason).toBe('no_stamina');
    expect(nanPounce.nextStamina).toBe(0);
  });

  it('returns empty prey list outside forest and does not mutate input arrays', () => {
    expect(createForestPrey(getZone('camp'))).toEqual([]);
    const forest = getZone('forest');
    const prey = createForestPrey(forest);
    const snapshot = JSON.stringify(prey);
    const hunter = {
      ...createInitialPlayerState(forest),
      col: prey[0].col - 1,
      row: prey[0].row,
      isCrouching: true,
      stamina: 50,
    };
    stepPrey(prey, forest, hunter, 0.1, 1);
    attemptPounce(hunter, prey, prey[0].id, 0);
    expect(JSON.stringify(prey)).toBe(snapshot);
  });

  it('keeps prey spawns on walkable non-water, non-road tiles even when spawn+3 is blocked', () => {
    const forest = getZone('forest');
    const tiles = forest.tiles.map((row) => [...row]);
    // Block every interior tile around all default spawn anchors except one safe tile
    for (let r = 0; r < forest.height; r += 1) {
      for (let c = 0; c < forest.width; c += 1) {
        tiles[r][c] = 'cave_wall';
      }
    }
    tiles[15][10] = 'grass';
    const restrictedForest = {
      ...forest,
      tiles,
      props: [],
      spawn: { col: 10.5, row: 15.5 },
    };
    const prey = createForestPrey(restrictedForest);
    expect(prey.length).toBeGreaterThan(0);
    for (const p of prey) {
      const tile = restrictedForest.tiles[Math.floor(p.row)]?.[Math.floor(p.col)];
      expect(tile).toBe('grass');
    }
  });
});
