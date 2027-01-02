import { Application, Container } from 'pixi.js';
import {
  type ActiveCondition,
  type BorderPoint,
  type ClanState,
  type CombatAction,
  type CombatState,
  type Companion,
  type DailyTask,
  type DaySummary,
  type GameSavePayload,
  type HerbId,
  type HerbNode,
  type Interactable,
  type PlayerState,
  type PredatorEntity,
  type PreyEntity,
  type QuestDefinition,
  type QuestState,
  type QuestTrigger,
  type Season,
  type StrayEncounter,
  type SurvivalState,
  type TerritoryState,
  type VehicleEntity,
  type ZoneId,
  type ZoneMap,
  MAX_COMPANIONS,
  PATROL_CYCLE_DAYS,
  QUEST_CATALOG,
  TILE_HEIGHT,
  TILE_WIDTH,
  addCondition,
  advanceDay,
  advanceQuestsByTrigger,
  advanceTerritoryDay,
  assignHealer,
  attemptPounce,
  canLeaveCamp,
  completeMentorExam,
  createForestPrey,
  createInitialClanState,
  createInitialPlayerState,
  createInitialQuestState,
  createInitialSurvivalState,
  createInitialTerritoryState,
  createRoadVehicles,
  createZoneHerbNodes,
  createZonePredators,
  depthKey,
  depositMouthPrey,
  dryOffAtCamp,
  findGridPath,
  findNearestBorderPoint,
  findNearestHerbNode,
  findNearestInteractable,
  getActiveQuests,
  getCompanionDialogue,
  getHerbDefinition,
  getZone,
  gridToIso,
  isPositionWalkable,
  markBorderPoint,
  meetMentor,
  recruitStray,
  resolveClanDayEnd,
  resolveCombatTurn,
  resolveScentTarget,
  startCombat,
  startKitLitter,
  startSparringCombat,
  stepPlayer,
  stepPredators,
  stepPrey,
  stepVehicles,
  toggleCompanionFollower,
  trainKitDiscipline,
  transitionToZone,
  treatCondition,
  triggerPaddle,
  unlockHealerReviveSkill,
  setCompanionTask,
} from '../engine';
import {
  type NpcCatRef,
  type PlayerVisual,
  type RenderedZone,
  type WeatherKind,
  type WeatherOverlayRef,
  buildZoneScene,
  createBorderMarkerSprite,
  createNpcCatSprite,
  createPlayerCat,
  createWeatherOverlay,
  drawScentTrail,
  getSeasonAmbientColor,
  redrawBorderBanner,
  updatePlayerCatVisual,
  updatePredatorVisuals,
  updatePreyVisuals,
  updateVehicleVisuals,
  updateWeatherOverlay,
} from './zoneRenderer';
import type { AudioAdapter } from '../platform';

export type PawActionKind =
  | 'idle'
  | 'pounce'
  | 'paddle'
  | 'herb'
  | 'npc'
  | 'border'
  | 'deposit'
  | 'sleep'
  | 'exit'
  | 'inspect';

export interface HudSnapshot {
  zoneId: ZoneId;
  zoneName: string;
  day: number;
  season: Season;
  campPreyStock: number;
  mouthPrey: number;
  maxMouthPrey: number;
  wetFur: boolean;
  conditions: ActiveCondition[];
  herbs: Record<HerbId, number>;
  trackedHerbId: HerbId | null;
  playerNormX: number;
  playerNormY: number;
  isCrouching: boolean;
  isSwimming: boolean;
  isSprinting: boolean;
  inCover: boolean;
  stamina: number;
  maxStamina: number;
  nearestInteractable: Interactable | null;
  pawActionKind: PawActionKind;
  pawActionLabel: string;
  feedbackMessage: string | null;
  activeCombat: CombatState | null;
  daySummary: DaySummary | null;
  clan: ClanState;
  territory: TerritoryState;
  activeQuests: QuestDefinition[];
  completedQuestIds: number[];
  completedQuestCount: number;
  totalQuestCount: number;
}

const FEEDBACK_DURATION_SEC = 3.2;

const CAMP_COMPANION_SPOTS = [
  { col: 9, row: 11 },
  { col: 11.5, row: 11.2 },
  { col: 8.5, row: 14 },
  { col: 13.5, row: 11.5 },
  { col: 12.8, row: 14.2 },
  { col: 15.8, row: 13.8 },
  { col: 10.6, row: 15.5 },
  { col: 17.5, row: 12.2 },
];

function thinHerbsForWinter(nodes: HerbNode[]): HerbNode[] {
  const seenCount = new Map<HerbId, number>();
  return nodes.filter((node) => {
    if (node.herbId === 'star_herb') return true;
    const count = seenCount.get(node.herbId) ?? 0;
    seenCount.set(node.herbId, count + 1);
    return count === 0 || count % 2 === 0;
  });
}

function findOverduePredatorSpot(zone: ZoneMap): { col: number; row: number } {
  const anchorCol = 11;
  const anchorRow = 20;
  for (let r = 0; r <= 5; r += 1) {
    for (let dr = -r; dr <= r; dr += 1) {
      for (let dc = -r; dc <= r; dc += 1) {
        const c = anchorCol + dc;
        const rr = anchorRow + dr;
        if (c < 2 || rr < 2 || c >= zone.width - 2 || rr >= zone.height - 2) continue;
        const tile = zone.tiles[rr]?.[c];
        if (
          !tile ||
          tile === 'exit' ||
          tile === 'water' ||
          tile === 'river_water' ||
          tile === 'road_asphalt' ||
          tile === 'cave_wall'
        ) {
          continue;
        }
        const candCol = c + 0.5;
        const candRow = rr + 0.5;
        if (
          Math.hypot(candCol - zone.spawn.col, candRow - zone.spawn.row) >= 5 &&
          isPositionWalkable(zone, candCol, candRow)
        ) {
          return { col: candCol, row: candRow };
        }
      }
    }
  }
  return { col: 20.5, row: 10.5 };
}

function getDevicePixelRatioSafe(): number {
  if (typeof window === 'undefined') {
    return 1;
  }
  const dpr = window.devicePixelRatio || 1;
  return Number.isFinite(dpr) ? Math.max(1, Math.min(dpr, 2)) : 1;
}

export class SceneHost {
  private app: Application | null = null;
  private world: Container | null = null;
  private weatherOverlay: WeatherOverlayRef | null = null;
  private renderedZone: RenderedZone | null = null;
  private playerVisual: PlayerVisual | null = null;
  private followerVisual: NpcCatRef | null = null;

  private activeZone: ZoneMap = getZone('camp');
  private playerState: PlayerState = createInitialPlayerState(this.activeZone);
  private survivalState: SurvivalState = createInitialSurvivalState();
  private clanState: ClanState = createInitialClanState();
  private territoryState: TerritoryState = createInitialTerritoryState();
  private questState: QuestState = createInitialQuestState();

  private zoneHerbs: Record<string, HerbNode[]> = {};
  private zonePredators: Record<string, PredatorEntity[]> = {};
  private forestPrey: PreyEntity[] = [];
  private roadVehicles: VehicleEntity[] = [];

  private nearestInteractable: Interactable | null = null;
  private nearestHerbNode: HerbNode | null = null;
  private nearestPounceTarget: PreyEntity | null = null;
  private nearestStray: StrayEncounter | null = null;
  private nearestCampCompanion: Companion | null = null;
  private nearestBorderPoint: BorderPoint | null = null;

  private activeCombat: CombatState | null = null;
  private daySummary: DaySummary | null = null;

  private joystickInput = { x: 0, y: 0 };
  private keyboardInput = { x: 0, y: 0 };

  private cameraX = 0;
  private cameraY = 0;
  private cameraInitialized = false;
  private followerCol = 10;
  private followerRow = 12;
  private followerFacingX = 1;
  private activeFollowerId: string | null = null;
  private elapsedSeconds = 0;
  private lungeTimer = 0;
  private roadHitCooldown = 0;
  private pendingOverduePredators = 0;
  private fedStreakDays = 0;
  private wasWetThisDay = false;
  private stealthBypassedToday = false;

  private lastScentCalcCol = -999;
  private lastScentCalcRow = -999;
  private lastScentHerbId: HerbId | null = null;
  private lastScentZoneId: ZoneId | null = null;

  private feedbackMessage: string | null = null;
  private feedbackTimer = 0;

  private stateListener: ((snapshot: HudSnapshot) => void) | null = null;
  private snapCache = {
    valid: false,
    zoneId: '' as ZoneId | '',
    day: -1,
    season: '' as Season | '',
    campPreyStock: -1,
    mouthPrey: -1,
    wetFur: false,
    condsRef: null as SurvivalState['conditions'] | null,
    herbsRef: null as SurvivalState['herbs'] | null,
    trackedHerbId: null as HerbId | null,
    roundedX: -1,
    roundedY: -1,
    isCrouching: false,
    isSwimming: false,
    isSprinting: false,
    inCover: false,
    roundedStamina: -1,
    nearestInteractable: null as Interactable | null,
    pawKind: '' as PawActionKind | '',
    pawLabel: '',
    feedbackMessage: null as string | null,
    combatRef: null as CombatState | null,
    daySummaryDay: 0,
    clanRef: null as ClanState | null,
    terrRef: null as TerritoryState | null,
    questRef: null as QuestState | null,
  };

