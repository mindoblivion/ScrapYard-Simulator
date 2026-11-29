import { useMemo, useRef } from 'react';
import { useFrame, useThree } from '@react-three/fiber';
import * as THREE from 'three';
import { MATERIAL_REGISTRY } from '../sim/materials';
import { useGameStore } from '../sim/store';
import type { ScrapItemState } from '../sim/saveSystem';
import { getBrushedSteelSet, getRustySteelSet, getTireSet } from './pbr';

interface ScrapMeshProps {
  item: ScrapItemState;
  isHovered: boolean;
}

function ContaminationVisualOverlay({ item }: { item: ScrapItemState }) {
  const cType = item.contaminationType ?? 'none';
  if (cType === 'insulation_coat') {
    return (
      <mesh position={[-0.08, 0.01, 0]} rotation={[0, 0, Math.PI / 2]}>
        <cylinderGeometry args={[0.092, 0.092, 0.28, 10]} />
        <meshStandardMaterial color="#1E293B" roughness={0.88} metalness={0.05} />
      </mesh>
    );
  }
  if (cType === 'oil_grease') {
    return (
      <mesh position={[0.04, 0.07, 0.02]}>
        <boxGeometry args={[0.18, 0.05, 0.16]} />
        <meshStandardMaterial color="#1C1917" roughness={0.35} metalness={0.1} />
      </mesh>
    );
  }
  return null;
}

