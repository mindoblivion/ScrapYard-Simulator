# Play Console — Main store listing

Paste these into **Grow → Store presence → Main store listing**. Character counts are checked by
`play/check_listing.py`-style limits noted beside each field.

## App name (max 30)
```
Scrap Yard Simulator
```
(20 characters)

## Short description (max 80)
```
Run a scrapyard: buy junk, strip wire, bale, crush cars and cast ingots.
```
(72 characters)

## Full description (max 4000)
```
Turn rusty junk into in-game profit in Scrap Yard Simulator, a 3D yard sim.

Start as a day-one Scrap Hand with $1,200 and an empty apron. Grab scrap, sort it into the right bins for a purity bonus, weigh it on the platform scale and sell it at the day's market price. Ring the gate bell and haggle with walk-in customers, but test their loads with your magnet first: not every "copper" is copper.

RUN REAL MACHINES
• Wire stripper: set the blade gap and feed speed, clear jams, and turn insulated cable into bare bright copper.
• Hydraulic baler: load cans and sheet, lock the door, build pressure and press dense, high-value bales.
• Dismantling bay: buy end-of-life cars, drain the oil and coolant, then pull batteries, catalytic converters, engines and wheels.
• Car crusher: tow the stripped shell onto the sled, lock the guards and flatten it into a cube.
• Foundry: charge the crucible with copper or aluminum, bring it to temperature and pour ingots.
• Diesel forklift: drive pallets of heavy scrap around the yard with working forks.

GROW YOUR YARD
• Climb the career ladder from Scrap Hand to Industrial Magnate. Every level raises your payout bonus.
• Three new daily jobs every shift, plus 21 achievements to chase.
• Fulfil mill contracts for bonus cash and buy machine upgrades.
• Read the market forecast and time your sales.
• Customize your worker: hair, beard, coveralls, hi-vis, hard hats and more.

MADE FOR MOBILE
• Touch controls with an on-screen guide for your first shift. Keyboard-friendly layout too.
• Graphics settings for older phones, a 30 FPS battery saver and an offline core career.
• No ads, energy timers or real-world wait gates. Your progress saves on your device.

OPTIONAL YARD OWNER PASS
A single one-time purchase for players who want more: a tracked material-handler crane that grapple-feeds the baler and magnets steel onto the scale, an owner's wardrobe (gold hard hat, owner's vest, gold gloves), a second save slot, an auto-sort conveyor and a 2x shift-speed toggle. The Yard Owner Pass is a one-time purchase; Google Play shows the price for your country before you buy. The full career stays free to finish.

Clock in, fire up the machines and grow your yard from an empty apron to a working business.
```

## Category and tags
- App or game: **Game**
- Category: **Simulation**
- Tags (pick up to 5 in Console): **Simulation**, **Business**, **Management**, **Casual**, **Offline** (use the closest available tags; Play's list changes)
- Contains ads: **No**
- In-app purchases: **Yes** (one-time Yard Owner Pass)

## Contact details
- Email: phatass731@gmail.com
- Website: optional (can be the GitHub Pages site that hosts the privacy policy)
- Privacy policy: https://mindoblivion.github.io/scrapyard-privacy/ (do not move; Spanish: https://mindoblivion.github.io/scrapyard-privacy/es/ — the Pages repository's latest successful deployment was Dec 18, 2026; open both live URLs in a browser before Console submission to confirm availability and matching content. The public pages currently identify developer Phatass; confirm the Play Console display name before submission. Contact: phatass731@gmail.com)

## Graphics (files in `play/assets/`)
| Asset | Spec | File |
| --- | --- | --- |
| App icon | 512 × 512 PNG, 32-bit, ≤ 1 MB | `icon_512.png` |
| Feature graphic | 1024 × 500 JPG/PNG, no alpha | `feature_graphic_1024x500.png` |
| Promo/headless captures (NOT device screenshots; genuine device screenshots are a Walter gate) | 16:9 landscape, 1920 × 1080 PNG (Play: 2–8, min side 320 px, max 3840 px, ratio ≤ 2:1) | `01_title` … `07_crusher_area` `_1920x1080.png`, upload in number order |
| Key art (source) | HUD-free render used for the title screen and feature graphic | `keyart_title_bg_1920x1080.png` (not uploaded) |

Screenshot order: 01 title screen · 02 yard with the shift guide · 03 forklift cab · 04 Yard Owner Pass card
(shows $4.99 — verified in the image 2026-12-11; the Console product price must be USD 4.99 or this screenshot must be retaken) · 05 pass crane at the baler · 06 daily jobs · 07 car crusher area.

## In-app product (Monetize → Products → In-app products)
| Field | Value |
| --- | --- |
| Product ID | `yard_owner_pass` (must match exactly; cannot be reused once created) |
| Name | Yard Owner Pass |
| Description | Material-handler crane, owner's wardrobe, 2nd save slot, auto-sort conveyor and 2x shift speed. One-time purchase. |
| Default price | **USD 4.99 exactly** (screenshot 04 shows $4.99; any other price requires retaking it). In-app, the button only ever shows Play's real localized `formattedPrice` and stays disabled until Play returns it — $4.99 is never hard-coded on Android. |
| Type | One-time product, non-consumable (the app acknowledges, never consumes) |