  private destroyed = false;
  private initialized = false;
  private width = 1280;
  private height = 800;
  private audio: AudioAdapter | null = null;

  constructor(audio?: AudioAdapter) {
    this.audio = audio ?? null;
    this.resetWorldEntities();
  }

  private syncAmbientAudio(): void {
    if (!this.audio) return;
    const ambientId = this.territoryState.isSummerStorm ? 'storm' : this.activeZone.id;
    this.audio.setAmbient(ambientId);
  }

  exportSavePayload(): GameSavePayload {
    return JSON.parse(
      JSON.stringify({
        player: this.playerState,
        survival: this.survivalState,
        clan: this.clanState,
        territory: this.territoryState,
        quests: this.questState,
        fedStreakDays: this.fedStreakDays,
        wasWetThisDay: this.wasWetThisDay,
        stealthBypassedToday: this.stealthBypassedToday,
      }),
    ) as GameSavePayload;
  }

  loadSavePayload(zoneId: ZoneId, payload?: GameSavePayload): void {
    if (!payload) {
      this.restartGame();
      return;
    }
    const cloned = JSON.parse(JSON.stringify(payload)) as GameSavePayload;
    this.survivalState = cloned.survival;
    this.clanState = cloned.clan;
    this.territoryState = cloned.territory;
    this.questState = cloned.quests;
    this.fedStreakDays = Number.isFinite(cloned.fedStreakDays)
      ? Math.max(0, Math.floor(cloned.fedStreakDays))
      : 0;
    this.wasWetThisDay = Boolean(cloned.wasWetThisDay);
    this.stealthBypassedToday = Boolean(cloned.stealthBypassedToday);
    this.roadHitCooldown = 0;
    this.pendingOverduePredators = 0;
    this.lungeTimer = 0;
    this.feedbackTimer = 0;
    this.feedbackMessage = null;
    this.activeCombat = null;
    this.daySummary = null;
    this.joystickInput = { x: 0, y: 0 };

    const targetZone = getZone(zoneId);
    this.activeZone = targetZone;
    const fallbackPlayer = createInitialPlayerState(targetZone);
    const candidate = cloned.player;
    const safePos =
      candidate &&
      Number.isFinite(candidate.col) &&
      Number.isFinite(candidate.row) &&
      isPositionWalkable(targetZone, candidate.col, candidate.row)
        ? { col: candidate.col, row: candidate.row }
        : { col: fallbackPlayer.col, row: fallbackPlayer.row };

    this.playerState = {
      ...fallbackPlayer,
      ...candidate,
      zoneId: targetZone.id,
      col: safePos.col,
      row: safePos.row,
      isMoving: false,
      exitCooldown: 0.4,
    };

    this.resetWorldEntities();
    if (this.initialized && this.world) {
      this.mountZone(targetZone, true);
    }
    this.syncAmbientAudio();
    this.emitSnapshot(true);
  }

  private resetWorldEntities(): void {
    const isWinter = this.survivalState.season === 'winter';
    const forestZone = getZone('forest');
    const rawForestHerbs = createZoneHerbNodes(forestZone);
    const rawRiverHerbs = createZoneHerbNodes(getZone('river'), {
      includeStarHerb: this.territoryState.stormSurvivedCount > 0,
    });
    const rawMeadowHerbs = createZoneHerbNodes(getZone('meadow'));
    const rawRoadHerbs = createZoneHerbNodes(getZone('road'));

    this.zoneHerbs = {
      camp: [],
      forest: isWinter ? thinHerbsForWinter(rawForestHerbs) : rawForestHerbs,
      river: isWinter ? thinHerbsForWinter(rawRiverHerbs) : rawRiverHerbs,
      meadow: isWinter ? thinHerbsForWinter(rawMeadowHerbs) : rawMeadowHerbs,
      road: isWinter ? thinHerbsForWinter(rawRoadHerbs) : rawRoadHerbs,
    };

    const forestPredators = createZonePredators(forestZone);
    if (this.pendingOverduePredators > 0) {
      const extraSpot = findOverduePredatorSpot(forestZone);
      forestPredators.push({
        id: 'forest_overdue_fox_1',
        kind: 'fox',
        name: 'Revierfuchs',
        zoneId: 'forest',
        col: extraSpot.col,
        row: extraSpot.row,
        homeCol: extraSpot.col,
        homeRow: extraSpot.row,
        facingX: -1,
        defeatedToday: false,
        aggroCooldown: 0,
      });
      this.pendingOverduePredators = 0;
    }

    this.zonePredators = {
      camp: [],
      forest: forestPredators,
      river: [],
      meadow: createZonePredators(getZone('meadow')),
      road: createZonePredators(getZone('road')),
    };

    const rawPrey = createForestPrey(forestZone);
    // Keep at least 2 mice + 1 bird in winter so food stays scarce but never soft-locks
    this.forestPrey = isWinter
      ? rawPrey.filter((p) => p.id !== 'prey_mouse_3' && p.id !== 'prey_bird_2')
      : rawPrey;
    this.roadVehicles = createRoadVehicles();
  }

  private getActiveFollower(): Companion | null {
    return this.clanState.companions.find((c) => c.isFollowing) ?? null;
  }

  private getActiveWeatherKind(): WeatherKind {
    if (this.territoryState.isSummerStorm) {
      return 'storm';
    }
    if (this.survivalState.season === 'winter') {
      return 'snow';
    }
    return 'none';
  }

  private applyQuestRewards(newlyCompleted: readonly QuestDefinition[]): void {
    if (newlyCompleted.length === 0) return;

    let campPreyDelta = 0;
    let herbsUpdated = false;
    const nextHerbs = { ...this.survivalState.herbs };
    let upgradesUpdated = false;
    const nextUpgrades = { ...this.clanState.campUpgrades };

    for (const q of newlyCompleted) {
      switch (q.id) {
        case 1:
          if (nextUpgrades.mossBedLevel < 1) {
            nextUpgrades.mossBedLevel = 1;
            upgradesUpdated = true;
          }
          break;
        case 2:
          campPreyDelta += 1;
          break;
        case 17:
          nextHerbs.sorrel = (nextHerbs.sorrel ?? 0) + 2;
          herbsUpdated = true;
          break;
        case 18:
          if (nextUpgrades.herbStoreLevel < 1) {
            nextUpgrades.herbStoreLevel = 1;
            upgradesUpdated = true;
          }
          break;
        case 19:
          nextHerbs.horsetail = (nextHerbs.horsetail ?? 0) + 2;
          herbsUpdated = true;
          break;
        case 21:
          if (nextUpgrades.herbStoreLevel < 2) {
            nextUpgrades.herbStoreLevel = 2;
            upgradesUpdated = true;
          }
          break;
        case 22:
          if (nextUpgrades.mossBedLevel < 2) {
            nextUpgrades.mossBedLevel = 2;
            upgradesUpdated = true;
          }
          break;
        case 25:
          if (nextUpgrades.preyPileLevel < 2) {
            nextUpgrades.preyPileLevel = 2;
            upgradesUpdated = true;
          }
          break;
        case 33:
          if (nextUpgrades.preyPileLevel < 3) {
            nextUpgrades.preyPileLevel = 3;
            upgradesUpdated = true;
          }
          break;
      }
    }

    if (campPreyDelta > 0 || herbsUpdated) {
      this.survivalState = {
        ...this.survivalState,
        campPreyStock: this.survivalState.campPreyStock + campPreyDelta,
        herbs: herbsUpdated ? nextHerbs : this.survivalState.herbs,
      };
    }
    if (upgradesUpdated) {
      this.clanState = {
        ...this.clanState,
        campUpgrades: nextUpgrades,
      };
    }
  }

  private fireQuest(trigger: QuestTrigger): void {
    const res = advanceQuestsByTrigger(this.questState, trigger);
    if (res.state !== this.questState) {
      this.questState = res.state;
    }
    if (res.newlyCompleted.length > 0) {
      this.applyQuestRewards(res.newlyCompleted);
      const q = res.newlyCompleted[0];
      this.setFeedback(`Aufgabe gelöst: ${q.title} (${q.reward})`);
    }
    if (
      trigger !== 'full_camp' &&
      this.questState.activeIds.includes(36) &&
      this.questState.completedIds.length >= QUEST_CATALOG.length - 1
    ) {
      const finalRes = advanceQuestsByTrigger(this.questState, 'full_camp');
      if (finalRes.state !== this.questState) {
        this.questState = finalRes.state;
      }
      if (finalRes.newlyCompleted.length > 0) {
        this.applyQuestRewards(finalRes.newlyCompleted);
        const fq = finalRes.newlyCompleted[0];
        this.setFeedback(`Aufgabe gelöst: ${fq.title} (${fq.reward})`);
      }
    }
  }

  onStateChange(listener: ((snapshot: HudSnapshot) => void) | null): void {
    this.stateListener = listener;
    if (listener) {
      this.emitSnapshot(true);
    }
  }