function ScrapGeometryMesh({ item, isHovered }: ScrapMeshProps) {
  const def = MATERIAL_REGISTRY[item.grade];
  const emissive = isHovered ? '#F59E0B' : '#000000';
  const emissiveIntensity = isHovered ? 0.55 : 0;
  const rusty = useMemo(() => getRustySteelSet(1, 1), []);
  const steel = useMemo(() => getBrushedSteelSet(1, 1), []);
  const tire = useMemo(() => getTireSet(3, 1), []);

  if (def.shape === 'can') {
    return (
      <group
        position={item.position}
        rotation={[0, item.rotationY, 0.25]}
        userData={{ interact: { kind: 'scrap', itemId: item.id } }}
      >
        <mesh castShadow receiveShadow userData={{ interact: { kind: 'scrap', itemId: item.id } }}>
          <cylinderGeometry args={[0.14, 0.13, 0.24, 12]} />
          <meshStandardMaterial
            map={steel.map}
            normalMap={steel.normalMap}
            roughnessMap={steel.roughnessMap}
            color={def.colorHex}
            metalness={def.metalness}
            roughness={def.roughness}
            emissive={emissive}
            emissiveIntensity={emissiveIntensity}
          />
        </mesh>
        <mesh position={[0.14, 0.04, 0.05]} rotation={[0.4, 0.5, 1.1]} castShadow userData={{ interact: { kind: 'scrap', itemId: item.id } }}>
          <cylinderGeometry args={[0.1, 0.11, 0.2, 10]} />
          <meshStandardMaterial
            map={steel.map}
            normalMap={steel.normalMap}
            roughnessMap={steel.roughnessMap}
            color="#B4C0CC"
            metalness={0.85}
            roughness={0.32}
            emissive={emissive}
            emissiveIntensity={emissiveIntensity}
          />
        </mesh>
        <ContaminationVisualOverlay item={item} />
      </group>
    );
  }

  if (def.shape === 'pipe') {
    return (
      <group
        position={item.position}
        rotation={[0, item.rotationY, 0]}
        userData={{ interact: { kind: 'scrap', itemId: item.id } }}
      >
        <mesh rotation={[0, 0, Math.PI / 2]} castShadow receiveShadow userData={{ interact: { kind: 'scrap', itemId: item.id } }}>
          <cylinderGeometry args={[0.075, 0.075, 0.62, 10]} />
          <meshStandardMaterial
            map={rusty.map}
            normalMap={rusty.normalMap}
            roughnessMap={rusty.roughnessMap}
            color={def.colorHex}
            metalness={def.metalness}
            roughness={def.roughness}
            emissive={emissive}
            emissiveIntensity={emissiveIntensity}
          />
        </mesh>
        <mesh position={[0.26, 0.12, 0]} castShadow userData={{ interact: { kind: 'scrap', itemId: item.id } }}>
          <cylinderGeometry args={[0.075, 0.075, 0.28, 10]} />
          <meshStandardMaterial
            map={rusty.map}
            normalMap={rusty.normalMap}
            roughnessMap={rusty.roughnessMap}
            color={def.colorHex}
            metalness={def.metalness}
            roughness={def.roughness}
            emissive={emissive}
            emissiveIntensity={emissiveIntensity}
          />
        </mesh>
        <ContaminationVisualOverlay item={item} />
      </group>
    );
  }

  if (def.shape === 'valve') {
    return (
      <group
        position={item.position}
        rotation={[0, item.rotationY, 0]}
        userData={{ interact: { kind: 'scrap', itemId: item.id } }}
      >
        <mesh castShadow receiveShadow userData={{ interact: { kind: 'scrap', itemId: item.id } }}>
          <cylinderGeometry args={[0.14, 0.14, 0.22, 6]} />
          <meshStandardMaterial
            color={def.colorHex}
            metalness={def.metalness}
            roughness={def.roughness}
            emissive={emissive}
            emissiveIntensity={emissiveIntensity}
          />
        </mesh>
        <mesh position={[0, 0.14, 0]} rotation={[Math.PI / 2, 0, 0]} castShadow userData={{ interact: { kind: 'scrap', itemId: item.id } }}>
          <torusGeometry args={[0.16, 0.035, 8, 16]} />
          <meshStandardMaterial
            color="#A93226"
            metalness={0.4}
            roughness={0.5}
            emissive={emissive}
            emissiveIntensity={emissiveIntensity}
          />
        </mesh>
        <ContaminationVisualOverlay item={item} />
      </group>
    );
  }

  if (def.shape === 'sheet') {
    return (
      <group
        position={item.position}
        rotation={[0, item.rotationY, 0]}
        userData={{ interact: { kind: 'scrap', itemId: item.id } }}
      >
        {/* Layered Sheared Aluminum Plates */}
        <mesh
          position={[0, 0.03, 0]}
          castShadow
          receiveShadow
          userData={{ interact: { kind: 'scrap', itemId: item.id } }}
        >
          <boxGeometry args={[0.56, 0.04, 0.42]} />
          <meshStandardMaterial
            map={rusty.map}
            normalMap={rusty.normalMap}
            roughnessMap={rusty.roughnessMap}
            color={def.colorHex}
            metalness={def.metalness}
            roughness={def.roughness}
            emissive={emissive}
            emissiveIntensity={emissiveIntensity}
          />
        </mesh>
        <mesh
          position={[0.04, 0.075, -0.02]}
          rotation={[0.04, 0.14, 0]}
          castShadow
          userData={{ interact: { kind: 'scrap', itemId: item.id } }}
        >
          <boxGeometry args={[0.48, 0.035, 0.36]} />
          <meshStandardMaterial
            map={steel.map}
            normalMap={steel.normalMap}
            roughnessMap={steel.roughnessMap}
            color="#CBD5E1"
            metalness={0.86}
            roughness={0.28}
            emissive={emissive}
            emissiveIntensity={emissiveIntensity}
          />
        </mesh>
        <ContaminationVisualOverlay item={item} />
      </group>
    );
  }

  if (def.shape === 'bale') {
    const dims = item.baleMeta?.dimensionsCm ?? [60, 40, 40];
    const sx = dims[0] / 100;
    const sy = dims[1] / 100;
    const sz = dims[2] / 100;
    const isContam = item.baleMeta?.compressionQuality === 'Contaminated / Loose';
    return (
      <group
        position={item.position}
        rotation={[0, item.rotationY, 0]}
        userData={{ interact: { kind: 'scrap', itemId: item.id } }}
      >
        <mesh
          position={[0, sy * 0.5, 0]}
          castShadow
          receiveShadow
          userData={{ interact: { kind: 'scrap', itemId: item.id } }}
        >
          <boxGeometry args={[sx, sy, sz]} />
          <meshStandardMaterial
            map={steel.map}
            normalMap={steel.normalMap}
            roughnessMap={steel.roughnessMap}
            color={isContam ? '#8B949E' : def.colorHex}
            metalness={def.metalness}
            roughness={isContam ? 0.55 : def.roughness}
            emissive={emissive}
            emissiveIntensity={emissiveIntensity}
          />
        </mesh>
        {[-sx * 0.28, 0, sx * 0.28].map((bx, idx) => (
          <mesh
            key={idx}
            position={[bx, sy * 0.5, 0]}
            userData={{ interact: { kind: 'scrap', itemId: item.id } }}
          >
            <boxGeometry args={[0.022, sy + 0.014, sz + 0.014]} />
            <meshStandardMaterial
              color="#334155"
              metalness={0.75}
              roughness={0.35}
              emissive={emissive}
              emissiveIntensity={emissiveIntensity}
            />
          </mesh>
        ))}
        <mesh
          position={[0, sy + 0.008, 0]}
          userData={{ interact: { kind: 'scrap', itemId: item.id } }}
        >
          <boxGeometry args={[0.16, 0.01, 0.1]} />
          <meshStandardMaterial
            color={
              item.baleMeta?.compressionQuality === 'Mill Grade A'
                ? '#22C55E'
                : item.baleMeta?.compressionQuality === 'Contaminated / Loose'
                  ? '#EF4444'
                  : '#F59E0B'
            }
            roughness={0.4}
          />
        </mesh>
        <ContaminationVisualOverlay item={item} />
      </group>
    );
  }

  if (def.shape === 'crushed_shell') {
    const meta = item.crushedShellMeta;
    const dims = meta?.dimensionsCm ?? [180, 50, 140];
    const sx = Math.min(1.8, dims[0] / 100);
    const sy = Math.min(0.65, dims[1] / 100);
    const sz = Math.min(1.4, dims[2] / 100);
    return (
      <group
        position={item.position}
        rotation={[0, item.rotationY, 0]}
        userData={{ interact: { kind: 'scrap', itemId: item.id } }}
      >
        <mesh
          position={[0, sy * 0.5, 0]}
          castShadow
          receiveShadow
          userData={{ interact: { kind: 'scrap', itemId: item.id } }}
        >
          <boxGeometry args={[sx, sy, sz]} />
          <meshStandardMaterial
            map={rusty.map}
            normalMap={rusty.normalMap}
            roughnessMap={rusty.roughnessMap}
            color="#7d838a"
            metalness={0.72}
            roughness={0.5}
            emissive={emissive}
            emissiveIntensity={emissiveIntensity}
          />
        </mesh>
        {/* Compressed folded roof remnant plate */}
        <mesh
          position={[0, sy + 0.015, 0]}
          rotation={[0.05, 0.1, 0]}
          userData={{ interact: { kind: 'scrap', itemId: item.id } }}
        >
          <boxGeometry args={[sx * 0.75, 0.03, sz * 0.7]} />
          <meshStandardMaterial
            map={rusty.map}
            normalMap={rusty.normalMap}
            roughnessMap={rusty.roughnessMap}
            color="#8b9095"
            metalness={0.55}
            roughness={0.6}
            emissive={emissive}
            emissiveIntensity={emissiveIntensity}
          />
        </mesh>
        <ContaminationVisualOverlay item={item} />
      </group>
    );
  }

  if (def.shape === 'residue_bag') {
    return (
      <group
        position={item.position}
        rotation={[0, item.rotationY, 0]}
        userData={{ interact: { kind: 'scrap', itemId: item.id } }}
      >
        <mesh
          position={[0, 0.14, 0]}
          castShadow
          receiveShadow
          userData={{ interact: { kind: 'scrap', itemId: item.id } }}
        >
          <boxGeometry args={[0.42, 0.28, 0.36]} />
          <meshStandardMaterial
            color="#27272A"
            metalness={0.05}
            roughness={0.92}
            emissive={emissive}
            emissiveIntensity={emissiveIntensity}
          />
        </mesh>
        <ContaminationVisualOverlay item={item} />
      </group>
    );
  }


  if (def.shape === 'wire_coil') {
    const cond = item.wireCondition ?? 'mixed_wire';
    const jacketColor =
      cond === 'clean_wire'
        ? '#2563EB'
        : cond === 'heavy_insulated'
          ? '#1E293B'
          : cond === 'damaged_contaminated'
            ? '#475569'
            : '#CA8A04';
    return (
      <group
        position={item.position}
        rotation={[0, item.rotationY, 0]}
        userData={{ interact: { kind: 'scrap', itemId: item.id } }}
      >
        {/* Main Coiled Insulated Jacket */}
        <mesh
          position={[0, 0.04, 0]}
          rotation={[Math.PI / 2, 0, 0]}
          castShadow
          receiveShadow
          userData={{ interact: { kind: 'scrap', itemId: item.id } }}
        >
          <torusGeometry args={[0.18, 0.075, 10, 18]} />
          <meshStandardMaterial
            color={jacketColor}
            metalness={0.18}
            roughness={0.62}
            emissive={emissive}
            emissiveIntensity={emissiveIntensity}
          />
        </mesh>
        {/* Second Stacked Turn */}
        <mesh
          position={[0.02, 0.11, 0]}
          rotation={[Math.PI / 2, 0.08, 0.3]}
          castShadow
          userData={{ interact: { kind: 'scrap', itemId: item.id } }}
        >
          <torusGeometry args={[0.15, 0.055, 8, 16]} />
          <meshStandardMaterial
            color={cond === 'heavy_insulated' ? '#991B1B' : jacketColor}
            metalness={0.2}
            roughness={0.65}
            emissive={emissive}
            emissiveIntensity={emissiveIntensity}
          />
        </mesh>
        {/* Protruding Bare Copper Strand Tips */}
        <mesh
          position={[0.18, 0.14, 0.08]}
          rotation={[0, 0.4, Math.PI / 2]}
          castShadow
          userData={{ interact: { kind: 'scrap', itemId: item.id } }}
        >
          <cylinderGeometry args={[0.032, 0.032, 0.16, 8]} />
          <meshStandardMaterial
            color="#D97736"
            metalness={0.9}
            roughness={0.25}
            emissive={emissive}
            emissiveIntensity={emissiveIntensity}
          />
        </mesh>
        <ContaminationVisualOverlay item={item} />
      </group>
    );
  }

  if (def.shape === 'bare_copper') {
    return (
      <group
        position={item.position}
        rotation={[0, item.rotationY, 0]}
        userData={{ interact: { kind: 'scrap', itemId: item.id } }}
      >
        {/* Bundled #1 Bare Bright Copper Bars/Strands */}
        {[-0.07, 0, 0.07].map((zOff, idx) => (
          <mesh
            key={idx}
            position={[0, 0.04 + (idx === 1 ? 0.045 : 0), zOff]}
            rotation={[0, idx * 0.08, Math.PI / 2]}
            castShadow
            receiveShadow
            userData={{ interact: { kind: 'scrap', itemId: item.id } }}
          >
            <cylinderGeometry args={[0.042, 0.042, 0.48, 10]} />
            <meshStandardMaterial
              normalMap={steel.normalMap}
              roughnessMap={steel.roughnessMap}
              color="#E8743B"
              metalness={0.95}
              roughness={0.18}
              emissive={emissive}
              emissiveIntensity={emissiveIntensity}
            />
          </mesh>
        ))}
        {/* Copper Tie Band */}
        <mesh
          position={[0, 0.06, 0]}
          castShadow
          userData={{ interact: { kind: 'scrap', itemId: item.id } }}
        >
          <boxGeometry args={[0.06, 0.14, 0.22]} />
          <meshStandardMaterial
            color="#C2410C"
            metalness={0.88}
            roughness={0.28}
            emissive={emissive}
            emissiveIntensity={emissiveIntensity}
          />
        </mesh>
      </group>
    );
  }

  if (def.shape === 'insulation_bag') {
    return (
      <group
        position={item.position}
        rotation={[0, item.rotationY, 0]}
        userData={{ interact: { kind: 'scrap', itemId: item.id } }}
      >
        {/* Compacted PVC Waste Sack */}
        <mesh
          position={[0, 0.11, 0]}
          castShadow
          receiveShadow
          userData={{ interact: { kind: 'scrap', itemId: item.id } }}
        >
          <cylinderGeometry args={[0.17, 0.21, 0.28, 10]} />
          <meshStandardMaterial
            color="#334155"
            metalness={0.05}
            roughness={0.92}
            emissive={emissive}
            emissiveIntensity={emissiveIntensity}
          />
        </mesh>
        {/* Shredded Jacket Strips Poking Out Top */}
        <mesh
          position={[-0.04, 0.26, 0.02]}
          rotation={[0.3, 0.4, 0.4]}
          userData={{ interact: { kind: 'scrap', itemId: item.id } }}
        >
          <boxGeometry args={[0.04, 0.12, 0.04]} />
          <meshStandardMaterial color="#2563EB" roughness={0.75} emissive={emissive} emissiveIntensity={emissiveIntensity} />
        </mesh>
        <mesh
          position={[0.05, 0.25, -0.02]}
          rotation={[-0.2, 0.2, -0.35]}
          userData={{ interact: { kind: 'scrap', itemId: item.id } }}
        >
          <boxGeometry args={[0.04, 0.1, 0.04]} />
          <meshStandardMaterial color="#EAB308" roughness={0.75} emissive={emissive} emissiveIntensity={emissiveIntensity} />
        </mesh>
      </group>
    );
  }

  if (def.shape === 'battery') {
    return (
      <group
        position={item.position}
        rotation={[0, item.rotationY, 0]}
        userData={{ interact: { kind: 'scrap', itemId: item.id } }}
      >
        <mesh
          position={[0, 0.11, 0]}
          castShadow
          receiveShadow
          userData={{ interact: { kind: 'scrap', itemId: item.id } }}
        >
          <boxGeometry args={[0.3, 0.22, 0.2]} />
          <meshStandardMaterial
            color={def.colorHex}
            metalness={def.metalness}
            roughness={def.roughness}
            emissive={emissive}
            emissiveIntensity={emissiveIntensity}
          />
        </mesh>
        {/* Top Cover & Red/Black Lead Terminals */}
        <mesh
          position={[0, 0.225, 0]}
          userData={{ interact: { kind: 'scrap', itemId: item.id } }}
        >
          <boxGeometry args={[0.31, 0.03, 0.21]} />
          <meshStandardMaterial color="#B91C1C" roughness={0.55} emissive={emissive} emissiveIntensity={emissiveIntensity * 0.5} />
        </mesh>
        <mesh position={[-0.1, 0.255, 0]} userData={{ interact: { kind: 'scrap', itemId: item.id } }}>
          <cylinderGeometry args={[0.018, 0.018, 0.04, 8]} />
          <meshStandardMaterial color="#CBD5E1" metalness={0.85} roughness={0.25} />
        </mesh>
        <mesh position={[0.1, 0.255, 0]} userData={{ interact: { kind: 'scrap', itemId: item.id } }}>
          <cylinderGeometry args={[0.018, 0.018, 0.04, 8]} />
          <meshStandardMaterial color="#EF4444" metalness={0.5} roughness={0.35} />
        </mesh>
        <ContaminationVisualOverlay item={item} />
      </group>
    );
  }

  if (def.shape === 'cat_converter') {
    return (
      <group
        position={item.position}
        rotation={[0, item.rotationY, 0]}
        userData={{ interact: { kind: 'scrap', itemId: item.id } }}
      >
        <mesh
          position={[0, 0.075, 0]}
          rotation={[0, 0, Math.PI / 2]}
          castShadow
          receiveShadow
          userData={{ interact: { kind: 'scrap', itemId: item.id } }}
        >
          <cylinderGeometry args={[0.085, 0.085, 0.28, 12]} />
          <meshStandardMaterial
            color={def.colorHex}
            metalness={def.metalness}
            roughness={def.roughness}
            emissive={emissive}
            emissiveIntensity={emissiveIntensity}
          />
        </mesh>
        {/* Heat Shield Clamps & Cut Exhaust Stubs */}
        <mesh
          position={[0, 0.075, 0]}
          rotation={[0, 0, Math.PI / 2]}
          castShadow
          userData={{ interact: { kind: 'scrap', itemId: item.id } }}
        >
          <cylinderGeometry args={[0.036, 0.036, 0.56, 10]} />
          <meshStandardMaterial
            color="#94A3B8"
            metalness={0.82}
            roughness={0.35}
            emissive={emissive}
            emissiveIntensity={emissiveIntensity}
          />
        </mesh>
        <ContaminationVisualOverlay item={item} />
      </group>
    );
  }

  if (def.shape === 'engine') {
    return (
      <group
        position={item.position}
        rotation={[0, item.rotationY, 0]}
        userData={{ interact: { kind: 'scrap', itemId: item.id } }}
      >
        {/* Cast Cylinder Block */}
        <mesh
          position={[0, 0.14, 0]}
          castShadow
          receiveShadow
          userData={{ interact: { kind: 'scrap', itemId: item.id } }}
        >
          <boxGeometry args={[0.42, 0.26, 0.34]} />
          <meshStandardMaterial
            color={def.colorHex}
            metalness={def.metalness}
            roughness={def.roughness}
            emissive={emissive}
            emissiveIntensity={emissiveIntensity}
          />
        </mesh>
        {/* Aluminum Valve Cover */}
        <mesh
          position={[0, 0.29, 0]}
          castShadow
          userData={{ interact: { kind: 'scrap', itemId: item.id } }}
        >
          <boxGeometry args={[0.38, 0.08, 0.22]} />
          <meshStandardMaterial
            color="#94A3B8"
            metalness={0.85}
            roughness={0.32}
            emissive={emissive}
            emissiveIntensity={emissiveIntensity}
          />
        </mesh>
        {/* Timing Pulley */}
        <mesh
          position={[0.23, 0.15, 0]}
          rotation={[0, 0, Math.PI / 2]}
          userData={{ interact: { kind: 'scrap', itemId: item.id } }}
        >
          <cylinderGeometry args={[0.075, 0.075, 0.04, 12]} />
          <meshStandardMaterial color="#1E293B" metalness={0.7} roughness={0.45} />
        </mesh>
        <ContaminationVisualOverlay item={item} />
      </group>
    );
  }

  if (def.shape === 'transmission') {
    return (
      <group
        position={item.position}
        rotation={[0, item.rotationY, 0]}
        userData={{ interact: { kind: 'scrap', itemId: item.id } }}
      >
        {/* Bellhousing Cone */}
        <mesh
          position={[-0.14, 0.13, 0]}
          rotation={[0, 0, Math.PI / 2]}
          castShadow
          receiveShadow
          userData={{ interact: { kind: 'scrap', itemId: item.id } }}
        >
          <cylinderGeometry args={[0.14, 0.18, 0.22, 12]} />
          <meshStandardMaterial
            color={def.colorHex}
            metalness={def.metalness}
            roughness={def.roughness}
            emissive={emissive}
            emissiveIntensity={emissiveIntensity}
          />
        </mesh>
        {/* Gearbox Tail Housing */}
        <mesh
          position={[0.1, 0.12, 0]}
          rotation={[0, 0, Math.PI / 2]}
          castShadow
          userData={{ interact: { kind: 'scrap', itemId: item.id } }}
        >
          <cylinderGeometry args={[0.09, 0.13, 0.28, 10]} />
          <meshStandardMaterial
            color="#64748B"
            metalness={0.8}
            roughness={0.4}
            emissive={emissive}
            emissiveIntensity={emissiveIntensity}
          />
        </mesh>
        <ContaminationVisualOverlay item={item} />
      </group>
    );
  }

  if (def.shape === 'alternator') {
    return (
      <group
        position={item.position}
        rotation={[0, item.rotationY, 0]}
        userData={{ interact: { kind: 'scrap', itemId: item.id } }}
      >
        <mesh
          position={[0, 0.09, 0]}
          rotation={[0, 0, Math.PI / 2]}
          castShadow
          receiveShadow
          userData={{ interact: { kind: 'scrap', itemId: item.id } }}
        >
          <cylinderGeometry args={[0.09, 0.09, 0.18, 12]} />
          <meshStandardMaterial
            color={def.colorHex}
            metalness={def.metalness}
            roughness={def.roughness}
            emissive={emissive}
            emissiveIntensity={emissiveIntensity}
          />
        </mesh>
        {/* Visible Copper Stator Band & Drive Pulley */}
        <mesh
          position={[0, 0.09, 0]}
          rotation={[0, 0, Math.PI / 2]}
          userData={{ interact: { kind: 'scrap', itemId: item.id } }}
        >
          <cylinderGeometry args={[0.093, 0.093, 0.05, 12]} />
          <meshStandardMaterial color="#D97736" metalness={0.88} roughness={0.28} />
        </mesh>
        <mesh
          position={[0.12, 0.09, 0]}
          rotation={[0, 0, Math.PI / 2]}
          userData={{ interact: { kind: 'scrap', itemId: item.id } }}
        >
          <cylinderGeometry args={[0.045, 0.045, 0.04, 10]} />
          <meshStandardMaterial color="#334155" metalness={0.85} roughness={0.3} />
        </mesh>
        <ContaminationVisualOverlay item={item} />
      </group>
    );
  }

  if (def.shape === 'wheel') {
    return (
      <group
        position={item.position}
        rotation={[0, item.rotationY, 0]}
        userData={{ interact: { kind: 'scrap', itemId: item.id } }}
      >
        {/* Rubber Tire Tread */}
        <mesh
          position={[0, 0.09, 0]}
          castShadow
          receiveShadow
          userData={{ interact: { kind: 'scrap', itemId: item.id } }}
        >
          <cylinderGeometry args={[0.26, 0.26, 0.16, 16]} />
          <meshStandardMaterial
            map={tire.map}
            normalMap={tire.normalMap}
            roughnessMap={tire.roughnessMap}
            color="#c9c9cb"
            metalness={0.05}
            roughness={0.92}
            emissive={emissive}
            emissiveIntensity={emissiveIntensity}
          />
        </mesh>
        {/* Alloy Rim Face */}
        <mesh
          position={[0, 0.095, 0]}
          userData={{ interact: { kind: 'scrap', itemId: item.id } }}
        >
          <cylinderGeometry args={[0.16, 0.16, 0.17, 12]} />
          <meshStandardMaterial
            map={steel.map}
            normalMap={steel.normalMap}
            roughnessMap={steel.roughnessMap}
            color="#CBD5E1"
            metalness={0.88}
            roughness={0.25}
            emissive={emissive}
            emissiveIntensity={emissiveIntensity}
          />
        </mesh>
        <ContaminationVisualOverlay item={item} />
      </group>
    );
  }

  if (def.shape === 'ingot_copper' || def.shape === 'ingot_aluminum') {
    const isCopper = def.shape === 'ingot_copper';
    const baseCol = isCopper ? '#D97236' : '#DCE4EC';
    const bandCol = isCopper ? '#9A3412' : '#64748B';
    return (
      <group
        position={item.position}
        rotation={[0, item.rotationY, 0]}
        userData={{ interact: { kind: 'scrap', itemId: item.id } }}
      >
        {/* Trapezoidal Cast Metal Ingot Bar */}
        <mesh
          position={[0, 0.065, 0]}
          castShadow
          receiveShadow
          userData={{ interact: { kind: 'scrap', itemId: item.id } }}
        >
          <boxGeometry args={[0.28, 0.11, 0.44]} />
          <meshStandardMaterial
            map={steel.map}
            normalMap={steel.normalMap}
            roughnessMap={steel.roughnessMap}
            color={baseCol}
            metalness={0.95}
            roughness={0.18}
            emissive={emissive}
            emissiveIntensity={emissiveIntensity}
          />
        </mesh>
        {/* Top Stamp Collar */}
        <mesh
          position={[0, 0.125, 0]}
          userData={{ interact: { kind: 'scrap', itemId: item.id } }}
        >
          <boxGeometry args={[0.2, 0.02, 0.34]} />
          <meshStandardMaterial
            color={bandCol}
            metalness={0.85}
            roughness={0.28}
            emissive={emissive}
            emissiveIntensity={emissiveIntensity}
          />
        </mesh>
      </group>
    );
  }

  if (def.shape === 'slag_drum') {
    return (
      <group
        position={item.position}
        rotation={[0, item.rotationY, 0]}
        userData={{ interact: { kind: 'scrap', itemId: item.id } }}
      >
        <mesh
          position={[0, 0.16, 0]}
          castShadow
          receiveShadow
          userData={{ interact: { kind: 'scrap', itemId: item.id } }}
        >
          <cylinderGeometry args={[0.18, 0.19, 0.32, 16]} />
          <meshStandardMaterial
            map={rusty.map}
            normalMap={rusty.normalMap}
            roughnessMap={rusty.roughnessMap}
            color="#a0968c"
            metalness={0.45}
            roughness={0.8}
            emissive={emissive}
            emissiveIntensity={emissiveIntensity}
          />
        </mesh>
        {/* rolled rims */}
        {[0.06, 0.26].map((y, idx) => (
          <mesh key={idx} position={[0, y, 0]} rotation={[Math.PI / 2, 0, 0]}>
            <torusGeometry args={[0.186, 0.008, 5, 16]} />
            <meshStandardMaterial color="#6f6459" metalness={0.6} roughness={0.65} />
          </mesh>
        ))}
        {/* faded painted label band */}
        <mesh position={[0, 0.16, 0]}>
          <cylinderGeometry args={[0.188, 0.193, 0.09, 16, 1, true]} />
          <meshStandardMaterial
            color="#6c684e"
            roughness={0.9}
            metalness={0.2}
            transparent
            opacity={0.62}
            side={THREE.DoubleSide}
          />
        </mesh>
      </group>
    );
  }

  return (
    <group
      position={item.position}
      rotation={[0, item.rotationY, 0]}
      userData={{ interact: { kind: 'scrap', itemId: item.id } }}
    >
      <mesh castShadow receiveShadow userData={{ interact: { kind: 'scrap', itemId: item.id } }}>
        <boxGeometry args={[0.72, 0.18, 0.24]} />
        <meshStandardMaterial
          map={rusty.map}
          normalMap={rusty.normalMap}
          roughnessMap={rusty.roughnessMap}
          color={def.colorHex}
          metalness={def.metalness}
          roughness={def.roughness}
          emissive={emissive}
          emissiveIntensity={emissiveIntensity}
        />
      </mesh>
      <mesh position={[0, 0.09, 0]} castShadow userData={{ interact: { kind: 'scrap', itemId: item.id } }}>
        <boxGeometry args={[0.74, 0.05, 0.3]} />
        <meshStandardMaterial
          map={rusty.map}
          normalMap={rusty.normalMap}
          roughnessMap={rusty.roughnessMap}
          color="#8a6a56"
          metalness={0.5}
          roughness={0.82}
          emissive={emissive}
          emissiveIntensity={emissiveIntensity}
        />
      </mesh>
      <ContaminationVisualOverlay item={item} />
    </group>
  );
}

