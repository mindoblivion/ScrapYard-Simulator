import { Suspense, useEffect, useRef, useState } from 'react';
import { Canvas, useFrame } from '@react-three/fiber';
import * as THREE from 'three';
import { Check, Crown, Dices, Lock, RotateCcw, X } from 'lucide-react';
import {
  BOOT_COLORS,
  CLOTH_COLORS,
  COVERALL_COLORS,
  DEFAULT_PLAYER_APPEARANCE,
  DYED_HAIR_COLORS,
  EARMUFF_COLORS,
  EYEWEAR_STYLES,
  FACIAL_HAIR_STYLES,
  GLOVE_COLORS,
  HAIR_STYLES,
  HEADWEAR_COLORS,
  HEADWEAR_STYLES,
  LENS_COLORS,
  NAME_MAX,
  NATURAL_HAIR_COLORS,
  SKIN_TONES,
  STYLE_OPTIONS,
  VEST_COLORS,
  normalizeAppearance,
  randomCustomerAppearance,
  randomYardWorkerAppearance,
  sanitizeName,
  withBody,
  type BodyType,
  type CharacterAppearance,
  type GrimeLevel,
  type HumanClip,
  type StyleOption,
  PREMIUM_COVERALL_COLORS,
  PREMIUM_GLOVE_COLORS,
  PREMIUM_HEADWEAR_COLORS,
  PREMIUM_VEST_COLORS,
  applyOwnerSet,
} from '../sim/characterAppearance';
import { useGameStore } from '../sim/store';
import { isAmazonStore } from '../sim/platformBridge';
import { useEntitlements } from '../sim/entitlements';
import { HumanModel } from '../scene/humans/HumanModel';
import { tx, useLang } from '../i18n/strings';
import { useModalFocus } from './useModalFocus';

type Tab = 'body' | 'hair' | 'clothes' | 'gear';

const TABS: { id: Tab; label: string }[] = [
  { id: 'body', label: 'Body' },
  { id: 'hair', label: 'Hair & face' },
  { id: 'clothes', label: 'Clothes' },
  { id: 'gear', label: 'Gear' },
];

const GRIME_LABELS = ['Clean', 'Dusty', 'Grimy', 'Filthy'];

function Turntable({ appearance, clip, yawRef }: { appearance: CharacterAppearance; clip: HumanClip; yawRef: React.MutableRefObject<number> }) {
  const g = useRef<THREE.Group>(null);
  useFrame((_, dt) => {
    if (!g.current) return;
    g.current.rotation.y += (yawRef.current - g.current.rotation.y) * Math.min(1, dt * 8);
  });
  return (
    <group ref={g}>
      <HumanModel appearance={appearance} clip={clip} lowTier={false} castShadow />
      <mesh rotation={[-Math.PI / 2, 0, 0]} receiveShadow>
        <circleGeometry args={[0.8, 40]} />
        <meshStandardMaterial color="#3a3a36" roughness={0.95} />
      </mesh>
    </group>
  );
}

function CameraRig({ focus }: { focus: 'body' | 'head' }) {
  useFrame(({ camera }, dt) => {
    const target = focus === 'head' ? new THREE.Vector3(0, 1.66, 0) : new THREE.Vector3(0, 0.98, 0);
    const pos = focus === 'head' ? new THREE.Vector3(0, 1.72, 0.95) : new THREE.Vector3(0, 1.25, 3.1);
    camera.position.lerp(pos, Math.min(1, dt * 6));
    camera.lookAt(target);
  });
  return null;
}

function Preview({ appearance, focus, clip }: { appearance: CharacterAppearance; focus: 'body' | 'head'; clip: HumanClip }) {
  const yawRef = useRef(0.35);
  const drag = useRef<{ x: number; yaw: number } | null>(null);
  return (
    <div
      className="customizer-preview"
      onPointerDown={(e) => {
        (e.currentTarget as HTMLDivElement).setPointerCapture(e.pointerId);
        drag.current = { x: e.clientX, yaw: yawRef.current };
      }}
      onPointerMove={(e) => {
        if (drag.current) yawRef.current = drag.current.yaw + (e.clientX - drag.current.x) * 0.012;
      }}
      onPointerUp={() => (drag.current = null)}
      onPointerCancel={() => (drag.current = null)}
    >
      <Canvas
        dpr={[1, 1.25]}
        shadows
        camera={{ fov: 30, position: [0, 1.25, 3.1], near: 0.05, far: 30 }}
        gl={{ antialias: true, powerPreference: 'low-power' }}
        onCreated={({ gl }) => {
          gl.toneMapping = THREE.ACESFilmicToneMapping;
          gl.outputColorSpace = THREE.SRGBColorSpace;
        }}
      >
        <color attach="background" args={['#20262d']} />
        <hemisphereLight args={['#dfe7f0', '#4a4036', 0.9]} />
        <directionalLight position={[2.5, 4, 3]} intensity={2.4} castShadow shadow-mapSize={[1024, 1024]} />
        <directionalLight position={[-3, 2, -2]} intensity={0.6} color="#9fb7d6" />
        <Suspense fallback={null}>
          <Turntable appearance={appearance} clip={clip} yawRef={yawRef} />
        </Suspense>
        <CameraRig focus={focus} />
      </Canvas>
      <div className="customizer-preview-hint">{tx("Drag to turn")}</div>
    </div>
  );
}

