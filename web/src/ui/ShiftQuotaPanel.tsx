import type { EndOfDaySummary } from '../sim/simulatorSystems';
import { tx, txAuto, useT } from '../i18n/strings';
import './juiceV1.css';

/**
 * End-of-Day block for the v1 mid-game goals: the shift quota stars (with the
 * three targets and the bell bonus) and the Yard Rank ladder progress.
 * Renders nothing for summaries written before these existed.
 */
export function ShiftQuotaPanel({ summary }: { summary: EndOfDaySummary }) {
  const t = useT();
  if (summary.stars === undefined || !summary.quotaTargets) return null;
  const stars = summary.stars;
  const [a, b, c] = summary.quotaTargets;
  return (
    <div className="eod-ledger-rows" data-testid="shift-quota">
      <div className="eod-row">
        <span className="eod-stars" aria-label={tx("{0} of 3 stars", [stars])}>
          {[1, 2, 3].map((i) => (
            <span key={i} className={`star ${i <= stars ? 'on' : ''}`} aria-hidden>
              ★
            </span>
          ))}
          <span className="eod-rank tabular">
            {t('eod.quotaTargets', { a, b, c })}
          </span>
        </span>
        <strong className={`tabular ${stars > 0 ? 'trend-up' : ''}`}>
          {stars > 0 ? `+$${(summary.shiftBonusCash ?? 0).toFixed(2)}` : t('eod.noBonus')}
        </strong>
      </div>
      {summary.yardRankTitle && (
        <div className="eod-row">
          <span className="eod-rank">
            {t('eod.yardRank')} · {txAuto(summary.yardRankTitle)} · {summary.totalStars ?? 0}★
            {summary.nextRankTitle && summary.nextRankStars != null
              ? ` · ${summary.nextRankStars - (summary.totalStars ?? 0)}★ → ${txAuto(summary.nextRankTitle)}`
              : ''}
          </span>
          <strong className="tabular">
            {summary.newYardRanks && summary.newYardRanks.length > 0
              ? t('eod.rankUp', { amount: summary.newYardRanks.reduce((tot, r) => tot + r.rewardCash, 0) })
              : summary.xpEarnedShift !== undefined
                ? `+${summary.xpEarnedShift} XP`
                : ''}
          </strong>
        </div>
      )}
    </div>
  );
}
