import * as THREE from 'three';

let cachedGravel: THREE.CanvasTexture | null = null;
let cachedCorrugated: THREE.CanvasTexture | null = null;
let cachedHazard: THREE.CanvasTexture | null = null;
const cachedZoneSigns = new Map<string, THREE.CanvasTexture>();

export function getZoneMarkingsTexture(
  label: string,
  accentHex = '#F59E0B'
): THREE.CanvasTexture {
  const key = `${label}::${accentHex}`;
  const hit = cachedZoneSigns.get(key);
  if (hit) return hit;

  const canvas = document.createElement('canvas');
  canvas.width = 512;
  canvas.height = 192;
  const ctx = canvas.getContext('2d')!;

  ctx.clearRect(0, 0, canvas.width, canvas.height);
  ctx.fillStyle = 'rgba(20, 24, 29, 0.72)';
  ctx.fillRect(10, 10, canvas.width - 20, canvas.height - 20);

  ctx.strokeStyle = accentHex;
  ctx.lineWidth = 8;
  ctx.strokeRect(14, 14, canvas.width - 28, canvas.height - 28);

  // Corner hazard ticks
  ctx.fillStyle = accentHex;
  ctx.fillRect(14, 14, 44, 14);
  ctx.fillRect(canvas.width - 58, 14, 44, 14);
  ctx.fillRect(14, canvas.height - 28, 44, 14);
  ctx.fillRect(canvas.width - 58, canvas.height - 28, 44, 14);

  ctx.fillStyle = '#F8FAFC';
  ctx.font = 'bold 46px monospace';
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillText(label, canvas.width / 2, canvas.height / 2 + 2);

  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  cachedZoneSigns.set(key, tex);
  return tex;
}

const cachedYardSigns = new Map<string, THREE.CanvasTexture>();

/** Gate sign face: yard name over earned rank, shrink-to-fit (Wave A). */
export function getYardSignTexture(title: string, subtitle: string): THREE.CanvasTexture {
  const key = `${title}::${subtitle}`;
  const hit = cachedYardSigns.get(key);
  if (hit) return hit;
  const canvas = document.createElement('canvas');
  canvas.width = 1024;
  canvas.height = 384;
  const ctx = canvas.getContext('2d')!;
  ctx.fillStyle = '#17202a';
  ctx.fillRect(0, 0, canvas.width, canvas.height);
  ctx.strokeStyle = '#F59E0B';
  ctx.lineWidth = 14;
  ctx.strokeRect(16, 16, canvas.width - 32, canvas.height - 32);
  ctx.fillStyle = '#F59E0B';
  ctx.fillRect(16, 16, 72, 22);
  ctx.fillRect(canvas.width - 88, 16, 72, 22);
  ctx.fillRect(16, canvas.height - 38, 72, 22);
  ctx.fillRect(canvas.width - 88, canvas.height - 38, 72, 22);
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  const fit = (text: string, maxPx: number, weight: string) => {
    let px = maxPx;
    ctx.font = `${weight} ${px}px monospace`;
    while (px > 28 && ctx.measureText(text).width > canvas.width - 120) {
      px -= 6;
      ctx.font = `${weight} ${px}px monospace`;
    }
    return px;
  };
  ctx.fillStyle = '#F8FAFC';
  fit(title, subtitle ? 118 : 132, 'bold');
  ctx.fillText(title, canvas.width / 2, subtitle ? 148 : canvas.height / 2);
  if (subtitle) {
    ctx.fillStyle = '#FBBF24';
    fit(subtitle, 62, 'bold');
    ctx.fillText(subtitle, canvas.width / 2, 272);
  }
  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.anisotropy = 4;
  if (cachedYardSigns.size >= 8) {
    const oldest = cachedYardSigns.keys().next().value as string;
    cachedYardSigns.get(oldest)?.dispose();
    cachedYardSigns.delete(oldest);
  }
  cachedYardSigns.set(key, tex);
  return tex;
}

