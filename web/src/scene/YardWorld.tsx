import { useEffect, useMemo, useRef } from 'react';
import { useFrame } from '@react-three/fiber';
import * as THREE from 'three';
import {
  SCALE_ZONE,
  SORTING_BINS,
  calculateScaleSummary,
  useGameStore,
} from '../sim/store';
import { useShiftGuide } from '../ui/useShiftGuide';
import { MATERIAL_REGISTRY } from '../sim/materials';
import {
  drawScaleDisplay,
  getHazardStripeTexture,
  getZoneMarkingsTexture,
} from './textures';
import {
  getBrushedSteelSet,
  getConcreteSet,
  getCorrugatedSet,
  getPaintedMetalSet,
  getRustySteelSet,
  getTireSet,
} from './pbr';
import { YardGroundMaterial, VergeGroundMaterial } from './GroundSurface';
import { OfficeInterior } from './OfficeInterior';
import { noRaycast } from './interactPick';
import { CustomerNpc } from './CustomerNpc';
import { WireStripperStation } from './WireStripperStation';
import { HydraulicBalerStation } from './HydraulicBalerStation';
import { MaterialHandlerStation } from './MaterialHandlerStation';
import { VehicleDismantlingStation } from './VehicleDismantlingStation';
import { VehicleCrusherStation } from './VehicleCrusherStation';
import { IndustrialForklift } from './IndustrialForklift';
import { FoundryStation } from './FoundryStation';
import { YardProps } from './YardProps';
import { YardExpansionProps } from './YardExpansionProps';
import { KenneyProps } from './KenneyProps';
import { Cc0Props } from './Cc0Props';
import { BlenderProps } from './BlenderProps';
import { YardGateSign } from './YardGateSign';
import { UpgradeVisuals } from './UpgradeVisuals';
import { YardZones } from './YardZones';
import {
  FLOOR_STENCILS,
  GATE_BELL_POS,
  OFFICE_CENTER,
  OFFICE_ROT_Y,
  PEDESTRIAN_GATE,
  SCALE_STAND_POS,
  TIRE_BAY,
  VEHICLE_GATE,
  YARD_EXTENTS,
} from '../sim/yardLayout';
import { StaticBatch } from './StaticBatch';
import { GLB_MACHINES_ENABLED, GlbMachines, useEquipmentLoaded } from './MachineModels';
import { useGfxTier } from './quality';

function YardFloorSigns() {
  const signs = FLOOR_STENCILS;

  const textures = useMemo(
    () => signs.map((s) => getZoneMarkingsTexture(s.label, s.color)),
    [signs]
  );

  return (
    <group name="yard_floor_signs">
      {signs.map((s, idx) => (
        <mesh
          key={s.label}
          position={s.pos}
          rotation={[-Math.PI / 2, 0, s.rotY]}
          receiveShadow
          raycast={noRaycast}
        >
          <planeGeometry args={[s.w, s.d]} />
          <meshBasicMaterial map={textures[idx]} transparent opacity={0.92} />
        </mesh>
      ))}
    </group>
  );
}