function Swatches({
  colors,
  value,
  onPick,
  label,
  premium,
}: {
  colors: readonly string[];
  value: string;
  onPick: (c: string) => void;
  label: string;
  /** Yard Owner Pass colours: shown with a gold ring, locked without the pass. */
  premium?: readonly string[];
}) {
  const owns = useEntitlements((s) => s.ownsPass);
  return (
    <div className="cz-row">
      <span className="cz-label">{tx(label)}</span>
      <div className="cz-swatches" role="radiogroup" aria-label={tx(label)}>
        {colors.map((c) => (
          <button
            key={c}
            type="button"
            role="radio"
            aria-checked={value === c}
            aria-label={c}
            className={`cz-swatch${value === c ? ' active' : ''}`}
            style={{ background: c }}
            onClick={() => onPick(c)}
          />
        ))}
        {!isAmazonStore() && premium?.map((c) => (
          <button
            key={c}
            type="button"
            role="radio"
            aria-checked={value === c}
            aria-label={owns ? tx("{0} (owner)", [c]) : tx("{0} (Yard Owner Pass)", [c])}
            className={`cz-swatch owner${value === c ? ' active' : ''}${owns ? '' : ' locked'}`}
            style={{ background: c }}
            onClick={() => (owns ? onPick(c) : useGameStore.getState().setPassStoreOpen(true, 'customizer'))}
          >
            {!owns && <Lock size={10} />}
          </button>
        ))}
      </div>
    </div>
  );
}

function Chips<T extends string>({ options, value, onPick, label }: { options: StyleOption<T>[]; value: T; onPick: (v: T) => void; label: string }) {
  return (
    <div className="cz-row">
      <span className="cz-label">{tx(label)}</span>
      <div className="cz-chips" role="radiogroup" aria-label={tx(label)}>
        {options.map((o) => (
          <button
            key={o.id}
            type="button"
            role="radio"
            aria-checked={value === o.id}
            className={`cz-chip${value === o.id ? ' active' : ''}`}
            onClick={() => onPick(o.id)}
          >
            {tx(o.label)}
          </button>
        ))}
      </div>
    </div>
  );
}

function Toggle({ label, value, onChange }: { label: string; value: boolean; onChange: (v: boolean) => void }) {
  return (
    <label className="cz-row cz-toggle">
      <span className="cz-label">{tx(label)}</span>
      <input type="checkbox" checked={value} onChange={(e) => onChange(e.target.checked)} />
    </label>
  );
}

/**
 * Character customizer (pause menu -> Customize worker). Cosmetic only: edits
 * a draft with a live 3D preview; Done stores it (autosaved), Cancel drops it.
 */