export function getGravelTexture(): THREE.CanvasTexture {
  if (cachedGravel) return cachedGravel;
  const canvas = document.createElement('canvas');
  canvas.width = 256;
  canvas.height = 256;
  const ctx = canvas.getContext('2d')!;
  ctx.fillStyle = '#4c4942';
  ctx.fillRect(0, 0, 256, 256);

  for (let i = 0; i < 4500; i += 1) {
    const x = (i * 73) % 256;
    const y = (i * 137 + (i % 19) * 11) % 256;
    const shade = 52 + (i % 45);
    ctx.fillStyle = `rgb(${shade + 8}, ${shade + 4}, ${shade - 4})`;
    ctx.fillRect(x, y, 2, 2);
  }

  const tex = new THREE.CanvasTexture(canvas);
  tex.wrapS = THREE.RepeatWrapping;
  tex.wrapT = THREE.RepeatWrapping;
  tex.repeat.set(10, 10);
  tex.colorSpace = THREE.SRGBColorSpace;
  cachedGravel = tex;
  return tex;
}

export function getCorrugatedTexture(): THREE.CanvasTexture {
  if (cachedCorrugated) return cachedCorrugated;
  const canvas = document.createElement('canvas');
  canvas.width = 256;
  canvas.height = 256;
  const ctx = canvas.getContext('2d')!;

  for (let x = 0; x < 256; x += 16) {
    const grad = ctx.createLinearGradient(x, 0, x + 16, 0);
    grad.addColorStop(0, '#444c54');
    grad.addColorStop(0.5, '#68727c');
    grad.addColorStop(1, '#3b4249');
    ctx.fillStyle = grad;
    ctx.fillRect(x, 0, 16, 256);
  }

  // Subtle rust streaks near bottom
  const rustGrad = ctx.createLinearGradient(0, 170, 0, 256);
  rustGrad.addColorStop(0, 'rgba(110, 58, 34, 0)');
  rustGrad.addColorStop(1, 'rgba(110, 58, 34, 0.55)');
  ctx.fillStyle = rustGrad;
  ctx.fillRect(0, 170, 256, 86);

  const tex = new THREE.CanvasTexture(canvas);
  tex.wrapS = THREE.RepeatWrapping;
  tex.wrapT = THREE.RepeatWrapping;
  tex.repeat.set(3, 1);
  tex.colorSpace = THREE.SRGBColorSpace;
  cachedCorrugated = tex;
  return tex;
}

export function getHazardStripeTexture(): THREE.CanvasTexture {
  if (cachedHazard) return cachedHazard;
  const canvas = document.createElement('canvas');
  canvas.width = 256;
  canvas.height = 64;
  const ctx = canvas.getContext('2d')!;
  ctx.fillStyle = '#C99A22';
  ctx.fillRect(0, 0, 256, 64);

  ctx.fillStyle = '#1D2024';
  for (let x = -64; x < 320; x += 32) {
    ctx.beginPath();
    ctx.moveTo(x, 64);
    ctx.lineTo(x + 16, 64);
    ctx.lineTo(x + 48, 0);
    ctx.lineTo(x + 32, 0);
    ctx.closePath();
    ctx.fill();
  }

  // weathered paint: scuffs, dirt, faded edges
  let seed = 991;
  const rnd = () => {
    seed = (seed * 1103515245 + 12345) & 0x7fffffff;
    return seed / 0x7fffffff;
  };
  for (let i = 0; i < 90; i += 1) {
    const x = rnd() * 256;
    const y = rnd() * 64;
    const w = 1 + rnd() * 10;
    const h = 0.6 + rnd() * 2.4;
    ctx.fillStyle = `rgba(${40 + rnd() * 40}, ${36 + rnd() * 34}, ${30 + rnd() * 30}, ${0.2 + rnd() * 0.35})`;
    ctx.fillRect(x, y, w, h);
  }
  const grime = ctx.createLinearGradient(0, 40, 0, 64);
  grime.addColorStop(0, 'rgba(32, 28, 24, 0)');
  grime.addColorStop(1, 'rgba(32, 28, 24, 0.42)');
  ctx.fillStyle = grime;
  ctx.fillRect(0, 40, 256, 24);
  for (let i = 0; i < 26; i += 1) {
    ctx.strokeStyle = `rgba(190, 186, 176, ${0.08 + rnd() * 0.14})`;
    ctx.lineWidth = 0.6;
    const x = rnd() * 256;
    const y = rnd() * 64;
    ctx.beginPath();
    ctx.moveTo(x, y);
    ctx.lineTo(x + (rnd() - 0.5) * 24, y + (rnd() - 0.5) * 8);
    ctx.stroke();
  }

  const tex = new THREE.CanvasTexture(canvas);
  tex.wrapS = THREE.RepeatWrapping;
  tex.wrapT = THREE.RepeatWrapping;
  tex.repeat.set(4, 1);
  tex.colorSpace = THREE.SRGBColorSpace;
  cachedHazard = tex;
  return tex;
}

