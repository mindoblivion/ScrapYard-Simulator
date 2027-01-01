# Changelog

## Unreleased — PHAT STUDIOS boot intro (Dec 31, 2026)

- Every cold launch opens with the 10-second PHAT STUDIOS intro, full
  screen and letterboxed on black, before the title screen (which loads
  underneath). Tap/click anywhere, Esc/Enter/Space or Android back skips it.
- It never blocks boot: sound-on play falls back to muted, and a load
  failure, a 2 s no-start, a stall or a 12 s cap all go straight to the
  title. It does not replay on resume, reload or renderer-crash recovery
  (`?recovered=1`); `?nointro=1` skips it for automation. No new
  permissions, network calls or data collection.

## Unreleased — Gate & Scale gameplay expansion (Dec 28, 2026)

- Three new daily systems in the Yard Office, built on the yard identity:
  Hot Load Inspection (magnet/spark/core-drill tests with true clues, then
  accept/quarantine/reject against a printed payoff table), Hauler Route
  (pick one of three printed routes; the sealed load lands in your yard),
  and Scale Ticket Audit (call gross−tare tickets correct/shorted/overpaid;
  right calls recover the exact difference).
- Offers are deterministic per day, so reloading cannot reroll a truth, a
  route or a ticket. EN/ES throughout; old saves load with fresh markers
  and no back-pay.

## Unreleased — autopilot2 QA (Dec 28, 2026)

- Ledger, achievements, vehicle-stage and price-filter tab buttons now
  expose their selected state to screen readers (aria-pressed).

## Unreleased — autopilot continue QA (Dec 27, 2026)

- Vehicle offer slider/steppers now have EN/ES screen-reader labels,
  matching the customer offer controls.

## Unreleased — continue perfection QA (Dec 27, 2026)

- Keyboard focus is now clearly visible, CSS motion respects
  prefers-reduced-motion, and the customer offer slider/steppers have
  EN/ES screen-reader labels.

## Unreleased — next wave (Dec 27, 2026)

- Settings → About gains a Send feedback button (EN/ES) that opens email
  to phatass731@gmail.com with the game version prefilled, so closed-test
  bug reports arrive actionable.

## Unreleased — perfection wave (Dec 27, 2026)

- Back/Esc now closes the Yard Office instead of stacking Pause on top;
  customizer Back returns to Pause like its X. Pause/Ledger/end-of-day/
  Office/customizer dialogs trap focus. Toasts render above sheets and on
  the title screen; guide/CARRY/toast no longer stack in the top band.
- Held keys no longer auto-repeat one-shot actions; alt-tab/blur clears
  stuck inputs. Forklift HUD honours left-handed mode and multi-touch
  (releasing one button no longer cancels another still held).
- Permanent machine specialisation is now a two-step confirm with the
  permanent warning, price and effect printed before committing.
- New app icon (magnet crane + crushed car) across Play listing, web,
  favicon, adaptive icon and legacy mipmaps.

## Unreleased — mobile polish wave (Dec 27, 2026)

- Modal cards can no longer clip under safe-area insets; forklift HUD
  keeps its insets on phones; portrait tool belt clears the stick/action
  band; character customizer stacks in portrait; juice overlays follow
  the measured top bar; 44px touch floor for forklift/keepsake/range
  controls. Title/settings version now prints 2.0 to match vc200.

## 2.0 (versionCode 400) — Play closed-test upload candidate (Dec 31, 2026)

- Supersedes the vc200 plan: vc400 sits above every code ever built (CI
  rehearsals reached vc322, never uploaded). Includes the black-screen guard,
  Gate & Scale dailies and all Dec 27–28 "Unreleased" entries above.
- The van model is now the "Ironvale Cargo Van".
- Play "What's new" text: `play/RELEASE_NOTES.md`.

## 2.0 (versionCode 200) — closed-test candidate, not yet uploaded (Dec 27, 2026)

- Replaces the stale Console Alpha bundle vc1/1.0.0 (Dec 6) once Walter signs
  and uploads it: friction fixes, Yard Hands crew, Yard Ledger keepsakes +
  Estate Crates (entries below). Production signing is Walter-gated; any
  locally/CI-built bundle with a disposable key is NOT FOR PLAY.

## Unreleased — black-screen guard + boot performance (Dec 27, 2026)