function InstancedYardAtmosphereProps() {
  const tireRef = useRef<THREE.InstancedMesh>(null);
  const drumRef = useRef<THREE.InstancedMesh>(null);
  const tire = useMemo(() => getTireSet(3, 1), []);
  const drumPaint = useMemo(() => getPaintedMetalSet(1, 1), []);

  const tirePositions = useMemo<Array<[number, number, number, number]>>(
    () => {
      // Tyre bay: stacked tyres in rows beside the ELV intake (front-East)
      const out: Array<[number, number, number, number]> = [];
      const cols = [TIRE_BAY.minX + 0.55, TIRE_BAY.maxX - 0.55];
      const rows = [0, 1, 2, 3].map((k) => TIRE_BAY.minZ + 0.55 + k * ((TIRE_BAY.maxZ - TIRE_BAY.minZ - 1.1) / 3));
      let seed = 7;
      const rnd = () => {
        seed = (seed * 16807) % 2147483647;
        return seed / 2147483647;
      };
      rows.forEach((z, ri) => {
        cols.forEach((x, ci) => {
          const n = 3 + ((ri + ci * 2) % 3);
          for (let k = 0; k < n; k += 1) {
            out.push([x + (rnd() - 0.5) * 0.05, 0.16 + k * 0.26, z + (rnd() - 0.5) * 0.05, rnd() * 1.4]);
          }
        });
      });
      // a couple of loose tyres leaning at the dismantling bay and by the hulk stack
      out.push([24.6, 0.16, 2.2, 0.4]);
      out.push([25.9, 0.16, -0.6, 1.1]);
      return out;
    },
    []
  );

  const drumPositions = useMemo<Array<[number, number, number]>>(
    () => [
      // fluid / oil drums by the depollution bay
      [18.0, 0.42, 7.9],
      [18.65, 0.42, 7.75],
      [19.3, 0.42, 8.0],
      // coolant & waste-oil drums on the bay's service side
      [24.0, 0.42, 2.9],
      [24.65, 0.42, 3.0],
      // degreaser drums at the back of the non-ferrous shed
      [-27.7, 0.42, 8.9],
      [-27.05, 0.42, 9.0],
      // diesel / hydraulic oil drum by the equipment parking
      [-8.3, 0.42, 3.9],
    ],
    []
  );

  useEffect(() => {
    const dummy = new THREE.Object3D();
    if (tireRef.current) {
      tirePositions.forEach(([x, y, z, rot], i) => {
        dummy.position.set(x, y, z);
        dummy.rotation.set(Math.PI / 2, 0, rot);
        dummy.scale.set(1, 1, 1);
        dummy.updateMatrix();
        tireRef.current!.setMatrixAt(i, dummy.matrix);
      });
      tireRef.current.instanceMatrix.needsUpdate = true;
    }
    if (drumRef.current) {
      drumPositions.forEach(([x, y, z], i) => {
        dummy.position.set(x, y, z);
        dummy.rotation.set(0, i * 0.7, 0);
        dummy.scale.set(1, 1, 1);
        dummy.updateMatrix();
        drumRef.current!.setMatrixAt(i, dummy.matrix);
      });
      drumRef.current.instanceMatrix.needsUpdate = true;
    }
  }, [tirePositions, drumPositions]);

  return (
    <group name="yard_instanced_props">
      <instancedMesh ref={tireRef} args={[undefined, undefined, tirePositions.length]} receiveShadow raycast={noRaycast}>
        <torusGeometry args={[0.32, 0.13, 8, 14]} />
        <meshStandardMaterial
          map={tire.map}
          normalMap={tire.normalMap}
          roughnessMap={tire.roughnessMap}
          aoMap={tire.aoMap}
          color="#d6d6d6"
          roughness={1}
          metalness={0}
        />
      </instancedMesh>
      <instancedMesh ref={drumRef} args={[undefined, undefined, drumPositions.length]} receiveShadow raycast={noRaycast}>
        <cylinderGeometry args={[0.28, 0.28, 0.84, 12]} />
        <meshStandardMaterial
          map={drumPaint.map}
          normalMap={drumPaint.normalMap}
          roughnessMap={drumPaint.roughnessMap}
          metalnessMap={drumPaint.metalnessMap}
          aoMap={drumPaint.aoMap}
          color="#3567b5"
          roughness={1}
          metalness={1}
        />
      </instancedMesh>
    </group>
  );
}

function ObjectiveBeacon() {
  const shiftGuideDismissed = useGameStore((s) => s.shiftGuideDismissed);
  const { active } = useShiftGuide();
  const ringRef = useRef<THREE.Mesh>(null);
  const nextStep = !shiftGuideDismissed && active?.waypoint ? { ...active, waypoint: active.waypoint } : null;

  useFrame(({ clock }) => {
    if (!ringRef.current || !nextStep) return;
    const t = clock.getElapsedTime();
    const s = 1 + Math.sin(t * 4) * 0.16;
    ringRef.current.scale.set(s, s, 1);
    ringRef.current.position.y = 0.06 + Math.sin(t * 3) * 0.03;
  });

  if (!nextStep) return null;

  return (
    <group>
      <mesh
        ref={ringRef}
        position={[nextStep.waypoint[0], 0.06, nextStep.waypoint[2]]}
        rotation={[-Math.PI / 2, 0, 0]}
        raycast={noRaycast}
      >
        <ringGeometry args={[0.72, 0.92, 28]} />
        <meshBasicMaterial color="#F59E0B" transparent opacity={0.75} side={THREE.DoubleSide} />
      </mesh>
      {/* Tall soft light pillar so the next guide step is findable from across
          the yard (reviews of junkyard sims flag a "lack of direction"). One
          unlit, non-shadow draw; raycasts ignore it so it never blocks E. */}
      <mesh
        position={[nextStep.waypoint[0], 3.2, nextStep.waypoint[2]]}
        raycast={() => null}
        renderOrder={2}
      >
        <cylinderGeometry args={[0.16, 0.42, 6.4, 12, 1, true]} />
        <meshBasicMaterial
          color="#FBBF24"
          transparent
          opacity={0.22}
          depthWrite={false}
          side={THREE.DoubleSide}
        />
      </mesh>
    </group>
  );
}