export function drawScaleDisplay(
  canvas: HTMLCanvasElement,
  weightKg: number,
  estimatedValue: number,
  itemCount: number,
  customerCheckCount = 0
) {
  const ctx = canvas.getContext('2d');
  if (!ctx) return;

  ctx.fillStyle = '#0D1712';
  ctx.fillRect(0, 0, canvas.width, canvas.height);

  ctx.strokeStyle = '#2B4C38';
  ctx.lineWidth = 6;
  ctx.strokeRect(4, 4, canvas.width - 8, canvas.height - 8);

  ctx.fillStyle = '#7AA889';
  ctx.font = 'bold 20px monospace';
  ctx.fillText(
    customerCheckCount > 0 ? 'PLATFORM SCALE #01 [CHECK]' : 'PLATFORM SCALE #01',
    20,
    34
  );

  ctx.fillStyle = itemCount > 0 ? '#4ADE80' : '#F59E0B';
  ctx.font = 'bold 54px monospace';
  ctx.fillText(`${weightKg.toFixed(1)} kg`, 20, 96);

  ctx.fillStyle = '#FBBF24';
  ctx.font = 'bold 34px monospace';
  ctx.fillText(
    customerCheckCount > 0 && estimatedValue === 0
      ? 'UNBOUGHT DELIVERY'
      : `EST: $${estimatedValue.toFixed(2)}`,
    20,
    144
  );

  ctx.fillStyle = '#9CA3AF';
  ctx.font = '18px monospace';
  ctx.fillText(
    customerCheckCount > 0
      ? `${customerCheckCount} DELIVERY PC(S) — VERIFY WT`
      : itemCount > 0
        ? `${itemCount} ITEM(S) LOADED — PRESS GREEN`
        : 'DROP SCRAP ON DECK TO WEIGH',
    20,
    176
  );
}

