/**
 * Yard Owner Pass entitlement (one-time, non-consumable Play product
 * `yard_owner_pass`).
 *
 * Source of truth:
 *  - Android: Google Play. The native BillingManager reports every change via
 *    `window.__onBillingUpdate(json)`; a successful owned-purchases query
 *    ("restore" event while the store is available) decides ownership, so a
 *    refund removes the pass on the next resume.
 *  - The last Play answer is cached in localStorage so the pass still works
 *    offline / before Play has answered. The cache never overrides a fresh
 *    Play answer.
 *  - Browser / dev: no store. `?premium=1` mocks ownership, `?premium=0`
 *    forces it off, `?premium=store` mocks a working store (Buy grants it) for
 *    screenshots and automated tests.
 *
 * What the pass unlocks (all gated through the helpers below):
 *  1. Material Handler crane (grapple -> baler, magnet -> scale deck)
 *  2. Owner cosmetics in the customizer
 *  3. Second save slot
 *  4. QoL: auto-sort conveyor + 2x shift speed toggle
 * The free game stays fully completable; nothing here gates progression.
 */
import { create } from 'zustand';

export const PASS_PRODUCT_ID = 'yard_owner_pass';
const CACHE_KEY = 'scrapyard_entitlement_v1';

export type EntitlementSource = 'play' | 'cache' | 'mock' | 'none';
export type MockMode = 'owned' | 'not_owned' | 'store' | null;

export interface BillingUpdate {
  event: string;
  productId?: string;
  owned: boolean;
  pending: boolean;
  available: boolean;
  /** True only when native received a complete owned-purchases query from Play. */
  authoritative?: boolean;
  /** Play's localized formattedPrice; explicit null clears a stale price. */
  price?: string | null;
  message?: string;
}

export type PassMessageKey =
  | 'pass.msg.thanks'
  | 'pass.msg.pending'
  | 'pass.msg.restored'
  | 'pass.msg.pendingStill'
  | 'pass.msg.notFound'
  | 'pass.msg.cancelled'
  | 'pass.msg.unavailable'
  | 'pass.msg.storeError'
  | 'pass.msg.priceUnavailable'
  | 'pass.msg.soldInApp';

export interface EntitlementState {
  ownsPass: boolean;
  pending: boolean;
  storeAvailable: boolean;
  price: string | null;
  source: EntitlementSource;
  platform: 'android' | 'web';
  mock: MockMode;
  busy: boolean;
  /** Short player-facing status line for the store card ("Purchase cancelled"...).
   *  `messageKey` is the localized form the UI renders; `message` is its English
   *  source (tests / fallback). Raw Play debug messages are never shown. */
  message: string | null;
  messageKey: PassMessageKey | null;
}

export const PASS_FEATURES: Array<{ id: string; title: string; detail: string }> = [
  {
    id: 'handler',
    title: 'Material Handler crane',
    detail: 'A tracked grapple crane in the baler zone. Grapple mode loads loose aluminum straight into the baler; magnet mode lifts steel onto the scale.',
  },
  {
    id: 'cosmetics',
    title: "Owner's wardrobe",
    detail: "Gold hard hat, owner's vest and gold-trim gloves for your worker.",
  },
  {
    id: 'slot2',
    title: 'Second save slot',
    detail: 'Run a second yard side by side.',
  },
  {
    id: 'qol',
    title: 'Yard helpers',
    detail: 'Auto-sort conveyor for loose scrap and a 2x shift-speed toggle for machines and the clock.',
  },
];

function readCache(): boolean {
  try {
    const raw = localStorage.getItem(CACHE_KEY);
    if (!raw) return false;
    const v = JSON.parse(raw) as { ownsPass?: boolean };
    return v.ownsPass === true;
  } catch {
    return false;
  }
}

function writeCache(ownsPass: boolean) {
  try {
    if (ownsPass) localStorage.setItem(CACHE_KEY, JSON.stringify({ ownsPass: true, at: Date.now() }));
    else localStorage.removeItem(CACHE_KEY);
  } catch {
    // ignore quota / privacy mode
  }
}