/* Colour-blind cue: each sorting bin carries a printed plate (shape + symbol +
   name) so the bins are told apart without relying on their rim colour. */
const BIN_CUES: Record<string, { sym: string; word: string; shape: 'circle' | 'triangle' | 'diamond' | 'square' }> = {
  aluminum_can: { sym: 'Al', word: 'ALUMINUM', shape: 'circle' },
  copper_pipe: { sym: 'Cu', word: 'COPPER', shape: 'triangle' },
  brass_valve: { sym: 'Br', word: 'BRASS', shape: 'diamond' },
  ferrous_steel: { sym: 'Fe', word: 'STEEL', shape: 'square' },
};
const binPlateCache = new Map<string, THREE.CanvasTexture>();
function binPlateTexture(grade: string, color: string): THREE.CanvasTexture {
  const hit = binPlateCache.get(grade);
  if (hit) return hit;
  const cue = BIN_CUES[grade] ?? { sym: '?', word: grade.toUpperCase(), shape: 'square' as const };
  const c = document.createElement('canvas');
  c.width = 512;
  c.height = 112;
  const ctx = c.getContext('2d')!;
  ctx.fillStyle = '#f3f1ea';
  ctx.fillRect(0, 0, 512, 112);
  ctx.fillStyle = '#15191e';
  ctx.strokeStyle = '#15191e';
  ctx.lineWidth = 6;
  const cx = 62;
  const cy = 56;
  ctx.beginPath();
  if (cue.shape === 'circle') ctx.arc(cx, cy, 40, 0, Math.PI * 2);
  else if (cue.shape === 'triangle') {
    ctx.moveTo(cx, cy - 44);
    ctx.lineTo(cx + 46, cy + 38);
    ctx.lineTo(cx - 46, cy + 38);
    ctx.closePath();
  } else if (cue.shape === 'diamond') {
    ctx.moveTo(cx, cy - 46);
    ctx.lineTo(cx + 46, cy);
    ctx.lineTo(cx, cy + 46);
    ctx.lineTo(cx - 46, cy);
    ctx.closePath();
  } else ctx.rect(cx - 38, cy - 38, 76, 76);
  ctx.fillStyle = color;
  ctx.fill();
  ctx.stroke();
  ctx.fillStyle = '#ffffff';
  ctx.font = 'bold 34px "DejaVu Sans", Arial, sans-serif';
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.lineWidth = 5;
  ctx.strokeText(cue.sym, cx, cue.shape === 'triangle' ? cy + 12 : cy + 2);
  ctx.fillText(cue.sym, cx, cue.shape === 'triangle' ? cy + 12 : cy + 2);
  ctx.fillStyle = '#15191e';
  ctx.textAlign = 'left';
  ctx.font = 'bold 50px "DejaVu Sans", Arial, sans-serif';
  ctx.fillText(cue.word, 128, 60);
  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.anisotropy = 4;
  binPlateCache.set(grade, tex);
  return tex;
}

function BinCuePlates({ grade, color }: { grade: string; color: string }) {
  const tex = useMemo(() => binPlateTexture(grade, color), [grade, color]);
  return (
    <>
      {[-1, 1].map((side) => (
        <mesh
          key={side}
          position={[side * 0.965, 0.36, 0]}
          rotation={[0, side * (Math.PI / 2), 0]}
          raycast={() => null}
          name="bin_cue_plate"
        >
          <planeGeometry args={[1.5, 0.33]} />
          <meshStandardMaterial map={tex} roughness={0.75} metalness={0.05} />
        </mesh>
      ))}
    </>
  );
}