export function drawStripperDisplay(
  canvas: HTMLCanvasElement,
  status: 'idle' | 'running' | 'jammed' | 'estop',
  conditionPct: number,
  bladeSetting: number,
  feedSpeed: number,
  progress: number,
  loadedWeightKg: number | null,
  uncollectedCopperKg: number,
  uncollectedInsulationKg: number
) {
  const ctx = canvas.getContext('2d');
  if (!ctx) return;

  ctx.fillStyle = '#0F141A';
  ctx.fillRect(0, 0, canvas.width, canvas.height);

  const borderCol =
    status === 'estop'
      ? '#DC2626'
      : status === 'jammed'
        ? '#F59E0B'
        : status === 'running'
          ? '#22C55E'
          : '#334155';

  ctx.strokeStyle = borderCol;
  ctx.lineWidth = 6;
  ctx.strokeRect(4, 4, canvas.width - 8, canvas.height - 8);

  ctx.fillStyle = '#94A3B8';
  ctx.font = 'bold 18px monospace';
  ctx.fillText('STRIPPER M-200', 16, 30);

  const statusText =
    status === 'running'
      ? 'RUNNING'
      : status === 'jammed'
        ? 'JAMMED!'
        : status === 'estop'
          ? 'E-STOP'
          : 'STANDBY';
  ctx.fillStyle =
    status === 'running'
      ? '#4ADE80'
      : status === 'jammed'
        ? '#FBBF24'
        : status === 'estop'
          ? '#F87171'
          : '#CBD5E1';
  ctx.font = 'bold 24px monospace';
  ctx.fillText(statusText, 310, 32);

  ctx.fillStyle = '#FBBF24';
  ctx.font = 'bold 26px monospace';
  ctx.fillText(
    loadedWeightKg !== null
      ? `LOAD ${loadedWeightKg.toFixed(1)}kg (${Math.round(progress * 100)}%)`
      : 'CHUTE: EMPTY',
    16,
    72
  );

  // Progress bar
  ctx.fillStyle = '#1E293B';
  ctx.fillRect(16, 86, canvas.width - 32, 18);
  ctx.fillStyle =
    status === 'jammed' || status === 'estop' ? '#EF4444' : '#22C55E';
  ctx.fillRect(16, 86, Math.round((canvas.width - 32) * progress), 18);

  ctx.fillStyle = '#E2E8F0';
  ctx.font = 'bold 20px monospace';
  ctx.fillText(
    `BLADE:${bladeSetting}/5  SPD:${feedSpeed}/3  COND:${Math.round(conditionPct)}%`,
    16,
    132
  );

  ctx.fillStyle = '#E06D3B';
  ctx.font = 'bold 19px monospace';
  ctx.fillText(`CU TRAY: ${uncollectedCopperKg.toFixed(1)}kg`, 16, 166);

  ctx.fillStyle = '#94A3B8';
  ctx.fillText(`PVC BIN: ${uncollectedInsulationKg.toFixed(1)}kg`, 246, 166);
}

export function drawBalerDisplay(
  canvas: HTMLCanvasElement,
  params: {
    faultState: string;
    doorState: string;
    doorLocked: boolean;
    hydraulicPowerOn: boolean;
    ramPhase: string;
    ramPosition: number;
    currentPressurePsi: number;
    targetPressurePsi: number;
    fillKg: number;
    maxCapacityKg: number;
    hasBaleReady: boolean;
    conditionPct: number;
  }
) {
  const ctx = canvas.getContext('2d');
  if (!ctx) return;

  ctx.fillStyle = '#0D1318';
  ctx.fillRect(0, 0, canvas.width, canvas.height);

  const hasFault = params.faultState !== 'none';
  const borderCol = hasFault
    ? '#EF4444'
    : params.ramPhase === 'extending' || params.ramPhase === 'retracting'
      ? '#22C55E'
      : params.hydraulicPowerOn
        ? '#38BDF8'
        : '#334155';

  ctx.strokeStyle = borderCol;
  ctx.lineWidth = 6;
  ctx.strokeRect(4, 4, canvas.width - 8, canvas.height - 8);

  ctx.fillStyle = '#94A3B8';
  ctx.font = 'bold 17px monospace';
  ctx.fillText('HYDRAULIC BALER HB-40', 14, 28);

  ctx.fillStyle = params.hydraulicPowerOn ? '#38BDF8' : '#64748B';
  ctx.fillText(params.hydraulicPowerOn ? 'HPU: ON' : 'HPU: OFF', 360, 28);

  const stateLabel = hasFault
    ? `FAULT: ${params.faultState.toUpperCase()}`
    : params.hasBaleReady
      ? 'BALE READY'
      : params.ramPhase === 'extending'
        ? `COMPRESSING ${Math.round(params.ramPosition * 100)}%`
        : params.ramPhase === 'retracting'
          ? `RETRACTING ${Math.round(params.ramPosition * 100)}%`
          : `DOOR:${params.doorState.toUpperCase()} ${params.doorLocked ? '[LOCKED]' : '[OPEN]'}`;

  ctx.fillStyle = hasFault ? '#F87171' : params.hasBaleReady ? '#4ADE80' : '#FBBF24';
  ctx.font = 'bold 21px monospace';
  ctx.fillText(stateLabel, 14, 62);

  const fillRatio = Math.min(1, params.fillKg / params.maxCapacityKg);
  ctx.fillStyle = '#1E293B';
  ctx.fillRect(14, 76, canvas.width - 28, 16);
  ctx.fillStyle = '#38BDF8';
  ctx.fillRect(14, 76, Math.round((canvas.width - 28) * fillRatio), 16);

  ctx.fillStyle = '#E2E8F0';
  ctx.font = 'bold 19px monospace';
  ctx.fillText(
    `CHAMBER: ${params.fillKg.toFixed(1)}/${params.maxCapacityKg.toFixed(0)} kg`,
    14,
    118
  );

  ctx.fillStyle = params.currentPressurePsi >= 2900 ? '#F87171' : '#4ADE80';
  ctx.fillText(
    `PSI: ${Math.round(params.currentPressurePsi)} / ${params.targetPressurePsi}`,
    14,
    148
  );

  ctx.fillStyle = '#94A3B8';
  ctx.font = 'bold 17px monospace';
  ctx.fillText(`SEALS: ${Math.round(params.conditionPct)}%`, 320, 148);
}