export function parseMockMode(search: string): MockMode {
  try {
    const v = new URLSearchParams(search).get('premium');
    if (v === '1' || v === 'true' || v === 'owned') return 'owned';
    if (v === '0' || v === 'false') return 'not_owned';
    if (v === 'store' || v === 'mock') return 'store';
  } catch {
    // ignore
  }
  return null;
}

/** Pure reducer for a native billing update (exported for tests). */
export function applyBillingUpdate(prev: EntitlementState, u: BillingUpdate): EntitlementState {
  // Ignore updates for any other product: they must never grant/revoke the pass
  // or overwrite its price.
  if (u.productId && u.productId !== PASS_PRODUCT_ID) return prev;
  const next: EntitlementState = {
    ...prev,
    storeAvailable: u.available,
    // An explicit null (native always sends the field) clears a stale price so
    // the buy button re-gates instead of showing a price Play no longer offers.
    // A store-unavailable update also clears it: a price Play is not currently
    // offering must never stay printed/enabled, and blank prices are no price.
    price: !u.available
      ? null
      : 'price' in u
        ? u.price?.trim()
          ? u.price
          : null
        : prev.price,
    pending: u.pending,
    busy: false,
  };
  const authoritative = u.available && u.authoritative === true;
  if (authoritative) {
    next.ownsPass = u.owned;
    next.source = u.owned ? 'play' : 'none';
  } else if (u.owned) {
    // A non-authoritative event can still only ever ADD ownership.
    next.ownsPass = true;
    next.source = 'play';
  }
  const setMsg = (key: PassMessageKey | null, en: string | null) => {
    next.messageKey = key;
    next.message = en;
  };
  switch (u.event) {
    case 'purchase':
      if (u.owned) setMsg('pass.msg.thanks', 'Thanks for supporting the yard! The Yard Owner Pass is active.');
      else if (u.pending) setMsg('pass.msg.pending', 'Payment pending. The pass unlocks as soon as Google Play confirms it.');
      else setMsg(null, null);
      break;
    case 'restore':
      if (prev.busy) {
        if (u.owned) setMsg('pass.msg.restored', 'Purchase restored. The Yard Owner Pass is active.');
        else if (u.pending) setMsg('pass.msg.pendingStill', 'Payment still pending with Google Play.');
        else setMsg('pass.msg.notFound', 'No Yard Owner Pass found on this Google account.');
      }
      break;
    case 'cancelled':
      setMsg('pass.msg.cancelled', 'Purchase cancelled.');
      break;
    case 'unavailable':
      if (prev.busy) setMsg('pass.msg.unavailable', 'Google Play is not available right now.');
      break;
    case 'purchase_error':
    case 'restore_error':
    case 'product_error':
      // Never surface Play's raw debugMessage to players.
      if (prev.busy || u.event !== 'product_error') setMsg('pass.msg.storeError', 'Store error. Please try again.');
      break;
    default:
      break;
  }
  return next;
}

/* ---- Gates (pure) ---- */

/** Buy stays disabled until Play returns its localized price (no fallback
 *  price is ever printed). `mockPurchaseAllowed` is only the explicit browser
 *  mock / dev build, where the grant is a labelled test purchase. */
export function isPassBuyDisabled(
  s: Pick<EntitlementState, 'busy' | 'pending' | 'price'>,
  mockPurchaseAllowed = false
): boolean {
  return s.busy || s.pending || (!s.price && !mockPurchaseAllowed);
}

export function canUseSaveSlot(slot: 1 | 2, ownsPass: boolean): boolean {
  return slot === 1 || ownsPass;
}

export function effectiveSimSpeed(settings: { doubleSpeed?: boolean }, ownsPass: boolean): 1 | 2 {
  return ownsPass && settings.doubleSpeed ? 2 : 1;
}

export function autoSortActive(settings: { autoSort?: boolean }, ownsPass: boolean): boolean {
  return ownsPass && Boolean(settings.autoSort);
}

/* ---- Store ---- */

