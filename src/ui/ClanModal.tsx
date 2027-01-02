import { useRef } from 'react';
import { getCatArtworkUrl } from '../data/artworks';
import {
  type ClanState,
  DAILY_TASK_LABELS,
  type DailyTask,
  KIT_TRAINING_AGE_DAYS,
  MAX_COMPANIONS,
} from '../engine';
import { SafeImage } from './SafeImage';
import { useModalFocus } from './useModalFocus';

interface ClanModalProps {
  clan: ClanState;
  starHerbCount?: number;
  onAssignHealer: (companionId: string) => void;
  onUnlockReviveSkill: () => void;
  onSetTask: (companionId: string, task: DailyTask) => void;
  onToggleFollower: (companionId: string) => void;
  onTalk: (companionId: string) => void;
  onStartLitter: () => void;
  onTrainKit: (kitId: string, discipline: 'hunt' | 'swim') => void;
  onStartSparring: (kitId: string) => void;
  onMentorExam: (kitId: string) => void;
  onClose: () => void;
}

const TASKS: readonly DailyTask[] = ['rest', 'hunt', 'herbs', 'guard'];

export function ClanModal({
  clan,
  starHerbCount = 0,
  onAssignHealer,
  onUnlockReviveSkill,
  onSetTask,
  onToggleFollower,
  onTalk,
  onStartLitter,
  onTrainKit,
  onStartSparring,
  onMentorExam,
  onClose,
}: ClanModalProps) {
  const dialogRef = useRef<HTMLElement | null>(null);
  const closeBtnRef = useRef<HTMLButtonElement | null>(null);
  const healer = clan.companions.find((c) => c.isHealer);
  const recruitedCount = clan.companions.filter((c) => !c.id.startsWith('comp_grad_')).length;
  const graduatedCount = clan.companions.length - recruitedCount;
  const clanCountLabel =
    graduatedCount > 0
      ? `${recruitedCount}/${MAX_COMPANIONS} Gefährten + ${graduatedCount} ausgebildet`
      : `${clan.companions.length}/${MAX_COMPANIONS} Gefährten`;

  useModalFocus(dialogRef, true, closeBtnRef);

  return (
    <div className="modal-backdrop" role="presentation" onClick={onClose}>
      <section
        ref={dialogRef}
        tabIndex={-1}
        className="modal-card clan-card"
        role="dialog"
        aria-modal="true"
        aria-labelledby="clan-modal-title"
        onClick={(e) => e.stopPropagation()}
      >
        <header className="modal-header">
          <div>
            <h2 id="clan-modal-title" className="modal-title">
              Clan &amp; Nachwuchs ({clanCountLabel})
            </h2>
            <p className="modal-subtitle">
              Keine festen Rollen außer der Heilerin. Sprich mit deinen Gefährten und bilde die Jungen aus.
            </p>
          </div>
          <button
            ref={closeBtnRef}
            type="button"
            className="hud-button"
            onClick={onClose}
          >
            Schließen
          </button>
        </header>

        <h3 className="clan-section-title">Gefährten</h3>
        {clan.companions.length === 0 ? (
          <p className="clan-empty-hint">
            Noch keine Gefährten im Clan. Hilf einem Streuner im Wald, an der Wiese, am Fluss oder an der Straße!
          </p>
        ) : (
          <div className="clan-list">
            {clan.companions.map((comp) => {
              const portraitUrl = getCatArtworkUrl(comp.id);
              return (
                <article key={comp.id} className="clan-row">
                  <div className="clan-row-top">
                    <div className="clan-name-group">
                      <SafeImage
                        className="clan-portrait-img"
                        src={portraitUrl}
                        alt=""
                        loading="lazy"
                      />
                      <strong>{comp.name}</strong>
                    {comp.isHealer && <span className="clan-badge clan-badge--healer">Heilerin</span>}
                    {comp.isFollowing && <span className="clan-badge clan-badge--follow">Begleiter</span>}
                    {comp.injured && (
                      <span
                        className="clan-badge clan-badge--injured"
                        title="Erholt sich durch Ruhen oder mithilfe der Heilerin"
                      >
                        Verletzt
                      </span>
                    )}
                  </div>
                  <div className="clan-row-btns">
                    <button
                      type="button"
                      className="herb-track-button"
                      onClick={() => {
                        onTalk(comp.id);
                        onClose();
                      }}
                    >
                      Sprechen
                    </button>
                    <button
                      type="button"
                      className={`herb-track-button ${comp.isFollowing ? 'herb-track-button--active' : ''}`}
                      aria-pressed={comp.isFollowing}
                      onClick={() => onToggleFollower(comp.id)}
                    >
                      {comp.isFollowing ? 'Ins Lager' : 'Mitnehmen'}
                    </button>
                    {!comp.isHealer && (
                      <button
                        type="button"
                        className="herb-track-button"
                        onClick={() => onAssignHealer(comp.id)}
                      >
                        Als Heilerin
                      </button>
                    )}
                  </div>
                </div>
                <div className="clan-task-bar">
                  <span className="clan-task-label">Tagesaufgabe:</span>
                  {TASKS.map((t) => (
                    <button
                      key={t}
                      type="button"
                      className={`task-chip ${comp.dailyTask === t ? 'task-chip--active' : ''}`}
                      aria-pressed={comp.dailyTask === t}
                      onClick={() => onSetTask(comp.id, t)}
                    >
                      {DAILY_TASK_LABELS[t]}
                    </button>
                  ))}
                </div>
                </article>
              );
            })}
          </div>
        )}

        {clan.companions.some((c) => c.injured) && (
          <p className="clan-injury-hint">
            Verletzte Gefährten erholen sich über Nacht durch <strong>Ruhen</strong> oder mithilfe der <strong>Heilerin</strong>.
          </p>
        )}

        {healer && (
          <div className={`healer-skill-banner ${healer.hasReviveSkill ? 'healer-skill-banner--ready' : ''}`}>
            <span>
              <strong>{healer.name}</strong> ist deine Heilerin
              {healer.hasReviveSkill ? ' · Wiederbelebungs-Skill bereit' : ''}
              {starHerbCount > 0 ? ` · ${starHerbCount}× Sternenkraut` : ' · 0× Sternenkraut'}
            </span>
            {!healer.hasReviveSkill && (
              <button
                type="button"
                className="condition-heal-btn"
                onClick={onUnlockReviveSkill}
              >
                Wiederbelebung lernen
              </button>
            )}
          </div>
        )}

        <h3 className="clan-section-title">Nachwuchs (Junge)</h3>
        {clan.kits.length === 0 ? (
          <div className="clan-empty-hint">
            <span>
              {clan.companions.length >= 1
                ? 'Du kannst jetzt einen Wurf (3 Junge) im Lager aufziehen.'
                : 'Rekrutiere zuerst mindestens 1 Gefährten.'}
            </span>
            {clan.companions.length >= 1 && (
              <button
                type="button"
                className="hud-button modal-primary-button"
                onClick={onStartLitter}
              >
                Wurf starten
              </button>
            )}
          </div>
        ) : (
          <div className="clan-list">
            {clan.kits.map((kit) => {
              const oldEnough = kit.ageDays >= KIT_TRAINING_AGE_DAYS;
              const allTrained = kit.trainedHunt && kit.trainedSwim && kit.trainedSpar;
              const ageBadge = kit.graduated
                ? 'Erwachsen'
                : oldEnough
                  ? `Ausbildung · Tag ${kit.ageDays}`
                  : `Tag ${kit.ageDays}/${KIT_TRAINING_AGE_DAYS}`;
              const kitPortraitUrl = getCatArtworkUrl('kit_portrait');
              return (
                <article key={kit.id} className="clan-row">
                  <div className="clan-row-top">
                    <div className="clan-name-group">
                      <SafeImage
                        className="clan-portrait-img"
                        src={kitPortraitUrl}
                        alt=""
                        loading="lazy"
                      />
                      <strong>{kit.name}</strong>
                      <span className={`clan-badge ${kit.graduated ? 'clan-badge--follow' : ''}`}>
                        {ageBadge}
                      </span>
                    </div>
                    {!kit.graduated && oldEnough && (
                      <div className="clan-row-btns">
                        <button
                          type="button"
                          className={`task-chip ${kit.trainedHunt ? 'task-chip--active' : ''}`}
                          aria-pressed={kit.trainedHunt}
                          disabled={kit.trainedHunt}
                          onClick={() => onTrainKit(kit.id, 'hunt')}
                        >
                          Jagd {kit.trainedHunt ? '✓' : ''}
                        </button>
                        <button
                          type="button"
                          className={`task-chip ${kit.trainedSwim ? 'task-chip--active' : ''}`}
                          aria-pressed={kit.trainedSwim}
                          disabled={kit.trainedSwim}
                          onClick={() => onTrainKit(kit.id, 'swim')}
                        >
                          Schwimmen {kit.trainedSwim ? '✓' : ''}
                        </button>
                        <button
                          type="button"
                          className={`task-chip ${kit.trainedSpar ? 'task-chip--active' : ''}`}
                          aria-pressed={kit.trainedSpar}
                          disabled={kit.trainedSpar}
                          onClick={() => {
                            onStartSparring(kit.id);
                            onClose();
                          }}
                        >
                          Kampf {kit.trainedSpar ? '✓' : ''}
                        </button>
                        {allTrained && (
                          <button
                            type="button"
                            className="condition-heal-btn"
                            onClick={() => onMentorExam(kit.id)}
                          >
                            Mentor-Prüfung
                          </button>
                        )}
                      </div>
                    )}
                    {!kit.graduated && !oldEnough && (
                      <span className="clan-task-label">
                        Training ab Tag {KIT_TRAINING_AGE_DAYS}
                      </span>
                    )}
                  </div>
                </article>
              );
            })}
          </div>
        )}
      </section>
    </div>
  );
}
