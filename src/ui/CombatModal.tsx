import { useEffect, useRef } from 'react';
import { getPredatorArtworkUrl } from '../data/artworks';
import {
  type CombatAction,
  type CombatState,
  COMBAT_ACTION_COST,
  COMBAT_REST_GAIN,
} from '../engine';
import { useImageAvailability } from './SafeImage';
import { useModalFocus } from './useModalFocus';

interface CombatModalProps {
  combat: CombatState;
  onAction: (action: CombatAction) => void;
  onClose: () => void;
}

const INTENT_META: Record<
  CombatState['enemyIntent'],
  { label: string; className: string }
> = {
  heavy_strike: {
    label: 'Starker Schlag',
    className: 'combat-intent-tag--heavy',
  },
  guard: {
    label: 'Deckung',
    className: 'combat-intent-tag--guard',
  },
  quick_snap: {
    label: 'Schneller Schnapper',
    className: 'combat-intent-tag--snap',
  },
};

function IntentIcon({ intent }: { intent: CombatState['enemyIntent'] }) {
  if (intent === 'heavy_strike') {
    return (
      <svg viewBox="0 0 24 24" className="intent-icon" aria-hidden="true">
        <path
          d="M5 17 L13 9 M11 5 L19 13 M14 4 L20 10"
          stroke="currentColor"
          strokeWidth="2.4"
          strokeLinecap="round"
        />
      </svg>
    );
  }
  if (intent === 'guard') {
    return (
      <svg viewBox="0 0 24 24" className="intent-icon" aria-hidden="true">
        <path
          d="M12 3 L19 6 V12 C19 16.5 15.8 19.5 12 21 C8.2 19.5 5 16.5 5 12 V6 Z"
          fill="none"
          stroke="currentColor"
          strokeWidth="2.2"
          strokeLinejoin="round"
        />
      </svg>
    );
  }
  return (
    <svg viewBox="0 0 24 24" className="intent-icon" aria-hidden="true">
      <path
        d="M13 3 L6 13 H12 L11 21 L18 11 H12 Z"
        fill="none"
        stroke="currentColor"
        strokeWidth="2"
        strokeLinejoin="round"
      />
    </svg>
  );
}

