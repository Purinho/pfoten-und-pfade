import { describe, expect, it } from 'vitest';
import {
  COMBAT_REST_GAIN,
  createZonePredators,
  resolveCombatTurn,
  startCombat,
  startSparringCombat,
  stepPredators,
} from '../combat';
import { createInitialPlayerState } from '../player';
import { getZone } from '../world';

describe('1v1 rock-paper-scissors combat and predators', () => {
  it('applies exact counter triangle and 3-hit victory rule', () => {
    const forest = getZone('forest');
    const fox = createZonePredators(forest).find((p) => p.kind === 'fox')!;
    let state = startCombat(fox, 100, 100);

    // Fox pattern: quick_snap -> guard -> heavy_strike
    expect(state.enemyIntent).toBe('quick_snap');
    state = resolveCombatTurn(state, 'counter');
    expect(state.playerHits).toBe(1);

    expect(state.enemyIntent).toBe('guard');
    state = resolveCombatTurn(state, 'break');
    expect(state.playerHits).toBe(2);

    expect(state.enemyIntent).toBe('heavy_strike');
    state = resolveCombatTurn(state, 'dodge');
    expect(state.playerHits).toBe(3);
    expect(state.status).toBe('victory');
  });

  it('inflicts defeat with signature wound after 3 hits taken', () => {
    const forest = getZone('forest');
    const badger = createZonePredators(forest).find((p) => p.kind === 'badger')!;
    let state = startCombat(badger, 100, 100);
    expect(state.defeatWound).toBe('deep_bite');

    // Intentionally pick wrong responses against badger (heavy_strike, guard, heavy_strike)
    state = resolveCombatTurn(state, 'break'); // loses to heavy_strike
    state = resolveCombatTurn(state, 'counter'); // loses to guard
    state = resolveCombatTurn(state, 'break'); // loses to heavy_strike

    expect(state.enemyHits).toBe(3);
    expect(state.status).toBe('defeat');
  });

  it('restores stamina safely while enemy guards', () => {
    const forest = getZone('forest');
    const fox = createZonePredators(forest).find((p) => p.kind === 'fox')!;
    let state = startCombat(fox, 30, 100);
    state = { ...state, enemyIntent: 'guard' };

    const next = resolveCombatTurn(state, 'rest');
    expect(next.playerStamina).toBe(30 + COMBAT_REST_GAIN);
    expect(next.enemyHits).toBe(0);
  });

  it('allows stealth bypass when crouched inside cover', () => {
    const forest = getZone('forest');
    const preds = createZonePredators(forest);
    const fox = preds[0];

    const hiddenPlayer = {
      ...createInitialPlayerState(forest),
      col: fox.col,
      row: fox.row,
      isCrouching: true,
      inCover: true,
    };
    const visiblePlayer = {
      ...hiddenPlayer,
      isCrouching: false,
      inCover: false,
    };

    expect(stepPredators([fox], forest, hiddenPlayer, 0.1, 1).engagedPredator).toBeNull();
    expect(stepPredators([fox], forest, visiblePlayer, 0.1, 1).engagedPredator?.id).toBe(fox.id);
  });

  it('supports claw-free sparring duel without injury risk or predator telegraphs', () => {
    let spar = startSparringCombat('kit_1', 'Moospfote', 100, 100);
    expect(spar.isSparring).toBe(true);
    expect(spar.sparringKitId).toBe('kit_1');
    expect(spar.enemyTelegraph).toContain('Moospfote');

    spar = resolveCombatTurn(spar, 'counter');
    expect(spar.playerHits).toBe(1);
    expect(spar.enemyTelegraph).toContain('Moospfote');
    expect(spar.enemyTelegraph).not.toContain('Fuchs');

    spar = resolveCombatTurn(spar, 'break');
    expect(spar.playerHits).toBe(2);
    spar = resolveCombatTurn(spar, 'dodge');
    expect(spar.status).toBe('victory');
    expect(spar.round).toBe(3);
    expect(spar.lastOutcome).toContain('Übungsduell gewonnen');
    expect(spar.lastOutcome).not.toContain('flieht');
  });

  it('spawns fox, badger, and dog across forest, meadow, and road with signature wounds', () => {
    const forestPreds = createZonePredators(getZone('forest'));
    expect(forestPreds.map((p) => p.kind).sort()).toEqual(['badger', 'fox']);
    const meadowPreds = createZonePredators(getZone('meadow'));
    expect(meadowPreds.map((p) => p.kind)).toEqual(['fox']);
    const roadPreds = createZonePredators(getZone('road'));
    expect(roadPreds.map((p) => p.kind)).toEqual(['dog']);
    expect(createZonePredators(getZone('camp'))).toEqual([]);

    expect(startCombat(meadowPreds[0], 100, 100).defeatWound).toBe('scratch');
    expect(startCombat(forestPreds.find((p) => p.kind === 'badger')!, 100, 100).defeatWound).toBe('deep_bite');
    expect(startCombat(roadPreds[0], 100, 100).defeatWound).toBe('bleeding');
  });

  it('handles draws, resting into attack, exhaustion penalty, and finished-combat immutability', () => {
    const fox = createZonePredators(getZone('forest')).find((p) => p.kind === 'fox')!;
    let state = startCombat(fox, 5, 100);

    // Exhausted action loses a hit
    const exhaustedTurn = resolveCombatTurn(state, 'counter');
    expect(exhaustedTurn.enemyHits).toBe(1);

    // Rest against non-guard restores stamina (capped) but takes a hit
    const restHit = resolveCombatTurn({ ...state, enemyIntent: 'quick_snap', playerStamina: 90 }, 'rest');
    expect(restHit.playerStamina).toBe(100);
    expect(restHit.enemyHits).toBe(1);

    // Draws cause neither player nor enemy hits
    const drawTurn = resolveCombatTurn({ ...state, enemyIntent: 'guard', playerStamina: 50 }, 'dodge');
    expect(drawTurn.playerHits).toBe(0);
    expect(drawTurn.enemyHits).toBe(0);

    // Finished combat is immutable on further calls
    const won = { ...state, status: 'victory' as const, playerHits: 3 };
    expect(resolveCombatTurn(won, 'dodge')).toBe(won);

    // Sparring stamina clamps to maxStamina even if maxStamina < 40
    const lowMaxSpar = startSparringCombat('kit_2', 'Farnpfote', 10, 25);
    expect(lowMaxSpar.playerStamina).toBe(25);
    expect(lowMaxSpar.maxStamina).toBe(25);
  });
});
