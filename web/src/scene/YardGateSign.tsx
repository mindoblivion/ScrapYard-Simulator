import { useMemo } from 'react';
import { useGameStore } from '../sim/store';
import { yardRankFor } from '../sim/yardRank';
import { yardSignLines } from '../sim/yardIdentity';
import { getYardSignTexture } from './textures';
import { noRaycast } from './interactPick';

/**
 * Name Your Yard gate sign (Wave A): a painted board beside the
 * pedestrian gate showing the player's yard name over its earned Yard
 * Rank. Procedural, decorative, raycast-disabled; mounted outside the
 * static batch so renaming repaints it immediately. Device verdict
 * (legibility/facing) is Walter's.
 */
export function YardGateSign() {
  const yardName = useGameStore((s) => s.yardName);
  const totalStars = useGameStore((s) => s.yardRank.totalStars);
  const lines = yardSignLines(yardName, yardRankFor(totalStars).rank.title);
  const texture = useMemo(
    () => getYardSignTexture(lines.title, lines.subtitle),
    [lines.title, lines.subtitle]
  );
  return (
    <group name="yard_gate_sign" position={[-7.4, 0, 18.2]} rotation={[0, Math.PI, 0]}>
      {[-1.35, 1.35].map((dx) => (
        <mesh key={dx} position={[dx, 1.25, 0]} castShadow raycast={noRaycast}>
          <boxGeometry args={[0.12, 2.5, 0.12]} />
          <meshStandardMaterial color="#3F4650" roughness={0.7} metalness={0.6} />
        </mesh>
      ))}
      <mesh position={[0, 2.15, 0]} castShadow raycast={noRaycast}>
        <boxGeometry args={[3.3, 1.25, 0.1]} />
        <meshStandardMaterial color="#1E2933" roughness={0.7} metalness={0.2} />
      </mesh>
      <mesh position={[0, 2.15, 0.06]} raycast={noRaycast}>
        <planeGeometry args={[3.15, 1.12]} />
        <meshBasicMaterial map={texture} />
      </mesh>
      {/* Back face so the sign reads from inside the yard too. */}
      <mesh position={[0, 2.15, -0.06]} rotation={[0, Math.PI, 0]} raycast={noRaycast}>
        <planeGeometry args={[3.15, 1.12]} />
        <meshBasicMaterial map={texture} />
      </mesh>
    </group>
  );
}
