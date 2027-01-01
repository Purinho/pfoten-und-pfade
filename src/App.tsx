import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import {
  ACTIVE_SLOT_STORAGE_KEY,
  type CombatAction,
  type DailyTask,
  type HerbId,
  type InputVector,
  MAX_MOUTH_PREY,
  QUEST_CATALOG,
  SAVE_SLOTS,
  SAVE_VERSION,
  type SaveDataV1,
  type SaveSlotId,
  createInitialClanState,
  createInitialHerbInventory,
  createInitialQuestState,
  createInitialTerritoryState,
  deserializeSave,
  getActiveQuests,
  getSaveSlotKey,
  serializeSave,
} from './engine';
import type { HudSnapshot, SceneHost } from './game/SceneHost';
import { type PlatformServices, createWebPlatform } from './platform';
import { GameCanvas } from './ui/GameCanvas';
import { HudShell } from './ui/HudShell';
import { useKeyboardControls } from './ui/useKeyboardControls';

const INITIAL_QUEST_STATE = createInitialQuestState();

const INITIAL_SNAPSHOT: HudSnapshot = {
  zoneId: 'camp',
  zoneName: 'Höhle & Lager',
  day: 1,
  season: 'spring',
  campPreyStock: 2,
  mouthPrey: 0,
  maxMouthPrey: MAX_MOUTH_PREY,
  wetFur: false,
  conditions: [],
  herbs: createInitialHerbInventory(),
  trackedHerbId: null,
  playerNormX: 0.42,
  playerNormY: 0.5,
  isCrouching: false,
  isSwimming: false,
  isSprinting: false,
  inCover: false,
  stamina: 100,
  maxStamina: 100,
  nearestInteractable: null,
  pawActionKind: 'idle',
  pawActionLabel: 'Pfote',
  feedbackMessage: null,
  activeCombat: null,
  daySummary: null,
  clan: createInitialClanState(),
  territory: createInitialTerritoryState(),
  activeQuests: getActiveQuests(INITIAL_QUEST_STATE),
  completedQuestIds: [],
  completedQuestCount: 0,
  totalQuestCount: QUEST_CATALOG.length,
};

function parseActiveSlot(raw: string | null): SaveSlotId {
  if (raw === '2') return 2;
  if (raw === '3') return 3;
  return 1;
}

async function loadAllSaveSlots(
  platform: PlatformServices,
): Promise<{ activeSlot: SaveSlotId; slots: Record<SaveSlotId, SaveDataV1 | null> }> {
  const activeRaw = await platform.storage.getItem(ACTIVE_SLOT_STORAGE_KEY);
  const activeSlot = parseActiveSlot(activeRaw);
  const slots: Record<SaveSlotId, SaveDataV1 | null> = { 1: null, 2: null, 3: null };

  for (const slotId of SAVE_SLOTS) {
    const raw = await platform.storage.getItem(getSaveSlotKey(slotId));
    slots[slotId] = raw ? deserializeSave(raw) : null;
  }

  return { activeSlot, slots };
}