function initialState(): EntitlementState {
  const isAndroid =
    typeof window !== 'undefined' &&
    Boolean(window.AndroidBridge && window.AndroidBridge.getPlatform?.() === 'android');
  const mock = typeof window !== 'undefined' && !isAndroid ? parseMockMode(window.location.search) : null;
  const cached = mock === 'not_owned' ? false : readCache();
  const ownsPass = mock === 'owned' ? true : cached;
  return {
    ownsPass,
    pending: false,
    storeAvailable: mock === 'store' || mock === 'owned',
    // No hard-coded price on any platform: only Play's localized price prints.
    price: null,
    source: mock === 'owned' ? 'mock' : ownsPass ? 'cache' : 'none',
    platform: isAndroid ? 'android' : 'web',
    mock,
    busy: false,
    message: null,
    messageKey: null,
  };
}

export const useEntitlements = create<EntitlementState>(() => initialState());

export function hasYardOwnerPass(): boolean {
  return useEntitlements.getState().ownsPass;
}

let installed = false;

/** Wire the native callback and ask Play for the current state. Safe to call twice. */
export function initEntitlements(): void {
  if (installed || typeof window === 'undefined') return;
  installed = true;
  const s = useEntitlements.getState();
  if (s.mock === 'not_owned') writeCache(false);
  if (s.platform !== 'android') return;

  window.__onBillingUpdate = (json: string) => {
    try {
      const u = JSON.parse(json) as BillingUpdate;
      const prev = useEntitlements.getState();
      const next = applyBillingUpdate(prev, u);
      useEntitlements.setState(next);
      if (next.source === 'play' || (u.available && u.event === 'restore')) writeCache(next.ownsPass);
    } catch {
      // ignore malformed payloads
    }
  };
  try {
    const raw = window.AndroidBridge?.billingState?.();
    if (raw) window.__onBillingUpdate(raw);
  } catch {
    // bridge missing on old builds
  }
}

export function purchaseYardOwnerPass(): void {
  const s = useEntitlements.getState();
  if (s.ownsPass || s.busy || s.pending) return;
  if (s.platform === 'android') {
    // Price gate (defense in depth under the disabled button): never launch
    // Play's flow until Play itself has returned the real localized price.
    if (!s.price || !s.storeAvailable) {
      useEntitlements.setState({
        messageKey: 'pass.msg.priceUnavailable',
        message: 'Price unavailable right now. Check your connection and try again.',
      });
      window.AndroidBridge?.billingRestore?.();
      return;
    }
    useEntitlements.setState({ busy: true, message: null, messageKey: null });
    window.AndroidBridge?.billingPurchase?.();
    // Safety net: never leave the button spinning if Play never answers.
    window.setTimeout(() => {
      if (useEntitlements.getState().busy) useEntitlements.setState({ busy: false });
    }, 20000);
    return;
  }
  if (s.mock === 'store' || import.meta.env.DEV) {
    writeCache(true);
    useEntitlements.setState({
      ownsPass: true,
      source: 'mock',
      message: 'Test purchase complete (browser mock). The Yard Owner Pass is active.',
      messageKey: null,
    });
    return;
  }
  useEntitlements.setState({
    message: 'The Yard Owner Pass is sold through Google Play in the Android app.',
    messageKey: 'pass.msg.soldInApp',
  });
}

export function restoreYardOwnerPass(): void {
  const s = useEntitlements.getState();
  if (s.platform === 'android') {
    if (s.busy) return;
    useEntitlements.setState({ busy: true, message: null, messageKey: null });
    window.AndroidBridge?.billingRestore?.();
    window.setTimeout(() => {
      if (useEntitlements.getState().busy) useEntitlements.setState({ busy: false });
    }, 20000);
    return;
  }
  const owns = s.mock === 'owned' || readCache();
  useEntitlements.setState({
    ownsPass: owns,
    source: owns ? (s.mock === 'owned' ? 'mock' : 'cache') : 'none',
    message: owns ? 'Purchase restored. The Yard Owner Pass is active.' : 'No Yard Owner Pass found.',
    messageKey: owns ? 'pass.msg.restored' : 'pass.msg.notFound',
  });
}
