import { useRef } from 'react';
import { getZoneArtworkUrl } from '../data/artworks';
import { type DaySummary, SEASON_LABELS } from '../engine';
import { useImageAvailability } from './SafeImage';
import { useModalFocus } from './useModalFocus';

interface DaySummaryModalProps {
  summary: DaySummary;
  onContinue: () => void;
}

function formatPrey(count: number): string {
  return count === 1 ? '1 Beutestück' : `${count} Beutestücke`;
}

export function DaySummaryModal({ summary, onContinue }: DaySummaryModalProps) {
  const dialogRef = useRef<HTMLElement | null>(null);
  const continueBtnRef = useRef<HTMLButtonElement | null>(null);
  const campBannerUrl = getZoneArtworkUrl('camp');
  const campBanner = useImageAvailability(campBannerUrl);

  useModalFocus(dialogRef, true, continueBtnRef);

  return (
    <div className="modal-backdrop" role="presentation">
      <section
        ref={dialogRef}
        tabIndex={-1}
        className={`modal-card day-summary-card ${summary.isGameOver ? 'day-summary-card--gameover' : ''}`}
        role="dialog"
        aria-modal="true"
        aria-labelledby="day-summary-title"
      >
        {campBanner.isAvailable && campBannerUrl && (
          <div className="day-summary-banner">
            <img
              src={campBannerUrl}
              alt=""
              loading="lazy"
              decoding="async"
              onError={campBanner.handleError}
            />
          </div>
        )}
        <header className="modal-header">
          <div>
            <h2 id="day-summary-title" className="modal-title">
              {summary.isGameOver
                ? 'Ein trauriges Ende im Lager'
                : `Nacht im Moosbett · Tag ${summary.completedDay}`}
            </h2>
            <p className="modal-subtitle">
              {summary.isGameOver
                ? 'Eine unbehandelte Wunde wurde tödlich — weder Wiederbelebungs-Skill noch Sternenkraut vorhanden.'
                : `Morgen bricht an: Tag ${summary.nextDay} · ${SEASON_LABELS[summary.season]}`}
            </p>
          </div>
        </header>

        {summary.revivedWithHealerSkill && (
          <div className="summary-notice summary-notice--revive">
            Deine <strong>Heilerin</strong> hat dich mit dem Wiederbelebungs-Skill gerettet!
          </div>
        )}
        {summary.revivedWithStarHerb && (
          <div className="summary-notice summary-notice--revive">
            Das seltene <strong>Sternenkraut</strong> hat dich vor dem Tod bewahrt und geheilt!
          </div>
        )}
        {summary.wasExhausted && (
          <div className="summary-warning">
            Du warst völlig erschöpft und wurdest zurück ins Lager gebracht.
          </div>
        )}
        {summary.wasHungry && (
          <div className="summary-warning">
            Der Vorratsplatz war leer! Du startest geschwächt in den neuen Tag.
          </div>
        )}
        {summary.wetFurBecameCold && (
          <div className="summary-warning">
            Nasses Fell ohne zusätzliche Beute führte zu <strong>Erkältung / Fieber</strong>.
          </div>
        )}
        {summary.escalatedConditions.length > 0 && (
          <div className="summary-warning">
            Verschlimmert (ab Tag 3): <strong>{summary.escalatedConditions.join(', ')}</strong>
          </div>
        )}
        {summary.seasonChanged && (
          <div className="summary-notice summary-notice--season">
            Die Jahreszeit wechselt zu <strong>{SEASON_LABELS[summary.season]}</strong>.
          </div>
        )}

        <dl className="summary-stats">
          <div className="summary-stat-row">
            <dt>Heute gefangen</dt>
            <dd>{formatPrey(summary.preyCaughtToday)}</dd>
          </div>
          <div className="summary-stat-row">
            <dt>Kräuter gesammelt</dt>
            <dd>{summary.herbsGatheredToday}</dd>
          </div>
          <div className="summary-stat-row">
            <dt>Tagesverbrauch</dt>
            <dd>{formatPrey(summary.preyConsumed)}</dd>
          </div>
          <div className="summary-stat-row">
            <dt>Vorrat im Lager</dt>
            <dd>{formatPrey(summary.remainingPreyStock)}</dd>
          </div>
          {!summary.isGameOver && (
            <div className="summary-stat-row">
              <dt>Ausdauer am Morgen</dt>
              <dd>{Math.round(summary.nextMorningStamina)}%</dd>
            </div>
          )}
        </dl>

        <footer className="modal-footer">
          <button
            ref={continueBtnRef}
            type="button"
            className="hud-button modal-primary-button"
            onClick={onContinue}
          >
            {summary.isGameOver ? 'Neuen Lauf starten' : 'Neuen Tag beginnen'}
          </button>
        </footer>
      </section>
    </div>
  );
}
