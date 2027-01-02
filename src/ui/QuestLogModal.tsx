import { useRef } from 'react';
import { QUEST_CATALOG, type QuestDefinition } from '../engine';
import { useModalFocus } from './useModalFocus';

interface QuestLogModalProps {
  activeQuests: QuestDefinition[];
  completedIds?: readonly number[];
  completedCount: number;
  totalCount: number;
  onClose: () => void;
}

export function QuestLogModal({
  activeQuests,
  completedIds = [],
  completedCount,
  totalCount,
  onClose,
}: QuestLogModalProps) {
  const dialogRef = useRef<HTMLElement | null>(null);
  const closeBtnRef = useRef<HTMLButtonElement | null>(null);
  const activeIdSet = new Set(activeQuests.map((q) => q.id));
  const completedIdSet = new Set(completedIds);
  const allCompleted = activeQuests.length === 0 && completedCount >= totalCount;

  useModalFocus(dialogRef, true, closeBtnRef);

  return (
    <div className="modal-backdrop" role="presentation" onClick={onClose}>
      <section
        ref={dialogRef}
        tabIndex={-1}
        className="modal-card"
        role="dialog"
        aria-modal="true"
        aria-labelledby="quest-modal-title"
        onClick={(e) => e.stopPropagation()}
      >
        <header className="modal-header">
          <div>
            <h2 id="quest-modal-title" className="modal-title">
              Naturbuch-Aufgaben ({completedCount}/{totalCount})
            </h2>
            <p className="modal-subtitle">
              Aufgaben 1–5 linear, danach bis zu 3 Aufgaben parallel offen.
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

        <h3 className="clan-section-title">Gerade aktiv</h3>
        {allCompleted ? (
          <div className="summary-notice">
            Alle {totalCount} Aufgaben des Naturbuchs sind abgeschlossen. Dein Clan blüht!
          </div>
        ) : activeQuests.length === 0 ? (
          <p className="clan-empty-hint">Derzeit keine offene Aufgabe.</p>
        ) : (
          <div className="clan-list">
            {activeQuests.map((q) => (
              <article key={q.id} className="clan-row quest-row--active">
                <div className="clan-row-top">
                  <strong>
                    #{String(q.id).padStart(2, '0')} {q.title}
                  </strong>
                  <span className="clan-badge clan-badge--healer">Kapitel {q.chapter}</span>
                </div>
                <p className="herb-entry-effect">{q.goal}</p>
                <span className="clan-task-label">Belohnung: {q.reward}</span>
              </article>
            ))}
          </div>
        )}

        <h3 className="clan-section-title">Alle {totalCount} Aufgaben</h3>
        <div className="quest-catalog-compact">
          {QUEST_CATALOG.map((q) => {
            const isActive = activeIdSet.has(q.id);
            const isDone = completedIdSet.has(q.id);
            return (
              <div
                key={q.id}
                className={[
                  'quest-catalog-item',
                  isActive ? 'quest-catalog-item--active' : '',
                  isDone ? 'quest-catalog-item--done' : '',
                ]
                  .filter(Boolean)
                  .join(' ')}
              >
                <span>
                  <strong>#{String(q.id).padStart(2, '0')}</strong> {q.title}
                </span>
                <span className="clan-task-label">
                  {isDone ? '✓ ' : ''}Kap. {q.chapter}
                </span>
              </div>
            );
          })}
        </div>
      </section>
    </div>
  );
}