export function CharacterCustomizer() {
  const open = useGameStore((s) => s.customizerOpen);
  const saved = useGameStore((s) => s.playerAppearance);
  const setOpen = useGameStore((s) => s.setCustomizerOpen);
  const setPlayerAppearance = useGameStore((s) => s.setPlayerAppearance);
  const setPauseMenuOpen = useGameStore((s) => s.setPauseMenuOpen);
  const [draft, setDraft] = useState<CharacterAppearance>(saved);
  const [tab, setTab] = useState<Tab>('body');
  const [clip, setClip] = useState<HumanClip>('Idle');
  const ownsPass = useEntitlements((s) => s.ownsPass);
  useLang();

  useEffect(() => {
    if (open) {
      setDraft(saved);
      setTab('body');
    }
  }, [open]); // eslint-disable-line react-hooks/exhaustive-deps

  const cardRef = useRef<HTMLDivElement | null>(null);
  useModalFocus(cardRef, open);

  if (!open) return null;

  const set = <K extends keyof CharacterAppearance>(k: K, v: CharacterAppearance[K]) =>
    setDraft((d) => normalizeAppearance({ ...d, [k]: v }));
  const close = (keep: boolean) => {
    if (keep) setPlayerAppearance(draft);
    setOpen(false);
    setPauseMenuOpen(true);
  };
  const opts = STYLE_OPTIONS[draft.body];
  const focus = tab === 'hair' ? 'head' : 'body';

  return (
    <div className="customizer-backdrop" role="dialog" aria-modal="true" aria-label={tx("Customize worker")}>
      <div ref={cardRef} tabIndex={-1} className="customizer-card">
        <Preview appearance={draft} focus={focus} clip={clip} />
        <div className="customizer-panel">
          <div className="modal-header customizer-header">
            <div>
              <h2>{tx("CUSTOMIZE WORKER")}</h2>
              <p className="modal-sub">{tx("Looks only. No effect on gameplay.")}</p>
            </div>
            <button type="button" className="modal-close-btn" onClick={() => close(false)} aria-label={tx("Cancel")}>
              <X size={20} />
            </button>
          </div>

          <div className="cz-tabs" role="tablist">
            {TABS.map((t) => (
              <button
                key={t.id}
                type="button"
                role="tab"
                aria-selected={tab === t.id}
                className={`cz-tab${tab === t.id ? ' active' : ''}`}
                onClick={() => setTab(t.id)}
              >
                {tx(t.label)}
              </button>
            ))}
          </div>

          <div className="cz-scroll">
            {tab === 'body' && (
              <>
                <Chips<BodyType>
                  label="Body type"
                  options={[
                    { id: 'male', label: 'Male' },
                    { id: 'female', label: 'Female' },
                  ]}
                  value={draft.body}
                  onPick={(b) => setDraft((d) => withBody(d, b))}
                />
                <Swatches label="Skin tone" colors={SKIN_TONES} value={draft.skinTone} onPick={(c) => set('skinTone', c)} />
                <div className="cz-row">
                  <span className="cz-label">{tx("Grime: {0}", [tx(GRIME_LABELS[draft.grime])])}</span>
                  <input
                    type="range"
                    min={0}
                    max={3}
                    step={1}
                    value={draft.grime}
                    onChange={(e) => set('grime', Number(e.target.value) as GrimeLevel)}
                    aria-label={tx("Grime level")}
                  />
                </div>
                <Chips<HumanClip>
                  label="Preview pose"
                  options={[
                    { id: 'Idle', label: 'Stand' },
                    { id: 'Walk', label: 'Walk' },
                    { id: 'CarryIdle', label: 'Carry' },
                    { id: 'Sit', label: 'Sit' },
                  ]}
                  value={clip}
                  onPick={setClip}
                />
              </>
            )}

            {tab === 'hair' && (
              <>
                <Chips label="Hairstyle" options={HAIR_STYLES} value={draft.hair} onPick={(v) => set('hair', v)} />
                {draft.headwear !== 'none' && draft.hair !== 'bald' && draft.hair !== 'buzz' && (
                  <p className="cz-note">{tx("Tucked under your headwear. Take it off in Gear to see the full style.")}</p>
                )}
                <Swatches label="Hair colour" colors={NATURAL_HAIR_COLORS} value={draft.hairColor} onPick={(c) => set('hairColor', c)} />
                <Swatches label="Dyed" colors={DYED_HAIR_COLORS} value={draft.hairColor} onPick={(c) => set('hairColor', c)} />
                <Chips label="Facial hair" options={FACIAL_HAIR_STYLES} value={draft.facialHair} onPick={(v) => set('facialHair', v)} />
                <Toggle label="Facial hair matches hair" value={draft.facialHairMatchesHair} onChange={(v) => set('facialHairMatchesHair', v)} />
                {!draft.facialHairMatchesHair && (
                  <Swatches
                    label="Facial hair colour"
                    colors={[...NATURAL_HAIR_COLORS, ...DYED_HAIR_COLORS]}
                    value={draft.facialHairColor}
                    onPick={(c) => set('facialHairColor', c)}
                  />
                )}
              </>
            )}

            {tab === 'clothes' && (
              <>
                <Toggle label="Coveralls (one-piece)" value={draft.coveralls} onChange={(v) => set('coveralls', v)} />
                {draft.coveralls ? (
                  <Swatches label="Coverall colour" colors={COVERALL_COLORS} premium={PREMIUM_COVERALL_COLORS} value={draft.coverallColor} onPick={(c) => set('coverallColor', c)} />
                ) : (
                  <>
                    <Chips label="Top" options={opts.top} value={draft.top} onPick={(v) => set('top', v)} />
                    <Swatches label="Top colour" colors={CLOTH_COLORS} value={draft.shirtColor} onPick={(c) => set('shirtColor', c)} />
                    <Chips label="Pants" options={opts.legs} value={draft.legs} onPick={(v) => set('legs', v)} />
                    <Swatches label="Pants colour" colors={CLOTH_COLORS} value={draft.pantsColor} onPick={(c) => set('pantsColor', c)} />
                  </>
                )}
                <Chips label="Footwear" options={opts.feet} value={draft.feet} onPick={(v) => set('feet', v)} />
                <Swatches label="Boot colour" colors={BOOT_COLORS} value={draft.shoesColor} onPick={(c) => set('shoesColor', c)} />
                <Toggle label="Name patch" value={draft.namePatch} onChange={(v) => set('namePatch', v)} />
                {draft.namePatch && (
                  <label className="cz-row">
                    <span className="cz-label">{tx("Name")}</span>
                    <input
                      className="cz-text"
                      type="text"
                      maxLength={NAME_MAX}
                      value={draft.nameText}
                      placeholder={tx("YOUR NAME")}
                      onChange={(e) => set('nameText', sanitizeName(e.target.value))}
                    />
                  </label>
                )}
              </>
            )}

            {tab === 'gear' && (
              <>
                {!isAmazonStore() && <button
                  type="button"
                  className="menu-btn owner-set-btn"
                  data-testid="owner-set"
                  onClick={() =>
                    useEntitlements.getState().ownsPass
                      ? setDraft((d) => applyOwnerSet(d))
                      : useGameStore.getState().setPassStoreOpen(true, 'customizer')
                  }
                >
                  <Crown size={16} />
                  <span>{tx("Owner's set: gold hard hat, owner's vest, gold gloves")}</span>
                  {!ownsPass && <Lock size={13} />}
                </button>}
                <Chips label="Headwear" options={HEADWEAR_STYLES} value={draft.headwear} onPick={(v) => set('headwear', v)} />
                {draft.headwear !== 'none' && (
                  <Swatches label="Headwear colour" colors={HEADWEAR_COLORS} premium={PREMIUM_HEADWEAR_COLORS} value={draft.headwearColor} onPick={(c) => set('headwearColor', c)} />
                )}
                <Chips label="Eyewear" options={EYEWEAR_STYLES} value={draft.eyewear} onPick={(v) => set('eyewear', v)} />
                {draft.eyewear === 'safety_glasses' && (
                  <Swatches label="Lens tint" colors={LENS_COLORS} value={draft.lensColor} onPick={(c) => set('lensColor', c)} />
                )}
                <Toggle label="Ear muffs" value={draft.earmuffs} onChange={(v) => set('earmuffs', v)} />
                {draft.earmuffs && <Swatches label="Ear muff colour" colors={EARMUFF_COLORS} value={draft.earmuffColor} onPick={(c) => set('earmuffColor', c)} />}
                <Toggle label="Hi-vis vest" value={draft.vest} onChange={(v) => set('vest', v)} />
                {draft.vest && <Swatches label="Vest colour" colors={VEST_COLORS} premium={PREMIUM_VEST_COLORS} value={draft.vestColor} onPick={(c) => set('vestColor', c)} />}
                <Toggle label="Work gloves" value={draft.gloves} onChange={(v) => set('gloves', v)} />
                {draft.gloves && <Swatches label="Glove colour" colors={GLOVE_COLORS} premium={PREMIUM_GLOVE_COLORS} value={draft.gloveColor} onPick={(c) => set('gloveColor', c)} />}
                <Toggle label="Tool belt" value={draft.toolBelt} onChange={(v) => set('toolBelt', v)} />
              </>
            )}
          </div>

          <div className="cz-actions">
            <button type="button" className="menu-btn" onClick={() => setDraft(normalizeAppearance({ ...(Math.random() < 0.5 ? randomYardWorkerAppearance() : randomCustomerAppearance()), nameText: draft.nameText, namePatch: draft.namePatch }))}>
              <Dices size={18} />
              <span>{tx("Random")}</span>
            </button>
            <button type="button" className="menu-btn" onClick={() => setDraft({ ...DEFAULT_PLAYER_APPEARANCE })}>
              <RotateCcw size={18} />
              <span>{tx("Reset")}</span>
            </button>
            <button type="button" className="menu-btn primary" onClick={() => close(true)}>
              <Check size={18} />
              <span>{tx("Done")}</span>
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}
