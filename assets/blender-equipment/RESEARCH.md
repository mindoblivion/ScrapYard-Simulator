# Lane D equipment research (Dec 26, 2026)

Original procedural models only. Sources informed what each machine does and
which parts must be visible for a player to read it at yard distance. No
manufacturer shapes, logos, or trade dress were copied; colours are generic
industrial paint.

## How each piece works → what the model shows

- **Magnet crane / material handler** — hydraulic handler (not a digger):
  slewing house on crawler tracks, elevating cab so the operator sees into
  trucks and piles, long reach boom/stick, and a round electromagnet on
  chains that lifts **ferrous** scrap only (non-ferrous falls away).
  Model: tracks with pads/rollers, slew ring + bolts, counterweight, vent
  grilles, raised glass cab, protected boom cylinders, hose runs, magnet
  disc with scrap clinging to its face.
  Sources: https://www.heavyquipmag.com/construction-equipment-encyclopedia/types-of-construction-equipment-machines/material-handlers/
  and laneA `EQUIPMENT-RESEARCH.md`.
- **Baler** — light/bulky scrap (sheet, cans, clips, car bodies) is charged
  into a box and a hydraulic ram compresses it into a dense bale/log for
  cheap transport. Model: open charge box with flared hopper, ram plate on
  twin cylinders, rear eject door, finished wire-banded bale, and the
  hydraulic power pack (tank, finned motor, cooler fan, manifold, pressure
  gauge, hoses) that does the work.
  Source: https://www.ymsrecycling.com/news/how-does-scrap-metal-processing-equipment-improve-recycling-efficiency.html
- **Shear** — hydraulic guillotine/alligator shear cuts beams, pipe and
  plate to furnace-ready lengths (commonly under ~5 ft); prepared steel
  pays more than oversize. Model: portal frame, angled moving blade with
  bright hardened edge, hold-down clamp, roller feed table carrying an
  I-beam, cut-off piece, side guard mesh, power pack.
  Sources: laneA `EQUIPMENT-RESEARCH.md`;
  https://greenwayautorecycling.com/the-machines-behind-modern-car-dismantling-and-auto-recycling/
- **Shredder** — hammer mill: a spinning rotor with heavy hammers tears
  vehicles/appliances into fist-sized pieces; downstream drum magnets pull
  ferrous out, eddy currents eject non-ferrous, air blows off fluff.
  Model: round bolted mill housing with wear ribs, inclined feed chute and
  dust hood/duct, finned drive motor with belt guard, discharge conveyor
  into a magnetic-drum separator housing, shredded pile, access platform.
  Source: https://www.ymsrecycling.com/news/how-does-scrap-metal-processing-equipment-improve-recycling-efficiency.html
- **Forklift** — counterbalanced truck: mast rails + chains raise the
  carriage/forks, tilt cylinders lean the mast, rear counterweight balances
  the load, overhead guard protects the operator. Model: two-stage mast,
  lift cylinder + chrome rod, chains, fork carriage, treaded pneumatic
  wheels with bolted hubs, operator cell (seat, wheel, dash, levers),
  exhaust/air filter, beacon and work lamps. Front = forks.
- **Scale / weighbridge** — truck drives on; gross (loaded) − tare (empty)
  = net, the weight payment is calculated from. Model: diamond-plate deck
  with section seams and edge markings, concrete aprons/ramps, load-cell
  junction box, LED weight display post with red/green traffic light,
  scale booth and canopy, bollards. No fake certification markings.
  Source: laneA `EQUIPMENT-RESEARCH.md`.
- **Furnace / foundry** — coreless induction melting: a water-cooled copper
  coil around a refractory crucible induces eddy currents that heat the
  charge from within and stir the bath; the whole body tilts on trunnions
  to pour into a ladle. Model: exposed copper coil turns with yoke bars,
  refractory rim, glowing molten surface and spout, trunnion frame, tilt
  cylinder, bus bars and cooling hoses to the power cabinet (meters,
  E-stop), ladle with molten surface, ingot moulds, charge pile.
  Sources: https://cime-srl.com/en/research/how-an-induction-furnace-works/
  and https://dw-inductionheater.com/wp-content/uploads/2020/03/electric-melting-furnace-guide.pdf
- **Conveyor** — links processing stages (size reduction → separation →
  densifying). Model: inclined troughed belt with chevron cleats, idler
  roller sets (centre + angled wings), head/tail pulleys, lattice truss,
  braced support legs, tail feed hopper, head discharge chute and pile,
  drive motor/gearbox.
  Source: laneA `EQUIPMENT-RESEARCH.md`.
- **Wire stripper** — insulated cable is fed through a sized guide hole;
  knurled rollers pull it past a blade that slits the insulation so copper
  and jacket separate (bare-bright copper is the prize grade). Model:
  guide plate with six sized brass-ringed holes, red cable in, bare copper
  out, knurled roller pair, guarded blade housing with window and adjuster
  knob, motor, input cable spool, coiled copper output, scrap/insulation
  bins.
- **Vehicle crusher** — hydraulic compactor: a stripped car is loaded into
  a chamber, side wings/flaps fold in, and a platen/ram crushes it into a
  flat slab or dense bale for stacking and transport. Model: chamber with
  stiffeners, recognisable flattened car inside (cabin, glass, wheels),
  top platen part-way down, four guide posts with chrome cylinder rods,
  open side wings on hinge cylinders, power pack, outriggers, finished
  bale beside it.
  Sources: https://en.wikipedia.org/wiki/Car_crusher and
  https://www.enerpatbalers.com/Mobile-Car-Baler-pd545080258.html

## Safety dressing (visual only)
Guard mesh on the shear, belt guards, hazard striping, beacons, railings
and ladders reflect machine-guarding practice (OSHA 29 CFR 1910.212 /
lockout-tagout 1910.147, per laneA research). No new gameplay claims.

## Best-for-game choices
- Silhouette first: each machine reads from its working end (magnet disc,
  ram, blade, mill drum, forks, LED post, copper coil, inclined belt,
  guide plate + spool, platen + flattened car).
- Named subassemblies (`boom`, `magnet`, `ram`, `blade`, `platen`,
  `carriage`, `crucible`/`coil`, `belt`/`rollers`, …) survive the
  group×material join so a later animation pass can move the working parts
  without remodeling.
- Tier variants reuse the same geometry: T1 rusty (rust material, no
  beacon), T2 painted (base), T3 industrial (paint + floodlight pair).
  Only one tier needs to be loaded at a time.