- Loading overlay can no longer fade out over a dead canvas: if no frame
  renders in 15 s it stays up with Safe graphics + reload / Reload options.
  Canvas chunk loads behind a visible shell, WebGL context remounts are
  capped, three.js is no longer preloaded at the title screen, and sheet
  warmup waits until boot settles.

## Unreleased — Yard Ledger keepsakes + Estate Crates (Dec 27, 2026)

- **36 keepsakes in 6 sets** (Gate Finds, Under the Hood, Machine Shop,
  Estate Row, County Line, Yard Legends) in a new **Keepsakes tab** in the
  Ledger. They turn up while you work: buying customer lots (35%),
  finishing a car's stage C or collecting a crushed shell (50%),
  collecting machine output (15%, max 3 rolls a shift, one per machine
  type), the bulk auction lot and a 3-star shift (one guaranteed roll
  each). **Printed odds** for every source are in the tab; nothing changes
  them — not reputation, weather, crew, difficulty or the Owner Pass.
- **Duplicates become Ledger Stamps** (Common 1 / Uncommon 3 / Rare 8 /
  Legend 30) and any missing piece can be bought outright with stamps
  (5 / 15 / 40 / 120), so the collection always finishes without luck.
  Every 20th roll without a Rare-or-better is guaranteed one, with a live
  counter in the tab. Set completion pays once ($250 / 120 XP / +3 rep;
  Legends $1,000 / 400 / +10; full ledger $2,500 / 1,000 / +25 and the
  **Ledger Keeper** title on the Day Card).
- **Estate Crates** in the Yard Office: one sealed crate a day from day 2
  (Curb $180 / Estate $450 / Executor's $950, in-game cash only, contents
  sealed when offered). Scrap inside is worth less than the price on
  purpose — crates are for keepsakes, not profit; the auction lot is the
  money play. Odds are printed on the card; the Owner Pass does not change
  them. Unbought crates expire at the bell.
- The collection is kept through Legacy (prestige). Old saves load with an
  empty ledger — no reset, no back-pay.

## Unreleased — Yard Hands crew (Dec 27, 2026)

- **Hire up to 3 yard hands** (Moss, Tilda, Rook) in the Yard Office.
  Fees $900 / $1,600 / $2,500; wages $55 / $70 / $85 every shift
  (difficulty cost multiplier applies, printed before you hire).
- **Assign each hand a job**, free to change any time:
  Conveyor sorts 1 piece every 6.4s into its bin (stacks with more
  hands and with the Owner Pass conveyor); Scale Runner carries
  1 sorted piece to the scale every 12s, stopping at 8 on the deck
  (you still make the sale); Yard Keeper restores +4% condition to
  every machine at the shift bell.
- **Owner's Touch**: metal you sort into bins yourself sells for
  +25%; crew/conveyor sorting stays +15%. Printed in the office,
  help and on the piece label.
- Old saves keep their hand: a previously hired hand becomes Moss
  on the conveyor. No save reset.

## Unreleased — Friction fixes (Dec 27, 2026)

- **Title scroll hint**: short landscape phones now show a "Scroll for more"
  pill (and a visible scrollbar) until the title column is scrolled to the
  bottom, so the difficulty fine print and save slots are never silently
  clipped below the fold. Title is also more compact at short heights.
- **Controls match the input in hand**: the move stick renders only for
  touch; WASD/key hints only for keyboard/mouse. Hybrid devices follow the
  last real input (touch brings the stick back, a key press hides it).
- **First-shift guidance de-duplicated**: while the STEP guide card is up,
  the objective chip shows only the campaign aim — no repeated NEXT/Then/
  step-count lines eating the mobile HUD. Dismissing the card restores the
  full AIM/NEXT chip.
- **Camera button labelled truthfully**: "CAM 1ST / CAM 3RD / CAM TOP"
  (ES: "CÁM 1ª / 3ª / CENITAL") instead of "FPS", which read as a frame-rate
  toggle. Forklift cab and help text match.
- **First-move hint relocated**: the floating WASD/drag text mid-yard is now
  a pill above the tool belt.
- **Owner Pass buy button**: disabled state is grey with a not-allowed
  cursor, and the reason (sold via Google Play in the Android app / price
  unavailable) prints directly under the button. Only Play's localized
  price ever shows; no price is invented on web.

## Unreleased — Simulator comparison Wave 1 (Dec 26, 2026)

- **While You Were Out**: capped offline earnings (15-minute floor, 8 credited
  hours max per absence), printed rate breakdown and difficulty multiplier,
  claim-once summary on return. Clock-back pays nothing; old saves get no
  back-pay. Cash only, no offline XP.