  async init(container: HTMLElement): Promise<void> {
    if (this.destroyed || this.app) return;

    const app = new Application();
    this.app = app;
    const initialWidth = Math.max(container.clientWidth || 0, 1);
    const initialHeight = Math.max(container.clientHeight || 0, 1);
    this.width = initialWidth;
    this.height = initialHeight;

    try {
      await app.init({
        width: initialWidth,
        height: initialHeight,
        backgroundColor: getSeasonAmbientColor(
          this.activeZone.ambientColor,
          this.survivalState.season,
          this.territoryState.isSummerStorm,
        ),
        antialias: true,
        resolution: getDevicePixelRatioSafe(),
        autoDensity: true,
      });
    } catch {
      this.app = null;
      return;
    }

    if (this.destroyed) {
      app.destroy(true, { children: true });
      this.app = null;
      return;
    }

    container.appendChild(app.canvas);
    this.initialized = true;

    if (this.width !== initialWidth || this.height !== initialHeight) {
      app.renderer.resize(this.width, this.height, getDevicePixelRatioSafe());
    }

    const world = new Container();
    this.world = world;
    app.stage.addChild(world);

    const weatherOverlay = createWeatherOverlay();
    this.weatherOverlay = weatherOverlay;
    app.stage.addChild(weatherOverlay.root);

    this.playerVisual = createPlayerCat();
    this.mountZone(this.activeZone, true);
    this.syncAmbientAudio();

    app.ticker.add(this.handleTick);
    this.emitSnapshot(true);
  }

  private getCurrentHerbNodes(): HerbNode[] {
    return this.zoneHerbs[this.activeZone.id] ?? [];
  }

  private destroyFollowerVisual(): void {
    if (this.followerVisual) {
      this.followerVisual.container.removeFromParent();
      this.followerVisual.container.destroy({ children: true });
      this.followerVisual = null;
    }
  }

  private populateZoneNpcsAndBorders(
    rendered: RenderedZone,
    zone: ZoneMap,
    options?: { rebuildBorders?: boolean; resetFollowerPos?: boolean },
  ): void {
    const rebuildBorders = options?.rebuildBorders ?? false;
    const resetFollowerPos = options?.resetFollowerPos ?? false;

    // Clear existing dynamic NPC visuals and previous follower sprite (prevents ghost leaks)
    this.destroyFollowerVisual();

    for (const ref of rendered.npcVisuals.values()) {
      ref.container.removeFromParent();
      ref.container.destroy({ children: true });
    }
    rendered.npcVisuals.clear();

    if (rebuildBorders) {
      for (const ref of rendered.borderVisuals.values()) {
        ref.container.removeFromParent();
        ref.container.destroy({ children: true });
      }
      rendered.borderVisuals.clear();
    }

    // Camp companions & kits
    if (zone.id === 'camp') {
      this.clanState.companions.forEach((c, idx) => {
        if (c.isFollowing) return;
        const spot = CAMP_COMPANION_SPOTS[idx % CAMP_COMPANION_SPOTS.length];
        const tag = c.isHealer ? `${c.name} (Heilerin)` : c.name;
        const ref = createNpcCatSprite(
          c.id,
          tag,
          c.coatColor,
          spot.col,
          spot.row,
          0.95,
          c.isHealer ? 0xf5e296 : 0xf2e8cf,
        );
        rendered.npcVisuals.set(c.id, ref);
        rendered.entityLayer.addChild(ref.container);
      });

      this.clanState.kits.forEach((k, idx) => {
        if (k.graduated) return;
        const ref = createNpcCatSprite(
          k.id,
          k.name,
          0xd2a873,
          6.8 + idx * 1.1,
          9.8,
          0.66,
          0xfbe9c3,
        );
        rendered.npcVisuals.set(k.id, ref);
        rendered.entityLayer.addChild(ref.container);
      });
    }

    // Mentor & unrecruited strays
    for (const s of this.clanState.strays) {
      if (s.zoneId !== zone.id || s.recruited) continue;
      const badge = s.isMentor ? 0xf6df78 : 0xe9dfc8;
      const label = s.isMentor ? `${s.name} (Mentor)` : s.name;
      const ref = createNpcCatSprite(s.id, label, s.coatColor, s.col, s.row, 0.96, badge);
      rendered.npcVisuals.set(s.id, ref);
      rendered.entityLayer.addChild(ref.container);
    }

    // 3 fixed border markers (only built on zone mount / territory reset)
    if (rebuildBorders) {
      for (const bp of this.territoryState.borderPoints) {
        if (bp.zoneId !== zone.id) continue;
        const isOverdue = bp.daysSinceMarked >= PATROL_CYCLE_DAYS;
        const markedToday = this.territoryState.markedTodayIds.includes(bp.id);
        const ref = createBorderMarkerSprite(
          bp.id,
          bp.label,
          bp.col,
          bp.row,
          isOverdue,
          markedToday,
        );
        rendered.borderVisuals.set(bp.id, ref);
        rendered.entityLayer.addChild(ref.container);
      }
    }

    // Active follower cat walks beside player in all zones
    const follower = this.getActiveFollower();
    if (follower) {
      const keepPos =
        !resetFollowerPos &&
        this.activeFollowerId === follower.id &&
        isPositionWalkable(zone, this.followerCol, this.followerRow);
      if (!keepPos) {
        const spawnCol = this.playerState.col - 1.1;
        const spawnRow = this.playerState.row + 0.6;
        if (isPositionWalkable(zone, spawnCol, spawnRow)) {
          this.followerCol = spawnCol;
          this.followerRow = spawnRow;
        } else {
          this.followerCol = this.playerState.col;
          this.followerRow = this.playerState.row;
        }
        this.followerFacingX = this.playerState.facingX >= 0 ? 1 : -1;
      }
      this.activeFollowerId = follower.id;
      const ref = createNpcCatSprite(
        `follower_${follower.id}`,
        follower.name,
        follower.coatColor,
        this.followerCol,
        this.followerRow,
        0.92,
        0xcfe8be,
      );
      this.followerVisual = ref;
      rendered.entityLayer.addChild(ref.container);
    } else {
      this.activeFollowerId = null;
    }
  }

  private mountZone(zone: ZoneMap, snapCamera: boolean): void {
    if (!this.world || !this.app || !this.playerVisual) return;

    // Detach persistent player visual BEFORE destroying the previous zone scene!
    this.playerVisual.root.removeFromParent();
    this.destroyFollowerVisual();

    if (this.renderedZone) {
      this.renderedZone.root.removeFromParent();
      this.renderedZone.root.destroy({ children: true });
      this.renderedZone = null;
    }

    this.activeZone = zone;
    this.app.renderer.background.color = getSeasonAmbientColor(
      zone.ambientColor,
      this.survivalState.season,
      this.territoryState.isSummerStorm,
    );

    const herbs = this.zoneHerbs[zone.id] ?? [];
    const prey = zone.id === 'forest' ? this.forestPrey : [];
    const predators = this.zonePredators[zone.id] ?? [];
    const vehicles = zone.id === 'road' ? this.roadVehicles : [];

    const rendered = buildZoneScene(
      zone,
      herbs,
      prey,
      predators,
      vehicles,
      this.survivalState.season,
      this.territoryState.isSummerStorm,
    );
    this.renderedZone = rendered;
    this.world.addChild(rendered.root);
    rendered.entityLayer.addChild(this.playerVisual.root);
    this.populateZoneNpcsAndBorders(rendered, zone, {
      rebuildBorders: true,
      resetFollowerPos: true,
    });

    this.nearestInteractable = findNearestInteractable(
      zone,
      this.playerState.col,
      this.playerState.row,
    );
    this.nearestHerbNode = findNearestHerbNode(
      herbs,
      this.playerState.col,
      this.playerState.row,
    );
    this.nearestPounceTarget = null;
    this.nearestStray = null;
    this.nearestCampCompanion = null;
    this.nearestBorderPoint = null;
    this.lastScentCalcCol = -999;
    this.lastScentCalcRow = -999;
    this.lastScentHerbId = null;
    this.lastScentZoneId = null;

    this.updateProximityTargets();
    updatePlayerCatVisual(this.playerVisual, this.playerState, this.elapsedSeconds, 0);
    if (zone.id === 'forest') {
      updatePreyVisuals(rendered, this.forestPrey, this.elapsedSeconds);
    }
    if (predators.length > 0) {
      updatePredatorVisuals(rendered, predators, this.elapsedSeconds);
    }
    if (zone.id === 'road') {
      updateVehicleVisuals(rendered, this.roadVehicles);
    }
    if (this.weatherOverlay) {
      updateWeatherOverlay(
        this.weatherOverlay,
        this.getActiveWeatherKind(),
        this.width,
        this.height,
        this.elapsedSeconds,
      );
    }

    this.refreshScentTrail(true);

    const playerIso = gridToIso(this.playerState.col, this.playerState.row);
    if (snapCamera || !this.cameraInitialized) {
      this.cameraX = playerIso.x;
      this.cameraY = playerIso.y;
      this.cameraInitialized = true;
    }
    this.updateCameraScaleAndPosition(1);
  }

