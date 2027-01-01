import React from 'react';
import type { ReactNode } from 'react';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { renderToStaticMarkup } from 'react-dom/server';
import { PresenceContext } from 'framer-motion';
import { PresenceLayer } from '../PresenceLayer';
import { CustomerNegotiationSheet } from '../CustomerNegotiationSheet';
import { YardModals } from '../YardModals';
import { PassStoreSheet } from '../PassStoreSheet';
import { TitleScreen } from '../TitleScreen';
import { generateCustomerDelivery } from '../../sim/customers';
import { useGameStore } from '../../sim/store';
import { END_SHIFT_CONFIRM_MS, endShiftTapDecision } from '../../sim/simulatorSystems';

vi.mock('framer-motion', async () => {
  const actual = await vi.importActual<typeof import('framer-motion')>('framer-motion');
  return {
    ...actual,
    AnimatePresence: ({ children }: { children?: ReactNode }) => children ?? null,
  };
});

function render(isPresent: boolean) {
  return renderToStaticMarkup(
    <PresenceContext.Provider
      value={{
        id: 'test',
        isPresent,
        initial: false,
        custom: undefined,
        register: () => () => {},
        onExitComplete: () => {},
      }}
    >
      <PresenceLayer className="modal-backdrop" style={{ zIndex: 30 }}>
        <button type="button">Resume</button>
      </PresenceLayer>
    </PresenceContext.Provider>
  );
}

describe('PresenceLayer: a closing backdrop never swallows the next tap', () => {
  it('an open layer takes taps as usual', () => {
    const html = render(true);
    expect(html).not.toContain('data-exiting');
    expect(html).not.toContain('pointer-events:none');
  });

  it('a layer that is animating out turns pointer events off at once', () => {
    const html = render(false);
    expect(html).toContain('data-exiting="true"');
    expect(html).toContain('pointer-events:none');
    expect(html).toContain('z-index:30');
  });
});

describe('END SHIFT two-tap confirm', () => {
  it('first tap arms, a second tap inside the window ends the shift', () => {
    expect(endShiftTapDecision(null, 1000, 200)).toBe('arm');
    expect(endShiftTapDecision(1000, 1000 + END_SHIFT_CONFIRM_MS - 1, 200)).toBe('end');
  });
  it('a late second tap re-arms instead of ending', () => {
    expect(endShiftTapDecision(1000, 1000 + END_SHIFT_CONFIRM_MS + 1, 200)).toBe('arm');
  });
  it('with the clock run out, one tap ends the shift', () => {
    expect(endShiftTapDecision(null, 5, 0)).toBe('end');
  });
});

describe('Priority UI sheets render new controls & translations cleanly', () => {
  beforeEach(async () => {
    await useGameStore.getState().resetNewGame();
    vi.spyOn(React, 'useSyncExternalStore').mockImplementation((_sub, getSnapshot) => getSnapshot());
  });

  afterEach(() => {
    vi.restoreAllMocks();
    vi.unstubAllGlobals();
  });

  it('renders live offer margin feedback inside CustomerNegotiationSheet', () => {
    const mults = useGameStore.getState().marketMultipliers;
    const { customer, worldItems } = generateCustomerDelivery(1, 5, mults, 'regular');
    useGameStore.setState({
      activeCustomer: customer,
      items: worldItems,
      negotiationModalOpen: true,
    });

    const html = renderToStaticMarkup(<CustomerNegotiationSheet />);
    expect(html).toContain('data-testid="cust-est-margin"');
    expect(html).toContain('EST. MARGIN AT OFFER');
    // A seller the yard has never met shows the first-visit loyalty pill.
    expect(html).toContain('data-testid="cust-loyalty"');
    expect(html).toContain('FIRST VISIT');

    useGameStore.setState({
      activeCustomer: { ...customer, loyalty: 74, visitCount: 3, isReturning: true },
    });
    const returningHtml = renderToStaticMarkup(<CustomerNegotiationSheet />);
    expect(returningHtml).toContain('LOYALTY 74 · VISIT 3');
  });

  it('renders EOD streak/new-record strip, contract overlap, and Ledger Hot & Orders filter', () => {
    useGameStore.setState((s) => ({
      endOfDayModalOpen: true,
      endOfDaySummary: {
        dayCompleted: 2,
        grossSales: 820,
        scrapPurchases: 200,
        vehiclePurchases: 0,
        operatingExpenses: 25,
        upkeepCharged: 65,
        netProfit: 530,
        kgSold: 140,
        contractsCompleted: 1,
        forecast: [{ grade: 'copper_ingot', deltaPct: 18, headline: 'Copper up' }],
        profitableStreak: 3,
        bestShiftProfit: 530,
        isNewBestProfit: true,
      },
      contracts: [
        {
          id: 'ctr_cu',
          buyerName: 'Phoenix Mill',
          title: 'Copper Ingots',
          targetGrade: 'copper_ingot',
          targetKg: 40,
          deliveredKg: 0,
          bonusPct: 28,
          repReward: 10,
          daysLeft: 2,
          completed: false,
        },
      ],
      settings: { ...s.settings, language: 'en' },
    }));

    const eodHtml = renderToStaticMarkup(<YardModals />);
    expect(eodHtml).toContain('data-testid="eod-records"');
    expect(eodHtml).toContain('PROFIT STREAK: 3');
    expect(eodHtml).toContain('BEST SHIFT: $530');
    expect(eodHtml).toContain('NEW RECORD');
    expect(eodHtml).toContain('Active Mill Order (+28%)');

    useGameStore.setState({ endOfDayModalOpen: false, ledgerModalOpen: true });
    const ledgerHtml = renderToStaticMarkup(<YardModals />);
    expect(ledgerHtml).toContain('data-testid="price-filter-all"');
    expect(ledgerHtml).toContain('data-testid="price-filter-priority"');
    expect(ledgerHtml).toContain('Hot &amp; Orders');
  });

  it('renders PassStoreSheet in Spanish when language is set to es', () => {
    useGameStore.setState((s) => ({
      passStoreOpen: true,
      passStoreSource: 'pause',
      settings: { ...s.settings, language: 'es' },
    }));

    const html = renderToStaticMarkup(<PassStoreSheet />);
    expect(html).toContain('PASE DE DUEÑO');
    expect(html).toContain('Restaurar compras');
    expect(html).toContain('Grúa manipuladora');
  });

  it('hides Yard Owner Pass purchase UI from the Amazon store', () => {
    vi.stubGlobal('window', {
      AndroidBridge: { getPlatform: () => 'android', getStore: () => 'amazon' },
    });
    useGameStore.setState({ passStoreOpen: true, passStoreSource: 'pause' });
    expect(renderToStaticMarkup(<PassStoreSheet />)).toBe('');
    expect(renderToStaticMarkup(<TitleScreen />)).not.toContain('data-testid="title-pass"');
  });
});