export function YardWorld() {
  const items = useGameStore((s) => s.items);
  const marketMultipliers = useGameStore((s) => s.marketMultipliers);
  const hoveredTarget = useGameStore((s) => s.hoveredTarget);
  const batchKey = useGfxTier();
  // Blender equipment (Walter approved Dec 26): a procedural station
  // hides ONLY after its GLB loaded+fitted; otherwise it is the fallback.
  const glbMachines = GLB_MACHINES_ENABLED;
  const stripperGlb = useEquipmentLoaded('stripper');
  const balerGlb = useEquipmentLoaded('baler');
  const craneGlb = useEquipmentLoaded('crane');
  const conveyorGlb = useEquipmentLoaded('conveyor');
  const crusherGlb = useEquipmentLoaded('crusher');
  const foundryGlb = useEquipmentLoaded('foundry');
  const colorblindCues = useGameStore((s) => s.settings.colorblindCues !== false);
  const hazardTex = useMemo(() => getHazardStripeTexture(), []);
  // Shed: corrugated rusty sheet at ~0.6 m per texture tile
  const shedWallWide = useMemo(() => getCorrugatedSet(7.7, 2), []);
  const shedWallSide = useMemo(() => getCorrugatedSet(7, 2), []);
  const shedWallFront = useMemo(() => getCorrugatedSet(2.7, 2), []);
  const shedRoof = useMemo(() => getRustySteelSet(3, 3), []);
  const shedFloor = useMemo(() => getConcreteSet(1.5, 1.4), []);
  const plate = useMemo(() => getBrushedSteelSet(1, 1), []);
  const binPaint = useMemo(() => getPaintedMetalSet(1, 0.5), []);
  const darkPaint = useMemo(() => getPaintedMetalSet(1, 1), []);

  const scaleDisplay = useMemo(() => {
    const canvas = document.createElement('canvas');
    canvas.width = 512;
    canvas.height = 200;
    const texture = new THREE.CanvasTexture(canvas);
    texture.colorSpace = THREE.SRGBColorSpace;
    return { canvas, texture };
  }, []);

  const scaleSummary = useMemo(
    () => calculateScaleSummary(items, marketMultipliers),
    [items, marketMultipliers]
  );

  useEffect(() => {
    drawScaleDisplay(
      scaleDisplay.canvas,
      scaleSummary.totalWeightKg,
      scaleSummary.estimatedValue,
      scaleSummary.count,
      scaleSummary.customerCheckCount
    );
    scaleDisplay.texture.needsUpdate = true;
  }, [scaleDisplay, scaleSummary]);

  useEffect(() => {
    return () => {
      scaleDisplay.texture.dispose();
    };
  }, [scaleDisplay]);

  const sellHovered = hoveredTarget?.kind === 'scale_sell';
  const clearHovered = hoveredTarget?.kind === 'scale_clear';
  const bellHovered = hoveredTarget?.kind === 'gate_bell';

  return (
    <group name="yard_world">
      {/* Gravel Yard Ground (large open yard) */}
      <mesh
        rotation={[-Math.PI / 2, 0, 0]}
        position={[0, 0, -1]}
        receiveShadow
        userData={{ dropSurface: true }}
      >
        <planeGeometry args={[62, 46]} />
        <YardGroundMaterial />
      </mesh>

      {/* Outer Grass / Dirt Verge */}
      <mesh rotation={[-Math.PI / 2, 0, 0]} position={[0, -0.02, -1]} raycast={noRaycast}>
        <planeGeometry args={[150, 150]} />
        <VergeGroundMaterial />
      </mesh>

      {/* Digital Platform Scale Deck */}
      <group position={[SCALE_ZONE.center[0], 0, SCALE_ZONE.center[2]]}>
        <mesh position={[0, 0.12, 0]} castShadow receiveShadow userData={{ dropSurface: true }}>
          <boxGeometry args={[2.5, 0.24, 2.1]} />
          <meshStandardMaterial map={hazardTex} roughness={0.55} metalness={0.4} />
        </mesh>
        <mesh position={[0, 0.245, 0]} receiveShadow userData={{ dropSurface: true }}>
          <boxGeometry args={[2.25, 0.03, 1.85]} />
          <meshStandardMaterial
            map={plate.map}
            normalMap={plate.normalMap}
            roughnessMap={plate.roughnessMap}
            metalnessMap={plate.metalnessMap}
            aoMap={plate.aoMap}
            color="#5b6168"
            metalness={0.8}
            roughness={1}
          />
        </mesh>
      </group>

      {/* Scale Control Stand & Physical Buttons */}
      <group position={SCALE_STAND_POS} rotation={[0, -0.35, 0]}>
        {/* Pedestal Post */}
        <mesh position={[0, 0.65, 0]} castShadow>
          <boxGeometry args={[0.16, 1.3, 0.16]} />
          <meshStandardMaterial color="#2C3238" metalness={0.6} roughness={0.5} />
        </mesh>
        {/* Angled Control Housing */}
        <group position={[0, 1.28, 0.06]} rotation={[-0.35, 0, 0]}>
          <mesh castShadow>
            <boxGeometry args={[0.88, 0.52, 0.22]} />
            <meshStandardMaterial color="#23282E" metalness={0.5} roughness={0.45} />
          </mesh>
          {/* Live 3D LCD Screen */}
          <mesh position={[0, 0.07, 0.115]}>
            <planeGeometry args={[0.78, 0.28]} />
            <meshBasicMaterial map={scaleDisplay.texture} />
          </mesh>
          {/* Physical Green WEIGH & SELL Button */}
          <mesh
            position={[-0.2, -0.15, 0.12]}
            rotation={[Math.PI / 2, 0, 0]}
            castShadow
            userData={{ interact: { kind: 'scale_sell' } }}
          >
            <cylinderGeometry args={[0.075, 0.08, 0.06, 16]} />
            <meshStandardMaterial
              color="#22C55E"
              emissive={sellHovered ? '#4ADE80' : '#14532D'}
              emissiveIntensity={sellHovered ? 0.9 : 0.35}
              roughness={0.3}
            />
          </mesh>
          {/* Physical Red CLEAR Button */}
          <mesh
            position={[0.2, -0.15, 0.12]}
            rotation={[Math.PI / 2, 0, 0]}
            castShadow
            userData={{ interact: { kind: 'scale_clear' } }}
          >
            <cylinderGeometry args={[0.06, 0.065, 0.06, 16]} />
            <meshStandardMaterial
              color="#EF4444"
              emissive={clearHovered ? '#F87171' : '#7F1D1D'}
              emissiveIntensity={clearHovered ? 0.9 : 0.3}
              roughness={0.3}
            />
          </mesh>
        </group>
      </group>

      {/* Sorting Bins on the central sorting floor (concrete apron from YardZones) */}
      {SORTING_BINS.map((bin) => {
        const def = MATERIAL_REGISTRY[bin.grade];
        return (
          <group key={bin.grade} position={[bin.center[0], 0, bin.center[2]]}>
            {colorblindCues ? <BinCuePlates grade={bin.grade} color={def.colorHex} /> : null}
            {/* Bin Base Pad */}
            <mesh position={[0, 0.08, 0]} receiveShadow castShadow userData={{ dropSurface: true }}>
              <boxGeometry args={[1.9, 0.16, 1.9]} />
              <meshStandardMaterial
                map={darkPaint.map}
                normalMap={darkPaint.normalMap}
                roughnessMap={darkPaint.roughnessMap}
                metalnessMap={darkPaint.metalnessMap}
                aoMap={darkPaint.aoMap}
                color="#3a3f45"
                metalness={1}
                roughness={1}
              />
            </mesh>
            {/* Color-coded Rim Walls */}
            <mesh position={[0, 0.36, -0.9]} castShadow>
              <boxGeometry args={[1.9, 0.45, 0.12]} />
              <meshStandardMaterial
                map={binPaint.map}
                normalMap={binPaint.normalMap}
                roughnessMap={binPaint.roughnessMap}
                metalnessMap={binPaint.metalnessMap}
                aoMap={binPaint.aoMap}
                color={def.colorHex}
                metalness={1}
                roughness={0.85}
              />
            </mesh>
            <mesh position={[0, 0.36, 0.9]} castShadow>
              <boxGeometry args={[1.9, 0.45, 0.12]} />
              <meshStandardMaterial
                map={binPaint.map}
                normalMap={binPaint.normalMap}
                roughnessMap={binPaint.roughnessMap}
                metalnessMap={binPaint.metalnessMap}
                aoMap={binPaint.aoMap}
                color={def.colorHex}
                metalness={1}
                roughness={0.85}
              />
            </mesh>
            <mesh position={[0.9, 0.36, 0]} castShadow>
              <boxGeometry args={[0.12, 0.45, 1.9]} />
              <meshStandardMaterial
                map={binPaint.map}
                normalMap={binPaint.normalMap}
                roughnessMap={binPaint.roughnessMap}
                metalnessMap={binPaint.metalnessMap}
                aoMap={binPaint.aoMap}
                color={def.colorHex}
                metalness={1}
                roughness={0.85}
              />
            </mesh>
          </group>
        );
      })}

      {/* Yard Office / Scale House - just inside the gate, doorway facing the platform scale */}
      <group position={OFFICE_CENTER} rotation={[0, OFFICE_ROT_Y, 0]}>
        <mesh position={[0, 0.04, 0]} receiveShadow>
          <boxGeometry args={[4.6, 0.08, 4.2]} />
          <meshStandardMaterial
            map={shedFloor.map}
            normalMap={shedFloor.normalMap}
            roughnessMap={shedFloor.roughnessMap}
            aoMap={shedFloor.aoMap}
            color="#a29d94"
            roughness={1}
            metalness={0}
          />
        </mesh>
        {/* Back Wall */}
        <mesh position={[0, 1.5, -2.0]} castShadow receiveShadow>
          <boxGeometry args={[4.6, 3.0, 0.16]} />
          <meshStandardMaterial
            map={shedWallWide.map}
            normalMap={shedWallWide.normalMap}
            roughnessMap={shedWallWide.roughnessMap}
            metalnessMap={shedWallWide.metalnessMap}
            aoMap={shedWallWide.aoMap}
            color="#b9b4ac"
            metalness={1}
            roughness={1}
          />
        </mesh>
        {/* Left Wall */}
        <mesh position={[-2.22, 1.5, 0]} castShadow receiveShadow>
          <boxGeometry args={[0.16, 3.0, 4.2]} />
          <meshStandardMaterial
            map={shedWallSide.map}
            normalMap={shedWallSide.normalMap}
            roughnessMap={shedWallSide.roughnessMap}
            metalnessMap={shedWallSide.metalnessMap}
            aoMap={shedWallSide.aoMap}
            color="#b9b4ac"
            metalness={1}
            roughness={1}
          />
        </mesh>
        {/* Right Wall */}
        <mesh position={[2.22, 1.5, 0]} castShadow receiveShadow>
          <boxGeometry args={[0.16, 3.0, 4.2]} />
          <meshStandardMaterial
            map={shedWallSide.map}
            normalMap={shedWallSide.normalMap}
            roughnessMap={shedWallSide.roughnessMap}
            metalnessMap={shedWallSide.metalnessMap}
            aoMap={shedWallSide.aoMap}
            color="#b9b4ac"
            metalness={1}
            roughness={1}
          />
        </mesh>
        {/* Front Wall flanking doorway */}
        <mesh position={[-1.5, 1.5, 2.0]} castShadow receiveShadow>
          <boxGeometry args={[1.6, 3.0, 0.16]} />
          <meshStandardMaterial
            map={shedWallFront.map}
            normalMap={shedWallFront.normalMap}
            roughnessMap={shedWallFront.roughnessMap}
            metalnessMap={shedWallFront.metalnessMap}
            aoMap={shedWallFront.aoMap}
            color="#b9b4ac"
            metalness={1}
            roughness={1}
          />
        </mesh>
        <mesh position={[1.5, 1.5, 2.0]} castShadow receiveShadow>
          <boxGeometry args={[1.6, 3.0, 0.16]} />
          <meshStandardMaterial
            map={shedWallFront.map}
            normalMap={shedWallFront.normalMap}
            roughnessMap={shedWallFront.roughnessMap}
            metalnessMap={shedWallFront.metalnessMap}
            aoMap={shedWallFront.aoMap}
            color="#b9b4ac"
            metalness={1}
            roughness={1}
          />
        </mesh>
        {/* Sloped Roof */}
        <mesh position={[0, 3.12, 0]} rotation={[0.12, 0, 0]} castShadow>
          <boxGeometry args={[5.0, 0.14, 4.7]} />
          <meshStandardMaterial
            map={shedRoof.map}
            normalMap={shedRoof.normalMap}
            roughnessMap={shedRoof.roughnessMap}
            metalnessMap={shedRoof.metalnessMap}
            aoMap={shedRoof.aoMap}
            color="#a08a7a"
            metalness={1}
            roughness={1}
          />
        </mesh>
        {/* Interior Office Desk (worn wood) + restyled office interior details */}
        <StaticBatch name="batch_office" rebuildKey={batchKey}>
          <OfficeInterior />
        </StaticBatch>
        {/* Fluorescent tube light (was warm incandescent) */}
        <pointLight position={[0, 2.5, 0]} intensity={3.5} distance={7} color="#E8F1FF" />
      </group>

      {/* Perimeter Fence & Delivery Gate */}
      <StaticBatch name="batch_fence" rebuildKey={batchKey}>
        <PerimeterFence bellHovered={bellHovered} hazardTex={hazardTex} />
      </StaticBatch>

      {/* Customer Receiving Pad & Walking NPC */}
      <CustomerNpc />

      {/* Benchtop Wire-Stripping Workstation */}
      <group visible={!stripperGlb}>
        <StaticBatch name="batch_stripper" rebuildKey={batchKey}>
          <WireStripperStation />
        </StaticBatch>
      </group>

      {/* Industrial Hydraulic Scrap Baler & Storage Pallet */}
      <group visible={!balerGlb}>
        <StaticBatch name="batch_baler" rebuildKey={batchKey}>
          <HydraulicBalerStation />
        </StaticBatch>
      </group>
      <StaticBatch name="batch_handler" rebuildKey={batchKey}>
        <MaterialHandlerStation craneHidden={craneGlb} conveyorHidden={conveyorGlb} />
      </StaticBatch>

      {/* Automotive Intake, Dismantling Bay, Fluid Recovery & Parts Rack (Phase 3A) */}
      <StaticBatch name="batch_dismantle" rebuildKey={batchKey}>
        <VehicleDismantlingStation />
      </StaticBatch>

      {/* Industrial Vehicle Shell Crusher SC-120 & Output Separation Bench (Phase 3B) */}
      <group visible={!crusherGlb}>
        <StaticBatch name="batch_crusher" rebuildKey={batchKey}>
          <VehicleCrusherStation />
        </StaticBatch>
      </group>

      {/* Copper & Aluminum Foundry Facility (Phase 4B) */}
      <group visible={!foundryGlb}>
        <StaticBatch name="batch_foundry" rebuildKey={batchKey}>
          <FoundryStation />
        </StaticBatch>
      </group>

      {/* Zoned yard: ground zoning, sheds, stockpiles, containers, ELV row, barriers, signage */}
      <StaticBatch name="batch_zones" rebuildKey={batchKey}>
        <YardZones />
      </StaticBatch>

      {/* Scattered static scrap clutter, stencil decals, instanced props & beacon */}
      <StaticBatch name="batch_props" rebuildKey={batchKey}>
        <YardProps />
        <YardExpansionProps />
      </StaticBatch>
      {/* Kenney CC0 neighbourhood dressing, all outside the fence */}
      <KenneyProps />
      {/* KayKit + Quaternius CC0 dressing, all outside the fence */}
      <Cc0Props />
      {/* Original Blender hero props, all outside the fence */}
      <BlenderProps />
      {/* Wave A identity: gate sign + visible equipment upgrades.
          Outside the static batch so renames/purchases show at once. */}
      <YardGateSign />
      <UpgradeVisuals />
      <YardFloorSigns />
      <InstancedYardAtmosphereProps />
      <ObjectiveBeacon />
      {glbMachines && <GlbMachines />}
    </group>
  );
}

