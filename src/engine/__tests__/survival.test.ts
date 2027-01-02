import { describe, expect, it } from 'vitest';
import {
  SEASON_DURATIONS,
  SEASON_LENGTH_DAYS,
  SEASON_MAX_DAYS,
  SEASON_MIN_DAYS,
  advanceDay,
  createInitialSurvivalState,
  depositMouthPrey,
  getSeasonForDay,
} from '../survival';

describe('survival and day cycle', () => {
  it('deposits carried mouth prey into camp stock', () => {
    const state = { ...createInitialSurvivalState(), mouthPrey: 2, campPreyStock: 3 };
    const { state: next, deposited } = depositMouthPrey(state);

    expect(deposited).toBe(2);
    expect(next.mouthPrey).toBe(0);
    expect(next.campPreyStock).toBe(5);
  });

  it('consumes 1 prey per day and applies hunger penalty when empty', () => {
    const fed = { ...createInitialSurvivalState(), campPreyStock: 2, mouthPrey: 1, preyCaughtToday: 2 };
    const fedResult = advanceDay(fed);

    expect(fedResult.summary.completedDay).toBe(1);
    expect(fedResult.summary.nextDay).toBe(2);
    expect(fedResult.summary.preyConsumed).toBe(1);
    expect(fedResult.summary.remainingPreyStock).toBe(2); // 2 + 1 deposited - 1 eaten
    expect(fedResult.summary.wasHungry).toBe(false);
    expect(fedResult.summary.nextMorningStamina).toBe(100);
    expect(fedResult.state.preyCaughtToday).toBe(0);

    const starving = { ...createInitialSurvivalState(), campPreyStock: 0, mouthPrey: 0 };
    const hungryResult = advanceDay(starving);
    expect(hungryResult.summary.wasHungry).toBe(true);
    expect(hungryResult.summary.preyConsumed).toBe(0);
    expect(hungryResult.state.hungerDaysWithoutFood).toBe(1);
    expect(hungryResult.summary.nextMorningStamina).toBeLessThan(100);
  });

  it('rotates seasons on a deterministic 10-13 day cycle', () => {
    for (const duration of Object.values(SEASON_DURATIONS)) {
      expect(duration).toBeGreaterThanOrEqual(SEASON_MIN_DAYS);
      expect(duration).toBeLessThanOrEqual(SEASON_MAX_DAYS);
    }

    const day10 = { ...createInitialSurvivalState(), day: SEASON_LENGTH_DAYS, season: 'spring' as const };
    const res = advanceDay(day10);
    expect(res.summary.nextDay).toBe(SEASON_LENGTH_DAYS + 1);
    expect(res.summary.season).toBe('summer');
    expect(res.summary.seasonChanged).toBe(true);

    // Full year transitions: 10 (spring) + 12 (summer) + 11 (autumn) + 13 (winter) = 46 days
    expect(getSeasonForDay(10)).toBe('spring');
    expect(getSeasonForDay(11)).toBe('summer');
    expect(getSeasonForDay(22)).toBe('summer');
    expect(getSeasonForDay(23)).toBe('autumn');
    expect(getSeasonForDay(33)).toBe('autumn');
    expect(getSeasonForDay(34)).toBe('winter');
    expect(getSeasonForDay(46)).toBe('winter');
    expect(getSeasonForDay(47)).toBe('spring');

    // Explicit seasonLengthDays override is clamped to [10..13]
    expect(getSeasonForDay(13, 13)).toBe('spring');
    expect(getSeasonForDay(14, 13)).toBe('summer');
    expect(getSeasonForDay(11, 5)).toBe('summer'); // clamped to 10
    expect(getSeasonForDay(14, 99)).toBe('summer'); // clamped to 13
  });

  it('supports clanFoodNeed scaling and ignores advanceDay once game over', () => {
    const clanState = { ...createInitialSurvivalState(), campPreyStock: 4 };
    const fed = advanceDay(clanState, { clanFoodNeed: 3 });
    expect(fed.summary.preyConsumed).toBe(3);
    expect(fed.summary.remainingPreyStock).toBe(1);
    expect(fed.summary.wasHungry).toBe(false);

    const short = advanceDay(fed.state, { clanFoodNeed: 3 });
    expect(short.summary.preyConsumed).toBe(1);
    expect(short.summary.remainingPreyStock).toBe(0);
    expect(short.summary.wasHungry).toBe(true);
    expect(short.state.hungerDaysWithoutFood).toBe(1);

    const dead = { ...createInitialSurvivalState(), isGameOver: true, day: 7 };
    const afterDead = advanceDay(dead, { hasHealerReviveSkill: true });
    expect(afterDead.state.day).toBe(7);
    expect(afterDead.summary.isGameOver).toBe(true);
    expect(afterDead.summary.preyConsumed).toBe(0);
  });

  it('floors fractional mouthPrey and guards non-finite condition daysUntreated', () => {
    const frac = { ...createInitialSurvivalState(), mouthPrey: 2.8, campPreyStock: 1 };
    const dep = depositMouthPrey(frac);
    expect(dep.deposited).toBe(2);
    expect(dep.state.campPreyStock).toBe(3);
    expect(dep.state.mouthPrey).toBe(0);

    const subOne = depositMouthPrey({ ...createInitialSurvivalState(), mouthPrey: 0.7 });
    expect(subOne.deposited).toBe(0);

    const poisoned = {
      ...createInitialSurvivalState(),
      conditions: [
        {
          id: 'cond_scratch_1',
          kind: 'scratch' as const,
          name: 'Kratzer',
          cureHerbId: 'sorrel' as const,
          daysUntreated: Number.NaN,
          severity: 'mild' as const,
        },
      ],
    };
    const next = advanceDay(poisoned);
    expect(next.state.conditions[0].daysUntreated).toBe(1);
    expect(Number.isFinite(next.state.conditions[0].daysUntreated)).toBe(true);
  });
});
