import { useRef } from 'react';
import { getHerbArtworkUrl } from '../data/artworks';
import { type ActiveCondition, HERB_CATALOG, type HerbId, getHerbDefinition } from '../engine';
import { SafeImage } from './SafeImage';
import { useModalFocus } from './useModalFocus';

interface HerbBookModalProps {
  herbs: Record<HerbId, number>;
  conditions: ActiveCondition[];
  trackedHerbId: HerbId | null;
  onSelectTrack: (herbId: HerbId | null) => void;
  onTreatCondition: (conditionId: string) => void;
  onClose: () => void;
}

export function HerbBookModal({
  herbs,
  conditions,
  trackedHerbId,
  onSelectTrack,
  onTreatCondition,
  onClose,
}: HerbBookModalProps) {
  const dialogRef = useRef<HTMLElement | null>(null);
  const closeBtnRef = useRef<HTMLButtonElement | null>(null);
  const totalHerbs = HERB_CATALOG.reduce((sum, herb) => sum + (herbs[herb.id] ?? 0), 0);

  useModalFocus(dialogRef, true, closeBtnRef);

  return (
    <div className="modal-backdrop" role="presentation" onClick={onClose}>
      <section
        ref={dialogRef}
        tabIndex={-1}
        className="modal-card herb-book-card"
        role="dialog"
        aria-modal="true"
        aria-labelledby="herb-modal-title"
        onClick={(e) => e.stopPropagation()}
      >
        <header className="modal-header">
          <div>
            <h2 id="herb-modal-title" className="modal-title">
              Heilzeile &amp; Kräuterbuch
            </h2>
            <p className="modal-subtitle">
              {totalHerbs} {totalHerbs === 1 ? 'Kraut' : 'Kräuter'} im Beutel (unbegrenzt) · Wähle ein Kraut für die gelbe Geruchsspur.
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

        {conditions.length > 0 && (
          <div className="active-conditions-box" role="alert">
            <div className="active-conditions-header">
              <strong className="active-conditions-title">Aktive Leiden ({conditions.length}):</strong>
              <span className="active-conditions-warn">Ab Tag 3 schwer · Ab Tag 6 tödlich</span>
            </div>
            <div className="active-conditions-list">
              {conditions.map((cond) => {
                const canHeal = (herbs[cond.cureHerbId] ?? 0) >= 1;
                const cureHerb = getHerbDefinition(cond.cureHerbId);
                return (
                  <div
                    key={cond.id}
                    className={`condition-chip ${cond.severity === 'severe' ? 'condition-chip--severe' : ''}`}
                  >
                    <div className="condition-chip-text">
                      <strong>
                        {cond.name} · {cond.severity === 'severe' ? 'Schwer' : 'Leicht'} ({cond.daysUntreated}/6)
                      </strong>
                      <span className="condition-chip-herb">
                        Mittel: {cureHerb.name} ({herbs[cond.cureHerbId] ?? 0}×)
                      </span>
                    </div>
                    <button
                      type="button"
                      className="condition-heal-btn"
                      disabled={!canHeal}
                      onClick={() => onTreatCondition(cond.id)}
                    >
                      {canHeal ? 'Anwenden' : 'Kraut fehlt'}
                    </button>
                  </div>
                );
              })}
            </div>
          </div>
        )}

        <div className="herb-grid">
          {HERB_CATALOG.map((herb) => {
            const count = herbs[herb.id] ?? 0;
            const isTracked = trackedHerbId === herb.id;
            const matchingCond = conditions.find((c) => c.cureHerbId === herb.id);
            const artworkUrl = getHerbArtworkUrl(herb.id);
            return (
              <article
                key={herb.id}
                className={`herb-entry ${isTracked ? 'herb-entry--tracked' : ''} ${herb.rare ? 'herb-entry--rare' : ''}`}
              >
                <div className="herb-entry-top">
                  <span className="herb-badge-icon" aria-hidden="true">
                    <SafeImage
                      className="herb-artwork-img"
                      src={artworkUrl}
                      alt=""
                      loading="lazy"
                      fallback={
                        <svg viewBox="0 0 28 28" width="24" height="24">
                          <path
                            d="M14 25 V11 M14 19 L8 14 M14 17 L20 12"
                            stroke="#3b6e3c"
                            strokeWidth="2.2"
                            strokeLinecap="round"
                            fill="none"
                          />
                          <circle cx="14" cy="9" r="4.6" fill={herb.colorHex} stroke="#2b241c" strokeWidth="1" />
                          <circle cx="8" cy="13" r="3" fill={herb.colorHex} stroke="#2b241c" strokeWidth="0.9" />
                          <circle cx="20" cy="11.5" r="3" fill={herb.colorHex} stroke="#2b241c" strokeWidth="0.9" />
                        </svg>
                      }
                    />
                  </span>
                  <div className="herb-entry-title-group">
                    <h3 className="herb-entry-name">
                      {herb.name}
                      {herb.rare && <span className="herb-rare-tag">Selten</span>}
                    </h3>
                    <span className="herb-entry-biome">{herb.biomeLabel}</span>
                  </div>
                  <span className="herb-count-pill" aria-label={`${count} im Beutel`}>
                    ×{count}
                  </span>
                </div>

                <p className="herb-entry-effect">{herb.effect}</p>

                <div className="herb-entry-actions">
                  {matchingCond && count >= 1 && (
                    <button
                      type="button"
                      className="herb-track-button herb-heal-direct-btn"
                      onClick={() => onTreatCondition(matchingCond.id)}
                    >
                      Heilen
                    </button>
                  )}
                  <button
                    type="button"
                    className={`herb-track-button ${isTracked ? 'herb-track-button--active' : ''}`}
                    aria-pressed={isTracked}
                    onClick={() => {
                      onSelectTrack(isTracked ? null : herb.id);
                      if (!isTracked) {
                        onClose();
                      }
                    }}
                  >
                    {isTracked ? 'Spur aktiv (aus)' : 'Geruchsspur'}
                  </button>
                </div>
              </article>
            );
          })}
        </div>
      </section>
    </div>
  );
}