export function drawCrusherDisplay(
  canvas: HTMLCanvasElement,
  params: {
    faultState: string;
    cyclePhase: string;
    crushProgress: number;
    transportProgress: number;
    hydraulicPowerOn: boolean;
    platformLocked: boolean;
    guardsClosed: boolean;
    currentPressurePsi: number;
    programLabel: string;
    hasOutputReady: boolean;
    conditionPct: number;
  }
) {
  const ctx = canvas.getContext('2d');
  if (!ctx) return;

  ctx.fillStyle = '#0D1318';
  ctx.fillRect(0, 0, canvas.width, canvas.height);

  const hasFault = params.faultState !== 'none';
  const borderCol = hasFault
    ? '#EF4444'
    : params.cyclePhase === 'compressing' || params.cyclePhase === 'retracting'
      ? '#22C55E'
      : params.hydraulicPowerOn
        ? '#38BDF8'
        : '#334155';

  ctx.strokeStyle = borderCol;
  ctx.lineWidth = 6;
  ctx.strokeRect(4, 4, canvas.width - 8, canvas.height - 8);

  ctx.fillStyle = '#94A3B8';
  ctx.font = 'bold 17px monospace';
  ctx.fillText('CAR CRUSHER SC-120', 14, 28);

  ctx.fillStyle = params.hydraulicPowerOn ? '#38BDF8' : '#64748B';
  ctx.fillText(params.hydraulicPowerOn ? 'HPU: ON' : 'HPU: OFF', 350, 28);

  const stateLabel = hasFault
    ? `FAULT: ${params.faultState.toUpperCase()}`
    : params.hasOutputReady
      ? 'CRUSHED SHELL READY'
      : params.cyclePhase === 'compressing'
        ? `CRUSHING ${Math.round(params.crushProgress * 100)}%`
        : params.cyclePhase === 'retracting'
          ? `RETRACTING ${Math.round(params.crushProgress * 100)}%`
          : params.cyclePhase === 'loading'
            ? `TOWING SHELL (${Math.round(params.transportProgress * 100)}%)`
            : `LOCK:${params.platformLocked ? 'OK' : 'OPEN'} GUARDS:${params.guardsClosed ? 'CLS' : 'OPEN'}`;

  ctx.fillStyle = hasFault ? '#F87171' : params.hasOutputReady ? '#4ADE80' : '#FBBF24';
  ctx.font = 'bold 20px monospace';
  ctx.fillText(stateLabel, 14, 62);

  const prog = params.cyclePhase === 'loading' ? params.transportProgress : params.crushProgress;
  ctx.fillStyle = '#1E293B';
  ctx.fillRect(14, 76, canvas.width - 28, 16);
  ctx.fillStyle = params.cyclePhase === 'loading' ? '#38BDF8' : '#22C55E';
  ctx.fillRect(14, 76, Math.round((canvas.width - 28) * prog), 16);

  ctx.fillStyle = '#E2E8F0';
  ctx.font = 'bold 18px monospace';
  ctx.fillText(`PROG: ${params.programLabel}`, 14, 118);

  ctx.fillStyle = params.currentPressurePsi >= 3200 ? '#F87171' : '#4ADE80';
  ctx.fillText(
    `PSI: ${Math.round(params.currentPressurePsi)}  SEALS: ${Math.round(params.conditionPct)}%`,
    14,
    148
  );
}