  private refreshScentTrail(force: boolean): void {
    if (!this.renderedZone) return;
    const herbId = this.survivalState.trackedHerbId;
    if (!herbId) {
      if (this.lastScentHerbId !== null || force) {
        drawScentTrail(this.renderedZone.scentTrail, []);
        this.lastScentHerbId = null;
        this.lastScentCalcCol = -999;
        this.lastScentCalcRow = -999;
      }
      return;
    }

    const moved = Math.hypot(
      this.playerState.col - this.lastScentCalcCol,
      this.playerState.row - this.lastScentCalcRow,
    );
    if (
      !force &&
      moved < 0.5 &&
      herbId === this.lastScentHerbId &&
      this.activeZone.id === this.lastScentZoneId
    ) {
      return;
    }

    this.lastScentCalcCol = this.playerState.col;
    this.lastScentCalcRow = this.playerState.row;
    this.lastScentHerbId = herbId;
    this.lastScentZoneId = this.activeZone.id;

    const target = resolveScentTarget(
      this.activeZone,
      herbId,
      this.getCurrentHerbNodes(),
      { col: this.playerState.col, row: this.playerState.row },
    );
    if (!target) {
      drawScentTrail(this.renderedZone.scentTrail, []);
      return;
    }

    const path = findGridPath(
      this.activeZone,
      { col: this.playerState.col, row: this.playerState.row },
      target.target,
    );
    drawScentTrail(this.renderedZone.scentTrail, path);
  }

  private getWorldScale(): number {
    const minSide = Math.min(this.width, this.height);
    return Math.max(0.85, Math.min(1.38, minSide / 620));
  }

  private updateCameraScaleAndPosition(lerpFactor: number): void {
    if (!this.world) return;
    const targetIso = gridToIso(this.playerState.col, this.playerState.row);
    const scale = this.getWorldScale();
    const halfViewW = this.width / (2 * scale);
    const halfViewH = this.height / (2 * scale);
    const pad = 120;

    const minWorldX = -(this.activeZone.height - 1) * (TILE_WIDTH / 2);
    const maxWorldX = (this.activeZone.width - 1) * (TILE_WIDTH / 2);
    const minWorldY = 0;
    const maxWorldY = (this.activeZone.width + this.activeZone.height - 2) * (TILE_HEIGHT / 2);

    const minCamX = minWorldX + halfViewW - pad;
    const maxCamX = maxWorldX - halfViewW + pad;
    const clampedTargetX =
      minCamX <= maxCamX
        ? Math.max(minCamX, Math.min(maxCamX, targetIso.x))
        : (minWorldX + maxWorldX) / 2;

    const offsetY = 24 / scale;
    const minCamY = minWorldY + halfViewH - pad + offsetY;
    const maxCamY = maxWorldY - halfViewH + pad + offsetY;
    const clampedTargetY =
      minCamY <= maxCamY
        ? Math.max(minCamY, Math.min(maxCamY, targetIso.y))
        : (minWorldY + maxWorldY) / 2 + offsetY;

    this.cameraX += (clampedTargetX - this.cameraX) * lerpFactor;
    this.cameraY += (clampedTargetY - this.cameraY) * lerpFactor;

    this.world.scale.set(scale);
    this.world.position.set(
      this.width / 2 - this.cameraX * scale,
      this.height / 2 - this.cameraY * scale + 24,
    );
  }

  private updateProximityTargets(): void {
    // Stray or mentor nearby
    this.nearestStray = null;
    for (const s of this.clanState.strays) {
      if (s.zoneId !== this.activeZone.id || s.recruited) continue;
      if (Math.hypot(this.playerState.col - s.col, this.playerState.row - s.row) <= 1.85) {
        this.nearestStray = s;
        break;
      }
    }

    // Camp companion nearby for dialogue (pick nearest within radius)
    this.nearestCampCompanion = null;
    if (this.activeZone.id === 'camp') {
      let bestDist = Number.POSITIVE_INFINITY;
      for (let idx = 0; idx < this.clanState.companions.length; idx += 1) {
        const c = this.clanState.companions[idx];
        if (c.isFollowing) continue;
        const spot = CAMP_COMPANION_SPOTS[idx % CAMP_COMPANION_SPOTS.length];
        const dist = Math.hypot(this.playerState.col - spot.col, this.playerState.row - spot.row);
        if (dist <= 1.65 && dist < bestDist) {
          bestDist = dist;
          this.nearestCampCompanion = c;
        }
      }
    }

    this.nearestBorderPoint = findNearestBorderPoint(
      this.territoryState,
      this.activeZone.id,
      this.playerState.col,
      this.playerState.row,
    );
  }

  private computePawAction(): { kind: PawActionKind; label: string } {
    if (this.playerState.isSwimming) return { kind: 'paddle', label: 'Paddeln' };
    if (this.nearestPounceTarget) return { kind: 'pounce', label: 'Fangsprung!' };
    if (this.nearestStray) {
      return {
        kind: 'npc',
        label: this.nearestStray.isMentor ? 'Sprechen' : this.nearestStray.name,
      };
    }
    if (this.nearestBorderPoint) return { kind: 'border', label: 'Markieren' };
    if (this.nearestHerbNode) {
      return { kind: 'herb', label: getHerbDefinition(this.nearestHerbNode.herbId).name };
    }
    if (this.nearestCampCompanion) {
      return { kind: 'npc', label: 'Sprechen' };
    }
    if (this.nearestInteractable) {
      switch (this.nearestInteractable.kind) {
        case 'moss_bed':
          return { kind: 'sleep', label: 'Schlafen' };
        case 'prey_pile':
          return {
            kind: 'deposit',
            label: this.survivalState.mouthPrey > 0 ? 'Ablegen' : 'Vorratsplatz',
          };
        case 'exit':
          return { kind: 'exit', label: this.nearestInteractable.label };
        case 'signpost':
          return { kind: 'inspect', label: this.nearestInteractable.label };
      }
    }
    if (this.getActiveFollower()) {
      return { kind: 'npc', label: 'Sprechen' };
    }
    return { kind: 'idle', label: 'Pfote' };
  }

  private completeDayEnd(exhausted: boolean): void {
    const hasHealer = this.clanState.companions.some((c) => c.isHealer);
    const hasHealerReviveSkill = this.clanState.companions.some(
      (c) => c.isHealer && c.hasReviveSkill,
    );
    const prevSeason = this.survivalState.season;

    // Evaluate clan daily tasks & kit aging first
    const clanRes = resolveClanDayEnd(this.clanState, this.survivalState.day);
    this.clanState = clanRes.clan;

    const mergedHerbs = { ...this.survivalState.herbs };
    for (const [k, v] of Object.entries(clanRes.herbsGained)) {
      const id = k as HerbId;
      mergedHerbs[id] = (mergedHerbs[id] ?? 0) + (v ?? 0);
    }

    const survivalBefore = {
      ...this.survivalState,
      campPreyStock: this.survivalState.campPreyStock + clanRes.preyGained,
      herbs: mergedHerbs,
    };

    const activeKits = this.clanState.kits.filter((k) => !k.graduated).length;
    const clanFoodNeed = 1 + this.clanState.companions.length + activeKits;
    const { state: nextSurvival, summary } = advanceDay(survivalBefore, {
      exhausted,
      hasHealer,
      hasHealerReviveSkill,
      clanFoodNeed,
    });
    this.survivalState = nextSurvival;
    this.daySummary = summary;
    this.activeCombat = null;
    this.joystickInput = { x: 0, y: 0 };
    this.stealthBypassedToday = false;
    this.roadHitCooldown = 0;

    if (this.wasWetThisDay && !summary.wetFurBecameCold) {
      this.fireQuest('dry_wet_fur');
    }
    this.wasWetThisDay = false;

    if (summary.wasHungry) {
      this.fedStreakDays = 0;
    } else {
      this.fedStreakDays += 1;
      if (this.fedStreakDays >= 3) this.fireQuest('fed_streak_3');
    }

    if (prevSeason === 'winter' && summary.season === 'spring') {
      this.fireQuest('survive_winter');
    }
    if (nextSurvival.campPreyStock >= 8) {
      this.fireQuest('winter_stock');
    }

    const terrRes = advanceTerritoryDay(this.territoryState, summary.season, summary.nextDay);
    this.territoryState = terrRes.territory;
    if (terrRes.stormEnded) {
      this.fireQuest('survive_storm');
    }
    this.pendingOverduePredators = terrRes.overdueCount > 0 ? 1 : 0;

    this.resetWorldEntities();

    const camp = getZone('camp');
    this.playerState = {
      ...this.playerState,
      zoneId: camp.id,
      col: camp.spawn.col,
      row: camp.spawn.row,
      isMoving: false,
      isCrouching: false,
      isSwimming: false,
      isSprinting: false,
      stamina: summary.nextMorningStamina,
      exitCooldown: 0.6,
    };
    this.mountZone(camp, true);
    this.syncAmbientAudio();
    this.audio?.playSfx('sleep');
    this.emitSnapshot(true);
  }

