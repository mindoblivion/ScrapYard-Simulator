import { useEffect, useMemo } from 'react';
import * as THREE from 'three';
import { getBrushedSteelSet, getPaintedMetalSet, getWoodSet } from './pbr';

/**
 * Yard office shed interior (rendered inside the shed group at (-12, 0, 15)).
 *
 * The desk keeps its exact mesh, position and size; it just gets a worn wood
 * material. Everything else here is decoration only: filing cabinets in the
 * back-left corner, dusty wall shelves mounted above head height, paper
 * clutter, a readable CRT ledger screen, posters, a tool pegboard, wall
 * stains, floor scuffs and a fluorescent fixture. None of it has colliders,
 * interaction data or raycast hits (raycast is disabled), and nothing sits in
 * the doorway (local x -0.7..0.7, z > 1.6).
 */

const noRaycast = () => null;

function canvasTexture(w: number, h: number, draw: (ctx: CanvasRenderingContext2D) => void): THREE.CanvasTexture {
  const c = document.createElement('canvas');
  c.width = w;
  c.height = h;
  const ctx = c.getContext('2d')!;
  draw(ctx);
  const t = new THREE.CanvasTexture(c);
  t.colorSpace = THREE.SRGBColorSpace;
  t.anisotropy = 4;
  return t;
}

function grime(ctx: CanvasRenderingContext2D, w: number, h: number, seed: number, amount = 0.25) {
  let s = seed;
  const rnd = () => {
    s = (s * 16807) % 2147483647;
    return s / 2147483647;
  };
  for (let i = 0; i < 40; i += 1) {
    const x = rnd() * w;
    const y = rnd() * h;
    const r = (0.04 + rnd() * 0.18) * w;
    const g = ctx.createRadialGradient(x, y, 0, x, y, r);
    g.addColorStop(0, `rgba(80, 64, 40, ${amount * rnd()})`);
    g.addColorStop(1, 'rgba(80, 64, 40, 0)');
    ctx.fillStyle = g;
    ctx.fillRect(0, 0, w, h);
  }
  // yellowed edges
  const e = ctx.createLinearGradient(0, 0, 0, h);
  e.addColorStop(0, `rgba(120, 96, 50, ${amount * 0.6})`);
  e.addColorStop(0.2, 'rgba(120, 96, 50, 0)');
  e.addColorStop(0.85, 'rgba(120, 96, 50, 0)');
  e.addColorStop(1, `rgba(120, 96, 50, ${amount * 0.8})`);
  ctx.fillStyle = e;
  ctx.fillRect(0, 0, w, h);
}

