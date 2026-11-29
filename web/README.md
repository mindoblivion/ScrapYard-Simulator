# Scrap Yard Simulator (Web-Portable Core)

Standalone **TypeScript + React + Three.js + React Three Fiber + Vite** game client designed to run identically in:
- Any modern browser, GitHub Pages, or **Base44** web deployment (`npm run dev` / `npm run build` -> `dist/`)
- Android APK via `WebViewAssetLoader` (`npm run build:android` -> `../app/src/main/assets/web/`)

## Implemented Gameplay (Milestones 1, 2A–2C, 3A–3B, 4A–4B & 5A–6D)
- **3 Camera Modes**: First-Person, Third-Person worker avatar, and Management Overview (`C` or top HUD button).
- **Yard Operations**: Collect scrap, sort into color-coded bins (`+15%` clean purity bonus), weigh & sell on the 3D digital platform scale.
- **Customer Deliveries (Phase 2A)**: Ring the gate bell to summon customers across 5 personalities (`Regular`, `Bargain Hunter`, `Urgent Seller`, `Commercial Contractor`, `Shady Hauler`).
- **Physical Inspection**: Equip the **Magnet** (`2` / `M` or bottom tool belt) to detect ferrous steel or hidden iron cores; use **Visual Inspect** (`V` / `INSPECT`) to spot grease or insulation sleeves; carry delivery pieces onto the **Platform Scale** to verify true weight before buying.
- **Wire-Stripping Workstation (Phase 2B)**: Carry purchased `Insulated Copper Wire` to the benchtop M-200 stripper, calibrate Blade Gap (`1–5`) and Feed Speed (`1–3`), monitor live progress/jams/E-Stop, collect recovered **Bare Bright Copper (`#1`)** and **PVC Insulation Waste** separately, and sort bare copper into the Copper Bin (`+15%` bonus).
- **Hydraulic Scrap Baler (Phase 2C)**: Load **Aluminum Cans** or **Aluminum Sheet** (1.5–18.0 kg) into the HB-40 vertical hydraulic baler, secure the chamber door and mechanical lock latch, power the HPU ON, choose relief pressure (`1800 / 2400 / 3000 PSI`), compress and retract the ram, unlock & open the discharge chute, collect strapped **Compressed Aluminum Bales**, stack them on the South Storage Pallet or weigh & sell on the Platform Scale.
- **Automotive Salvage & Dismantling (Phase 3A)**: Summon sellers at the **Vehicle Intake Pad** (`1998 Crestline LX Sedan`), perform a **6-Zone Physical Inspection** to expose missing catalytic converters or worn drivetrains, negotiate purchase price, tow the car into the **Dismantling Bay**, drain hazardous **Engine Oil & Coolant**, physically strip Stages A/B/C components onto the **2-Tier Parts Rack**, strip recovered wiring harnesses in the Wire Stripper, weigh & sell salvage parts with vehicle profit tracking, and stage stripped shells on the **Crusher Staging Pad**.
- **Negotiation & Ledger**: Counteroffer, buy, or decline deliveries and vehicles; review spot prices, deliveries, and vehicle P&L in the **Yard Ledger**.
- **Career Contracts (Phase 5A)**: A three-job contract board tied to lifetime stats — sell a target weight of a material, clear the apron, earn cash, buy deliveries, pull vehicle parts, crush shells or cast ingots. Claim cash, XP and reputation, then post a new board.
- **Yard Ranks (Phase 5A)**: XP drives a 12-rank career ladder (Yard Rookie → Scrap Legend) with a level-up cash bonus, HUD level pill and career stat sheet.
- **Equipment Upgrades (Phase 5A/6B)**: Eight five-tier tracks applied to live simulation results — Certified Platform Scale (sale value), Precision Blade Set (copper recovery), Baler Power Unit (bale grade), Crusher Platen Refit (metal recovery), Refractory Lining (ingot purity), Forklift Tune-Up (speed & rated capacity), Gate Dispatch Desk (delivery lot size) and Market Intel Network (purchase discount).
- **Yard Goals (Phase 6A)**: A ten-step career spine (First Payday → Scrap Legend) with cash/XP/REP rewards. Each goal also unlocks one of the four advanced upgrade tracks, and the HUD keeps a live "Next Goal" tracker with a claim shortcut.
- **Yard Crew (Phase 6C)**: Hire up to seven hands across three roles — Sorting Hand (+scale payout), Yard Mechanic (cheaper machine service) and Scrap Scout (bigger delivery lots) — from the Crew tab, all effects applied to the running simulation.
- **Google Play Games (Phase 5B/6D)**: 16 achievements, 5 leaderboards, Saved Games cloud save/restore, sign-in status and a local preview mode; Android builds connect through the native `AndroidBridge` contract in `docs/GOOGLE_PLAY_GAMES.md`.
- **Play Compliance (Phase 5C)**: In-app data safety, permission, content-rating and deletion summaries, plus `docs/PRIVACY_POLICY.md` for the store listing.
- **Saves**: Atomic rotating IndexedDB autosaves (`schemaVersion: 10`, lossless `v1 -> … -> v10` migrations) plus JSON Export/Import.

## Performance & low-end devices
- **Graphics presets** (`Auto` / `Low` / `Medium` / `High`) in the pause menu. `Auto` derives the tier from CPU cores, device memory, GPU family and touch support (`web/src/sim/quality.ts`).
- **Low** turns off shadows, image-based lighting, antialiasing and the post-process pass, renders at a 1x pixel ratio and uses `mediump` shaders.
- **Capped, on-demand render loop**: the 30/60 FPS setting really renders that many frames instead of drawing every display refresh, and rendering stops completely while the app is backgrounded.
- **Adaptive resolution** steps the pixel ratio down when frames overrun the budget; it never climbs back mid-session, so a slow device settles on one stable resolution.

## Commands
- `npm install` — Install dependencies
- `npm run dev` — Start local Vite dev server
- `npm run test` — Run every Vitest suite: headless simulation units plus jsdom user-flow tests (`src/__tests__/`) that drive the HUD, career board, contracts, crew and Play Games sheet
- `npm run build` — Build standalone web bundle (`dist/`)
- `npm run build:android` — Build and sync bundle directly into Android `assets/web/`

## Google Play release
- Native Play Games Services setup, achievement/leaderboard IDs and the `AndroidBridge` contract: `docs/GOOGLE_PLAY_GAMES.md`.
- Store privacy policy: `docs/PRIVACY_POLICY.md` (host it and add the URL in Play Console).
- Android target SDK 36, VIBRATE + INTERNET permissions only, no ads, no in-app purchases and no third-party analytics.