export function App() {
  const platform = useMemo(() => createWebPlatform(), []);
  const [host, setHost] = useState<SceneHost | null>(null);
  const [snapshot, setSnapshot] = useState<HudSnapshot>(INITIAL_SNAPSHOT);
  const [menuOpen, setMenuOpen] = useState(false);
  const [herbBookOpen, setHerbBookOpen] = useState(false);
  const [clanOpen, setClanOpen] = useState(false);
  const [questsOpen, setQuestsOpen] = useState(false);
  const [activeSlot, setActiveSlot] = useState<SaveSlotId>(1);
  const [saveSlots, setSaveSlots] = useState<Record<SaveSlotId, SaveDataV1 | null>>({
    1: null,
    2: null,
    3: null,
  });
  const [savesReady, setSavesReady] = useState(false);

  const hydratedHostRef = useRef<SceneHost | null>(null);
  const lastAutoSaveKeyRef = useRef<string>('');

  const blockingModalOpen = Boolean(snapshot.activeCombat || snapshot.daySummary);
  const anyOverlayOpen =
    blockingModalOpen || menuOpen || herbBookOpen || clanOpen || questsOpen;

  // Load saved clan slots from platform storage once on mount
  useEffect(() => {
    let cancelled = false;
    void loadAllSaveSlots(platform).then(({ activeSlot: loadedSlot, slots }) => {
      if (cancelled) return;
      setActiveSlot(loadedSlot);
      setSaveSlots(slots);
      setSavesReady(true);
    });
    return () => {
      cancelled = true;
    };
  }, [platform]);

  // Hydrate the active slot into SceneHost once both host and storage are ready
  useEffect(() => {
    if (!host || !savesReady || hydratedHostRef.current === host) {
      return;
    }
    hydratedHostRef.current = host;
    const saved = saveSlots[activeSlot];
    if (saved?.payload) {
      host.loadSavePayload(saved.currentZone, saved.payload);
      lastAutoSaveKeyRef.current = `${activeSlot}:${saved.day}:${saved.currentZone}:${saved.payload.quests.completedIds.length}:${saved.payload.clan.companions.length}`;
    } else {
      lastAutoSaveKeyRef.current = `${activeSlot}:${snapshot.day}:${snapshot.zoneId}:${snapshot.completedQuestCount}:${snapshot.clan.companions.length}`;
    }
  }, [host, savesReady, activeSlot, saveSlots, snapshot]);

  const persistSlot = useCallback(
    async (slotId: SaveSlotId, currentSnap: HudSnapshot, customClanName?: string) => {
      if (!host) return;
      const existingName = saveSlots[slotId]?.clanName;
      const clanName = (customClanName ?? existingName ?? `Clan ${slotId}`).trim() || `Clan ${slotId}`;
      const record: SaveDataV1 = {
        version: SAVE_VERSION,
        slotId,
        clanName,
        day: currentSnap.day,
        season: currentSnap.season,
        currentZone: currentSnap.zoneId,
        savedAt: new Date().toISOString(),
        payload: host.exportSavePayload(),
      };
      await platform.storage.setItem(getSaveSlotKey(slotId), serializeSave(record));
      await platform.storage.setItem(ACTIVE_SLOT_STORAGE_KEY, String(slotId));
      setSaveSlots((prev) => ({ ...prev, [slotId]: record }));
    },
    [host, platform, saveSlots],
  );

  // Auto-save active slot on meaningful progression changes
  useEffect(() => {
    if (!host || !savesReady || hydratedHostRef.current !== host || snapshot.daySummary?.isGameOver) {
      return;
    }
    const key = `${activeSlot}:${snapshot.day}:${snapshot.zoneId}:${snapshot.completedQuestCount}:${snapshot.clan.companions.length}`;
    if (key === lastAutoSaveKeyRef.current) {
      return;
    }
    lastAutoSaveKeyRef.current = key;
    void persistSlot(activeSlot, snapshot);
  }, [host, savesReady, activeSlot, snapshot, persistSlot]);

  // Ensure secondary modals never stay stacked beneath combat or day summary
  useEffect(() => {
    if (blockingModalOpen) {
      setMenuOpen(false);
      setHerbBookOpen(false);
      setClanOpen(false);
      setQuestsOpen(false);
    }
  }, [blockingModalOpen]);

  const handleJoystickChange = useCallback(
    (vec: InputVector) => host?.setJoystickInput(vec.x, vec.y),
    [host],
  );
  const handleToggleCrouch = useCallback(() => {
    host?.toggleCrouch();
    void platform.haptics.impact('light');
  }, [host, platform]);
  const handleToggleRoadSprint = useCallback(() => {
    host?.toggleRoadSprint();
    void platform.haptics.impact('light');
  }, [host, platform]);
  const handlePawAction = useCallback(() => {
    host?.triggerPawAction();
    void platform.haptics.impact('light');
  }, [host, platform]);
  const handleToggleHerbBook = useCallback(() => {
    if (blockingModalOpen) return;
    setMenuOpen(false);
    setClanOpen(false);
    setQuestsOpen(false);
    setHerbBookOpen((prev) => !prev);
  }, [blockingModalOpen]);
  const handleToggleClan = useCallback(() => {
    if (blockingModalOpen) return;
    setMenuOpen(false);
    setHerbBookOpen(false);
    setQuestsOpen(false);
    setClanOpen((prev) => !prev);
  }, [blockingModalOpen]);
  const handleToggleQuests = useCallback(() => {
    if (blockingModalOpen) return;
    setMenuOpen(false);
    setHerbBookOpen(false);
    setClanOpen(false);
    setQuestsOpen((prev) => !prev);
  }, [blockingModalOpen]);
  const handleSelectTrackedHerb = useCallback(
    (herbId: HerbId | null) => {
      host?.setTrackedHerb(herbId);
      void platform.haptics.impact('light');
    },
    [host, platform],
  );
  const handleTreatCondition = useCallback(
    (conditionId: string) => {
      host?.treatPlayerCondition(conditionId);
      void platform.haptics.impact('medium');
    },
    [host, platform],
  );
  const handleAssignHealer = useCallback((id: string) => host?.assignClanHealer(id), [host]);
  const handleUnlockRevive = useCallback(() => host?.unlockClanReviveSkill(), [host]);
  const handleSetTask = useCallback(
    (id: string, task: DailyTask) => host?.setClanTask(id, task),
    [host],
  );
  const handleToggleFollower = useCallback((id: string) => host?.toggleClanFollower(id), [host]);
  const handleTalk = useCallback((id: string) => host?.talkToCompanion(id), [host]);
  const handleStartLitter = useCallback(() => host?.startClanLitter(), [host]);
  const handleTrainKit = useCallback(
    (kitId: string, discipline: 'hunt' | 'swim') => host?.trainKit(kitId, discipline),
    [host],
  );
  const handleStartSparring = useCallback((kitId: string) => host?.startKitSparring(kitId), [host]);
  const handleMentorExam = useCallback((kitId: string) => host?.runKitMentorExam(kitId), [host]);
  const handleCombatAction = useCallback(
    (action: CombatAction) => {
      host?.performCombatAction(action);
      void platform.haptics.impact('medium');
    },
    [host, platform],
  );
  const handleCloseCombat = useCallback(() => host?.closeCombatModal(), [host]);
  const handleDismissDaySummary = useCallback(() => {
    host?.dismissDaySummary();
    void platform.haptics.impact('light');
  }, [host, platform]);
  const handleRestartGame = useCallback(() => {
    setMenuOpen(false);
    setHerbBookOpen(false);
    setClanOpen(false);
    setQuestsOpen(false);
    lastAutoSaveKeyRef.current = '';
    host?.restartGame();
    void platform.haptics.impact('medium');
  }, [host, platform]);
  const handleSaveNow = useCallback(() => {
    void persistSlot(activeSlot, snapshot);
    void platform.haptics.impact('light');
  }, [activeSlot, persistSlot, platform, snapshot]);
  const handleSelectSlot = useCallback(
    (slotId: SaveSlotId) => {
      if (!host) return;
      setActiveSlot(slotId);
      void platform.storage.setItem(ACTIVE_SLOT_STORAGE_KEY, String(slotId));
      const targetSave = saveSlots[slotId];
      if (targetSave?.payload) {
        lastAutoSaveKeyRef.current = `${slotId}:${targetSave.day}:${targetSave.currentZone}:${targetSave.payload.quests.completedIds.length}:${targetSave.payload.clan.companions.length}`;
        host.loadSavePayload(targetSave.currentZone, targetSave.payload);
      } else {
        lastAutoSaveKeyRef.current = '';
        host.restartGame();
      }
      setMenuOpen(false);
      void platform.haptics.impact('medium');
    },
    [host, platform, saveSlots],
  );
  const handleDeleteSlot = useCallback(
    (slotId: SaveSlotId) => {
      void platform.storage.removeItem(getSaveSlotKey(slotId));
      setSaveSlots((prev) => ({ ...prev, [slotId]: null }));
      if (slotId === activeSlot) {
        lastAutoSaveKeyRef.current = '';
      }
      void platform.haptics.impact('light');
    },
    [activeSlot, platform],
  );
  const handleRenameSlot = useCallback(
    (slotId: SaveSlotId, newName: string) => {
      const cleanName = newName.trim().slice(0, 24) || `Clan ${slotId}`;
      if (slotId === activeSlot) {
        void persistSlot(slotId, snapshot, cleanName);
      } else {
        const existing = saveSlots[slotId];
        if (!existing) return;
        const updated: SaveDataV1 = {
          ...existing,
          clanName: cleanName,
          savedAt: new Date().toISOString(),
        };
        void platform.storage.setItem(getSaveSlotKey(slotId), serializeSave(updated));
        setSaveSlots((prev) => ({ ...prev, [slotId]: updated }));
      }
      void platform.haptics.impact('light');
    },
    [activeSlot, persistSlot, platform, saveSlots, snapshot],
  );
  const handleToggleMenu = useCallback(() => {
    if (snapshot.activeCombat) {
      if (snapshot.activeCombat.status !== 'ongoing') {
        host?.closeCombatModal();
      }
      return;
    }
    if (snapshot.daySummary) {
      return;
    }
    if (herbBookOpen || clanOpen || questsOpen) {
      setHerbBookOpen(false);
      setClanOpen(false);
      setQuestsOpen(false);
      return;
    }
    setMenuOpen((prev) => !prev);
  }, [snapshot.activeCombat, snapshot.daySummary, host, herbBookOpen, clanOpen, questsOpen]);

  useKeyboardControls({
    host,
    movementBlocked: anyOverlayOpen,
    hotkeysBlocked: blockingModalOpen,
    onPawAction: handlePawAction,
    onToggleCrouch: handleToggleCrouch,
    onToggleHerbBook: handleToggleHerbBook,
    onToggleClan: handleToggleClan,
    onToggleQuests: handleToggleQuests,
    onToggleMenu: handleToggleMenu,
  });

  return (
    <main className="game-root">
      <GameCanvas audio={platform.audio} onHostReady={setHost} onHudSnapshot={setSnapshot} />
      <HudShell
        platform={platform}
        snapshot={snapshot}
        activeSlot={activeSlot}
        saveSlots={saveSlots}
        menuOpen={menuOpen}
        herbBookOpen={herbBookOpen}
        clanOpen={clanOpen}
        questsOpen={questsOpen}
        onToggleMenu={handleToggleMenu}
        onToggleHerbBook={handleToggleHerbBook}
        onToggleClan={handleToggleClan}
        onToggleQuests={handleToggleQuests}
        onSelectTrackedHerb={handleSelectTrackedHerb}
        onTreatCondition={handleTreatCondition}
        onAssignHealer={handleAssignHealer}
        onUnlockReviveSkill={handleUnlockRevive}
        onSetTask={handleSetTask}
        onToggleFollower={handleToggleFollower}
        onTalk={handleTalk}
        onStartLitter={handleStartLitter}
        onTrainKit={handleTrainKit}
        onStartSparring={handleStartSparring}
        onMentorExam={handleMentorExam}
        onCombatAction={handleCombatAction}
        onCloseCombat={handleCloseCombat}
        onDismissDaySummary={handleDismissDaySummary}
        onRestartGame={handleRestartGame}
        onSaveNow={handleSaveNow}
        onSelectSlot={handleSelectSlot}
        onDeleteSlot={handleDeleteSlot}
        onRenameSlot={handleRenameSlot}
        onJoystickChange={handleJoystickChange}
        onToggleCrouch={handleToggleCrouch}
        onToggleRoadSprint={handleToggleRoadSprint}
        onPawAction={handlePawAction}
      />
    </main>
  );
}