  private handleTick = (ticker: { deltaMS: number }): void => {
    if (this.destroyed || !this.renderedZone || !this.playerVisual) return;

    const dt = Math.max(0, Math.min(ticker.deltaMS / 1000, 0.1));
    this.elapsedSeconds += dt;

    if (this.weatherOverlay) {
      updateWeatherOverlay(
        this.weatherOverlay,
        this.getActiveWeatherKind(),
        this.width,
        this.height,
        this.elapsedSeconds,
      );
    }

    if (this.daySummary || this.activeCombat) {
      updatePlayerCatVisual(this.playerVisual, this.playerState, this.elapsedSeconds, 0);
      return;
    }

    let inputX = this.joystickInput.x + this.keyboardInput.x;
    let inputY = this.joystickInput.y + this.keyboardInput.y;
    const mag = Math.hypot(inputX, inputY);
    if (mag > 1) {
      inputX /= mag;
      inputY /= mag;
    }

    const stepped = stepPlayer(this.playerState, this.activeZone, { x: inputX, y: inputY }, dt);
    this.playerState = stepped.state;
    this.nearestInteractable = stepped.nearestInteractable;
    this.nearestHerbNode = findNearestHerbNode(
      this.getCurrentHerbNodes(),
      this.playerState.col,
      this.playerState.row,
    );
    this.updateProximityTargets();

    // Wet fur from river swimming & drying off inside warm camp den
    if (this.playerState.isSwimming && !this.survivalState.wetFur) {
      this.survivalState = { ...this.survivalState, wetFur: true };
      this.wasWetThisDay = true;
      this.fireQuest('swim_river');
      this.setFeedback('Nasses Fell! Trockne dich am Moosbett in der Höhle.');
    } else if (
      this.activeZone.id === 'camp' &&
      this.survivalState.wetFur &&
      Math.hypot(this.playerState.col - 7, this.playerState.row - 8) <= 2.4
    ) {
      this.survivalState = dryOffAtCamp(this.survivalState);
      this.setFeedback('Dein Fell trocknet in der warmen Höhle!');
    }

    if (this.activeZone.id === 'river' && this.playerState.row >= 17.5) {
      this.fireQuest('cross_river');
    }
    if (this.activeZone.id === 'road' && this.playerState.col >= 19.5) {
      this.fireQuest('cross_road');
    }

    if (stepped.triggeredExit) {
      if (this.activeZone.id === 'camp' && !canLeaveCamp(this.territoryState)) {
        // Push player safely back inside camp during summer storm (backlog.md)
        this.playerState = {
          ...this.playerState,
          col: Math.min(this.playerState.col, 22.0),
          exitCooldown: 0.4,
        };
        this.setFeedback('Ein Sommer-Sturm tobt! Du kannst die Höhle heute nicht verlassen.');
      } else {
        this.performZoneExit(stepped.triggeredExit.id);
        return;
      }
    }

    // Smooth follower cat movement with walkability, depth & refresh-rate independence
    if (this.followerVisual) {
      const targetCol = this.playerState.col - 1.05;
      const targetRow = this.playerState.row + 0.55;
      const prevIso = gridToIso(this.followerCol, this.followerRow);
      const followLerp = 1 - Math.exp(-4.5 * dt);
      const nextCol = this.followerCol + (targetCol - this.followerCol) * followLerp;
      const nextRow = this.followerRow + (targetRow - this.followerRow) * followLerp;
      if (isPositionWalkable(this.activeZone, nextCol, nextRow)) {
        this.followerCol = nextCol;
        this.followerRow = nextRow;
      } else {
        if (isPositionWalkable(this.activeZone, nextCol, this.followerRow)) {
          this.followerCol = nextCol;
        }
        if (isPositionWalkable(this.activeZone, this.followerCol, nextRow)) {
          this.followerRow = nextRow;
        }
      }
      const fp = gridToIso(this.followerCol, this.followerRow);
      const moveIsoX = fp.x - prevIso.x;
      const speedX = dt > 0 ? Math.abs(moveIsoX) / dt : 0;
      const moveSpeed = dt > 0 ? Math.hypot(moveIsoX, fp.y - prevIso.y) / dt : 0;
      if (speedX > 9) {
        this.followerFacingX = moveIsoX < 0 ? -1 : 1;
      }
      const isFollowerMoving = moveSpeed > 12;
      this.followerVisual.container.position.set(fp.x, fp.y);
      this.followerVisual.container.zIndex = depthKey(this.followerCol, this.followerRow) + 0.008;
      this.followerVisual.bodyGroup.scale.x = this.followerFacingX;
      this.followerVisual.bodyGroup.position.y = isFollowerMoving
        ? -Math.abs(Math.sin(this.elapsedSeconds * 10)) * 2.4
        : Math.sin(this.elapsedSeconds * 2.1) * 0.5;
      this.followerVisual.tail.rotation =
        Math.sin(this.elapsedSeconds * (isFollowerMoving ? 7.5 : 2.6)) * 0.14;
    }

    // Idle tail sway for camp/stray NPCs (zero geometry redraw)
    for (const ref of this.renderedZone.npcVisuals.values()) {
      ref.tail.rotation = Math.sin(this.elapsedSeconds * 2.2 + ref.col) * 0.1;
    }

    if (this.activeZone.id === 'forest') {
      const preyResult = stepPrey(
        this.forestPrey,
        this.activeZone,
        this.playerState,
        dt,
        this.elapsedSeconds,
      );
      this.forestPrey = preyResult.prey;
      this.nearestPounceTarget = preyResult.nearestPounceTarget;
      updatePreyVisuals(this.renderedZone, this.forestPrey, this.elapsedSeconds);
    } else {
      this.nearestPounceTarget = null;
    }

    let forceSnapshot = false;
    if (this.roadHitCooldown > 0) {
      this.roadHitCooldown = Math.max(0, this.roadHitCooldown - dt);
    }
    if (this.activeZone.id === 'road') {
      const roadRes = stepVehicles(this.roadVehicles, this.activeZone, this.playerState, dt);
      this.roadVehicles = roadRes.vehicles;
      updateVehicleVisuals(this.renderedZone, this.roadVehicles);
      if (roadRes.hitPlayer && this.roadHitCooldown <= 0) {
        this.roadHitCooldown = 2.0;
        this.survivalState = addCondition(
          addCondition(this.survivalState, 'bleeding'),
          'pain',
        );
        const kb = roadRes.knockbackPos;
        if (kb && isPositionWalkable(this.activeZone, kb.col, kb.row)) {
          this.playerState = {
            ...this.playerState,
            col: kb.col,
            row: kb.row,
            stamina: Math.max(15, this.playerState.stamina - 30),
          };
        } else {
          this.playerState = {
            ...this.playerState,
            stamina: Math.max(15, this.playerState.stamina - 30),
          };
        }
        this.setFeedback(
          'Von einem Fahrzeug gestreift! Blutung & Schmerzen — Schachtelhalm / Weidenrinde.',
        );
        forceSnapshot = true;
      }
    }

    const preds = this.zonePredators[this.activeZone.id] ?? [];
    if (preds.length > 0) {
      const predRes = stepPredators(
        preds,
        this.activeZone,
        this.playerState,
        dt,
        this.elapsedSeconds,
      );
      this.zonePredators[this.activeZone.id] = predRes.predators;
      updatePredatorVisuals(this.renderedZone, predRes.predators, this.elapsedSeconds);
      if (predRes.engagedPredator) {
        this.joystickInput = { x: 0, y: 0 };
        this.activeCombat = startCombat(
          predRes.engagedPredator,
          this.playerState.stamina,
          this.playerState.maxStamina,
        );
        this.emitSnapshot(true);
        return;
      }
      if (!this.stealthBypassedToday && this.playerState.inCover && this.playerState.isCrouching) {
        for (const p of predRes.predators) {
          if (
            !p.defeatedToday &&
            Math.hypot(this.playerState.col - p.col, this.playerState.row - p.row) < 4.5
          ) {
            this.stealthBypassedToday = true;
            this.fireQuest('stealth_bypass');
            break;
          }
        }
      }
    }

    if (this.playerState.stamina <= 0) {
      this.completeDayEnd(true);
      return;
    }

    if (this.lungeTimer > 0) this.lungeTimer = Math.max(0, this.lungeTimer - dt);
    if (this.feedbackTimer > 0) {
      this.feedbackTimer -= dt;
      if (this.feedbackTimer <= 0) {
        this.feedbackTimer = 0;
        this.feedbackMessage = null;
      }
    }

    const lungeProgress = this.lungeTimer > 0 ? this.lungeTimer / 0.24 : 0;
    updatePlayerCatVisual(this.playerVisual, this.playerState, this.elapsedSeconds, lungeProgress);

    const bushLerp = 1 - Math.exp(-8 * dt);
    for (const bush of this.renderedZone.coverBushes) {
      const dist = Math.hypot(this.playerState.col - bush.col, this.playerState.row - bush.row);
      bush.container.alpha += ((dist < 1.15 ? 0.56 : 1) - bush.container.alpha) * bushLerp;
    }
    for (const ref of this.renderedZone.herbVisuals.values()) {
      if (!ref.container.visible) continue;
      ref.glow.alpha =
        ref.herbId === this.survivalState.trackedHerbId
          ? 0.55 + Math.sin(this.elapsedSeconds * 5) * 0.35
          : ref.herbId === 'star_herb'
            ? 0.45 + Math.sin(this.elapsedSeconds * 3.8) * 0.25
            : 0.28 + Math.sin(this.elapsedSeconds * 2.5) * 0.12;
    }
    const pulse = 0.62 + Math.sin(this.elapsedSeconds * 3.2) * 0.25;
    for (const marker of this.renderedZone.exitMarkers) marker.alpha = pulse;
    this.renderedZone.waterOverlay.alpha = 0.68 + Math.sin(this.elapsedSeconds * 2.6) * 0.22;

    // Smooth downstream river current drift along +col iso axis (kept within tile diamonds)
    if (this.activeZone.id === 'river') {
      const phaseA = (this.elapsedSeconds * 0.72) % 1;
      const phaseB = (phaseA + 0.5) % 1;
      const driftA = (phaseA - 0.5) * 9;
      const driftB = (phaseB - 0.5) * 9;
      this.renderedZone.currentLayerA.position.set(driftA, driftA * 0.5);
      this.renderedZone.currentLayerA.alpha = Math.sin(phaseA * Math.PI) * 0.9;
      this.renderedZone.currentLayerB.position.set(driftB, driftB * 0.5);
      this.renderedZone.currentLayerB.alpha = Math.sin(phaseB * Math.PI) * 0.9;
    }

    const ring = this.renderedZone.interactRing;
    let ringTarget: { col: number; row: number } | null =
      this.nearestPounceTarget ??
      this.nearestStray ??
      this.nearestBorderPoint ??
      this.nearestHerbNode ??
      null;
    if (!ringTarget && this.nearestCampCompanion) {
      const idx = this.clanState.companions.indexOf(this.nearestCampCompanion);
      if (idx >= 0) {
        ringTarget = CAMP_COMPANION_SPOTS[idx % CAMP_COMPANION_SPOTS.length];
      }
    }
    if (!ringTarget) {
      ringTarget = this.nearestInteractable;
    }
    if (ringTarget && !this.playerState.isSwimming) {
      const pos = gridToIso(ringTarget.col, ringTarget.row);
      const ringWave = Math.sin(this.elapsedSeconds * 4.5);
      ring.visible = true;
      ring.position.set(pos.x, pos.y);
      ring.scale.set(0.96 + ringWave * 0.06);
      ring.alpha = 0.65 + ringWave * 0.25;
    } else {
      ring.visible = false;
    }

    this.refreshScentTrail(false);
    this.updateCameraScaleAndPosition(1 - Math.exp(-8.5 * dt));
    this.emitSnapshot(forceSnapshot);
  };

