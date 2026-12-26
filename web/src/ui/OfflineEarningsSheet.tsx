import { HandCoins } from 'lucide-react';
import { AnimatedSheet } from './AnimatedSheet';
import { useGameStore } from '../sim/store';
import { useT } from '../i18n/strings';
import { formatMult } from '../sim/difficulty';
import {
  OFFLINE_CAP_HOURS,
  formatOfflineDuration,
} from '../sim/offlineEarnings';

/**
 * "While You Were Out" claim sheet: shown on return while a capped offline
 * claim is pending. Every number is printed — away time, credited time, the
 * hourly rate and its parts, the cap, and the difficulty payout multiplier
 * (applied once when the claim was computed). One Collect button; back/Esc
 * collects too (see sim/backNav.ts), so the claim can never be dismissed
 * into limbo or collected twice.
 */
export function OfflineEarningsSheet() {
  const t = useT();
  const pending = useGameStore((s) => s.offline.pending);
  const claim = useGameStore((s) => s.claimOfflineEarnings);

  return (
    <AnimatedSheet
      open={pending !== null}
      topLayer
      sheetClassName="negotiation-sheet offline-sheet"
      renderContent={() => {
        if (!pending) return null;
        const rows: Array<[string, number]> = [
          [t('offline.rateBase'), pending.rate.base],
          [t('offline.rateCareer'), pending.rate.career],
          [t('offline.rateUpgrades'), pending.rate.upgrades],
          [t('offline.rateCrew'), pending.rate.crew],
          [t('offline.rateLegacy'), pending.rate.legacy],
        ];
        return (
          <div data-testid="offline-earnings">
            <div className="modal-header">
              <div>
                <h2>{t('offline.title')}</h2>
                <p className="modal-sub">{t('offline.sub')}</p>
              </div>
            </div>

            <div className="kpi-row offline-kpis">
              <div className="kpi-box">
                <span>{t('offline.away')}</span>
                <strong className="tabular">{formatOfflineDuration(pending.awayMinutes)}</strong>
              </div>
              <div className="kpi-box">
                <span>{t('offline.credited')}</span>
                <strong className="tabular">{formatOfflineDuration(pending.creditedMinutes)}</strong>
              </div>
            </div>
            <p className="modal-sub offline-cap-note">
              {pending.capped
                ? t('offline.cappedNote', { hours: OFFLINE_CAP_HOURS })
                : t('offline.cap', { hours: OFFLINE_CAP_HOURS })}
            </p>

            <div className="price-list">
              <div className="price-row">
                <div className="price-name">
                  <strong>{t('offline.rate', { rate: pending.rate.total })}</strong>
                </div>
              </div>
              {rows
                .filter(([, amount]) => amount > 0)
                .map(([label, amount]) => (
                  <div className="price-row" key={label}>
                    <div className="price-name">
                      <small>{label}</small>
                    </div>
                    <div className="price-val">
                      <strong className="tabular">{t('offline.perHour', { amount })}</strong>
                    </div>
                  </div>
                ))}
              <div className="price-row">
                <div className="price-name">
                  <small>
                    {t('offline.baseLine', {
                      rate: pending.rate.total,
                      duration: formatOfflineDuration(pending.creditedMinutes),
                    })}
                  </small>
                </div>
                <div className="price-val">
                  <strong className="tabular">${pending.baseCash.toFixed(2)}</strong>
                </div>
              </div>
              <div className="price-row">
                <div className="price-name">
                  <small>
                    {t('offline.difficultyLine', {
                      name: t(`difficulty.${pending.difficulty}` as never),
                      mult: formatMult(pending.payoutMult),
                    })}
                  </small>
                </div>
                <div className="price-val">
                  <strong className="tabular">${pending.cash.toFixed(2)}</strong>
                </div>
              </div>
              <div className="price-row">
                <div className="price-name">
                  <strong>{t('offline.total')}</strong>
                </div>
                <div className="price-val">
                  <strong className="tabular trend-up">+${pending.cash.toFixed(2)}</strong>
                </div>
              </div>
            </div>

            <button
              type="button"
              className="menu-btn primary offline-collect"
              data-testid="offline-collect"
              aria-label={t('offline.aria', { amount: pending.cash.toFixed(2) })}
              onClick={() => claim()}
            >
              <HandCoins size={18} />
              <span>{t('offline.collect', { amount: pending.cash.toFixed(2) })}</span>
            </button>
          </div>
        );
      }}
    />
  );
}
