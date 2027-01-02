import { describe, expect, it } from 'vitest';
import {
  QUEST_CATALOG,
  advanceQuestsByTrigger,
  createInitialQuestState,
  getActiveQuests,
} from '../quests';

describe('36-quest campaign tracker', () => {
  it('defines 36 quests with #3 as Finde deine Mentorkatze', () => {
    expect(QUEST_CATALOG.length).toBe(36);
    const q3 = QUEST_CATALOG.find((q) => q.id === 3);
    expect(q3?.title).toBe('Finde deine Mentorkatze');
  });

  it('progresses linearly through chapter 1 (1-5) and opens 3 parallel quests afterwards', () => {
    let state = createInitialQuestState();
    expect(state.activeIds).toEqual([1]);

    // Out-of-order trigger should not complete future chapter 1 quests
    expect(advanceQuestsByTrigger(state, 'catch_prey').newlyCompleted.length).toBe(0);

    state = advanceQuestsByTrigger(state, 'collect_moss').state;
    expect(state.activeIds).toEqual([2]);

    state = advanceQuestsByTrigger(state, 'catch_prey').state;
    expect(state.activeIds).toEqual([3]);

    state = advanceQuestsByTrigger(state, 'meet_mentor').state;
    expect(state.activeIds).toEqual([4]);

    state = advanceQuestsByTrigger(state, 'enter_new_zone').state;
    expect(state.activeIds).toEqual([5]);

    state = advanceQuestsByTrigger(state, 'recruit_companion').state;
    expect(state.completedIds.length).toBe(5);
    expect(state.activeIds.length).toBe(3);
    expect(state.activeIds).toEqual([6, 7, 8]);
  });

  it('has unique IDs, valid chapters, thematic rewards, and completes all 36 quests cleanly', () => {
    const ids = new Set(QUEST_CATALOG.map((q) => q.id));
    expect(ids.size).toBe(36);
    expect(QUEST_CATALOG.every((q) => q.reward.trim().length > 0)).toBe(true);
    expect(QUEST_CATALOG.every((q) => !/münze|gold|coin/i.test(q.reward))).toBe(true);

    let state = createInitialQuestState();
    for (let i = 0; i < 36; i += 1) {
      const next = getActiveQuests(state)[0];
      expect(next).toBeDefined();
      const res = advanceQuestsByTrigger(state, next.trigger);
      expect(res.newlyCompleted.map((q) => q.id)).toContain(next.id);
      state = res.state;
      if (state.completedIds.length < 5) {
        expect(state.activeIds.length).toBe(1);
      } else {
        expect(state.activeIds.length).toBeLessThanOrEqual(3);
      }
    }
    expect(state.completedIds.length).toBe(36);
    expect(state.activeIds).toEqual([]);
  });

  it('deduplicates active and completed IDs safely', () => {
    const dupState = { completedIds: [1, 1], activeIds: [2, 2] };
    expect(getActiveQuests(dupState).map((q) => q.id)).toEqual([2]);
    const res = advanceQuestsByTrigger(dupState, 'catch_prey');
    expect(res.state.completedIds).toEqual([1, 2]);
    expect(res.state.activeIds).toEqual([3]);
  });

  it('retroactively completes early Chapter II-V one-time milestones without breaking linear Chapter I', () => {
    let state = createInitialQuestState();
    // Early milestone during Chapter I is recorded, does NOT skip Chapter I
    const earlyHealer = advanceQuestsByTrigger(state, 'assign_healer');
    expect(earlyHealer.newlyCompleted).toEqual([]);
    expect(earlyHealer.state.activeIds).toEqual([1]);
    state = earlyHealer.state;

    // Complete Chapters I through #15
    for (let i = 0; i < 15; i += 1) {
      const next = getActiveQuests(state)[0];
      const res = advanceQuestsByTrigger(state, next.trigger);
      state = res.state;
      if (state.completedIds.includes(16)) break;
    }
    expect(state.completedIds).toContain(16);
  });

  it('retroactively completes survive_storm, find_star_herb, and survive_winter fired early', () => {
    let state = createInitialQuestState();
    state = advanceQuestsByTrigger(state, 'survive_storm').state;
    state = advanceQuestsByTrigger(state, 'find_star_herb').state;
    state = advanceQuestsByTrigger(state, 'survive_winter').state;

    // Still strictly linear in Chapter I
    expect(state.activeIds).toEqual([1]);

    for (let i = 0; i < 40; i += 1) {
      const next = getActiveQuests(state)[0];
      if (!next) break;
      state = advanceQuestsByTrigger(state, next.trigger).state;
    }
    expect(state.completedIds).toContain(22);
    expect(state.completedIds).toContain(23);
    expect(state.completedIds).toContain(34);
    expect(state.completedIds.length).toBe(36);
  });
});
