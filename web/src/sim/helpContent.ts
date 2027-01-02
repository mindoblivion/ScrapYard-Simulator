/**
 * Controls & help sheet content. Pure data so it can be tested: every row
 * says how to do it on touch AND with keys, and every station names where it
 * is, what it takes and what it gives.
 */

export interface ControlRow {
  action: string;
  touch: string;
  keys: string;
}

export interface ControlSection {
  id: 'basics' | 'tools' | 'forklift' | 'menus' | 'controller';
  title: string;
  rows: ControlRow[];
}

export const CONTROL_SECTIONS: ControlSection[] = [
  {
    id: 'basics',
    title: 'Moving around',
    rows: [
      { action: 'Walk', touch: 'Drag the left stick', keys: 'W A S D or arrow keys' },
      { action: 'Run', touch: 'Push the stick to its edge', keys: 'Hold Shift' },
      { action: 'Look around', touch: 'Drag anywhere on the right half', keys: 'Drag the mouse' },
      { action: 'Switch camera', touch: 'Tap the CAM button (1st person / 3rd person / top view)', keys: 'C' },
      { action: 'Aim', touch: 'Put the centre dot on a thing; its name and the button word change', keys: 'Same: the centre dot picks the target' },
    ],
  },
  {
    id: 'tools',
    title: 'Hands, magnet & the action button',
    rows: [
      { action: 'Use what you aim at', touch: 'Tap the big action button (GRAB, SELL, FEED, DEAL…)', keys: 'E' },
      { action: 'Put down what you carry', touch: 'Tap PLACE (where you aim) or DROP (at your feet)', keys: 'E places, F drops' },
      { action: 'Look closely at scrap', touch: 'Tap INSPECT', keys: 'V' },
      { action: 'Hands', touch: 'Tap HANDS', keys: '1' },
      { action: 'Magnet (finds hidden steel)', touch: 'Tap MAGNET, aim at scrap, tap TEST', keys: '2 or M, then E' },
    ],
  },
  {
    id: 'forklift',
    title: 'Forklift',
    rows: [
      { action: 'Get in', touch: 'Aim at the seat, tap DRIVE', keys: 'E at the seat' },
      { action: 'Start the engine', touch: 'START ENGINE', keys: 'I' },
      { action: 'Parking brake', touch: 'RELEASE BRAKE / SET BRAKE', keys: 'P' },
      { action: 'Drive & steer', touch: 'Hold FWD / REV, LEFT / RIGHT', keys: 'W / S, A / D' },
      { action: 'Brake', touch: 'Hold BRAKE', keys: 'Space' },
      { action: 'Forks up / down', touch: 'RAISE / LOWER', keys: 'R / F' },
      { action: 'Tilt mast', touch: 'BACK / FWD', keys: 'T / G' },
      { action: 'Lift or set down a load', touch: 'Tap the PICK UP / DEPOSIT bar', keys: 'E' },
      { action: 'Horn', touch: 'HORN', keys: 'H' },
      { action: 'Get out', touch: 'EXIT CAB (or the phone Back button)', keys: 'Q or Esc' },
    ],
  },
  {
    id: 'menus',
    title: 'Menus & saving',
    rows: [
      { action: 'Pause, save, settings', touch: 'Pause button, top right', keys: 'Esc' },
      { action: 'Prices, contracts, upgrades', touch: 'LEDGER, top right', keys: 'Click LEDGER' },
      { action: 'Career ladder', touch: 'Tap the LV pill', keys: 'Click the LV pill' },
      { action: 'End the day', touch: 'END SHIFT', keys: 'Click END SHIFT' },
      { action: 'Close a sheet', touch: 'X or the phone Back button', keys: 'Esc' },
      { action: 'Stuck somewhere?', touch: 'Pause → Return to Office', keys: 'Esc → Return to Office' },
    ],
  },
  {
    id: 'controller',
    title: 'Controller',
    rows: [
      { action: 'Walk & steer', touch: 'Left stick or D-pad', keys: 'Left stick or D-pad' },
      { action: 'Look around', touch: 'Right stick', keys: 'Right stick' },
      { action: 'Run', touch: 'Push the left stick to its edge, or hold LB', keys: 'Push the left stick to its edge, or hold LB' },
      { action: 'Use what you aim at', touch: 'A (or RT)', keys: 'A (or RT)' },
      { action: 'Inspect / camera', touch: 'X inspects, Y switches camera', keys: 'X inspects, Y switches camera' },
      { action: 'Hands / magnet', touch: 'Select = hands, RB = magnet', keys: 'Select = hands, RB = magnet' },
      { action: 'Forklift', touch: 'A pick up / set down, X engine, Y parking brake, LB/RB forks, LT brake, RT/Select tilt, L3 horn, B get out', keys: 'A pick up / set down, X engine, Y parking brake, LB/RB forks, LT brake, RT/Select tilt, L3 horn, B get out' },
      { action: 'Menus', touch: 'D-pad moves, A presses, B or Start goes back', keys: 'D-pad moves, A presses, B or Start goes back' },
    ],
  },
];

export interface StationHelp {
  id: string;
  name: string;
  where: string;
  takes: string;
  gives: string;
}