- **Closing the Gate Day Card**: end-of-shift settle-up (money in / money
  out / settled net from the printed ledger rows), best sale, hardest-working
  machine, PROFIT/LOSS/EVEN/QUIET stamp + ding (mute/reduced-motion aware),
  reopenable from pause without re-paying.
- **Cleanup**: removed `?premium=` and `?machines=procedural` mock overrides
  from shipped code (dev-only test grant compiled out; procedural fallback on
  GLB load failure kept); 6 unreferenced trial GLBs deleted from
  `web/public/models/` (~636 KB).
- **Owner Pass fairness copy**: one payment, no ads/energy/subscription,
  core yard never paywalled, Play localized price only.

## Unreleased — Blender equipment wired in (Dec 26, 2026)

- Walter approved wiring the Blender equipment models into the yard.
  `GLB_MACHINES_ENABLED` is now true: wire stripper, baler, magnet crane,
  vehicle crusher, foundry and forklift stations render the Blender GLBs
  (auto-fitted to each station footprint), with conveyor, weighbridge and
  earned shear/shredder dressing. Upgrade tiers swap the machine itself:
  rusty (levels 0-1) -> painted (2) -> industrial (3).
- Fallback: a procedural station hides only after its GLB loads and fits;
  on load failure the procedural station stays. `?machines=procedural`
  forces the old yard. Dressing is skipped on low graphics tier.

## Unreleased — Wave A identity + economy bug fixes (Dec 26, 2026)

- **Name Your Yard**: name/rename the yard in the Yard Office; the name
  renders on the 3D gate sign, the title-screen slot, and the End-of-Day
  report with the earned Yard Rank title as suffix. Identity only — no
  price/payout effect. Add-only optional save field; old saves load unnamed.
- **Seller thoughts at the gate**: one plain line in the negotiation sheet
  making loyalty/history legible (trusted, burned, turned away last time,
  first visit, weather, yard fullness), derived only from tracked state.
- **Shift Bottleneck readout** ("Where the yard choked"): End-of-Day report
  derives the biggest pile-up from tracked kg and gives exactly one
  suggested fix. No new counters; optional sanitized report field.
- **Visible equipment upgrades**: every paid upgrade level bolts a
  recognizable procedural equipment piece onto its station (rusty bolt-ons
  → painted industrial kit), following the existing printed tracks/costs.
  No new purchasable track, no hidden benefit; `GLB_MACHINES_ENABLED`
  stays false. Equipment research notes in `EQUIPMENT-RESEARCH.md`.
- **Economy/sense fixes**: foundry power/flux cost reaches the shift ledger
  exactly once; End-of-Day sanitizer keeps crew-wage/loan/challenge rows;
  bulk lot with negative price or unknown grade is rejected on load;
  daily job with an unknown metric regenerates instead of NaN-paying;
  contract over-delivery earns proportional bonus and expiry pays partial
  credit; printed scale estimate equals the actual payout stack (incl.
  difficulty line) and contract % prints the effective value; shift clock
  auto-ends after a 60 s overtime grace; daily-challenge scaling caps at
  day 30; stale-day weather re-rolls instead of re-stamping; prestige keeps
  lifetime-metric objectives claimed so they cannot re-pay.
- **Test determinism**: the legacy-percentage test no longer depends on
  whether today's daily challenge boosts ferrous (it failed on main on
  boost days — the red `web` check on the Dependabot PRs).

## Unreleased — per-yard difficulty tiers (Dec 26, 2026)

- **Difficulty** (`web/src/sim/difficulty.ts`): Relaxed / Standard / Hard /
  Baron, chosen on the title screen when a fresh yard is started and locked
  for that yard (kept across Legacy/prestige; shown on the slot card and
  read-only in Settings → Gameplay). It lives on the save, not in device
  settings, so slots never re-price each other. Printed multipliers —
  payout ×1.20/×1.00/×0.90/×0.80, costs ×0.85/×1.00/×1.20/×1.40, XP
  ×1.10/×1.00/×1.30/×1.60 — apply sale-side only (scale payout line plus
  reward-bundle cash; item resale value and negotiated prices untouched),
  to the printed cost list (upgrades, specialisation, crew, maintenance,
  broker fee, upkeep, machine service, power/fuel, dismantling/disposal;
  not seller/car prices, the auction lot, loan payments or spill fines),
  and to every XP award. Starting cash stays $1,200 on every tier.
  Save-compatible: optional field, no schema bump, old saves load as
  Standard, unknown values clamp to Standard.
