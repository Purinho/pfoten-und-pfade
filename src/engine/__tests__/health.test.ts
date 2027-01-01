import { describe, expect, it } from 'vitest';
import {
  addCondition,
  advanceDay,
  createInitialSurvivalState,
  dryOffAtCamp,
  treatCondition,
} from '../survival';

describe('wet fur, 3/6-day wound timers, and star herb revival', () => {
  it('consumes extra prey for wet fur or turns into cold when stock is empty', () => {
    const wetWithStock = { ...createInitialSurvivalState(), wetFur: true, campPreyStock: 2 };
    const warmed = advanceDay(wetWithStock);
    expect(warmed.summary.preyConsumed).toBe(2);
    expect(warmed.summary.wetFurBecameCold).toBe(false);
    expect(warmed.state.wetFur).toBe(false);

    const wetWithoutExtra = { ...createInitialSurvivalState(), wetFur: true, campPreyStock: 1 };
    const coldRes = advanceDay(wetWithoutExtra);
    expect(coldRes.summary.wetFurBecameCold).toBe(true);
    const cold = coldRes.state.conditions.find((c) => c.kind === 'cold');
    expect(cold).toBeDefined();
    // Newly contracted cold must start fresh at 0 daysUntreated (no same-night escalation)
    expect(cold?.daysUntreated).toBe(0);
    expect(cold?.severity).toBe('mild');

    // Drying off at camp clears wetFur without extra prey consumption
    const dried = dryOffAtCamp({ ...createInitialSurvivalState(), wetFur: true });
    expect(dried.wetFur).toBe(false);
  });

  it('treats conditions using the matching herb', () => {
    let state = addCondition(createInitialSurvivalState(), 'deep_bite');
    const condId = state.conditions[0].id;

    // Without burdock herb, treatment does nothing
    const fail = treatCondition(state, condId);
    expect(fail.curedName).toBeNull();
    expect(fail.state.conditions.length).toBe(1);

    state = { ...state, herbs: { ...state.herbs, burdock: 1 } };
    const ok = treatCondition(state, condId);
    expect(ok.curedName).toBe('Tiefe Bisswunde');
    expect(ok.state.conditions.length).toBe(0);
    expect(ok.state.herbs.burdock).toBe(0);
  });

  it('escalates untreated wounds at day 3 and triggers revival or game over at day 6', () => {
    let state = addCondition(
      { ...createInitialSurvivalState(), campPreyStock: 20 },
      'bleeding',
    );

    // Day 1 -> 2 -> 3
    state = advanceDay(state).state;
    state = advanceDay(state).state;
    const day3 = advanceDay(state);
    expect(day3.state.conditions[0].severity).toBe('severe');
    expect(day3.summary.escalatedConditions).toContain('Blutung');

    // Day 4 -> 5 -> 6 (no star herb -> Game Over)
    let fatalNoHerb = advanceDay(day3.state).state;
    fatalNoHerb = advanceDay(fatalNoHerb).state;
    const gameOverRes = advanceDay(fatalNoHerb);
    expect(gameOverRes.summary.isGameOver).toBe(true);
    expect(gameOverRes.state.isGameOver).toBe(true);

    // With star herb -> revived & herb consumed
    const withStar = { ...fatalNoHerb, herbs: { ...fatalNoHerb.herbs, star_herb: 1 } };
    const revivedRes = advanceDay(withStar);
    expect(revivedRes.summary.isGameOver).toBe(false);
    expect(revivedRes.summary.revivedWithStarHerb).toBe(true);
    expect(revivedRes.state.herbs.star_herb).toBe(0);
    expect(revivedRes.state.conditions.length).toBe(0);

    // With Healer revive skill -> revived without consuming star herb
    const healerRevived = advanceDay(fatalNoHerb, { hasHealerReviveSkill: true });
    expect(healerRevived.summary.isGameOver).toBe(false);
    expect(healerRevived.summary.revivedWithHealerSkill).toBe(true);
    expect(healerRevived.state.conditions.length).toBe(0);

    // Without a Healer in clan, star herb cannot revive the cat (docs/03 F3.2)
    const noHealer = advanceDay(withStar, { hasHealer: false });
    expect(noHealer.summary.isGameOver).toBe(true);
    expect(noHealer.summary.revivedWithStarHerb).toBe(false);
    expect(noHealer.state.herbs.star_herb).toBe(1);
  });
});
