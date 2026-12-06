import type { EndOfDaySummary } from '../sim/simulatorSystems';
import './juiceV1.css';

/**
 * End-of-Day block for the v1 mid-game goals: the shift quota stars (with the
 * three targets and the bell bonus) and the Yard Rank ladder progress.
 * Renders nothing for summaries written before these existed.
 */
export function ShiftQuotaPanel({ summary }: { summary: EndOfDaySummary }) {
  if (summary.stars === undefined || !summary.quotaTargets) return null;
  const stars = summary.stars;
  const [a, b, c] = summary.quotaTargets;
  return (
    <div className="eod-ledger-rows" data-testid="shift-quota">
      <div className="eod-row">
        <span className="eod-stars" aria-label={`${stars} of 3 stars`}>
          {[1, 2, 3].map((i) => (
            <span key={i} className={`star ${i <= stars ? 'on' : ''}`} aria-hidden>
              ★
            </span>
          ))}
          <span className="eod-rank tabular">
            Quota ${a} / ${b} / ${c}
          </span>
        </span>
        <strong className={`tabular ${stars > 0 ? 'trend-up' : ''}`}>
          {stars > 0 ? `+$${(summary.shiftBonusCash ?? 0).toFixed(2)}` : 'No bonus'}
        </strong>
      </div>
      {summary.yardRankTitle && (
        <div className="eod-row">
          <span className="eod-rank">
            YARD RANK · {summary.yardRankTitle} · {summary.totalStars ?? 0}★
            {summary.nextRankTitle && summary.nextRankStars != null
              ? ` · ${summary.nextRankStars - (summary.totalStars ?? 0)}★ to ${summary.nextRankTitle}`
              : ''}
          </span>
          <strong className="tabular">
            {summary.newYardRanks && summary.newYardRanks.length > 0
              ? `RANK UP +$${summary.newYardRanks.reduce((t, r) => t + r.rewardCash, 0)}`
              : summary.xpEarnedShift !== undefined
                ? `+${summary.xpEarnedShift} XP`
                : ''}
          </strong>
        </div>
      )}
    </div>
  );
}