export function CombatModal({ combat, onAction, onClose }: CombatModalProps) {
  const dialogRef = useRef<HTMLElement | null>(null);
  const continueBtnRef = useRef<HTMLButtonElement | null>(null);
  const staminaPct = Math.max(
    0,
    Math.min(100, (combat.playerStamina / Math.max(1, combat.maxStamina)) * 100),
  );
  const lowStamina = combat.playerStamina < COMBAT_ACTION_COST;
  const intentMeta = INTENT_META[combat.enemyIntent];
  const portraitUrl = getPredatorArtworkUrl(
    combat.isSparring ? 'kit_sparring' : combat.predatorKind,
  );
  const portrait = useImageAvailability(portraitUrl);

  useModalFocus(dialogRef, true);

  useEffect(() => {
    if (combat.status !== 'ongoing') {
      continueBtnRef.current?.focus();
    }
  }, [combat.status]);

  useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.ctrlKey || e.metaKey || e.altKey || e.repeat) {
        return;
      }
      if (combat.status !== 'ongoing') {
        if (e.key === 'Enter') {
          e.preventDefault();
          onClose();
        }
        return;
      }
      if (e.key === '1' && !lowStamina) {
        e.preventDefault();
        onAction('dodge');
      } else if (e.key === '2' && !lowStamina) {
        e.preventDefault();
        onAction('break');
      } else if (e.key === '3' && !lowStamina) {
        e.preventDefault();
        onAction('counter');
      } else if (e.key === '4') {
        e.preventDefault();
        onAction('rest');
      }
    };
    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [combat.status, lowStamina, onAction, onClose]);

  return (
    <div className="modal-backdrop" role="presentation">
      <section
        ref={dialogRef}
        tabIndex={-1}
        className="modal-card combat-card"
        role="dialog"
        aria-modal="true"
        aria-labelledby="combat-modal-title"
      >
        <header className="combat-header">
          <div>
            <h2 id="combat-modal-title" className="modal-title">
              {combat.isSparring
                ? `Übungsduell: ${combat.predatorName}`
                : `1v1-Duell: ${combat.predatorName}`}
            </h2>
            <p className="modal-subtitle">
              {combat.isSparring
                ? `Runde ${combat.round} · Krallenfrei (ohne Verletzungsrisiko)`
                : `Runde ${combat.round} · 3-Treffer-Regel (nur 1 gegen 1)`}
            </p>
          </div>
          <div className="combat-hits-row">
            <div className="hit-group" aria-label={`${combat.playerHits} von ${combat.maxHits} Treffern gelandet`}>
              <span className="hit-label">Deine Treffer</span>
              <div className="hit-pips" aria-hidden="true">
                {Array.from({ length: combat.maxHits }).map((_, i) => (
                  <span
                    key={`p-${i}`}
                    className={`hit-pip ${i < combat.playerHits ? 'hit-pip--player' : ''}`}
                  />
                ))}
              </div>
            </div>
            <div className="hit-group" aria-label={`${combat.enemyHits} von ${combat.maxHits} Wunden erlitten`}>
              <span className="hit-label">{combat.isSparring ? 'Gegentreffer' : 'Wunden'}</span>
              <div className="hit-pips" aria-hidden="true">
                {Array.from({ length: combat.maxHits }).map((_, i) => (
                  <span
                    key={`e-${i}`}
                    className={`hit-pip ${i < combat.enemyHits ? 'hit-pip--enemy' : ''}`}
                  />
                ))}
              </div>
            </div>
          </div>
        </header>

        {portrait.isAvailable && portraitUrl && (
          <div className="combat-portrait-wrap">
            <img
              className="combat-portrait-img"
              src={portraitUrl}
              alt={combat.predatorName}
              decoding="async"
              onError={portrait.handleError}
            />
          </div>
        )}

        {combat.status === 'ongoing' && (
          <div className="combat-telegraph-box" aria-live="polite">
            <div className="combat-telegraph-top">
              <span className={`combat-intent-tag ${intentMeta.className}`}>
                <IntentIcon intent={combat.enemyIntent} />
                Ansage: {intentMeta.label}
              </span>
            </div>
            <p className="combat-telegraph-text">{combat.enemyTelegraph}</p>
          </div>
        )}

        <div className="combat-stamina-row">
          <span>Ausdauer</span>
          <div
            className="stamina-track combat-stamina-track"
            role="progressbar"
            aria-label="Kampf-Ausdauer"
            aria-valuemin={0}
            aria-valuemax={Math.round(combat.maxStamina)}
            aria-valuenow={Math.round(combat.playerStamina)}
          >
            <div className="stamina-fill" style={{ width: `${staminaPct}%` }} />
          </div>
          <span className="combat-stamina-val">{Math.round(combat.playerStamina)}</span>
        </div>

        {lowStamina && combat.status === 'ongoing' && (
          <div className="combat-stamina-warning" role="status">
            Zu wenig Ausdauer ({COMBAT_ACTION_COST} nötig) — wähle erst <strong>Verschnaufen</strong>!
          </div>
        )}

        {combat.lastOutcome && (
          <div
            className={`combat-outcome ${
              combat.status === 'victory'
                ? 'combat-outcome--victory'
                : combat.status === 'defeat'
                  ? 'combat-outcome--defeat'
                  : ''
            }`}
            role="status"
            aria-live="polite"
          >
            {combat.lastOutcome}
          </div>
        )}

        {combat.status === 'ongoing' ? (
          <div className="combat-actions-grid">
            <button
              type="button"
              className="combat-action-btn"
              disabled={lowStamina}
              onClick={() => onAction('dodge')}
            >
              <span className="combat-action-head">
                <strong>Ausweichen</strong>
                <kbd className="combat-keycap" aria-hidden="true">1</kbd>
              </span>
              <span className="combat-action-sub">Kontert Starken Schlag · −{COMBAT_ACTION_COST}</span>
            </button>
            <button
              type="button"
              className="combat-action-btn"
              disabled={lowStamina}
              onClick={() => onAction('break')}
            >
              <span className="combat-action-head">
                <strong>Sprungangriff</strong>
                <kbd className="combat-keycap" aria-hidden="true">2</kbd>
              </span>
              <span className="combat-action-sub">Bricht Deckung auf · −{COMBAT_ACTION_COST}</span>
            </button>
            <button
              type="button"
              className="combat-action-btn"
              disabled={lowStamina}
              onClick={() => onAction('counter')}
            >
              <span className="combat-action-head">
                <strong>Prankenhieb</strong>
                <kbd className="combat-keycap" aria-hidden="true">3</kbd>
              </span>
              <span className="combat-action-sub">Stoppt Schnapper · −{COMBAT_ACTION_COST}</span>
            </button>
            <button
              type="button"
              className="combat-action-btn combat-action-btn--rest"
              onClick={() => onAction('rest')}
            >
              <span className="combat-action-head">
                <strong>Verschnaufen</strong>
                <kbd className="combat-keycap" aria-hidden="true">4</kbd>
              </span>
              <span className="combat-action-sub">+{COMBAT_REST_GAIN} Ausdauer</span>
            </button>
          </div>
        ) : (
          <footer className="modal-footer">
            <button
              ref={continueBtnRef}
              type="button"
              className="hud-button modal-primary-button"
              onClick={onClose}
            >
              {combat.isSparring
                ? 'Training beenden'
                : combat.status === 'victory'
                  ? 'Weiterziehen'
                  : 'Zurückweichen'}
            </button>
          </footer>
        )}
      </section>
    </div>
  );
}