  private performZoneExit(exitId: string): string | null {
    const exit = this.activeZone.exits.find((e) => e.id === exitId);
    if (!exit) return null;

    if (this.activeZone.id === 'camp' && !canLeaveCamp(this.territoryState)) {
      const msg = 'Ein Sommer-Sturm tobt! Du kannst die Höhle heute nicht verlassen.';
      this.setFeedback(msg);
      this.emitSnapshot(true);
      return msg;
    }

    const targetZone = getZone(exit.targetZone);
    this.playerState = transitionToZone(this.playerState, exit);
    this.mountZone(targetZone, true);
    this.syncAmbientAudio();
    this.audio?.playSfx('zone');

    if (targetZone.id !== 'camp') {
      this.fireQuest('enter_new_zone');
    }

    const message = `Betreten: ${targetZone.name}`;
    this.setFeedback(message);
    this.emitSnapshot(true);
    return message;
  }

  private setFeedback(message: string): void {
    this.feedbackMessage = message;
    this.feedbackTimer = FEEDBACK_DURATION_SEC;
  }

  private emitSnapshot(force: boolean): void {
    if (!this.stateListener) return;

    const normX = Math.max(
      0,
      Math.min(1, this.playerState.col / Math.max(1, this.activeZone.width - 1)),
    );
    const normY = Math.max(
      0,
      Math.min(1, this.playerState.row / Math.max(1, this.activeZone.height - 1)),
    );
    const roundedX = Math.round(normX * 100) / 100;
    const roundedY = Math.round(normY * 100) / 100;
    const roundedStamina = Math.round(this.playerState.stamina);
    const paw = this.computePawAction();
    const daySummaryDay = this.daySummary ? this.daySummary.completedDay : 0;
    const c = this.snapCache;

    if (
      !force &&
      c.valid &&
      c.zoneId === this.activeZone.id &&
      c.day === this.survivalState.day &&
      c.season === this.survivalState.season &&
      c.campPreyStock === this.survivalState.campPreyStock &&
      c.mouthPrey === this.survivalState.mouthPrey &&
      c.wetFur === this.survivalState.wetFur &&
      c.condsRef === this.survivalState.conditions &&
      c.herbsRef === this.survivalState.herbs &&
      c.trackedHerbId === this.survivalState.trackedHerbId &&
      c.roundedX === roundedX &&
      c.roundedY === roundedY &&
      c.isCrouching === this.playerState.isCrouching &&
      c.isSwimming === this.playerState.isSwimming &&
      c.isSprinting === this.playerState.isSprinting &&
      c.inCover === this.playerState.inCover &&
      c.roundedStamina === roundedStamina &&
      c.nearestInteractable === this.nearestInteractable &&
      c.pawKind === paw.kind &&
      c.pawLabel === paw.label &&
      c.feedbackMessage === this.feedbackMessage &&
      c.combatRef === this.activeCombat &&
      c.daySummaryDay === daySummaryDay &&
      c.clanRef === this.clanState &&
      c.terrRef === this.territoryState &&
      c.questRef === this.questState
    ) {
      return;
    }

    c.valid = true;
    c.zoneId = this.activeZone.id;
    c.day = this.survivalState.day;
    c.season = this.survivalState.season;
    c.campPreyStock = this.survivalState.campPreyStock;
    c.mouthPrey = this.survivalState.mouthPrey;
    c.wetFur = this.survivalState.wetFur;
    c.condsRef = this.survivalState.conditions;
    c.herbsRef = this.survivalState.herbs;
    c.trackedHerbId = this.survivalState.trackedHerbId;
    c.roundedX = roundedX;
    c.roundedY = roundedY;
    c.isCrouching = this.playerState.isCrouching;
    c.isSwimming = this.playerState.isSwimming;
    c.isSprinting = this.playerState.isSprinting;
    c.inCover = this.playerState.inCover;
    c.roundedStamina = roundedStamina;
    c.nearestInteractable = this.nearestInteractable;
    c.pawKind = paw.kind;
    c.pawLabel = paw.label;
    c.feedbackMessage = this.feedbackMessage;
    c.combatRef = this.activeCombat;
    c.daySummaryDay = daySummaryDay;
    c.clanRef = this.clanState;
    c.terrRef = this.territoryState;
    c.questRef = this.questState;

    this.stateListener({
      zoneId: this.activeZone.id,
      zoneName: this.activeZone.name,
      day: this.survivalState.day,
      season: this.survivalState.season,
      campPreyStock: this.survivalState.campPreyStock,
      mouthPrey: this.survivalState.mouthPrey,
      maxMouthPrey: this.survivalState.maxMouthPrey,
      wetFur: this.survivalState.wetFur,
      conditions: this.survivalState.conditions.map((c) => ({ ...c })),
      herbs: { ...this.survivalState.herbs },
      trackedHerbId: this.survivalState.trackedHerbId,
      playerNormX: normX,
      playerNormY: normY,
      isCrouching: this.playerState.isCrouching,
      isSwimming: this.playerState.isSwimming,
      isSprinting: this.playerState.isSprinting,
      inCover: this.playerState.inCover,
      stamina: this.playerState.stamina,
      maxStamina: this.playerState.maxStamina,
      nearestInteractable: this.nearestInteractable,
      pawActionKind: paw.kind,
      pawActionLabel: paw.label,
      feedbackMessage: this.feedbackMessage,
      activeCombat: this.activeCombat ? { ...this.activeCombat } : null,
      daySummary: this.daySummary,
      clan: this.clanState,
      territory: this.territoryState,
      activeQuests: getActiveQuests(this.questState),
      completedQuestIds: [...this.questState.completedIds],
      completedQuestCount: this.questState.completedIds.length,
      totalQuestCount: QUEST_CATALOG.length,
    });
  }

  setJoystickInput(x: number, y: number): void {
    this.joystickInput = {
      x: Number.isFinite(x) ? x : 0,
      y: Number.isFinite(y) ? y : 0,
    };
  }

  setKeyboardInput(x: number, y: number): void {
    this.keyboardInput = {
      x: Number.isFinite(x) ? x : 0,
      y: Number.isFinite(y) ? y : 0,
    };
  }

  toggleCrouch(): void {
    if (this.playerState.isSwimming) return;
    this.playerState = { ...this.playerState, isCrouching: !this.playerState.isCrouching };
    this.emitSnapshot(true);
  }

  toggleRoadSprint(): void {
    if (this.activeZone.id !== 'road') return;
    this.playerState = { ...this.playerState, isSprinting: !this.playerState.isSprinting };
    this.emitSnapshot(true);
  }

  // Clan management actions exposed to UI
  assignClanHealer(companionId: string): void {
    this.clanState = assignHealer(this.clanState, companionId);
    this.fireQuest('assign_healer');
    if (this.renderedZone) this.populateZoneNpcsAndBorders(this.renderedZone, this.activeZone);
    this.emitSnapshot(true);
  }

  unlockClanReviveSkill(): void {
    this.clanState = unlockHealerReviveSkill(this.clanState);
    this.fireQuest('unlock_revive');
    this.setFeedback('Wiederbelebungs-Skill bei der Heilerin freigeschaltet!');
    this.emitSnapshot(true);
  }

  setClanTask(companionId: string, task: DailyTask): void {
    this.clanState = setCompanionTask(this.clanState, companionId, task);
    this.fireQuest('assign_task');
    this.emitSnapshot(true);
  }