export function OfficeInterior() {
  const wood = useMemo(() => getWoodSet(1, 1), []);
  const cabinetPaint = useMemo(() => getPaintedMetalSet(2, 4), []);
  const shelfSteel = useMemo(() => getBrushedSteelSet(2, 1), []);

  const tex = useMemo(() => {
    const screen = canvasTexture(256, 192, (ctx) => {
      ctx.fillStyle = '#04140a';
      ctx.fillRect(0, 0, 256, 192);
      ctx.fillStyle = '#5cff9a';
      ctx.font = 'bold 18px monospace';
      ctx.fillText('YARD LEDGER v2.1', 14, 28);
      ctx.font = '14px monospace';
      const rows = [
        'CU #1 BARE BRT  4.12/lb',
        'CU #2 INSUL     2.31/lb',
        'AL CANS         0.58/lb',
        'BRASS YELLOW    2.05/lb',
        'HMS 1&2 STEEL   0.09/lb',
        '> SCALE READY_',
      ];
      rows.forEach((r, i) => ctx.fillText(r, 14, 56 + i * 21));
      // scanlines + vignette
      for (let y = 0; y < 192; y += 3) {
        ctx.fillStyle = 'rgba(0,0,0,0.22)';
        ctx.fillRect(0, y, 256, 1);
      }
      const v = ctx.createRadialGradient(128, 96, 40, 128, 96, 160);
      v.addColorStop(0, 'rgba(0,0,0,0)');
      v.addColorStop(1, 'rgba(0,0,0,0.6)');
      ctx.fillStyle = v;
      ctx.fillRect(0, 0, 256, 192);
    });
    const safety = canvasTexture(192, 256, (ctx) => {
      ctx.fillStyle = '#efe9d8';
      ctx.fillRect(0, 0, 192, 256);
      ctx.fillStyle = '#1d4ed8';
      ctx.fillRect(0, 0, 192, 54);
      ctx.fillStyle = '#ffffff';
      ctx.font = 'bold 26px sans-serif';
      ctx.fillText('NOTICE', 46, 37);
      ctx.fillStyle = '#111';
      ctx.font = 'bold 20px sans-serif';
      ['HARD HATS', 'SAFETY GLASSES', 'STEEL TOE', 'BOOTS', 'REQUIRED'].forEach((t, i) =>
        ctx.fillText(t, 16, 92 + i * 30)
      );
      ctx.fillStyle = '#b91c1c';
      ctx.font = 'bold 14px sans-serif';
      ctx.fillText('IN THIS AREA AT ALL TIMES', 10, 240);
      grime(ctx, 192, 256, 11);
    });
    const prices = canvasTexture(256, 192, (ctx) => {
      ctx.fillStyle = '#2b2b2b';
      ctx.fillRect(0, 0, 256, 192);
      ctx.strokeStyle = '#8a6a3a';
      ctx.lineWidth = 8;
      ctx.strokeRect(4, 4, 248, 184);
      ctx.fillStyle = '#f5f2e8';
      ctx.font = 'bold 22px sans-serif';
      ctx.fillText('TODAY WE BUY', 44, 36);
      ctx.font = '17px sans-serif';
      ['COPPER', 'BRASS', 'ALUMINUM', 'CAT. CONVERTERS', 'CAR BATTERIES'].forEach((t, i) =>
        ctx.fillText(`- ${t}`, 22, 68 + i * 24)
      );
      grime(ctx, 256, 192, 23, 0.15);
    });
    const calendar = canvasTexture(160, 220, (ctx) => {
      ctx.fillStyle = '#f2efe6';
      ctx.fillRect(0, 0, 160, 220);
      ctx.fillStyle = '#c2410c';
      ctx.fillRect(0, 0, 160, 34);
      ctx.fillStyle = '#fff';
      ctx.font = 'bold 18px sans-serif';
      ctx.fillText('OCTOBER', 36, 24);
      ctx.strokeStyle = '#999';
      ctx.lineWidth = 1;
      ctx.fillStyle = '#333';
      ctx.font = '11px sans-serif';
      for (let r = 0; r < 5; r += 1) {
        for (let c = 0; c < 7; c += 1) {
          ctx.strokeRect(6 + c * 21, 44 + r * 34, 21, 34);
          const d = r * 7 + c + 1;
          if (d <= 31) ctx.fillText(String(d), 9 + c * 21, 56 + r * 34);
        }
      }
      ctx.strokeStyle = '#dc2626';
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.arc(6 + 3 * 21 + 10, 44 + 2 * 34 + 17, 12, 0, Math.PI * 2);
      ctx.stroke();
      grime(ctx, 160, 220, 31, 0.2);
    });
    const pegboard = canvasTexture(256, 160, (ctx) => {
      ctx.fillStyle = '#8b6f4e';
      ctx.fillRect(0, 0, 256, 160);
      ctx.fillStyle = 'rgba(40, 28, 16, 0.7)';
      for (let y = 8; y < 160; y += 12) for (let x = 8; x < 256; x += 12) ctx.fillRect(x, y, 3, 3);
      // tool silhouettes + tools
      const tool = (x: number, y: number, w: number, h: number, color: string) => {
        ctx.fillStyle = 'rgba(30, 20, 10, 0.45)';
        ctx.fillRect(x + 3, y + 3, w, h);
        ctx.fillStyle = color;
        ctx.fillRect(x, y, w, h);
      };
      tool(20, 20, 10, 100, '#9ca3af'); // wrench shaft
      ctx.fillStyle = '#9ca3af';
      ctx.beginPath();
      ctx.arc(25, 20, 12, 0, Math.PI * 2);
      ctx.fill();
      tool(60, 30, 8, 90, '#b91c1c'); // screwdriver
      tool(57, 100, 14, 30, '#7f1d1d');
      tool(100, 24, 46, 14, '#374151'); // hammer head
      tool(118, 38, 9, 90, '#a16207');
      tool(170, 26, 12, 70, '#1f2937'); // pliers
      tool(188, 26, 12, 70, '#1f2937');
      tool(214, 40, 26, 80, '#f59e0b'); // tape measure / clipboard
      ctx.fillStyle = '#fafafa';
      ctx.fillRect(218, 52, 18, 26);
    });
    const paper = canvasTexture(96, 128, (ctx) => {
      ctx.fillStyle = '#ecebe4';
      ctx.fillRect(0, 0, 96, 128);
      ctx.fillStyle = '#3b3b3b';
      ctx.font = 'bold 9px sans-serif';
      ctx.fillText('WEIGH TICKET', 8, 14);
      ctx.fillStyle = 'rgba(40,40,40,0.65)';
      for (let y = 24; y < 120; y += 7) ctx.fillRect(8, y, 40 + ((y * 37) % 40), 2);
      grime(ctx, 96, 128, 41, 0.18);
    });
    const stain = canvasTexture(128, 256, (ctx) => {
      ctx.clearRect(0, 0, 128, 256);
      for (let i = 0; i < 6; i += 1) {
        const x = 20 + i * 17;
        const g = ctx.createLinearGradient(0, 0, 0, 256);
        g.addColorStop(0, 'rgba(70, 44, 22, 0.55)');
        g.addColorStop(0.7, 'rgba(70, 44, 22, 0.2)');
        g.addColorStop(1, 'rgba(70, 44, 22, 0)');
        ctx.fillStyle = g;
        ctx.fillRect(x, 0, 4 + (i % 3) * 3, 180 + (i * 29) % 70);
      }
      const r = ctx.createRadialGradient(64, 30, 4, 64, 30, 60);
      r.addColorStop(0, 'rgba(60, 40, 22, 0.5)');
      r.addColorStop(1, 'rgba(60, 40, 22, 0)');
      ctx.fillStyle = r;
      ctx.fillRect(0, 0, 128, 120);
    });
    const scuffs = canvasTexture(256, 256, (ctx) => {
      ctx.clearRect(0, 0, 256, 256);
      let s = 97;
      const rnd = () => {
        s = (s * 16807) % 2147483647;
        return s / 2147483647;
      };
      // worn path from doorway to desk + boot scuffs
      const g = ctx.createLinearGradient(128, 256, 128, 60);
      g.addColorStop(0, 'rgba(40, 34, 28, 0.45)');
      g.addColorStop(1, 'rgba(40, 34, 28, 0.1)');
      ctx.fillStyle = g;
      ctx.beginPath();
      ctx.ellipse(128, 170, 46, 100, 0, 0, Math.PI * 2);
      ctx.fill();
      for (let i = 0; i < 70; i += 1) {
        ctx.strokeStyle = `rgba(20, 18, 16, ${0.15 + rnd() * 0.35})`;
        ctx.lineWidth = 1 + rnd() * 3;
        const x = 60 + rnd() * 136;
        const y = 50 + rnd() * 200;
        ctx.beginPath();
        ctx.moveTo(x, y);
        ctx.quadraticCurveTo(x + (rnd() - 0.5) * 20, y + 4, x + (rnd() - 0.5) * 30, y + (rnd() - 0.5) * 8);
        ctx.stroke();
      }
      for (let i = 0; i < 14; i += 1) {
        const x = rnd() * 256;
        const y = rnd() * 256;
        const rr = 4 + rnd() * 14;
        const o = ctx.createRadialGradient(x, y, 0, x, y, rr);
        o.addColorStop(0, 'rgba(15, 12, 10, 0.5)');
        o.addColorStop(1, 'rgba(15, 12, 10, 0)');
        ctx.fillStyle = o;
        ctx.fillRect(x - rr, y - rr, rr * 2, rr * 2);
      }
    });
    return { screen, safety, prices, calendar, pegboard, paper, stain, scuffs };
  }, []);

  useEffect(
    () => () => {
      Object.values(tex).forEach((t) => t.dispose());
    },
    [tex]
  );

  const papers = useMemo(
    () => [
      [-0.62, -1.02, 0.3],
      [-0.4, -0.88, -0.25],
      [-0.75, -1.25, 1.2],
      [0.02, -0.86, 0.12],
      [0.82, -0.82, -0.6],
    ] as Array<[number, number, number]>,
    []
  );

  return (
    <group name="office_interior">
      {/* Original desk mesh (same position / size), now worn wood */}
      <mesh position={[0, 0.42, -1.1]} castShadow receiveShadow>
        <boxGeometry args={[2.0, 0.8, 0.85]} />
        <meshStandardMaterial
          map={wood.map}
          normalMap={wood.normalMap}
          roughnessMap={wood.roughnessMap}
          color="#d9b48c"
          roughness={0.85}
          metalness={0}
        />
      </mesh>

      {/* --- Decorative only below this line (no colliders / no raycast) --- */}
      <group raycast={noRaycast}>
        {/* scuffed laminate top edge */}
        <mesh position={[0, 0.825, -1.1]} receiveShadow raycast={noRaycast}>
          <boxGeometry args={[2.04, 0.025, 0.89]} />
          <meshStandardMaterial map={wood.map} color="#b08a64" roughness={0.6} metalness={0} />
        </mesh>

        {/* CRT monitor with readable ledger screen */}
        <group position={[0.5, 0.84, -1.32]} rotation={[0, -0.18, 0]}>
          <mesh position={[0, 0.17, 0]} castShadow raycast={noRaycast}>
            <boxGeometry args={[0.42, 0.34, 0.36]} />
            <meshStandardMaterial color="#cfc8b6" roughness={0.7} metalness={0} />
          </mesh>
          <mesh position={[0, 0.18, 0.181]} raycast={noRaycast}>
            <planeGeometry args={[0.33, 0.25]} />
            <meshStandardMaterial
              map={tex.screen}
              emissiveMap={tex.screen}
              emissive="#ffffff"
              emissiveIntensity={0.9}
              color="#111111"
              roughness={0.15}
            />
          </mesh>
          <mesh position={[-0.05, 0.015, 0.32]} raycast={noRaycast}>
            <boxGeometry args={[0.4, 0.03, 0.14]} />
            <meshStandardMaterial color="#bdb6a3" roughness={0.75} />
          </mesh>
        </group>

        {/* coffee mug */}
        <mesh position={[0.05, 0.89, -1.3]} castShadow raycast={noRaycast}>
          <cylinderGeometry args={[0.045, 0.04, 0.1, 12]} />
          <meshStandardMaterial color="#7c2d12" roughness={0.35} />
        </mesh>

        {/* paper clutter */}
        {papers.map(([x, z, r], i) => (
          <mesh
            key={`paper${i}`}
            position={[x, 0.84 + i * 0.002, z]}
            rotation={[-Math.PI / 2, 0, r]}
            raycast={noRaycast}
          >
            <planeGeometry args={[0.21, 0.28]} />
            <meshStandardMaterial map={tex.paper} roughness={0.9} />
          </mesh>
        ))}
        {/* paper stack */}
        <mesh position={[-0.7, 0.87, -1.35]} rotation={[0, 0.1, 0]} castShadow raycast={noRaycast}>
          <boxGeometry args={[0.24, 0.06, 0.31]} />
          <meshStandardMaterial color="#e4e0d2" roughness={0.95} />
        </mesh>

        {/* two metal filing cabinets, back-left corner */}
        {[-1.55, -0.94].map((z, i) => (
          <group key={`cab${i}`} position={[-1.86, 0, z]}>
            <mesh position={[0, 0.66 - i * 0.12, 0]} castShadow receiveShadow raycast={noRaycast}>
              <boxGeometry args={[0.46, 1.32 - i * 0.24, 0.58]} />
              <meshStandardMaterial
                map={cabinetPaint.map}
                normalMap={cabinetPaint.normalMap}
                roughnessMap={cabinetPaint.roughnessMap}
                metalnessMap={cabinetPaint.metalnessMap}
                aoMap={cabinetPaint.aoMap}
                color={i ? '#6b7563' : '#7d8185'}
                metalness={1}
                roughness={1}
              />
            </mesh>
            {Array.from({ length: 4 - i }).map((_, d) => (
              <group key={d} position={[0.232, 0.2 + d * 0.31, 0]}>
                <mesh raycast={noRaycast}>
                  <boxGeometry args={[0.01, 0.27, 0.52]} />
                  <meshStandardMaterial color="#5a5f63" metalness={0.6} roughness={0.55} />
                </mesh>
                <mesh position={[0.012, 0.06, 0]} raycast={noRaycast}>
                  <boxGeometry args={[0.02, 0.025, 0.12]} />
                  <meshStandardMaterial color="#c9ccce" metalness={0.9} roughness={0.3} />
                </mesh>
              </group>
            ))}
          </group>
        ))}

        {/* dusty steel shelves on the right wall, above head height */}
        <group position={[1.98, 0, -0.35]}>
          {[1.95, 2.3, 2.62].map((y, i) => (
            <mesh key={`sh${i}`} position={[0, y, 0]} castShadow receiveShadow raycast={noRaycast}>
              <boxGeometry args={[0.3, 0.025, 1.7]} />
              <meshStandardMaterial
                map={shelfSteel.map}
                normalMap={shelfSteel.normalMap}
                roughnessMap={shelfSteel.roughnessMap}
                metalnessMap={shelfSteel.metalnessMap}
                aoMap={shelfSteel.aoMap}
                color="#a3a29a"
                metalness={0.7}
                roughness={1}
              />
            </mesh>
          ))}
          {/* dust layer */}
          {[1.964, 2.314, 2.634].map((y, i) => (
            <mesh key={`dust${i}`} position={[0, y, 0]} rotation={[-Math.PI / 2, 0, 0]} raycast={noRaycast}>
              <planeGeometry args={[0.28, 1.68]} />
              <meshStandardMaterial color="#9b917f" transparent opacity={0.35} roughness={1} depthWrite={false} />
            </mesh>
          ))}
          {/* boxes, jars, spare parts */}
          {[
            [1.963, -0.55, 0.22, 0.18, '#8b6b45'],
            [1.963, -0.2, 0.18, 0.14, '#6b4f2f'],
            [1.963, 0.45, 0.2, 0.22, '#7b6040'],
            [2.313, -0.5, 0.16, 0.26, '#444b52'],
            [2.313, 0.2, 0.2, 0.16, '#8b6b45'],
            [2.633, 0.0, 0.2, 0.2, '#6b4f2f'],
          ].map(([y, z, h, w, c], i) => (
            <mesh
              key={`box${i}`}
              position={[-0.02, (y as number) + (h as number) / 2, z as number]}
              castShadow
              raycast={noRaycast}
            >
              <boxGeometry args={[0.24, h as number, w as number]} />
              <meshStandardMaterial color={c as string} roughness={0.95} />
            </mesh>
          ))}
          {[-0.7, -0.6, 0.65].map((z, i) => (
            <mesh key={`jar${i}`} position={[-0.02, 2.023, z]} castShadow raycast={noRaycast}>
              <cylinderGeometry args={[0.045, 0.045, 0.12, 10]} />
              <meshStandardMaterial color="#9fb0a0" transparent opacity={0.7} roughness={0.25} />
            </mesh>
          ))}
        </group>

        {/* fluorescent fixture under the roof */}
        <group position={[0, 2.86, -0.2]}>
          <mesh raycast={noRaycast}>
            <boxGeometry args={[1.3, 0.05, 0.2]} />
            <meshStandardMaterial color="#d9d9d4" roughness={0.6} metalness={0.2} />
          </mesh>
          {[-0.05, 0.05].map((z, i) => (
            <mesh key={i} position={[0, -0.04, z]} rotation={[0, 0, Math.PI / 2]} raycast={noRaycast}>
              <cylinderGeometry args={[0.016, 0.016, 1.2, 8]} />
              <meshStandardMaterial color="#f4f8ff" emissive="#e8f1ff" emissiveIntensity={2.2} toneMapped={false} />
            </mesh>
          ))}
        </group>

        {/* posters, calendar, pegboard (offset 1 cm from the inner wall faces) */}
        <mesh position={[-2.13, 1.62, 0.25]} rotation={[0, Math.PI / 2, 0]} raycast={noRaycast}>
          <planeGeometry args={[0.45, 0.6]} />
          <meshStandardMaterial map={tex.safety} roughness={0.85} />
        </mesh>
        <mesh position={[-2.13, 1.75, 1.15]} rotation={[0, Math.PI / 2, 0]} raycast={noRaycast}>
          <planeGeometry args={[0.6, 0.45]} />
          <meshStandardMaterial map={tex.prices} roughness={0.7} />
        </mesh>
        <mesh position={[-0.95, 1.6, -1.91]} raycast={noRaycast}>
          <planeGeometry args={[0.32, 0.44]} />
          <meshStandardMaterial map={tex.calendar} roughness={0.9} />
        </mesh>
        <mesh position={[0.45, 1.65, -1.91]} raycast={noRaycast}>
          <planeGeometry args={[1.1, 0.68]} />
          <meshStandardMaterial map={tex.pegboard} roughness={0.85} />
        </mesh>

        {/* water / rust stains running down the inner walls */}
        {[
          [-1.7, 1.6, -1.905, 0],
          [1.4, 1.7, -1.905, 0],
          [2.13, 1.4, 1.0, -Math.PI / 2],
          [-2.13, 1.3, -0.5, Math.PI / 2],
        ].map(([x, y, z, ry], i) => (
          <mesh key={`stain${i}`} position={[x, y, z]} rotation={[0, ry, 0]} raycast={noRaycast}>
            <planeGeometry args={[0.7, 1.9]} />
            <meshStandardMaterial map={tex.stain} transparent depthWrite={false} roughness={0.9} />
          </mesh>
        ))}

        {/* scuffed floor overlay */}
        <mesh position={[0, 0.082, 0]} rotation={[-Math.PI / 2, 0, 0]} raycast={noRaycast}>
          <planeGeometry args={[4.2, 3.8]} />
          <meshStandardMaterial
            map={tex.scuffs}
            transparent
            depthWrite={false}
            roughness={0.7}
            polygonOffset
            polygonOffsetFactor={-2}
          />
        </mesh>
      </group>
    </group>
  );
}