export const STATION_HELP: StationHelp[] = [
  {
    id: 'scale',
    name: 'Platform Scale',
    where: 'Next to the office, west side',
    takes: 'Anything you own',
    gives: 'Cash. Place scrap on the deck, then SELL at the green panel.',
  },
  {
    id: 'bins',
    name: 'Sorting Bins',
    where: 'East side, four colour bins',
    takes: 'Clean copper, aluminum, brass or steel',
    gives: "Owner's Touch: +25% on that piece when sold if you sorted it yourself (+15% if a yard hand or the conveyor did). The wrong bin or dirty scrap gets no bonus.",
  },
  {
    id: 'gate',
    name: 'Gate Bell & customers',
    where: 'South gate, amber bell',
    takes: 'Your offer',
    gives: 'A delivery lot to resell. Test it with the magnet first: sellers lie about grades.',
  },
  {
    id: 'stripper',
    name: 'Wire Stripper M-200',
    where: 'West workshop',
    takes: 'Insulated copper wire',
    gives: 'Bare bright copper (top price) and PVC waste',
  },
  {
    id: 'baler',
    name: 'Hydraulic Baler HB-40',
    where: 'North-west',
    takes: 'Aluminum cans and sheet',
    gives: 'Aluminum bales: dense, sell well, forklift-ready',
  },
  {
    id: 'vehicles',
    name: 'Vehicle intake & dismantling bay',
    where: 'East, intake post by the road',
    takes: 'A junk car you buy from a seller',
    gives: 'Parts, fluids and a shell for the crusher',
  },
  {
    id: 'crusher',
    name: 'Vehicle Crusher',
    where: 'East, behind the dismantling bay',
    takes: 'Stripped car shells',
    gives: 'Crushed cubes to sell or separate into metals',
  },
  {
    id: 'foundry',
    name: 'Foundry F-900',
    where: 'North-east',
    takes: 'Bare copper, copper pipe or aluminum',
    gives: 'Ingots: the best price per kilo in the yard',
  },
  {
    id: 'keepsakes',
    name: 'Yard Ledger keepsakes',
    where: 'LEDGER button, Keepsakes tab',
    takes: 'Lots, cars and machine output you work yourself',
    gives: 'Keepsakes for the collection. Duplicates become Ledger Stamps; any missing piece can be bought with stamps. Odds are printed in the Ledger — nothing changes them.',
  },
  {
    id: 'estate_crates',
    name: 'Estate crates',
    where: 'Yard Office, under the auction lot',
    takes: 'In-game cash, one sealed crate a day from day 2',
    gives: 'Scrap worth less than the price plus keepsake rolls. Crates are for keepsakes, not profit — the auction lot is the money play.',
  },
  {
    id: 'forklift',
    name: 'Forklift',
    where: 'Parked by the diesel tank, centre of the yard',
    takes: 'Diesel (refuel at the tank)',
    gives: 'Moves bale pallets, car cubes and ingot pallets',
  },
];

export const QUICK_TIPS: string[] = [
  'The orange beacon and the arrow on the guide card always point at your next step.',
  'Sorted, clean metal sells for 15% more. Contaminated scrap never earns the bonus.',
  'Customers over-claim: one magnet TEST can save you from paying copper prices for steel.',
  'Turn wire into bare copper and cans into bales before selling. Processed metal pays more.',
  'The day ends when you tap END SHIFT. Upkeep is paid then, and prices move overnight.',
  'The game autosaves after every sale and deal. Pause → Save Now saves on demand.',
];

/**
 * How to play, in plain language (Lane E, Dec 26). The first help tab.
 * Numbers here are the real game numbers — goalBanner.test.ts cross-checks
 * them against prestige.ts / OBJECTIVES / the guide so this copy cannot
 * quietly drift from the rules. Keep sentences short; no jargon without
 * explaining it in the same breath.
 */
export interface HowToPlaySection {
  id: 'aim' | 'loop' | 'first-shift' | 'growing' | 'legacy';
  title: string;
  lines: string[];
}

export const HOW_TO_PLAY: HowToPlaySection[] = [
  {
    id: 'aim',
    title: 'Your aim',
    lines: [
      'Buy scrap cheap, clean it up, and sell it for more. That is the whole business.',
      'Follow the goal banner on screen: it always shows your current aim and your next step.',
      'There is no timer and no losing. A bad buy just means a smaller profit that day.',
    ],
  },
  {
    id: 'loop',
    title: 'The loop, every shift',
    lines: [
      '1. Buy: ring the Gate Bell, test the delivery with the magnet, then haggle and deal.',
      '2. Clean it up: sort metal into its colour bin, strip wire, bale cans, pull car parts.',
      '3. Sell: put scrap on the Platform Scale and tap SELL. Clean, sorted metal pays more.',
      '4. Spend the profit on upgrades so each shift earns more than the last.',
      '5. End the shift when you are ready. Prices move overnight, then you go again.',
    ],
  },
  {
    id: 'first-shift',
    title: 'Your first shift',
    lines: [
      'The guide walks you through 11 short steps, one at a time. Just follow the banner.',
      'The orange beacon and the arrow always point at where the step happens.',
      'Each finished step pays a small bonus, so your first shift ends with money to spend.',
    ],
  },
  {
    id: 'growing',
    title: "Growing, and 'winning'",
    lines: [
      'Finish the 24 campaign goals in order. The banner names the current one and what follows it.',
      'Beat the sales quota to earn up to 3 stars each shift. Stars raise your Yard Rank.',
      'Selling earns XP and raises your career level, which unlocks better work.',
      'There is no final screen: a bigger, richer yard is the win, for as long as you enjoy it.',
    ],
  },
  {
    id: 'legacy',
    title: 'Legacy (prestige), in plain words',
    lines: [
      'When this yard has earned 15 shift stars, you may retire it in the Office.',
      'Retiring starts a fresh yard: cash, machines and upgrades reset to the beginning.',
      'In return, every sale pays +6% more for good, and the new yard starts with $400 extra cash on top of the usual $1,200.',
      'Each later retirement needs 5 more stars than the last and adds another +6%.',
      'It is always optional. Keep your yard as long as you like; retire only when a fresh start sounds fun.',
    ],
  },
];
