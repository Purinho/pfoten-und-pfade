import { describe, expect, it } from 'vitest';
import {
  createInitialPlayerState,
  screenInputToGridDelta,
  stepPlayer,
  transitionToZone,
  triggerPaddle,
} from '../player';
import { getZone } from '../world';

describe('player movement and zone transitions', () => {
  it('maps screen cardinal inputs to isometric grid deltas accurately', () => {
    expect(screenInputToGridDelta({ x: 0, y: 0 })).toEqual({ col: 0, row: 0 });

    const right = screenInputToGridDelta({ x: 1, y: 0 });
    expect(right.col).toBeGreaterThan(0);
    expect(right.row).toBeLessThan(0);
    expect(Math.hypot(right.col, right.row)).toBeCloseTo(1, 6);

    const down = screenInputToGridDelta({ x: 0, y: 1 });
    expect(down.col).toBeGreaterThan(0);
    expect(down.row).toBeGreaterThan(0);
    expect(Math.hypot(down.col, down.row)).toBeCloseTo(1, 6);
  });

  it('moves slower when crouched and drains stamina', () => {
    const camp = getZone('camp');
    const start = createInitialPlayerState(camp);

    const walkStep = stepPlayer(start, camp, { x: 1, y: -1 }, 0.1);
    const crouchStep = stepPlayer(
      { ...start, isCrouching: true },
      camp,
      { x: 1, y: -1 },
      0.1,
    );

    const walkDist = Math.hypot(
      walkStep.state.col - start.col,
      walkStep.state.row - start.row,
    );
    const crouchDist = Math.hypot(
      crouchStep.state.col - start.col,
      crouchStep.state.row - start.row,
    );

    expect(walkDist).toBeGreaterThan(0);
    expect(crouchDist).toBeGreaterThan(0);
    expect(crouchDist).toBeLessThan(walkDist);
    expect(crouchStep.state.stamina).toBeLessThan(start.stamina);
  });

  it('blocks movement against cave walls and slides along free axes', () => {
    const camp = getZone('camp');
    // Directly beside the north cave wall (row 1 is wall, row 2 is walkable)
    const nearWall = {
      ...createInitialPlayerState(camp),
      col: 10.5,
      row: 2.35,
    };

    // Moving straight into -row should be blocked, while +col should slide
    // In isometric coords: dCol = x + y (+0.8), dRow = y - x (-1.2)
    const stepped = stepPlayer(nearWall, camp, { x: 1, y: -0.2 }, 0.1);
    expect(stepped.state.row).toBeGreaterThanOrEqual(2.26);
    expect(stepped.state.col).toBeGreaterThan(nearWall.col);
  });

  it('transitions cleanly between camp and forest with exit cooldown', () => {
    const camp = getZone('camp');
    const exit = camp.exits[0];
    const start = createInitialPlayerState(camp);

    const moved = transitionToZone(start, exit);
    expect(moved.zoneId).toBe(exit.targetZone);
    expect(moved.col).toBe(exit.targetCol);
    expect(moved.row).toBe(exit.targetRow);
    expect(moved.exitCooldown).toBeGreaterThan(0);

    // Stepping while exitCooldown > 0 should not emit a triggeredExit
    const targetZone = getZone(exit.targetZone);
    const returnExit = targetZone.exits[0];
    const onReturnExit = { ...moved, col: returnExit.col, row: returnExit.row };
    const blocked = stepPlayer(onReturnExit, targetZone, { x: 0, y: 0 }, 0.1);
    expect(blocked.triggeredExit).toBeNull();
  });

  it('detects cover when standing on a bush tile', () => {
    const camp = getZone('camp');
    const bush = camp.props.find((p) => p.providesCover)!;
    const player = {
      ...createInitialPlayerState(camp),
      col: bush.col,
      row: bush.row,
    };

    const result = stepPlayer(player, camp, { x: 0, y: 0 }, 0.05);
    expect(result.state.inCover).toBe(true);
  });

  it('applies river current drift and paddling boost while swimming', () => {
    const river = getZone('river');
    const inRiver = {
      ...createInitialPlayerState(river),
      col: 10,
      row: 13.5,
      isCrouching: true,
      isSwimming: true,
    };

    const drifted = stepPlayer(inRiver, river, { x: 0, y: 0 }, 0.1);
    expect(drifted.state.isSwimming).toBe(true);
    expect(drifted.state.isCrouching).toBe(false);
    expect(drifted.state.col).toBeGreaterThan(inRiver.col);
    expect(drifted.state.stamina).toBeLessThan(inRiver.stamina);

    const paddled = triggerPaddle(drifted.state);
    expect(paddled.paddleBoostTimer).toBeGreaterThan(0);
    expect(paddled.stamina).toBeLessThan(drifted.state.stamina);

    const resisted = stepPlayer(paddled, river, { x: 0, y: 0 }, 0.1);
    const driftDelta = drifted.state.col - inRiver.col;
    const resistedDelta = resisted.state.col - paddled.col;
    expect(resistedDelta).toBeLessThan(driftDelta);

    // Triggering paddle out of water or without stamina is a no-op
    const camp = getZone('camp');
    const dry = createInitialPlayerState(camp);
    expect(triggerPaddle(dry)).toBe(dry);
    const exhaustedSwim = { ...drifted.state, stamina: 0 };
    expect(triggerPaddle(exhaustedSwim)).toBe(exhaustedSwim);
  });

  it('handles road sprint exhaustion cleanly and guards NaN inputs/dt', () => {
    const road = getZone('road');
    const sprinting = {
      ...createInitialPlayerState(road),
      isSprinting: true,
      stamina: 0.5,
    };
    const afterSprint = stepPlayer(sprinting, road, { x: 1, y: -1 }, 0.1);
    expect(afterSprint.state.stamina).toBe(0);
    expect(afterSprint.state.isSprinting).toBe(false);

    // Paused on road recovers stamina faster than normal movement
    const paused = stepPlayer({ ...sprinting, isSprinting: false, stamina: 50 }, road, { x: 0, y: 0 }, 0.1);
    const walking = stepPlayer({ ...sprinting, isSprinting: false, stamina: 50 }, road, { x: 1, y: -1 }, 0.1);
    expect(paused.state.stamina).toBeGreaterThan(walking.state.stamina);

    // NaN/Infinity input & dt safety
    expect(screenInputToGridDelta({ x: Number.NaN, y: 1 })).toEqual({ col: 0, row: 0 });
    expect(screenInputToGridDelta({ x: Number.POSITIVE_INFINITY, y: 0 })).toEqual({ col: 0, row: 0 });
    const nanStep = stepPlayer(createInitialPlayerState(road), road, { x: Number.NaN, y: 0 }, Number.NaN);
    expect(Number.isFinite(nanStep.state.col)).toBe(true);
    expect(Number.isFinite(nanStep.state.row)).toBe(true);
    expect(Number.isFinite(nanStep.state.stamina)).toBe(true);

    // NaN player position must not leave isMoving true
    const nanPosStep = stepPlayer(
      { ...createInitialPlayerState(road), col: Number.NaN, row: Number.NaN },
      road,
      { x: 1, y: 0 },
      0.05,
    );
    expect(nanPosStep.state.isMoving).toBe(false);
  });
});
