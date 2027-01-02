import { useEffect, useRef, useState } from 'react';
import { getZoneArtworkUrl } from '../data/artworks';
import {
  type CombatAction,
  type DailyTask,
  type HerbId,
  type InputVector,
  MAX_COMPANIONS,
  SAVE_SLOTS,
  SEASON_LABELS,
  type SaveDataV1,
  type SaveSlotId,
  getHerbDefinition,
  getZone,
} from '../engine';
import type { HudSnapshot } from '../game/SceneHost';
import type { PlatformServices } from '../platform';
import { ClanModal } from './ClanModal';
import { CombatModal } from './CombatModal';
import { DaySummaryModal } from './DaySummaryModal';
import { HerbBookModal } from './HerbBookModal';
import { Minimap } from './Minimap';
import { QuestLogModal } from './QuestLogModal';
import { SafeImage, useImageAvailability } from './SafeImage';
import { VirtualJoystick } from './VirtualJoystick';
import { useModalFocus } from './useModalFocus';

interface HudShellProps {
  platform: PlatformServices;
  snapshot: HudSnapshot;
  activeSlot: SaveSlotId;
  saveSlots: Record<SaveSlotId, SaveDataV1 | null>;
  menuOpen: boolean;
  herbBookOpen: boolean;
  clanOpen: boolean;
  questsOpen: boolean;
  anyOverlayOpen?: boolean;
  zoneResetKey?: number;
  onToggleMenu: () => void;
  onToggleHerbBook: () => void;
  onToggleClan: () => void;
  onToggleQuests: () => void;
  onSelectTrackedHerb: (herbId: HerbId | null) => void;
  onTreatCondition: (conditionId: string) => void;
  onAssignHealer: (companionId: string) => void;
  onUnlockReviveSkill: () => void;
  onSetTask: (companionId: string, task: DailyTask) => void;
  onToggleFollower: (companionId: string) => void;
  onTalk: (companionId: string) => void;
  onStartLitter: () => void;
  onTrainKit: (kitId: string, discipline: 'hunt' | 'swim') => void;
  onStartSparring: (kitId: string) => void;
  onMentorExam: (kitId: string) => void;
  onCombatAction: (action: CombatAction) => void;
  onCloseCombat: () => void;
  onDismissDaySummary: () => void;
  onRestartGame: () => void;
  onSaveNow: () => void;
  onSelectSlot: (slotId: SaveSlotId) => void;
  onDeleteSlot: (slotId: SaveSlotId) => void;
  onRenameSlot: (slotId: SaveSlotId, newName: string) => void;
  onJoystickChange: (vec: InputVector) => void;
  onToggleCrouch: () => void;
  onToggleRoadSprint: () => void;
  onPawAction: () => void;
}