export function drawFoundryDisplay(
  canvas: HTMLCanvasElement,
  params: {
    faultState: string;
    stream: string | null;
    cyclePhase: string;
    temperatureC: number;
    targetTempC: number;
    phaseProgress: number;
    powerOn: boolean;
    hatchOpen: boolean;
    doorLocked: boolean;
    loadedKg: number;
    conditionPct: number;
  }
) {
  const ctx = canvas.getContext('2d');
  if (!ctx) return;

  ctx.fillStyle = '#0F1218';
  ctx.fillRect(0, 0, canvas.width, canvas.height);

  const hasFault = params.faultState !== 'none';
  const borderCol = hasFault
    ? '#EF4444'
    : params.cyclePhase === 'heating' || params.cyclePhase === 'pouring'
      ? '#F97316'
      : params.cyclePhase === 'ingots_ready'
        ? '#22C55E'
        : params.powerOn
          ? '#38BDF8'
          : '#334155';

  ctx.strokeStyle = borderCol;
  ctx.lineWidth = 6;
  ctx.strokeRect(4, 4, canvas.width - 8, canvas.height - 8);

  ctx.fillStyle = '#94A3B8';
  ctx.font = 'bold 17px monospace';
  ctx.fillText('SMELTING FOUNDRY F-900', 14, 28);

  ctx.fillStyle = params.stream === 'copper' ? '#FB923C' : params.stream === 'aluminum' ? '#BAE6FD' : '#64748B';
  ctx.fillText(params.stream ? params.stream.toUpperCase() : 'NO STREAM', 345, 28);

  const phaseLabel = hasFault
    ? `FAULT: ${params.faultState.toUpperCase()}`
    : `${params.cyclePhase.replace('_', ' ').toUpperCase()} (${Math.round(params.phaseProgress * 100)}%)`;

  ctx.fillStyle = hasFault
    ? '#F87171'
    : params.cyclePhase === 'ingots_ready'
      ? '#4ADE80'
      : params.cyclePhase === 'heating' || params.cyclePhase === 'pouring'
        ? '#FBBF24'
        : '#E2E8F0';
  ctx.font = 'bold 20px monospace';
  ctx.fillText(phaseLabel, 14, 60);

  ctx.fillStyle = '#1E293B';
  ctx.fillRect(14, 74, canvas.width - 28, 16);
  ctx.fillStyle =
    params.cyclePhase === 'cooling'
      ? '#38BDF8'
      : params.cyclePhase === 'ingots_ready'
        ? '#22C55E'
        : '#F97316';
  ctx.fillRect(14, 74, Math.round((canvas.width - 28) * params.phaseProgress), 16);

  ctx.fillStyle = params.temperatureC >= 600 ? '#FB923C' : '#E2E8F0';
  ctx.font = 'bold 22px monospace';
  ctx.fillText(
    `TEMP: ${Math.round(params.temperatureC)}C / ${Math.round(params.targetTempC)}C`,
    14,
    118
  );

  ctx.fillStyle = '#CBD5E1';
  ctx.font = 'bold 16px monospace';
  ctx.fillText(
    `LOAD:${params.loadedKg.toFixed(1)}kg  ${params.hatchOpen ? 'HATCH:OPEN' : params.doorLocked ? 'LOCKED' : 'UNLOCKED'}  LINING:${Math.round(params.conditionPct)}%`,
    14,
    148
  );
}