function HandheldMagnetMesh() {
  return (
    <group rotation={[0.15, -0.25, 0]}>
      {/* Red Horseshoe Magnet Body */}
      <mesh position={[0, 0, 0]}>
        <torusGeometry args={[0.09, 0.025, 8, 16, Math.PI]} />
        <meshStandardMaterial color="#DC2626" metalness={0.45} roughness={0.4} />
      </mesh>
      {/* Left & Right Magnetic Pole Tips */}
      <mesh position={[-0.09, -0.04, 0]}>
        <boxGeometry args={[0.048, 0.09, 0.048]} />
        <meshStandardMaterial color="#CBD5E1" metalness={0.88} roughness={0.25} />
      </mesh>
      <mesh position={[0.09, -0.04, 0]}>
        <boxGeometry args={[0.048, 0.09, 0.048]} />
        <meshStandardMaterial color="#CBD5E1" metalness={0.88} roughness={0.25} />
      </mesh>
      {/* Rubberized Grip */}
      <mesh position={[0, 0.1, 0]}>
        <boxGeometry args={[0.07, 0.06, 0.06]} />
        <meshStandardMaterial color="#1E293B" roughness={0.9} />
      </mesh>
    </group>
  );
}

export function ScrapObjects() {
  const items = useGameStore((s) => s.items);
  const heldItemId = useGameStore((s) => s.heldItemId);
  const equippedTool = useGameStore((s) => s.equippedTool);
  const hoveredTarget = useGameStore((s) => s.hoveredTarget);
  const cameraMode = useGameStore((s) => s.cameraMode);
  const { camera } = useThree();

  const heldRef = useRef<THREE.Group>(null);
  const magnetRef = useRef<THREE.Group>(null);
  const offsetVec = useRef(new THREE.Vector3());

  useFrame(() => {
    const s = useGameStore.getState();

    if (heldRef.current && heldItemId) {
      if (cameraMode === 'fps') {
        offsetVec.current.set(0.38, -0.28, -0.78).applyQuaternion(camera.quaternion);
        heldRef.current.position.copy(camera.position).add(offsetVec.current);
        heldRef.current.quaternion.copy(camera.quaternion);
      } else {
        const [px, py, pz] = s.playerPosition;
        const fx = -Math.sin(s.playerYaw) * 0.65;
        const fz = -Math.cos(s.playerYaw) * 0.65;
        heldRef.current.position.set(px + fx, py + 1.05, pz + fz);
        heldRef.current.rotation.set(0, s.playerYaw, 0);
      }
    }

    if (magnetRef.current && equippedTool === 'magnet' && !heldItemId) {
      const elapsedSincePulse = (Date.now() - s.magnetPulseAt) / 1000;
      const lunge = elapsedSincePulse < 0.28 ? Math.sin((elapsedSincePulse / 0.28) * Math.PI) * 0.22 : 0;

      if (cameraMode === 'fps') {
        offsetVec.current
          .set(0.34, -0.22, -0.58 - lunge)
          .applyQuaternion(camera.quaternion);
        magnetRef.current.position.copy(camera.position).add(offsetVec.current);
        magnetRef.current.quaternion.copy(camera.quaternion);
      } else {
        const [px, py, pz] = s.playerPosition;
        const fx = -Math.sin(s.playerYaw) * (0.55 + lunge);
        const fz = -Math.cos(s.playerYaw) * (0.55 + lunge);
        magnetRef.current.position.set(px + fx, py + 1.08, pz + fz);
        magnetRef.current.rotation.set(0, s.playerYaw, 0);
      }
    }
  });

  const heldItem = heldItemId ? items.find((i) => i.id === heldItemId) : null;
  const worldItems = items.filter((i) => i.id !== heldItemId);

  return (
    <group name="scrap_items_root">
      {worldItems.map((item) => {
        const isHovered =
          hoveredTarget?.kind === 'scrap' && hoveredTarget.itemId === item.id;
        return <ScrapGeometryMesh key={item.id} item={item} isHovered={isHovered} />;
      })}

      {heldItem && (
        <group ref={heldRef}>
          <ScrapGeometryMesh
            item={{ ...heldItem, position: [0, 0, 0], rotationY: 0.4 }}
            isHovered={false}
          />
        </group>
      )}

      {equippedTool === 'magnet' && !heldItem && (
        <group ref={magnetRef}>
          <HandheldMagnetMesh />
        </group>
      )}
    </group>
  );
}
