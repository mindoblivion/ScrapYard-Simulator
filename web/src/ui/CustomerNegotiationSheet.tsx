import { useEffect, useMemo, useState } from 'react';
import {
  AlertTriangle,
  CheckCircle2,
  Eye,
  Magnet,
  Scale,
  X,
} from 'lucide-react';
import {
  MATERIAL_REGISTRY,
  computeEffectiveItemResaleValue,
  computeMaterialSpotPrice,
} from '../sim/materials';
import {
  findContractOpportunityForGrade,
  getMarketTrendBadge,
} from '../sim/simulatorSystems';
import { useT } from '../i18n/strings';
import { useGameStore } from '../sim/store';
import { guardSpend } from './spendConfirm';
import { AnimatedSheet } from './AnimatedSheet';
import { fmtKg } from './units';
import { sellerThoughtKind } from '../sim/sellerThoughts';
import { getCustomerMemory } from '../sim/customerMemory';

export function CustomerNegotiationSheet() {
  const t = useT();
  const open = useGameStore((s) => s.negotiationModalOpen);
  const customer = useGameStore((s) => s.activeCustomer);
  const items = useGameStore((s) => s.items);
  const cash = useGameStore((s) => s.cash);
  const marketMultipliers = useGameStore((s) => s.marketMultipliers);
  const contracts = useGameStore((s) => s.contracts);
  const customerMemory = useGameStore((s) => s.customerMemory);
  const weather = useGameStore((s) => s.weather);

  const setNegotiationModalOpen = useGameStore((s) => s.setNegotiationModalOpen);
  const submitCustomerOffer = useGameStore((s) => s.submitCustomerOffer);
  const acceptCustomerAsking = useGameStore((s) => s.acceptCustomerAsking);
  const declineCustomer = useGameStore((s) => s.declineCustomer);

  const activeAsk = customer
    ? (customer.currentCounterPrice ?? customer.askingPrice)
    : 0;

  const [offerInput, setOfferInput] = useState<number>(activeAsk);

  useEffect(() => {
    if (customer) {
      const targetAsk = customer.currentCounterPrice ?? customer.askingPrice;
      const suggested = Math.max(1, Math.round(targetAsk * 0.85 * 100) / 100);
      setOfferInput(Math.min(cash, suggested));
    }
  }, [customer?.id, customer?.currentCounterPrice, customer?.askingPrice, cash, customer]);

  const inspectionSummary = useMemo(() => {
    if (!customer) {
      return {
        magnetDone: 0,
        visualDone: 0,
        weighedDone: 0,
        revealedEstValue: 0,
        hasWarning: false,
      };
    }

    let magnetDone = 0;
    let visualDone = 0;
    let weighedDone = 0;
    let revealedEstValue = 0;
    let hasWarning = false;

    for (const spec of customer.items) {
      const worldItem = items.find((i) => i.id === spec.itemId);
      const isWeighed = worldItem?.zone === 'scale';
      if (isWeighed) weighedDone += 1;
      if (spec.magnetChecked) magnetDone += 1;
      if (spec.visualChecked) visualDone += 1;

      const discoveredIron =
        spec.magnetChecked && spec.contaminationType === 'iron_core';
      const discoveredContam = spec.visualChecked ? spec.contaminationRate : 0;

      if (discoveredIron || (spec.visualChecked && spec.contaminationRate > 0.05)) {
        hasWarning = true;
      }

      if (discoveredIron) {
        revealedEstValue += computeEffectiveItemResaleValue(
          'ferrous_steel',
          spec.weightKg,
          marketMultipliers,
          { contaminationRate: discoveredContam }
        );
      } else {
        const assumedGrade = spec.claimedGrade;
        revealedEstValue += computeMaterialSpotPrice(assumedGrade, marketMultipliers) *
          spec.weightKg *
          (1 - discoveredContam);
      }
    }

    return {
      magnetDone,
      visualDone,
      weighedDone,
      revealedEstValue: Math.round(revealedEstValue * 100) / 100,
      hasWarning,
    };
  }, [customer, items, marketMultipliers]);

  return (
    <AnimatedSheet
      open={Boolean(open && customer)}
      sheetClassName="negotiation-sheet"
      renderContent={() => {
        if (!customer) return null;
        const canAffordAsk = cash >= activeAsk;
        const maxOffer = Math.max(1, Math.floor(Math.min(cash, activeAsk * 1.1) * 100) / 100);
        const minOffer = Math.max(1, (customer.lastPlayerOffer ?? 0) + 0.5);
        const estMargin = Math.round((inspectionSummary.revealedEstValue - offerInput) * 100) / 100;

        const adjustOffer = (delta: number) => {
          const next = Math.max(1, Math.min(cash, Math.round((offerInput + delta) * 100) / 100));
          setOfferInput(next);
        };

        return (
          <>
        <div className="modal-header">
          <div>
            <div className="customer-badge-row">
              <span
                className="personality-pill"
                style={{ backgroundColor: customer.jacketColor }}
              >
                {customer.personalityLabel}
              </span>
              <span className="patience-pill tabular">
                {t('cust.patience', { p: customer.patience, max: customer.maxRounds })}
              </span>
              <span
                className={`loyalty-pill tabular${customer.isReturning ? ' returning' : ''}`}
                data-testid="cust-loyalty"
              >
                {customer.isReturning
                  ? t('cust.loyaltyPill', {
                      loyalty: Math.round(customer.loyalty),
                      visits: customer.visitCount,
                    })
                  : t('cust.firstVisit')}
              </span>
            </div>
            <h2>{customer.name}</h2>
            <p className="modal-sub">
              {customer.deliveryLabel} · {customer.claimedSummary}
            </p>
          </div>
          <button
            type="button"
            className="modal-close-btn"
            onClick={() => setNegotiationModalOpen(false)}
            aria-label={t('cust.closeAria')}
          >
            <X size={20} />
          </button>
        </div>

        <div className="dialogue-box">{customer.dialogue}</div>

        <div
          className="seller-thought"
          data-testid="cust-thought"
          style={{
            padding: '8px 12px',
            borderRadius: 10,
            background: '#11161b',
            border: '1px dashed var(--panel-border)',
            marginBottom: 12,
            fontSize: 'calc(12px * var(--text-scale, 1))',
            color: '#cbd5e1',
          }}
        >
          <span style={{ fontWeight: 800, letterSpacing: '0.05em', color: 'var(--amber)' }}>
            {t('cust.thoughtLabel')}
          </span>{' '}
          <em>
            {t(
              `cust.thought.${sellerThoughtKind({
                personality: customer.personality,
                loyalty: customer.loyalty,
                visitCount: customer.visitCount,
                lastOutcome:
                  getCustomerMemory(customerMemory, customer.name)?.lastOutcome ?? null,
                weatherKind: weather.kind,
                yardPieceCount: items.length,
              })}` as never
            )}
          </em>
        </div>

        {/* Inspection Progress & Findings */}
        <div className="inspect-summary-bar">
          <div className="inspect-chip">
            <Magnet size={14} />
            <span className="tabular">
              {t('cust.magnetCount', {
                done: inspectionSummary.magnetDone,
                total: customer.items.length,
              })}
            </span>
          </div>
          <div className="inspect-chip">
            <Eye size={14} />
            <span className="tabular">
              {t('cust.visualCount', {
                done: inspectionSummary.visualDone,
                total: customer.items.length,
              })}
            </span>
          </div>
          <div className="inspect-chip">
            <Scale size={14} />
            <span className="tabular">
              {t('cust.scaledCount', {
                done: inspectionSummary.weighedDone,
                total: customer.items.length,
              })}
            </span>
          </div>
        </div>

        <div className="delivery-items-list">
          {customer.items.map((spec) => {
            const worldItem = items.find((i) => i.id === spec.itemId);
            const scaled = worldItem?.zone === 'scale';
            const discoveredIron =
              spec.magnetChecked && spec.contaminationType === 'iron_core';
            const effectiveGrade = discoveredIron ? 'ferrous_steel' : spec.claimedGrade;
            const trend = getMarketTrendBadge(effectiveGrade, marketMultipliers);
            const contractOpp = findContractOpportunityForGrade(effectiveGrade, contracts);
            return (
              <div key={spec.itemId} className="delivery-item-row">
                <div className="delivery-item-main">
                  <strong>
                    {t('cust.claimed', {
                      label: MATERIAL_REGISTRY[spec.claimedGrade].shortLabel,
                    })}
                    {trend.label && (
                      <span className={`trend-badge ${trend.status}`}>{trend.label}</span>
                    )}
                    {contractOpp && (
                      <span className="trend-badge hot">
                        {t(contractOpp.viaProcessing ? 'order.processBadge' : 'order.badge', {
                          bonus: contractOpp.contract.bonusPct,
                        })}
                      </span>
                    )}
                  </strong>
                  <span className="tabular">
                    {scaled
                      ? t('cust.scaledWeight', { weight: fmtKg(spec.weightKg, 1) })
                      : t('cust.unweighed')}
                  </span>
                </div>
                <div className="delivery-item-clues">
                  {spec.magnetChecked ? (
                    <span
                      className={
                        spec.magnetResult === 'magnetic' &&
                        spec.claimedGrade !== 'ferrous_steel'
                          ? 'clue-warn'
                          : 'clue-ok'
                      }
                    >
                      {spec.magnetResult === 'magnetic'
                        ? t('cust.magnetSnaps')
                        : t('cust.magnetClear')}
                    </span>
                  ) : (
                    <span className="clue-muted">{t('cust.magnetUntested')}</span>
                  )}
                  {spec.visualChecked ? (
                    <span
                      className={
                        spec.contaminationRate > 0.05 ||
                        spec.contaminationType === 'iron_core'
                          ? 'clue-warn'
                          : 'clue-ok'
                      }
                    >
                      {spec.visualFinding}
                    </span>
                  ) : (
                    <span className="clue-muted">{t('cust.visualUntested')}</span>
                  )}
                </div>
              </div>
            );
          })}
        </div>

        <div className="valuation-banner">
          <div>
            <span className="stat-label">{t('cust.estResale')}</span>
            <strong className="tabular">
              ${inspectionSummary.revealedEstValue.toFixed(2)}
            </strong>
          </div>
          <div className="ask-box">
            <span className="stat-label">
              {customer.currentCounterPrice ? t('cust.counteroffer') : t('cust.askingPrice')}
            </span>
            <strong className="tabular">${activeAsk.toFixed(2)}</strong>
          </div>
        </div>

        {inspectionSummary.hasWarning && (
          <div className="warning-strip">
            <AlertTriangle size={15} />
            <span>{t('cust.warningContam')}</span>
          </div>
        )}

        {/* Offer Builder */}
        <div className="offer-controls">
          <div className="offer-header">
            <span>{t('cust.yourOffer')}</span>
            <div style={{ display: 'flex', alignItems: 'baseline', gap: 10 }}>
              <span
                className={`tabular ${estMargin >= 0 ? 'trend-up' : 'trend-down'}`}
                data-testid="cust-est-margin"
                style={{ fontWeight: 700 }}
              >
                {t('cust.estMargin')}: {estMargin >= 0 ? '+' : '-'}${Math.abs(estMargin).toFixed(2)}
              </span>
              <strong className="tabular">${offerInput.toFixed(2)}</strong>
            </div>
          </div>
          <input
            type="range"
            min={Math.min(minOffer, maxOffer)}
            max={Math.max(minOffer, maxOffer)}
            step={0.5}
            value={offerInput}
            onChange={(e) => setOfferInput(Number(e.target.value))}
            aria-label={t('cust.yourOffer')}
          />
          <div className="stepper-row">
            <button type="button" className="step-btn" aria-label={t('cust.adjustOffer', { amount: '-$5' })} onClick={() => adjustOffer(-5)}>
              -$5
            </button>
            <button type="button" className="step-btn" aria-label={t('cust.adjustOffer', { amount: '-$1' })} onClick={() => adjustOffer(-1)}>
              -$1
            </button>
            <button type="button" className="step-btn" aria-label={t('cust.adjustOffer', { amount: '+$1' })} onClick={() => adjustOffer(1)}>
              +$1
            </button>
            <button type="button" className="step-btn" aria-label={t('cust.adjustOffer', { amount: '+$5' })} onClick={() => adjustOffer(5)}>
              +$5
            </button>
          </div>
        </div>

        <div className="negotiation-actions">
          <button
            type="button"
            className="menu-btn primary"
            onClick={() => guardSpend(offerInput, 'other', t('spend.item.scrapOffer'), () => submitCustomerOffer(offerInput))}
            disabled={cash < 1}
          >
            <span>{t('cust.offerBtn', { amount: offerInput.toFixed(2) })}</span>
          </button>
          <button
            type="button"
            className="menu-btn accept-btn"
            onClick={() => guardSpend(activeAsk, 'other', t('spend.item.scrap'), () => acceptCustomerAsking())}
            disabled={!canAffordAsk}
          >
            <CheckCircle2 size={16} />
            <span>{t('cust.buyBtn', { amount: activeAsk.toFixed(2) })}</span>
          </button>
          <button
            type="button"
            className="menu-btn"
            onClick={() => setNegotiationModalOpen(false)}
          >
            <span>{t('cust.inspectMore')}</span>
          </button>
          <button
            type="button"
            className="menu-btn danger"
            onClick={declineCustomer}
          >
            <span>{t('cust.decline')}</span>
          </button>
        </div>
          </>
        );
      }}
    />
  );
}
