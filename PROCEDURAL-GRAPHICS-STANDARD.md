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
