import { ArrowUp } from 'lucide-react';
import { GUIDE_STEP_REWARDS, computeWaypointBearing } from '../sim/simulatorSystems';
import { useGameStore } from '../sim/store';
import { tx, useLang } from '../i18n/strings';
import { applyPayout, awardXp } from '../sim/difficulty';

/**
 * One compact line under the shift-guide step: a direction arrow + distance to
 * the step's waypoint, and the one-time reward the step pays.
 * Own component so the 0.4 s player-transform sync only re-renders this line,
 * not the whole HUD.
 */
export function GuideWaypointMeter({
  stepId,
  waypoint,
}: {
  stepId: string;
  waypoint: [number, number, number] | null;
}) {
  useLang();
  const pos = useGameStore((s) => s.playerPosition);
  const yaw = useGameStore((s) => s.playerYaw);
  const mounted = useGameStore((s) => s.forklift.isMounted);
  const claimed = useGameStore((s) => s.guideRewardsClaimed.includes(stepId));
  const difficulty = useGameStore((s) => s.difficulty);
  const reward = GUIDE_STEP_REWARDS[stepId];

  const bearing = waypoint ? computeWaypointBearing(pos, yaw, waypoint) : null;
  const near = bearing ? bearing.distanceM < 2.5 : false;
  if (!bearing && (!reward || claimed)) return null;

  return (
    <div className="shift-guide-meter tabular">
      {!mounted && bearing && (
        <span className={`guide-bearing${near ? ' near' : ''}`} aria-label={tx("Waypoint direction")}>
          {near ? (
            tx("HERE")
          ) : (
            <>
              <ArrowUp
                size={12}
                style={{ transform: `rotate(${bearing.relativeRad}rad)` }}
                aria-hidden
              />
              {Math.round(bearing.distanceM)} m
            </>
          )}
        </span>
      )}
      {reward && !claimed && (
        <span className="guide-reward" aria-label={tx("Step reward")}>
          +${applyPayout(reward.cash, difficulty)} · +{awardXp(reward.xp, difficulty)} XP
        </span>
      )}
    </div>
  );
}