  toggleClanFollower(companionId: string): void {
    this.clanState = toggleCompanionFollower(this.clanState, companionId);
    if (this.renderedZone) this.populateZoneNpcsAndBorders(this.renderedZone, this.activeZone);
    this.emitSnapshot(true);
  }

  talkToCompanion(companionId: string): void {
    const comp = this.clanState.companions.find((c) => c.id === companionId);
    if (!comp) return;
    const msg = getCompanionDialogue(comp, {
      season: this.survivalState.season,
      isStorm: this.territoryState.isSummerStorm,
      campPreyStock: this.survivalState.campPreyStock,
      injuredCount: this.clanState.companions.filter((c) => c.injured).length,
      day: this.survivalState.day,
    });
    this.audio?.playSfx('talk');
    this.setFeedback(msg);
    this.emitSnapshot(true);
  }

  startClanLitter(): void {
    this.clanState = startKitLitter(this.clanState);
    this.fireQuest('start_litter');
    if (this.renderedZone) this.populateZoneNpcsAndBorders(this.renderedZone, this.activeZone);
    this.setFeedback('Drei Junge sind im Lager eingezogen!');
    this.emitSnapshot(true);
  }

  trainKit(kitId: string, discipline: 'hunt' | 'swim'): void {
    const res = trainKitDiscipline(this.clanState, kitId, discipline);
    if (!res.ok) {
      this.setFeedback('Dieses Junge ist noch zu jung für das Training.');
    } else {
      this.clanState = res.clan;
      this.fireQuest(discipline === 'hunt' ? 'train_hunt' : 'train_swim');
      this.setFeedback(
        discipline === 'hunt' ? 'Jagd-Training abgeschlossen!' : 'Schwimm-Training abgeschlossen!',
      );
    }
    this.emitSnapshot(true);
  }

  startKitSparring(kitId: string): void {
    const kit = this.clanState.kits.find((k) => k.id === kitId);
    if (!kit || kit.graduated) return;
    this.joystickInput = { x: 0, y: 0 };
    this.activeCombat = startSparringCombat(
      kit.id,
      kit.name,
      this.playerState.stamina,
      this.playerState.maxStamina,
    );
    this.emitSnapshot(true);
  }

  runKitMentorExam(kitId: string): void {
    const res = completeMentorExam(this.clanState, kitId);
    if (res.graduated) {
      this.clanState = res.clan;
      this.fireQuest('mentor_exam');
      if (this.renderedZone) this.populateZoneNpcsAndBorders(this.renderedZone, this.activeZone);
      this.setFeedback('Mentor-Prüfung bestanden! Ein neues erwachsenes Clanmitglied.');
    } else {
      this.setFeedback('Alle 3 Disziplinen müssen vorher abgeschlossen sein.');
    }
    this.emitSnapshot(true);
  }

  performCombatAction(action: CombatAction): void {
    if (!this.activeCombat || this.activeCombat.status !== 'ongoing') return;
    const prevPlayerHits = this.activeCombat.playerHits;
    const prevEnemyHits = this.activeCombat.enemyHits;
    const next = resolveCombatTurn(this.activeCombat, action);
    this.activeCombat = next;
    if (!next.isSparring) {
      this.playerState = { ...this.playerState, stamina: next.playerStamina };
    }
    if (next.status === 'victory') {
      this.audio?.playSfx('victory');
    } else if (next.status === 'defeat') {
      this.audio?.playSfx('defeat');
    } else if (next.playerHits > prevPlayerHits) {
      this.audio?.playSfx('catch');
    } else if (next.enemyHits > prevEnemyHits) {
      this.audio?.playSfx('hit');
    } else {
      this.audio?.playSfx('dodge');
    }
    this.emitSnapshot(true);
  }

  closeCombatModal(): void {
    const combat = this.activeCombat;
    if (!combat || combat.status === 'ongoing') return;

    if (combat.isSparring && combat.sparringKitId) {
      if (combat.status === 'victory') {
        const res = trainKitDiscipline(this.clanState, combat.sparringKitId, 'spar');
        if (res.ok) {
          this.clanState = res.clan;
          this.fireQuest('train_spar');
          this.setFeedback('Krallenfreies Übungsduell abgeschlossen!');
        } else {
          this.setFeedback('Dieses Junge ist noch zu jung für das Training.');
        }
      } else {
        this.setFeedback('Guter Versuch! Wiederhole das Übungsduell jederzeit.');
      }
      this.activeCombat = null;
      this.emitSnapshot(true);
      return;
    }

    const list = this.zonePredators[this.activeZone.id] ?? [];
    if (combat.status === 'victory') {
      this.zonePredators[this.activeZone.id] = list.map((p) =>
        p.id === combat.predatorId ? { ...p, defeatedToday: true } : p,
      );
      if (combat.predatorKind === 'fox') this.fireQuest('defeat_fox');
      if (combat.predatorKind === 'badger') this.fireQuest('defeat_badger');
      if (combat.predatorKind === 'dog') this.fireQuest('defeat_dog');
      this.setFeedback(`${combat.predatorName} vertrieben!`);
    } else {
      this.survivalState = addCondition(this.survivalState, combat.defeatWound);
      this.zonePredators[this.activeZone.id] = list.map((p) =>
        p.id === combat.predatorId ? { ...p, aggroCooldown: 3.5 } : p,
      );
      const spawn = this.activeZone.spawn;
      const dx = spawn.col - this.playerState.col;
      const dy = spawn.row - this.playerState.row;
      const mag = Math.hypot(dx, dy) || 1;
      const nc = this.playerState.col + (dx / mag) * 2.2;
      const nr = this.playerState.row + (dy / mag) * 2.2;
      if (isPositionWalkable(this.activeZone, nc, nr)) {
        this.playerState = { ...this.playerState, col: nc, row: nr };
      }
      this.setFeedback('Verletzt zurückgewichen! Prüfe deine Heilzeile.');
    }

    if (this.renderedZone) {
      updatePredatorVisuals(
        this.renderedZone,
        this.zonePredators[this.activeZone.id] ?? [],
        this.elapsedSeconds,
      );
    }
    this.activeCombat = null;
    this.emitSnapshot(true);
  }

  treatPlayerCondition(conditionId: string): void {
    const cond = this.survivalState.conditions.find((c) => c.id === conditionId);
    const { state: next, curedName } = treatCondition(this.survivalState, conditionId);
    if (!curedName) {
      this.setFeedback('Dir fehlt das passende Heilkraut.');
    } else {
      this.survivalState = next;
      if (cond?.kind === 'scratch') this.fireQuest('cure_scratch');
      if (cond?.kind === 'deep_bite') this.fireQuest('cure_deep_bite');
      if (cond?.kind === 'bleeding') this.fireQuest('cure_bleeding');
      if (cond?.kind === 'cold') this.fireQuest('cure_cold');
      if (cond?.kind === 'pain') this.fireQuest('cure_pain');
      this.setFeedback(`${curedName} erfolgreich behandelt!`);
    }
    this.emitSnapshot(true);
  }

  setTrackedHerb(herbId: HerbId | null): void {
    this.survivalState = { ...this.survivalState, trackedHerbId: herbId };
    this.refreshScentTrail(true);
    if (herbId) {
      const def = getHerbDefinition(herbId);
      const target = resolveScentTarget(
        this.activeZone,
        herbId,
        this.getCurrentHerbNodes(),
        { col: this.playerState.col, row: this.playerState.row },
      );
      this.setFeedback(
        target
          ? `Geruchsspur: ${def.name} (${target.label})`
          : `Heute kein ${def.name} mehr in dieser Zone.`,
      );
    } else {
      this.setFeedback('Geruchsspur ausgeblendet.');
    }
    this.emitSnapshot(true);
  }

  dismissDaySummary(): void {
    if (this.daySummary?.isGameOver) {
      this.restartGame();
      return;
    }
    this.daySummary = null;
    this.setFeedback(`Tag ${this.survivalState.day} beginnt.`);
    this.emitSnapshot(true);
  }

  restartGame(): void {
    this.survivalState = createInitialSurvivalState();
    this.clanState = createInitialClanState();
    this.territoryState = createInitialTerritoryState();
    this.questState = createInitialQuestState();
    this.fedStreakDays = 0;
    this.wasWetThisDay = false;
    this.stealthBypassedToday = false;
    this.roadHitCooldown = 0;
    this.pendingOverduePredators = 0;
    this.lungeTimer = 0;
    this.feedbackTimer = 0;
    this.feedbackMessage = null;
    this.joystickInput = { x: 0, y: 0 };
    this.resetWorldEntities();
    const camp = getZone('camp');
    this.playerState = createInitialPlayerState(camp);
    this.daySummary = null;
    this.activeCombat = null;
    this.mountZone(camp, true);
    this.syncAmbientAudio();
    this.setFeedback('Neuer Lauf gestartet — Tag 1.');
    this.emitSnapshot(true);
  }

