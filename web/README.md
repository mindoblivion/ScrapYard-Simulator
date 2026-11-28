# Scrap Yard Simulator (Web-Portable Core)

Standalone **TypeScript + React + Three.js + React Three Fiber + Vite** game client designed to run identically in:
- Any modern browser, GitHub Pages, or **Base44** web deployment (`npm run dev` / `npm run build` -> `dist/`)
- Android APK via `WebViewAssetLoader` (`npm run build:android` -> `../app/src/main/assets/web/`)

## Implemented Gameplay (Milestones 1, 2A, 2B, 2C & 3A)
- **3 Camera Modes**: First-Person, Third-Person worker avatar, and Management Overview (`C` or top HUD button).
- **Yard Operations**: Collect scrap, sort into color-coded bins (`+15%` clean purity bonus), weigh & sell on the 3D digital platform scale.
- **Customer Deliveries (Phase 2A)**: Ring the gate bell to summon customers across 5 personalities (`Regular`, `Bargain Hunter`, `Urgent Seller`, `Commercial Contractor`, `Shady Hauler`).
- **Physical Inspection**: Equip the **Magnet** (`2` / `M` or bottom tool belt) to detect ferrous steel or hidden iron cores; use **Visual Inspect** (`V` / `INSPECT`) to spot grease or insulation sleeves; carry delivery pieces onto the **Platform Scale** to verify true weight before buying.
- **Wire-Stripping Workstation (Phase 2B)**: Carry purchased `Insulated Copper Wire` to the benchtop M-200 stripper, calibrate Blade Gap (`1–5`) and Feed Speed (`1–3`), monitor live progress/jams/E-Stop, collect recovered **Bare Bright Copper (`#1`)** and **PVC Insulation Waste** separately, and sort bare copper into the Copper Bin (`+15%` bonus).
- **Hydraulic Scrap Baler (Phase 2C)**: Load **Aluminum Cans** or **Aluminum Sheet** (1.5–18.0 kg) into the HB-40 vertical hydraulic baler, secure the chamber door and mechanical lock latch, power the HPU ON, choose relief pressure (`1800 / 2400 / 3000 PSI`), compress and retract the ram, unlock & open the discharge chute, collect strapped **Compressed Aluminum Bales**, stack them on the South Storage Pallet or weigh & sell on the Platform Scale.
- **Automotive Salvage & Dismantling (Phase 3A)**: Summon sellers at the **Vehicle Intake Pad** (`1998 Crestline LX Sedan`), perform a **6-Zone Physical Inspection** to expose missing catalytic converters or worn drivetrains, negotiate purchase price, tow the car into the **Dismantling Bay**, drain hazardous **Engine Oil & Coolant**, physically strip Stages A/B/C components onto the **2-Tier Parts Rack**, strip recovered wiring harnesses in the Wire Stripper, weigh & sell salvage parts with vehicle profit tracking, and stage stripped shells on the **Crusher Staging Pad**.
- **Negotiation & Ledger**: Counteroffer, buy, or decline deliveries and vehicles; review spot prices, deliveries, and vehicle P&L in the **Yard Ledger**.
- **Jobs & Upgrades (Progression)**: Three yard jobs per set (sell weight, close sales, buy deliveries, strip wire, bale, crush shells, cast ingots) pay cash and reputation; cash reinvests into permanent machine upgrades (stripper throughput, baler ram speed, negotiation discount). Claim all three to unlock the next set.
- **Graphics Quality**: Low / Medium / High presets (shadows, post-processing, pixel ratio, shadow-map size) with a device-appropriate default; combine with the 30/60 FPS cap for phone performance.
- **Saves**: Atomic rotating IndexedDB autosaves (`schemaVersion: 9`, lossless `v1 -> … -> v9` migrations), a one-tap **Restore Backup** of the previous rotating slot, and JSON Export/Import.

## Commands
- `npm install` — Install dependencies
- `npm run dev` — Start local Vite dev server
- `npm run test` — Run headless simulation unit tests (Vitest)
- `npm run build` — Build standalone web bundle (`dist/`)
- `npm run build:android` — Build and sync bundle directly into Android `assets/web/`