- Foundry power/flux cost now reaches the shift ledger (operating expenses)
  when it is charged, so the End-of-Day report sums on foundry shifts.

## Unreleased — corrupt-save clamps and CI SDK alignment (Dec 25, 2026)

- Legacy level/runs from a corrupt or hand-edited save are capped at 50, so
  scale payouts and starting cash cannot blow up; a stored daily challenge
  with out-of-range boost/rewards is clamped (+25% boost max, rewards floored
  at 0) instead of being paid out as written. Regression tests added.
- CI now installs the Android 37.1 platform the app compiles against
  (`compileSdk 37.1`), replacing the stale 36.1 install.

## Unreleased — legacy and the daily challenge (Dec 21, 2026)

The long game and a reason to come back every day. Save-compatible: both
systems are optional fields, normalised on load, so existing yards keep
working and start their first legacy at level 0.

- **Legacy (prestige)** (`web/src/sim/prestige.ts`): retire a yard that has
  reached 15 shift stars (then +5 per level already earned) to bank a permanent
  legacy level. Each level adds +6% to every scale payout and $400 to the new
  yard's starting cash; the run resets (rank, cash, machines, upgrades, day 1)
  while the chosen machine specialisation, achievements and lifetime counters
  stay. The Yard Office shows the current bonus and gates the retire button
  behind a two-step confirm.
- **Daily challenge** (`web/src/sim/dailyChallenge.ts`): one seeded challenge
  per local calendar date — copper rally, aluminum rush, heavy metal day, clean
  sweep or big ticket — asking for gross sales, kilograms or separate pieces,
  with a +15/+25% premium on the named metal family until it is claimed. The
  bell pays it once per day (plus a small streak bonus from the second
  consecutive day), and the Yard Office card shows the live shift progress,
  the premium and the streak.
- **Store wiring** (`web/src/sim/store.ts`): the challenge is rolled when a yard
  opens, at the next shift and if a session crosses midnight; its premium is
  applied at the scale, its payout settles at the bell and appears in the
  End-of-Day report. Prestige keeps the save in place and re-persists it.
- **UI and copy**: Yard Office cards for both systems, an End-of-Day challenge
  row, and English/Spanish strings for every new label and toast.

## Unreleased — yard growth, crew, finance and weather (Dec 20, 2026)

The mid-game now has somewhere to spend money, a yard that visibly grows, and a
shift that changes with the weather. Save-compatible: every new field is
optional and normalised on load, so existing yards keep working.

- **Yard expansions** (`web/src/sim/yardExpansion.ts`): each Yard Rank above
  Backlot unlocks one physical improvement — paved apron, bin rack, gate canopy,
  rail spur, weighbridge, empire sign — rendered by
  `web/src/scene/YardExpansionProps.tsx`. They are not cosmetic: +4/+6/+5% scale
  payout, +5/+10/+5% contract bonus and +25% conveyor speed accumulate as the
  yard ranks up. The Yard Office lists built and locked stages.
- **Hired yard hand** (`web/src/sim/yardCrew.ts`): $900 to hire, $55 per shift
  wage, runs the sorting conveyor at 1.6x the paid conveyor's interval while you
  work. Wage settles at the bell and shows as its own line in the shift report.
- **Yard Office money decisions** (`web/src/sim/yardOffice.ts`,
  `web/src/ui/YardOfficeSheet.tsx`): a loan (up to $4,000, 12% flat, repaid at
  the bell), one seeded bulk auction lot per day priced at ~58% of its resale
  with one dirty piece, and a maintenance contract that services every machine
  to 100% at $4 per missing condition point.
- **Machine specialisations** (`web/src/sim/specializations.ts`): three
  exclusive lines — Auto Salvage (dismantling +25% speed), Wire & E-Scrap
  (stripping +15% speed, +12% copper yield), Foundry Works (heating +15%,
  ingot yield +8%). Each needs its machine track at Lv 3 and locks the other
  two for that yard. Chosen in Contracts & Upgrades.
- **Quota rebalance** (`web/src/sim/yardRank.ts`): the one-star target is now
  the lower of the day ramp and 80% of the last five shifts' average gross, so a
  flat trader keeps earning stars instead of freezing at two lifetime stars
  (the old day ramp outgrew a ~$200 shift around day 5). Operator targets and
  the 3-star stretch are unchanged. The chapter-6 cash objective is now $10,000.