  triggerPawAction(): string | null {
    if (this.daySummary || this.activeCombat) return null;

    if (this.playerState.isSwimming) {
      this.playerState = triggerPaddle(this.playerState);
      this.emitSnapshot(true);
      return 'Paddelschlag!';
    }

    if (this.nearestPounceTarget) {
      const result = attemptPounce(
        this.playerState,
        this.forestPrey,
        this.nearestPounceTarget.id,
        this.survivalState.mouthPrey,
      );
      this.forestPrey = result.prey;
      this.playerState = { ...this.playerState, stamina: result.nextStamina };
      if (result.lungeTo && isPositionWalkable(this.activeZone, result.lungeTo.col, result.lungeTo.row)) {
        this.playerState = { ...this.playerState, col: result.lungeTo.col, row: result.lungeTo.row };
      }

      if (result.caught) {
        this.lungeTimer = 0.24;
        this.audio?.playSfx('catch');
        this.survivalState = {
          ...this.survivalState,
          mouthPrey: this.survivalState.mouthPrey + 1,
          preyCaughtToday: this.survivalState.preyCaughtToday + 1,
        };
        this.fireQuest('catch_prey');
        const animal = result.preyKind === 'bird' ? 'Vogel' : 'Maus';
        const msg = `${animal} gefangen! (Maul: ${this.survivalState.mouthPrey}/${this.survivalState.maxMouthPrey})`;
        this.setFeedback(msg);
        this.emitSnapshot(true);
        return msg;
      }
      if (result.reason === 'mouth_full') {
        const msg = 'Dein Maul ist voll (3/3). Bringe die Beute ins Lager!';
        this.setFeedback(msg);
        this.emitSnapshot(true);
        return msg;
      }
      if (result.reason === 'no_stamina') {
        const msg = 'Zu erschöpft für einen Fangsprung!';
        this.setFeedback(msg);
        this.emitSnapshot(true);
        return msg;
      }
      this.lungeTimer = 0.2;
      this.audio?.playSfx('pounce');
      const msg = 'Knapp verfehlt! Die Beute ist geflohen.';
      this.setFeedback(msg);
      this.emitSnapshot(true);
      return msg;
    }

    // Mentor or stray recruitment
    if (this.nearestStray) {
      const s = this.nearestStray;
      if (s.isMentor) {
        this.clanState = meetMentor(this.clanState);
        this.fireQuest('meet_mentor');
        this.setFeedback(s.thankText);
        this.emitSnapshot(true);
        return s.thankText;
      }
      if (this.clanState.companions.length >= MAX_COMPANIONS) {
        const msg = `Dein Clan ist bereits voll (${MAX_COMPANIONS}/${MAX_COMPANIONS} Gefährten).`;
        this.setFeedback(msg);
        this.emitSnapshot(true);
        return msg;
      }
      if (s.requirement === 'prey') {
        if (this.survivalState.mouthPrey < 1) {
          this.setFeedback(s.promptText);
          this.emitSnapshot(true);
          return s.promptText;
        }
      } else if (s.requirement === 'herb' && s.requiredHerbId) {
        if ((this.survivalState.herbs[s.requiredHerbId] ?? 0) < 1) {
          this.setFeedback(s.promptText);
          this.emitSnapshot(true);
          return s.promptText;
        }
      }

      const rec = recruitStray(this.clanState, s.id);
      if (!rec.recruited) {
        this.setFeedback(s.promptText);
        this.emitSnapshot(true);
        return s.promptText;
      }

      // Only deduct prey/herb after recruitment succeeded
      if (s.requirement === 'prey') {
        this.survivalState = { ...this.survivalState, mouthPrey: this.survivalState.mouthPrey - 1 };
      } else if (s.requirement === 'herb' && s.requiredHerbId) {
        this.survivalState = {
          ...this.survivalState,
          herbs: {
            ...this.survivalState.herbs,
            [s.requiredHerbId]: this.survivalState.herbs[s.requiredHerbId] - 1,
          },
        };
      }
      this.clanState = rec.clan;
      this.fireQuest('recruit_companion');
      if (this.clanState.companions.length >= MAX_COMPANIONS) this.fireQuest('five_companions');
      if (this.renderedZone) this.populateZoneNpcsAndBorders(this.renderedZone, this.activeZone);
      this.setFeedback(s.thankText);
      this.emitSnapshot(true);
      return s.thankText;
    }

    // Border patrol marker
    if (this.nearestBorderPoint) {
      const bp = this.nearestBorderPoint;
      const res = markBorderPoint(this.territoryState, bp.id);
      this.territoryState = res.territory;
      this.audio?.playSfx('border');
      const ref = this.renderedZone?.borderVisuals.get(bp.id);
      if (ref) redrawBorderBanner(ref.banner, false, ref.ring, true);
      if (res.allThreeMarkedToday) {
        this.fireQuest('complete_patrol');
        this.fireQuest('safe_borders');
        this.setFeedback('Alle 3 Grenzpunkte heute erneuert!');
      } else {
        this.setFeedback(`${bp.label} frisch markiert (${this.territoryState.markedTodayIds.length}/3).`);
      }
      this.emitSnapshot(true);
      return bp.label;
    }

    // Herb harvesting
    if (this.nearestHerbNode) {
      const target = this.nearestHerbNode;
      const def = getHerbDefinition(target.herbId);
      this.zoneHerbs[this.activeZone.id] = this.getCurrentHerbNodes().map((n) =>
        n.id === target.id ? { ...n, harvested: true } : n,
      );
      const vis = this.renderedZone?.herbVisuals.get(target.id);
      if (vis) vis.container.visible = false;

      this.survivalState = {
        ...this.survivalState,
        herbs: {
          ...this.survivalState.herbs,
          [target.herbId]: this.survivalState.herbs[target.herbId] + 1,
        },
        herbsGatheredToday: this.survivalState.herbsGatheredToday + 1,
      };
      if (this.survivalState.trackedHerbId === target.herbId) {
        this.fireQuest('harvest_herb_tracked');
      }
      if (target.herbId === 'star_herb') {
        this.fireQuest('find_star_herb');
      }
      this.nearestHerbNode = null;
      this.refreshScentTrail(true);
      this.audio?.playSfx('herb');
      const msg = `${def.name} gesammelt (${this.survivalState.herbs[target.herbId]} im Beutel).`;
      this.setFeedback(msg);
      this.emitSnapshot(true);
      return msg;
    }

    // Talking to a camp companion
    if (this.nearestCampCompanion) {
      this.talkToCompanion(this.nearestCampCompanion.id);
      return this.nearestCampCompanion.name;
    }

    const target = this.nearestInteractable;
    if (!target) {
      const follower = this.getActiveFollower();
      if (follower) {
        this.talkToCompanion(follower.id);
        return follower.name;
      }
      const msg = this.playerState.inCover
        ? 'Du lauschst leise aus dem Unterholz.'
        : 'Hier gibt es gerade nichts zu untersuchen.';
      this.setFeedback(msg);
      this.emitSnapshot(true);
      return msg;
    }

    if (target.kind === 'prey_pile') {
      const { state: nextSurvival, deposited } = depositMouthPrey(this.survivalState);
      this.survivalState = nextSurvival;
      if (nextSurvival.campPreyStock >= 8) this.fireQuest('winter_stock');
      const msg =
        deposited > 0
          ? `${deposited} Beute am Vorratsplatz abgelegt (Vorrat: ${nextSurvival.campPreyStock}).`
          : `Vorratsplatz: ${nextSurvival.campPreyStock} Beutestücke im Lager.`;
      this.setFeedback(msg);
      this.emitSnapshot(true);
      return msg;
    }

    if (target.kind === 'moss_bed') {
      if (this.questState.activeIds.includes(1)) {
        this.fireQuest('collect_moss');
        this.emitSnapshot(true);
        return 'Moosbett vorbereitet!';
      }
      this.completeDayEnd(false);
      return 'Du schläfst im Moosbett.';
    }

    if (target.kind === 'exit' && target.exitId) {
      return this.performZoneExit(target.exitId);
    }

    this.setFeedback(target.description);
    this.emitSnapshot(true);
    return target.description;
  }

  resize(width: number, height: number): void {
    const safeWidth = Number.isFinite(width) && width > 0 ? Math.max(1, width) : 1;
    const safeHeight = Number.isFinite(height) && height > 0 ? Math.max(1, height) : 1;
    this.width = safeWidth;
    this.height = safeHeight;
    if (!this.initialized || !this.app || this.destroyed) return;
    this.app.renderer.resize(safeWidth, safeHeight, getDevicePixelRatioSafe());
    this.updateCameraScaleAndPosition(1);
    if (this.weatherOverlay) {
      updateWeatherOverlay(
        this.weatherOverlay,
        this.getActiveWeatherKind(),
        safeWidth,
        safeHeight,
        this.elapsedSeconds,
      );
    }
  }

  destroy(): void {
    if (this.destroyed) return;
    this.destroyed = true;
    this.stateListener = null;
    if (this.app && this.initialized) {
      this.app.ticker.remove(this.handleTick);
      this.app.ticker.stop();
      this.destroyFollowerVisual();
      if (this.playerVisual) {
        this.playerVisual.root.removeFromParent();
        this.playerVisual.root.destroy({ children: true });
        this.playerVisual = null;
      }
      if (this.weatherOverlay) {
        this.weatherOverlay.root.removeFromParent();
        this.weatherOverlay.root.destroy({ children: true });
        this.weatherOverlay = null;
      }
      this.app.canvas.remove();
      this.app.destroy(true, { children: true });
      this.app = null;
      this.world = null;
      this.renderedZone = null;
      this.initialized = false;
    }
  }
}