export function HudShell(props: HudShellProps) {
  const {
    platform,
    snapshot,
    activeSlot,
    saveSlots,
    menuOpen,
    herbBookOpen,
    clanOpen,
    questsOpen,
    zoneResetKey = 0,
  } = props;
  const overlayOpen =
    props.anyOverlayOpen ??
    Boolean(
      snapshot.activeCombat ||
        snapshot.daySummary ||
        menuOpen ||
        herbBookOpen ||
        clanOpen ||
        questsOpen,
    );
  const [muted, setMuted] = useState<boolean>(() => platform.audio.isMuted());
  const [confirmRestart, setConfirmRestart] = useState(false);
  const [confirmDeleteSlot, setConfirmDeleteSlot] = useState<SaveSlotId | null>(null);
  const [editingSlot, setEditingSlot] = useState<SaveSlotId | null>(null);
  const [draftClanName, setDraftClanName] = useState('');
  const [zoneBannerVisible, setZoneBannerVisible] = useState(false);
  const prevZoneRef = useRef<string>(snapshot.zoneId);
  const prevZoneResetKeyRef = useRef<number>(zoneResetKey);
  const suppressToastUntilRef = useRef<number>(0);
  const menuDialogRef = useRef<HTMLElement | null>(null);
  const menuContinueRef = useRef<HTMLButtonElement | null>(null);
  const zoneBannerUrl = getZoneArtworkUrl(snapshot.zoneId);
  const zoneBanner = useImageAvailability(zoneBannerUrl);

  useModalFocus(menuDialogRef, menuOpen, menuContinueRef);

  useEffect(() => {
    if (!menuOpen) {
      setConfirmRestart(false);
      setConfirmDeleteSlot(null);
      setEditingSlot(null);
      setDraftClanName('');
    }
  }, [menuOpen]);

  useEffect(() => {
    if (zoneResetKey !== prevZoneResetKeyRef.current) {
      prevZoneResetKeyRef.current = zoneResetKey;
      prevZoneRef.current = snapshot.zoneId;
      suppressToastUntilRef.current = Date.now() + 600;
      setZoneBannerVisible(false);
    }
  }, [zoneResetKey, snapshot.zoneId]);

  useEffect(() => {
    if (prevZoneRef.current === snapshot.zoneId) {
      return;
    }
    prevZoneRef.current = snapshot.zoneId;
    if (Date.now() < suppressToastUntilRef.current) {
      setZoneBannerVisible(false);
      return;
    }
    setZoneBannerVisible(true);
    const timer = window.setTimeout(() => {
      setZoneBannerVisible(false);
    }, 2400);
    return () => window.clearTimeout(timer);
  }, [snapshot.zoneId]);

  const handleToggleMute = () => {
    const nextMuted = !muted;
    platform.audio.setMuted(nextMuted);
    setMuted(nextMuted);
    void platform.haptics.impact('light');
  };

  const staminaPct = Math.max(
    0,
    Math.min(100, (snapshot.stamina / Math.max(1, snapshot.maxStamina)) * 100),
  );
  const showStamina =
    snapshot.isCrouching || snapshot.isSwimming || snapshot.isSprinting || staminaPct < 99;
  const hasAction = snapshot.pawActionKind !== 'idle';
  const trackedHerbName = snapshot.trackedHerbId
    ? getHerbDefinition(snapshot.trackedHerbId).name
    : null;
  const topQuest = snapshot.activeQuests[0];
  const extraQuestCount = Math.max(0, snapshot.activeQuests.length - 1);
  const mouthFull = snapshot.mouthPrey >= snapshot.maxMouthPrey;
  const isStorm = snapshot.territory.isSummerStorm;
  const conditionCount = snapshot.conditions.length;
  const recruitedCompanionCount = snapshot.clan.companions.filter(
    (c) => !c.id.startsWith('comp_grad_'),
  ).length;
  const graduatedCompanionCount = snapshot.clan.companions.length - recruitedCompanionCount;
  const clanShortCount =
    graduatedCompanionCount > 0
      ? `${snapshot.clan.companions.length}`
      : `${snapshot.clan.companions.length}/${MAX_COMPANIONS}`;
  const clanLongCount =
    graduatedCompanionCount > 0
      ? `${recruitedCompanionCount}/${MAX_COMPANIONS} + ${graduatedCompanionCount} ausgebildet`
      : `${snapshot.clan.companions.length}/${MAX_COMPANIONS} Gefährten`;

  return (
    <div className={`hud-overlay ${isStorm ? 'hud-overlay--storm' : ''}`}>
      <header className="hud-top-bar" inert={overlayOpen}>
        <div className={`hud-badge ${isStorm ? 'hud-badge--storm' : ''}`}>
          <h1 className="hud-title">{snapshot.zoneName}</h1>
          <p className="hud-subtitle">
            Tag {snapshot.day} · {SEASON_LABELS[snapshot.season]}
          </p>
          <div className="hud-resource-row">
            <span className="hud-mini-pill" title="Abgelegte Beute im Lager">
              Vorrat: {snapshot.campPreyStock}
            </span>
            <span
              className={`hud-mini-pill ${mouthFull ? 'hud-mini-pill--full' : ''}`}
              title={mouthFull ? 'Maul voll — bringe die Beute ins Lager!' : 'Beute im Maul (max. 3)'}
              aria-label={`Beute im Maul: ${snapshot.mouthPrey} von ${snapshot.maxMouthPrey}${mouthFull ? ', voll' : ''}`}
            >
              Maul: {snapshot.mouthPrey}/{snapshot.maxMouthPrey}
            </span>
          </div>
          {(snapshot.wetFur || conditionCount > 0) && (
            <div className="hud-status-row">
              {snapshot.wetFur && (
                <span className="hud-status-chip hud-status-chip--wet">Nasses Fell</span>
              )}
              {snapshot.conditions.map((c) => (
                <span
                  key={c.id}
                  className={`hud-status-chip ${c.severity === 'severe' ? 'hud-status-chip--severe' : 'hud-status-chip--wound'}`}
                >
                  {c.name} ({c.daysUntreated}/6)
                </span>
              ))}
            </div>
          )}
          {showStamina && (
            <div
              className="stamina-track"
              role="progressbar"
              aria-label="Ausdauer"
              aria-valuemin={0}
              aria-valuemax={Math.round(snapshot.maxStamina)}
              aria-valuenow={Math.round(snapshot.stamina)}
            >
              <div className="stamina-fill" style={{ width: `${staminaPct}%` }} />
            </div>
          )}
        </div>

        <div className="hud-center-column">
          {isStorm && (
            <div className="hud-storm-pill" role="status" aria-live="polite">
              {snapshot.zoneId === 'camp'
                ? 'Sommer-Sturm · Höhle heute gesperrt (im Moosbett ausruhen)'
                : 'Sommer-Sturm · Rückzug in die Höhle'}
            </div>
          )}
          {topQuest ? (
            <button
              type="button"
              className="hud-quest-pill"
              aria-expanded={questsOpen}
              aria-label={`Aktive Aufgabe ${topQuest.id}: ${topQuest.title}. ${snapshot.activeQuests.length} aktiv, ${snapshot.completedQuestCount} von ${snapshot.totalQuestCount} gelöst.`}
              onClick={props.onToggleQuests}
            >
              <span className="hud-quest-title">
                Aufgabe #{String(topQuest.id).padStart(2, '0')}: {topQuest.title}
              </span>
              {extraQuestCount > 0 && (
                <span className="hud-quest-extra">+{extraQuestCount}</span>
              )}
              <span className="hud-quest-count">
                {snapshot.completedQuestCount}/{snapshot.totalQuestCount}
              </span>
            </button>
          ) : (
            <button
              type="button"
              className="hud-quest-pill"
              aria-expanded={questsOpen}
              aria-label={`Aufgaben-Buch öffnen (${snapshot.completedQuestCount} von ${snapshot.totalQuestCount} gelöst)`}
              onClick={props.onToggleQuests}
            >
              <span className="hud-quest-title">Naturbuch: Alle {snapshot.totalQuestCount} gelöst!</span>
            </button>
          )}
          {snapshot.inCover && snapshot.isCrouching && (
            <div className="hud-stealth-pill" role="status">
              Im Unterholz verborgen
            </div>
          )}
          {trackedHerbName && (
            <button
              type="button"
              className="hud-scent-pill"
              onClick={() => props.onSelectTrackedHerb(null)}
              aria-label={`Geruchsspur zu ${trackedHerbName} ausschalten`}
              title="Geruchsspur ausschalten"
            >
              Spur: {trackedHerbName} ×
            </button>
          )}
          {snapshot.feedbackMessage && (
            <div className="hud-feedback-pill" role="status" aria-live="polite">
              {snapshot.feedbackMessage}
            </div>
          )}
        </div>

        <div className="hud-right-group">
          <Minimap
            activeZone={snapshot.zoneId}
            playerNormX={snapshot.playerNormX}
            playerNormY={snapshot.playerNormY}
            borderPoints={snapshot.territory.borderPoints}
            isSummerStorm={isStorm}
          />
          <div className="hud-top-buttons">
            <button
              type="button"
              className="hud-button"
              aria-pressed={muted}
              aria-label="Ton stummschalten"
              onClick={handleToggleMute}
            >
              {muted ? 'Ton: Aus' : 'Ton: An'}
            </button>
            <button
              type="button"
              className="hud-button hud-button--cross"
              aria-expanded={menuOpen}
              aria-label="Kreuz-Menü öffnen"
              onClick={props.onToggleMenu}
            >
              +
            </button>
          </div>
        </div>
      </header>

      <footer className="hud-bottom-bar" inert={overlayOpen}>
        <div className="hud-joystick-slot">
          <VirtualJoystick onChange={props.onJoystickChange} disabled={overlayOpen} />
        </div>

        <div className="hud-right-controls">
          <div className="hud-quick-buttons">
            <button
              type="button"
              className="hud-herb-button"
              aria-expanded={clanOpen}
              onClick={props.onToggleClan}
            >
              Clan ({clanShortCount})
            </button>
            <button
              type="button"
              className={`hud-herb-button ${snapshot.trackedHerbId ? 'hud-herb-button--tracking' : ''}`}
              aria-expanded={herbBookOpen}
              aria-label={
                conditionCount > 0
                  ? `Heilzeile öffnen (${conditionCount} aktive Leiden)`
                  : 'Heilzeile öffnen'
              }
              onClick={props.onToggleHerbBook}
            >
              {snapshot.trackedHerbId && <span className="scent-dot" aria-hidden="true" />}
              Heilzeile
              {conditionCount > 0 && (
                <span className="herb-alert-count" aria-hidden="true">
                  {conditionCount}
                </span>
              )}
            </button>
          </div>

          <div className="hud-action-cluster">
            {snapshot.zoneId === 'road' && (
              <button
                type="button"
                className={`hud-crouch-button ${snapshot.isSprinting ? 'hud-sprint-button--active' : ''}`}
                aria-pressed={snapshot.isSprinting}
                onClick={props.onToggleRoadSprint}
              >
                <span>{snapshot.isSprinting ? 'Halten' : 'Sprinten'}</span>
              </button>
            )}

            <button
              type="button"
              className={`hud-crouch-button ${snapshot.isCrouching ? 'hud-crouch-button--active' : ''}`}
              aria-pressed={snapshot.isCrouching}
              onClick={props.onToggleCrouch}
            >
              <span>Ducken</span>
            </button>

            <button
              type="button"
              className={[
                'hud-paw-button',
                hasAction ? 'hud-paw-button--actionable' : '',
                snapshot.pawActionKind === 'pounce' ? 'hud-paw-button--pounce' : '',
                snapshot.pawActionKind === 'paddle' ? 'hud-paw-button--paddle' : '',
              ]
                .filter(Boolean)
                .join(' ')}
              aria-label={snapshot.pawActionLabel}
              onClick={props.onPawAction}
            >
              <svg viewBox="0 0 48 48" className="paw-icon" aria-hidden="true">
                <ellipse cx="24" cy="30" rx="10" ry="8.5" fill="currentColor" />
                <ellipse cx="12" cy="20" rx="4.2" ry="5.5" transform="rotate(-20 12 20)" fill="currentColor" />
                <ellipse cx="20" cy="13.5" rx="4" ry="5.6" transform="rotate(-6 20 13.5)" fill="currentColor" />
                <ellipse cx="29" cy="13.5" rx="4" ry="5.6" transform="rotate(8 29 13.5)" fill="currentColor" />
                <ellipse cx="36.5" cy="20.5" rx="4.2" ry="5.5" transform="rotate(22 36.5 20.5)" fill="currentColor" />
              </svg>
              <span className="hud-paw-label">{snapshot.pawActionLabel}</span>
            </button>
          </div>
        </div>
      </footer>

      {zoneBannerVisible && !menuOpen && !snapshot.activeCombat && !snapshot.daySummary && (
        <div className="zone-transition-toast" role="status" aria-live="polite">
          <SafeImage className="zone-transition-thumb" src={zoneBannerUrl} alt="" />
          <div className="zone-transition-text">
            <span className="zone-transition-kicker">Gebiet betreten</span>
            <strong>{snapshot.zoneName}</strong>
          </div>
        </div>
      )}

      {menuOpen && (
        <div className="modal-backdrop" role="presentation" onClick={props.onToggleMenu}>
          <section
            ref={menuDialogRef}
            tabIndex={-1}
            className="modal-card menu-modal-card"
            role="dialog"
            aria-modal="true"
            aria-labelledby="menu-modal-title"
            onClick={(e) => e.stopPropagation()}
          >
            {zoneBanner.isAvailable && zoneBannerUrl && (
              <div className="menu-zone-banner">
                <img
                  src={zoneBannerUrl}
                  alt={snapshot.zoneName}
                  decoding="async"
                  onError={zoneBanner.handleError}
                />
              </div>
            )}
            <header className="modal-header">
              <div>
                <h2 id="menu-modal-title" className="modal-title">
                  Kreuz-Menü
                </h2>
                <p className="modal-subtitle">
                  Tag {snapshot.day} · {SEASON_LABELS[snapshot.season]} · {snapshot.zoneName}
                </p>
              </div>
              <button
                ref={menuContinueRef}
                type="button"
                className="hud-button modal-primary-button"
                onClick={props.onToggleMenu}
              >
                Weiter
              </button>
            </header>

            <div className="menu-actions-grid">
              <button type="button" className="hud-button menu-tile-btn" onClick={props.onToggleQuests}>
                <strong>Aufgaben-Buch</strong>
                <span>
                  {snapshot.completedQuestCount}/{snapshot.totalQuestCount} gelöst
                </span>
              </button>
              <button type="button" className="hud-button menu-tile-btn" onClick={props.onToggleClan}>
                <strong>Clan &amp; Nachwuchs</strong>
                <span>{clanLongCount}</span>
              </button>
              <button type="button" className="hud-button menu-tile-btn" onClick={props.onToggleHerbBook}>
                <strong>Heilzeile</strong>
                <span>Kräuter &amp; Geruchsspur</span>
              </button>
              <button
                type="button"
                className="hud-button menu-tile-btn"
                aria-pressed={muted}
                onClick={handleToggleMute}
              >
                <strong>Ton: {muted ? 'Aus' : 'An'}</strong>
                <span>Naturklänge umschalten</span>
              </button>
            </div>

            <section className="save-slots-section" aria-label="Speicherstände">
              <div className="save-slots-header">
                <h3>Clan-Slots (3)</h3>
                <button
                  type="button"
                  className="task-chip task-chip--active"
                  onClick={props.onSaveNow}
                >
                  Jetzt speichern
                </button>
              </div>
              <div className="save-slots-grid">
                {SAVE_SLOTS.map((slotId) => {
                  const data = saveSlots[slotId];
                  const isActive = slotId === activeSlot;
                  const thumbUrl = data ? getZoneArtworkUrl(data.currentZone) : null;
                  return (
                    <article
                      key={slotId}
                      className={`save-slot-card ${isActive ? 'save-slot-card--active' : ''}`}
                    >
                      <SafeImage
                        className="save-slot-thumb"
                        src={thumbUrl}
                        alt=""
                        loading="lazy"
                        fallback={
                          <div className="save-slot-thumb save-slot-thumb--empty" aria-hidden="true">
                            {slotId}
                          </div>
                        }
                      />
                      <div className="save-slot-meta">
                        {editingSlot === slotId ? (
                          <form
                            className="save-slot-rename-form"
                            onSubmit={(e) => {
                              e.preventDefault();
                              props.onRenameSlot(slotId, draftClanName);
                              setEditingSlot(null);
                              setDraftClanName('');
                            }}
                          >
                            <input
                              className="save-slot-name-input"
                              type="text"
                              maxLength={24}
                              aria-label="Clan-Name"
                              autoFocus
                              value={draftClanName}
                              onChange={(e) => setDraftClanName(e.target.value)}
                              onKeyDown={(e) => {
                                e.stopPropagation();
                                if (e.key === 'Escape') {
                                  e.preventDefault();
                                  e.nativeEvent.stopImmediatePropagation();
                                  setEditingSlot(null);
                                  setDraftClanName('');
                                }
                              }}
                            />
                            <button type="submit" className="task-chip task-chip--active">
                              OK
                            </button>
                            <button
                              type="button"
                              className="task-chip"
                              onClick={() => {
                                setEditingSlot(null);
                                setDraftClanName('');
                              }}
                            >
                              Abbrechen
                            </button>
                          </form>
                        ) : (
                          <strong>
                            {data ? data.clanName : `Slot ${slotId}`}
                            {isActive ? ' · Aktiv' : ''}
                          </strong>
                        )}
                        <span>
                          {data
                            ? `Tag ${data.day} · ${SEASON_LABELS[data.season]} · ${getZone(data.currentZone).name}`
                            : 'Leerer Slot'}
                        </span>
                      </div>
                      <div className="save-slot-actions">
                        {confirmDeleteSlot === slotId && data ? (
                          <>
                            <button
                              type="button"
                              className="task-chip save-slot-confirm-delete-btn"
                              aria-label={`Slot ${slotId} endgültig löschen`}
                              onClick={() => {
                                setConfirmDeleteSlot(null);
                                props.onDeleteSlot(slotId);
                              }}
                            >
                              Löschen
                            </button>
                            <button
                              type="button"
                              className="task-chip"
                              aria-label="Löschen abbrechen"
                              onClick={() => setConfirmDeleteSlot(null)}
                            >
                              Abbrechen
                            </button>
                          </>
                        ) : (
                          <>
                            {(isActive || Boolean(data)) && editingSlot !== slotId && (
                              <button
                                type="button"
                                className="task-chip save-slot-rename-btn"
                                aria-label={`Clan ${slotId} umbenennen`}
                                title="Clan umbenennen"
                                onClick={() => {
                                  setConfirmDeleteSlot(null);
                                  setEditingSlot(slotId);
                                  setDraftClanName(data?.clanName ?? `Clan ${slotId}`);
                                }}
                              >
                                ✎
                              </button>
                            )}
                            {isActive ? (
                              <button type="button" className="task-chip" onClick={props.onSaveNow}>
                                Speichern
                              </button>
                            ) : (
                              <button
                                type="button"
                                className="task-chip"
                                onClick={() => props.onSelectSlot(slotId)}
                              >
                                {data ? 'Laden' : 'Starten'}
                              </button>
                            )}
                            {data && (
                              <button
                                type="button"
                                className="task-chip save-slot-delete-btn"
                                aria-label={`Slot ${slotId} löschen`}
                                onClick={() => setConfirmDeleteSlot(slotId)}
                              >
                                ×
                              </button>
                            )}
                          </>
                        )}
                      </div>
                    </article>
                  );
                })}
              </div>
            </section>

            <p className="menu-keys-hint">
              Tastatur (Desktop/Test): WASD/Pfeile · Shift/C: Ducken · Space/E: Pfote · H/B: Heilzeile · K: Clan · Q: Aufgaben · 1–4: Kampf · Esc: Menü
            </p>

            <footer className="menu-modal-footer">
              {confirmRestart ? (
                <div className="menu-restart-confirm">
                  <span>Fortschritt dieses Laufs verwerfen?</span>
                  <button
                    type="button"
                    className="hud-button"
                    onClick={() => setConfirmRestart(false)}
                  >
                    Abbrechen
                  </button>
                  <button
                    type="button"
                    className="hud-button menu-danger-btn"
                    onClick={() => {
                      setConfirmRestart(false);
                      props.onRestartGame();
                    }}
                  >
                    Ja, neu starten
                  </button>
                </div>
              ) : (
                <button
                  type="button"
                  className="hud-button"
                  onClick={() => setConfirmRestart(true)}
                >
                  Neuen Lauf starten
                </button>
              )}
            </footer>
          </section>
        </div>
      )}

      {herbBookOpen && (
        <HerbBookModal
          herbs={snapshot.herbs}
          conditions={snapshot.conditions}
          trackedHerbId={snapshot.trackedHerbId}
          onSelectTrack={props.onSelectTrackedHerb}
          onTreatCondition={props.onTreatCondition}
          onClose={props.onToggleHerbBook}
        />
      )}

      {clanOpen && (
        <ClanModal
          clan={snapshot.clan}
          starHerbCount={snapshot.herbs.star_herb ?? 0}
          onAssignHealer={props.onAssignHealer}
          onUnlockReviveSkill={props.onUnlockReviveSkill}
          onSetTask={props.onSetTask}
          onToggleFollower={props.onToggleFollower}
          onTalk={props.onTalk}
          onStartLitter={props.onStartLitter}
          onTrainKit={props.onTrainKit}
          onStartSparring={props.onStartSparring}
          onMentorExam={props.onMentorExam}
          onClose={props.onToggleClan}
        />
      )}

      {questsOpen && (
        <QuestLogModal
          activeQuests={snapshot.activeQuests}
          completedIds={snapshot.completedQuestIds}
          completedCount={snapshot.completedQuestCount}
          totalCount={snapshot.totalQuestCount}
          onClose={props.onToggleQuests}
        />
      )}

      {snapshot.activeCombat && (
        <CombatModal
          combat={snapshot.activeCombat}
          onAction={props.onCombatAction}
          onClose={props.onCloseCombat}
        />
      )}

      {snapshot.daySummary && (
        <DaySummaryModal
          summary={snapshot.daySummary}
          onContinue={props.onDismissDaySummary}
        />
      )}
    </div>
  );
}