- **Weather and day arc** (`web/src/sim/weather.ts`,
  `web/src/scene/WeatherLayer.tsx`): a deterministic forecast per day — clear,
  overcast, rain or heatwave — that moves the ferrous bid and the foundry heat
  rate, swaps the sky preset, adds rain, and lifts the sun at the opening bell
  so the four-minute shift reads morning to dusk.
- **More salvage bodies** (`web/src/sim/vehicles.ts`): box truck (day 8) and
  shuttle bus (day 12) join the sedan, pickup and van.

Tests: `web/src/sim/__tests__/yardOffice.test.ts` covers the new modules, the
store actions and the save round-trip; the economy pacing test and curve were
regenerated for the quota change.

## Unreleased — original Blender wave-3 textured props (Dec 19, 2026)

Four new original Blender 5.2.3 neighbourhood models with embedded
procedural textures join the outside-the-fence dressing: a hi-vis yard
worker figure (hard hat, ear muffs, wrench + clipboard; three spots),
a siding office trailer with steps/porch light/propane tank, a stack of
three scratched-paint cars on timbers, and a floodlit "SCRAP YARD — WE
BUY METAL" billboard. Same BlenderProps decor contract (no raycast, no
shadow casting, failed load leaves the spot empty), meshopt-compressed,
real-world scale. No gameplay, save, economy, IAP or permission change;
the GLB machine trial (`GLB_MACHINES_ENABLED=false`) is untouched.
Placement/facing await device verdict.

## Unreleased — customer memory: loyalty & repeat sellers (Dec 19, 2026)

Sellers now keep a persistent memory. Every deal folds into a per-seller record
(`web/src/sim/customerMemory.ts`): loyalty 0-100 starting neutral at 50, visit
and purchase counts, total paid and the last six deals. Loyalty moves with the
outcome — a fair purchase earns the most goodwill, a lowball less, and a
walk-away costs loyalty. Repeat sellers are three times as likely to be picked
at the gate, shave up to 5% off their ask (burned sellers add up to 3%), and
loyal sellers (75+) stay for one extra negotiation round. The negotiation sheet
shows a loyalty pill (first visit vs. "LOYALTY 74 · VISIT 3"). The memory rides
the existing save as an optional `customerMemory` field, sanitized on load, so
old saves load unchanged with no migration. Unit tests cover the deltas, caps,
picking and save repair; store tests cover the save round-trip.

## Unreleased — progressive HUD unlocks (Dec 19, 2026)

Day one now opens with only the core readouts: cash, the shift clock,
END SHIFT, carried weight and the campaign objective. The career chip and the
market ledger button appear after the first scale sale; the reputation chip,
quota stars and mill-order line appear with the second shift. The rules live in
`web/src/sim/hudUnlocks.ts` and derive from the existing monotonic metrics
(`salesCount`, `dayNumber`), so an established save stays fully unlocked with no
migration and no new persisted state. HUD-only change: no gameplay, economy,
save, IAP or permission change.

## Unreleased — progression next-step guidance (Dec 18, 2026)

Objective progress now prints the amount, not just a percentage: the
HUD chip and the campaign sheet show "25 kg / 40 kg", "$12,400 /
$25,000", "Lv 4 / 5" (weight honours the kg/lb setting) so the player
can see exactly how far the next step is. After the final objective
the chip no longer disappears — it stays as the shift-quota/contract
readout under a "Campaign complete" title, so the endgame keeps its
next-step guidance. Pure label helper + unit tests added. No gameplay,
save, economy, IAP or permission change.

## Unreleased — original Blender wave-2 props (Dec 18, 2026)

Four more original Blender 5.2.3 GLB props (water tower, stacked
freight containers, weighbridge with scale booth + signal post, and a
strapped pipe bundle; 1,656–5,068 tris, meshopt-compressed, +213 KB)
dress the neighbourhood outside the yard fence, clear of both south
gates and the Dec 13 spots. Decorative only (no raycast/interact),
load-failure tolerant. The default-off GLB machine trial is untouched.
No gameplay, save, economy, IAP or permission changes. Facing/scale
await device verdict; verify spots against Cc0Props/KenneyProps on
current main before placing.

## Unreleased — original Blender hero props (Dec 13, 2026)

