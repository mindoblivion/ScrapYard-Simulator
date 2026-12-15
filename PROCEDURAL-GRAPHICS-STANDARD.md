# Procedural Graphics Standard

## Direction
Procedural graphics are the default runtime visual system. Preserve the grounded, realistic industrial-simulation look; do not substitute blocky or toy-like visuals.

## Required runtime systems
- Build yard ground, tire tracks, gravel, oil/dirt variation, weeds, fences, piles, clutter, pallets, bins and distant industrial dressing from reusable procedural geometry and seeded placement.
- Generate material variation with shader/material parameters, vertex colors, decals and procedural textures; use physically plausible roughness, metalness, edge wear and dirt.
- Build machine details and interactive components from reusable parametric parts where practical; keep authored high-value machinery/vehicle models where they are materially better.
- Generate dust, sparks, smoke, exhaust, rain, debris, welding and machine-status feedback at runtime.
- Generate NPC variation and animation accents from reusable rigs/parameters rather than requiring unique models for every worker.
- Keep visible geometry, interaction targets, collision and physics aligned.

## Allowed authored assets
Distinctive machinery, vehicles, human base rigs, brand/store art and audio may remain authored. Avoid static art for routine clutter, terrain variation, particle effects or repeated props.

## Acceptance
The starter yard and core jobs must render with no network asset dependency. Procedural placement must be deterministic from the save/world seed, respect job clearances and physics, and meet mobile frame-time/memory budgets. Provide low/medium/high visual quality tiers.

## Punchy sound and particle feedback

- Every core action needs an audible and visual response: attack/use, confirmed hit, heavy/critical hit, damage received, pickup/reward, interaction confirmation, objective completion and boss phase/defeat.
- Sound effects should be short, layered and game-specific: transient attack/click + tonal/body component + restrained tail. Reserve sub-bass, wide noise bursts and longer tails for genuinely heavy actions. Avoid clipping, repetitive ear fatigue and overlapping spam; use cooldowns/voice limits for repeated events.
- Generate effects procedurally or bundle original local effects. No runtime third-party sound downloads. Audio must respect mute, SFX volume, mobile audio-unlock rules and app background lifecycle.
- Use pooled, bounded particle emitters for hit sparks, dust, debris, elemental/growth effects, pickups and boss moments. Burst size/lifetime must scale with action intensity and device quality; avoid per-frame allocations.
- Reduced-motion / reduced-flash settings must suppress or simplify screen shake, flashes and dense particles without hiding gameplay information.
- Tie particles and sound to resolved gameplay events (confirmed hits, actual pickups, completed actions), not merely animation starts. No false hit confirmations.
- Acceptance: verify mute/volume, rapid-fire load, background/resume, low-quality mode, reduced motion, and no audio clipping or runaway particle allocation.
