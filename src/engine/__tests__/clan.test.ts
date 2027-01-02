import { describe, expect, it } from 'vitest';
import {
  KIT_TRAINING_AGE_DAYS,
  MAX_COMPANIONS,
  assignHealer,
  completeMentorExam,
  createInitialClanState,
  getCompanionDialogue,
  meetMentor,
  recruitStray,
  resolveClanDayEnd,
  setCompanionTask,
  startKitLitter,
  toggleCompanionFollower,
  trainKitDiscipline,
  unlockHealerReviveSkill,
} from '../clan';

describe('clan companions, healer, kits and dialogue', () => {
  it('recruits up to 5 companions, assigns a single healer and 1 follower', () => {
    let clan = createInitialClanState();
    expect(meetMentor(clan).mentorMet).toBe(true);

    const recruitable = clan.strays.filter((s) => !s.isMentor);
    for (const s of recruitable) {
      clan = recruitStray(clan, s.id).clan;
    }
    expect(clan.companions.length).toBe(MAX_COMPANIONS);

    const first = clan.companions[0];
    const second = clan.companions[1];
    clan = assignHealer(clan, first.id);
    clan = unlockHealerReviveSkill(clan);
    expect(clan.companions.find((c) => c.id === first.id)?.isHealer).toBe(true);
    expect(clan.companions.find((c) => c.id === first.id)?.hasReviveSkill).toBe(true);

    clan = assignHealer(clan, second.id);
    expect(clan.companions.find((c) => c.id === first.id)?.isHealer).toBe(false);
    expect(clan.companions.find((c) => c.id === second.id)?.isHealer).toBe(true);

    clan = toggleCompanionFollower(clan, first.id);
    clan = toggleCompanionFollower(clan, second.id);
    expect(clan.companions.filter((c) => c.isFollowing).length).toBe(1);
    expect(clan.companions.find((c) => c.id === second.id)?.isFollowing).toBe(true);

    const line = getCompanionDialogue(clan.companions[1], {
      season: 'summer',
      isStorm: true,
      campPreyStock: 5,
      injuredCount: 0,
      day: 1,
    });
    expect(line).toContain('Sommer-Sturm');
  });

  it('ages kits, blocks early training, and graduates after all 3 disciplines', () => {
    let clan = createInitialClanState();
    clan = recruitStray(clan, 'stray_nebelpfote').clan;
    clan = setCompanionTask(clan, clan.companions[0].id, 'hunt');
    clan = startKitLitter(clan);
    expect(clan.kits.length).toBe(3);

    // Day 1: too young for training
    expect(trainKitDiscipline(clan, 'kit_1', 'hunt').ok).toBe(false);

    // Advance 2 nights -> ageDays === 3 (KIT_TRAINING_AGE_DAYS)
    const day1Res = resolveClanDayEnd(clan, 1);
    expect(day1Res.preyGained).toBe(1);
    clan = resolveClanDayEnd(day1Res.clan, 2).clan;
    expect(clan.kits[0].ageDays).toBe(KIT_TRAINING_AGE_DAYS);

    // Train all 3 disciplines and complete mentor exam
    clan = trainKitDiscipline(clan, 'kit_1', 'hunt').clan;
    expect(trainKitDiscipline(clan, 'kit_1', 'hunt').ok).toBe(false);
    clan = trainKitDiscipline(clan, 'kit_1', 'swim').clan;
    // Mentor exam requires all 3 disciplines
    expect(completeMentorExam(clan, 'kit_1').graduated).toBe(false);
    clan = trainKitDiscipline(clan, 'kit_1', 'spar').clan;
    const exam = completeMentorExam(clan, 'kit_1');
    expect(exam.graduated).toBe(true);
    expect(exam.clan.kits[0].graduated).toBe(true);
    expect(exam.clan.companions.length).toBe(2);
    // Graduated kits stop aging
    const agedAgain = resolveClanDayEnd(exam.clan, 3).clan;
    expect(agedAgain.kits[0].ageDays).toBe(KIT_TRAINING_AGE_DAYS);
    expect(agedAgain.kits[1].ageDays).toBe(KIT_TRAINING_AGE_DAYS + 1);
  });

  it('enforces no-op immutability, named herb foraging, healer recovery, and safe dialogue', () => {
    let clan = createInitialClanState();
    clan = recruitStray(clan, 'stray_nebelpfote').clan;
    const compId = clan.companions[0].id;

    // Recruiting mentor or already-recruited stray is a no-op
    expect(recruitStray(clan, 'mentor_silberstreif').recruited).toBeNull();
    expect(recruitStray(clan, 'stray_nebelpfote').recruited).toBeNull();

    // No-op task and healer calls keep reference equality
    expect(setCompanionTask(clan, 'unknown', 'hunt')).toBe(clan);
    expect(setCompanionTask(clan, compId, 'rest')).toBe(clan);
    clan = assignHealer(clan, compId);
    expect(assignHealer(clan, compId)).toBe(clan);
    clan = unlockHealerReviveSkill(clan);
    expect(unlockHealerReviveSkill(clan)).toBe(clan);

    // Herb gathering rotates across standard herbs (never star_herb) and names the herb
    clan = setCompanionTask(clan, compId, 'herbs');
    const seenHerbs = new Set<string>();
    for (let day = 1; day <= 5; day += 1) {
      const res = resolveClanDayEnd(clan, day);
      for (const id of Object.keys(res.herbsGained)) {
        seenHerbs.add(id);
      }
      expect(res.taskReports[0]).toMatch(/sammelte 1× /);
    }
    expect(seenHerbs.size).toBe(5);
    expect(seenHerbs.has('star_herb')).toBe(false);

    // Injured companion recovers when healer is present
    const injuredClan = {
      ...clan,
      companions: clan.companions.map((c) => ({ ...c, injured: true })),
    };
    const recovered = resolveClanDayEnd(injuredClan, 2);
    expect(recovered.clan.companions[0].injured).toBe(false);
    expect(recovered.taskReports[0]).toContain('erholt');

    // Injured companion without healer or rest warns player and stays injured
    const injuredNoHealer = {
      ...clan,
      companions: clan.companions.map((c) => ({ ...c, isHealer: false, injured: true, dailyTask: 'hunt' as const })),
    };
    const stillInjured = resolveClanDayEnd(injuredNoHealer, 2);
    expect(stillInjured.clan.companions[0].injured).toBe(true);
    expect(stillInjured.taskReports[0]).toContain('trotz Verletzung');

    // Graduating a kit when all 5 stray slots are full never silently drops the kit
    let fullClan = createInitialClanState();
    for (const s of fullClan.strays.filter((st) => !st.isMentor)) {
      fullClan = recruitStray(fullClan, s.id).clan;
    }
    expect(fullClan.companions.length).toBe(MAX_COMPANIONS);
    fullClan = startKitLitter(fullClan);
    fullClan = {
      ...fullClan,
      kits: fullClan.kits.map((k, idx) =>
        idx === 0
          ? { ...k, ageDays: KIT_TRAINING_AGE_DAYS, trainedHunt: true, trainedSwim: true, trainedSpar: true }
          : k,
      ),
    };
    const fullExam = completeMentorExam(fullClan, 'kit_1');
    expect(fullExam.graduated).toBe(true);
    expect(fullExam.clan.companions.length).toBe(MAX_COMPANIONS + 1);
    expect(fullExam.clan.companions.some((c) => c.name === 'Moospfote')).toBe(true);

    // Dialogue safely handles negative / NaN day and empty lines
    const safeLine = getCompanionDialogue(
      { ...clan.companions[0], isHealer: false },
      { season: 'spring', isStorm: false, campPreyStock: 5, injuredCount: 0, day: -3 },
    );
    expect(safeLine).toContain('Nebelpfote:');
    const emptyLine = getCompanionDialogue(
      { ...clan.companions[0], isHealer: false, dialogueLines: [] },
      { season: 'spring', isStorm: false, campPreyStock: 5, injuredCount: 0, day: Number.NaN },
    );
    expect(emptyLine).toContain('Nebelpfote:');
  });

  it('transfers hasReviveSkill on healer reassignment and counts only recruited strays against MAX_COMPANIONS', () => {
    let clan = createInitialClanState();
    clan = recruitStray(clan, 'stray_nebelpfote').clan;
    clan = recruitStray(clan, 'stray_birkenschweif').clan;
    const firstId = clan.companions[0].id;
    const secondId = clan.companions[1].id;

    clan = assignHealer(clan, firstId);
    clan = unlockHealerReviveSkill(clan);
    expect(clan.companions.find((c) => c.id === firstId)?.hasReviveSkill).toBe(true);

    clan = assignHealer(clan, secondId);
    expect(clan.companions.find((c) => c.id === firstId)?.hasReviveSkill).toBe(false);
    expect(clan.companions.find((c) => c.id === secondId)?.isHealer).toBe(true);
    expect(clan.companions.find((c) => c.id === secondId)?.hasReviveSkill).toBe(true);

    // Graduated kits fill companion count to >= 5 without locking out wild strays
    let mixedClan = createInitialClanState();
    mixedClan = recruitStray(mixedClan, 'stray_nebelpfote').clan;
    mixedClan = recruitStray(mixedClan, 'stray_birkenschweif').clan;
    mixedClan = startKitLitter(mixedClan);
    mixedClan = {
      ...mixedClan,
      kits: mixedClan.kits.map((k) => ({
        ...k,
        ageDays: KIT_TRAINING_AGE_DAYS,
        trainedHunt: true,
        trainedSwim: true,
        trainedSpar: true,
      })),
    };
    mixedClan = completeMentorExam(mixedClan, 'kit_1').clan;
    mixedClan = completeMentorExam(mixedClan, 'kit_2').clan;
    mixedClan = completeMentorExam(mixedClan, 'kit_3').clan;
    expect(mixedClan.companions.length).toBe(MAX_COMPANIONS);

    const recruitedWild = recruitStray(mixedClan, 'stray_schilfherz');
    expect(recruitedWild.recruited).not.toBeNull();
    expect(recruitedWild.clan.companions.length).toBe(MAX_COMPANIONS + 1);
  });
});