Four original Blender 5.2.3 GLB props (floodlight tower ×2, strapped
scrap-bale stack, horizontal oil tank, roofed tire rack; 1,020–3,696
tris, meshopt-compressed, +106 KB) fill the neighbourhood corner gaps
outside the yard fence, clear of both south gates. Decorative only
(no raycast/interact), load-failure tolerant. The default-off GLB
machine trial is untouched. No gameplay, save, economy, IAP or
permission changes. Facing awaits device verdict.

## Unreleased — KayKit + Quaternius CC0 neighbourhood dressing (Dec 13, 2026)

- 15 curated CC0 models beyond Kenney — KayKit City Builder Bits
  (buildings, street/traffic lights, hatchback/station wagon) and
  Resource Bits (iron/copper stacks, fuel barrels, planks), Quaternius
  Cars (car/taxi/SUV) and Public Transport (train, traffic light);
  CC0 verified on each pack page and in each pack's License.txt
  (Quaternius QAL packs not used) — dress the neighbourhood outside
  the yard fence, clear of both south gates. Decorative only (no
  raycast/interact), load-failure tolerant, meshopt-compressed
  (+657 KB). No gameplay, save, economy, IAP or permission changes.
  Scale/facing await device verdict.

## Unreleased — Kenney CC0 neighbourhood dressing (Dec 13, 2026)

- 19 curated Kenney CC0 models (Factory / City Industrial / City Roads /
  Car / Nature kits, license verified in each official zip) dress the
  neighbourhood outside the yard fence: industrial skyline, neighbouring
  factory lot, street truck/sedan/barriers/cones/dumpster, trees and
  rocks. Decorative only (no raycast/interact), load-failure tolerant,
  meshopt-compressed (+478 KB). No gameplay, save, economy, IAP or
  permission changes. Scale/facing await device verdict.

## 1.0.0 – first Google Play release

### Game
- Full yard loop: gate customers with five personalities, magnet / visual
  inspection, negotiation, platform scale, sorting bins (+15% purity bonus),
  wire stripper, hydraulic baler, vehicle intake, dismantling bay, car
  crusher, foundry and forklift.
- Zoned yard layout, rigged and customisable workers (body, outfit, hair,
  facial hair, headwear, eyewear, PPE), photoreal procedural surfaces.
- Shift guide for new players, daily jobs, achievements, career levels and
  ranks, upgrades, Yard Owner Pass (one-time Play Billing purchase).
- Title screen with three save slots, Continue, New and Erase.

### Menus and settings
- Pause menu: Resume, Settings, Controls & Help, Jobs & Achievements,
  Customize Worker, Yard Owner Pass, Save Game, Save & Main Menu, New Yard
  (with confirmation). The shift clock stops while it is open; Back / Esc
  resumes.
- Settings with eight tabs, each with its own reset: Audio (sound on/off,
  master, music, SFX, ambience, mute in background), Graphics (quality tier,
  render scale, shadows, view distance, FPS cap, FPS counter, brightness),
  Controls (look sensitivity X/Y, invert Y, joystick size and opacity,
  left-handed HUD, haptics and strength), Gameplay (hints, head-bob, field of
  view, kg/lb units, autosave interval), Accessibility (text size, colour-blind
  cues, reduced motion, high-contrast HUD), Language (English, Spanish), Data
  (export / import / reset progress with double confirmation), About (version,
  privacy policy, licenses, Restore Purchases).
- Settings are device-wide and persist across reloads; reachable from the
  title screen and the pause menu.

### Polish
- Synthesised sound effects, +$ cash pop-ups, level-up banner, achievement and
  job cards, haptics.
- Economy balance: 70 XP per level step; every day offers at least one sales or
  customer-lot job, so each shift has a reachable goal (pacing test and curve
  in `web/tools/economy_curve.json`).
- Accessibility: touch targets of at least 44 px; colour-blind cues on bins,
  pressure readouts and fault bars.
- Beards scaled down; hair swaps to the scalp layer under any headwear.

### Performance and robustness
- Static batching of decor and machine stations (about 40% fewer draw calls on
  the low tier), per-frame guard for moving parts, quality tiers for low-end
  phones (60 fps target, 30 fps option).
- Recovery from a WebView renderer crash (rebuilds and continues), WebGL
  context-loss restore, Android 12 splash screen, loading bar.
- Saves: atomic IndexedDB A/B slots plus localStorage backups; the newest
  valid save is picked on load, with a toast when a backup was used.

### Privacy
- No ads, analytics, tracking or network calls; no extra Android permissions.