function PerimeterFence({
  bellHovered,
  hazardTex,
}: {
  bellHovered: boolean;
  hazardTex: THREE.Texture;
}) {
  // Yard extents (unchanged): X in [-29.5, 29.5], Z in [-21.5, 19.5]
  const W = YARD_EXTENTS.minX;
  const E = YARD_EXTENTS.maxX;
  const N = YARD_EXTENTS.minZ;
  const S = YARD_EXTENTS.maxZ;
  // 3 m solid perimeter fence; South side has a pedestrian gate (walk-in customers)
  // beside the scale house and a two-lane vehicle gate.
  const FENCE_H = 3.0;
  const forkliftGlb = useEquipmentLoaded('forklift');
  const gL = VEHICLE_GATE.centerX - VEHICLE_GATE.halfWidth;
  const gR = VEHICLE_GATE.centerX + VEHICLE_GATE.halfWidth;
  const pL = PEDESTRIAN_GATE.centerX - PEDESTRIAN_GATE.halfWidth;
  const pR = PEDESTRIAN_GATE.centerX + PEDESTRIAN_GATE.halfWidth;
  const southSegments = useMemo<Array<[number, number]>>(
    () => [
      [W, pL],
      [pR, gL],
      [gR, E],
    ],
    [W, E, pL, pR, gL, gR]
  );

  const postsRef = useRef<THREE.InstancedMesh>(null);
  // rusty corrugated perimeter sheets, ~0.8 m per tile horizontally
  const fenceNS = useMemo(() => getCorrugatedSet(Math.round((E - W) / 0.8), 1.3), [E, W]);
  const fenceEW = useMemo(() => getCorrugatedSet(Math.round((S - N) / 0.8), 1.3), [S, N]);
  const fenceSouth = useMemo(
    () => southSegments.map(([a, b]) => getCorrugatedSet(Math.max(1, Math.round((b - a) / 0.8)), 1.3)),
    [southSegments]
  );
  const postSteel = useMemo(() => getRustySteelSet(1, 2), []);
  const postPositions = useMemo<Array<[number, number]>>(() => {
    const pts: Array<[number, number]> = [];
    const step = 5;
    for (let x = W; x <= E + 0.01; x += step) pts.push([x, N]); // North
    for (let z = N + step; z < S - 0.01; z += step) {
      pts.push([W, z]); // West
      pts.push([E, z]); // East
    }
    for (let x = W; x <= E + 0.01; x += step) {
      const inGate = (x > gL - 0.2 && x < gR + 0.2) || (x > pL - 0.2 && x < pR + 0.2);
      if (!inGate) pts.push([x, S]); // South (skip gates)
    }
    return pts;
  }, [W, E, N, S, gL, gR, pL, pR]);

  useEffect(() => {
    if (!postsRef.current) return;
    const dummy = new THREE.Object3D();
    postPositions.forEach(([x, z], idx) => {
      dummy.position.set(x, FENCE_H / 2 + 0.05, z);
      dummy.rotation.set(0, 0, 0);
      dummy.scale.set(1, 1, 1);
      dummy.updateMatrix();
      postsRef.current!.setMatrixAt(idx, dummy.matrix);
    });
    postsRef.current.instanceMatrix.needsUpdate = true;
  }, [postPositions]);

  const fenceMat = (set: ReturnType<typeof getCorrugatedSet>) => (
    <meshStandardMaterial
      map={set.map}
      normalMap={set.normalMap}
      roughnessMap={set.roughnessMap}
      metalnessMap={set.metalnessMap}
      aoMap={set.aoMap}
      color="#a7a49d"
      metalness={1}
      roughness={1}
    />
  );

  return (
    <group name="perimeter_fence">
      <instancedMesh ref={postsRef} args={[undefined, undefined, postPositions.length]} castShadow raycast={noRaycast}>
        <cylinderGeometry args={[0.08, 0.08, FENCE_H + 0.3, 8]} />
        <meshStandardMaterial
          map={postSteel.map}
          normalMap={postSteel.normalMap}
          roughnessMap={postSteel.roughnessMap}
          metalnessMap={postSteel.metalnessMap}
          aoMap={postSteel.aoMap}
          color="#9aa0a4"
          metalness={1}
          roughness={1}
        />
      </instancedMesh>

      {/* North Wall Panels */}
      <mesh position={[0, FENCE_H / 2, N]} receiveShadow raycast={noRaycast}>
        <boxGeometry args={[E - W, FENCE_H, 0.1]} />
        {fenceMat(fenceNS)}
      </mesh>
      {/* West Wall Panels */}
      <mesh position={[W, FENCE_H / 2, (N + S) / 2]} receiveShadow raycast={noRaycast}>
        <boxGeometry args={[0.1, FENCE_H, S - N]} />
        {fenceMat(fenceEW)}
      </mesh>
      {/* East Wall Panels */}
      <mesh position={[E, FENCE_H / 2, (N + S) / 2]} receiveShadow raycast={noRaycast}>
        <boxGeometry args={[0.1, FENCE_H, S - N]} />
        {fenceMat(fenceEW)}
      </mesh>
      {/* South Fence flanking the pedestrian and vehicle gates */}
      {southSegments.map(([a, b], i) => (
        <mesh key={`s${i}`} position={[(a + b) / 2, FENCE_H / 2, S]} receiveShadow raycast={noRaycast}>
          <boxGeometry args={[b - a, FENCE_H, 0.1]} />
          {fenceMat(fenceSouth[i])}
        </mesh>
      ))}

      {/* Hazard Gate Pillars (vehicle gate + pedestrian gate) */}
      {[gL, gR].map((x) => (
        <mesh key={`vg${x}`} position={[x, 1.6, S]} castShadow raycast={noRaycast}>
          <boxGeometry args={[0.4, 3.2, 0.4]} />
          <meshStandardMaterial map={hazardTex} roughness={0.5} />
        </mesh>
      ))}
      {[pL, pR].map((x) => (
        <mesh key={`pg${x}`} position={[x, 1.25, S]} castShadow raycast={noRaycast}>
          <boxGeometry args={[0.22, 2.5, 0.22]} />
          <meshStandardMaterial map={hazardTex} roughness={0.5} />
        </mesh>
      ))}

      {/* Gate Delivery Bell Pedestal (inside the pedestrian gate, by the drop-off pad) */}
      <group position={GATE_BELL_POS}>
        <mesh position={[0, 0.65, 0]} castShadow>
          <boxGeometry args={[0.16, 1.3, 0.16]} />
          <meshStandardMaterial color="#2C3238" metalness={0.6} roughness={0.5} />
        </mesh>
        <mesh
          position={[0, 1.28, -0.1]}
          rotation={[Math.PI / 2, 0, 0]}
          castShadow
          userData={{ interact: { kind: 'gate_bell' } }}
        >
          <cylinderGeometry args={[0.14, 0.14, 0.09, 16]} />
          <meshStandardMaterial
            color="#F59E0B"
            emissive={bellHovered ? '#FBBF24' : '#78350F'}
            emissiveIntensity={bellHovered ? 0.95 : 0.35}
            metalness={0.5}
            roughness={0.3}
          />
        </mesh>
        {/* Bell mounting plate */}
        <mesh position={[0, 1.32, 0]} castShadow>
          <boxGeometry args={[0.26, 0.32, 0.06]} />
          <meshStandardMaterial color="#1F2328" metalness={0.7} roughness={0.4} />
        </mesh>
      </group>
      {/* Industrial Diesel Forklift */}
      <group visible={!forkliftGlb}>
        <IndustrialForklift />
      </group>
    </group>
  );
}
