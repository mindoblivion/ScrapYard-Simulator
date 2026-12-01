import { ArrowUp } from 'lucide-react';
import { GUIDE_STEP_REWARDS, computeWaypointBearing } from '../sim/simulatorSystems';
import { useGameStore } from '../sim/store';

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
  waypoint: [number, number, number];
}) {
  const pos = useGameStore((s) => s.playerPosition);
  const yaw = useGameStore((s) => s.playerYaw);
  const mounted = useGameStore((s) => s.forklift.isMounted);
  const claimed = useGameStore((s) => s.guideRewardsClaimed.includes(stepId));
  const reward = GUIDE_STEP_REWARDS[stepId];

  const { distanceM, relativeRad } = computeWaypointBearing(pos, yaw, waypoint);
  const near = distanceM < 2.5;

  return (
    <div className="shift-guide-meter tabular">
      {!mounted && (
        <span className={`guide-bearing${near ? ' near' : ''}`} aria-label="Waypoint direction">
          {near ? (
            'HERE'
          ) : (
            <>
              <ArrowUp
                size={12}
                style={{ transform: `rotate(${relativeRad}rad)` }}
                aria-hidden
              />
              {Math.round(distanceM)} m
            </>
          )}
        </span>
      )}
      {reward && !claimed && (
        <span className="guide-reward" aria-label="Step reward">
          +${reward.cash} · +{reward.xp} XP
        </span>
      )}
    </div>
  );
}
