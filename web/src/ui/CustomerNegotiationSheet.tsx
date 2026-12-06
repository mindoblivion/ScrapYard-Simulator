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
import { useGameStore } from '../sim/store';
import { AnimatedSheet } from './AnimatedSheet';
import { fmtKg } from './units';

export function CustomerNegotiationSheet() {
  const open = useGameStore((s) => s.negotiationModalOpen);
  const customer = useGameStore((s) => s.activeCustomer);
  const items = useGameStore((s) => s.items);
  const cash = useGameStore((s) => s.cash);
  const marketMultipliers = useGameStore((s) => s.marketMultipliers);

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
                PATIENCE {customer.patience}/{customer.maxRounds}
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
            aria-label="Inspect more in yard"
          >
            <X size={20} />
          </button>
        </div>

        <div className="dialogue-box">{customer.dialogue}</div>

        {/* Inspection Progress & Findings */}
        <div className="inspect-summary-bar">
          <div className="inspect-chip">
            <Magnet size={14} />
            <span className="tabular">
              Magnet {inspectionSummary.magnetDone}/{customer.items.length}
            </span>
          </div>
          <div className="inspect-chip">
            <Eye size={14} />
            <span className="tabular">
              Visual {inspectionSummary.visualDone}/{customer.items.length}
            </span>
          </div>
          <div className="inspect-chip">
            <Scale size={14} />
            <span className="tabular">
              Scaled {inspectionSummary.weighedDone}/{customer.items.length}
            </span>
          </div>
        </div>

        <div className="delivery-items-list">
          {customer.items.map((spec) => {
            const worldItem = items.find((i) => i.id === spec.itemId);
            const scaled = worldItem?.zone === 'scale';
            return (
              <div key={spec.itemId} className="delivery-item-row">
                <div className="delivery-item-main">
                  <strong>
                    Claimed: {MATERIAL_REGISTRY[spec.claimedGrade].shortLabel}
                  </strong>
                  <span className="tabular">
                    {scaled
                      ? `Scaled: ${fmtKg(spec.weightKg, 1)}`
                      : 'Unweighed (on pad)'}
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
                        ? 'Magnet: SNAPS (Ferrous!)'
                        : 'Magnet: Non-Ferrous'}
                    </span>
                  ) : (
                    <span className="clue-muted">Magnet: Untested</span>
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
                    <span className="clue-muted">Visual: Not inspected</span>
                  )}
                </div>
              </div>
            );
          })}
        </div>

        <div className="valuation-banner">
          <div>
            <span className="stat-label">EST. RESALE (BASED ON CHECKS)</span>
            <strong className="tabular">
              ${inspectionSummary.revealedEstValue.toFixed(2)}
            </strong>
          </div>
          <div className="ask-box">
            <span className="stat-label">
              {customer.currentCounterPrice ? 'COUNTEROFFER' : 'ASKING PRICE'}
            </span>
            <strong className="tabular">${activeAsk.toFixed(2)}</strong>
          </div>
        </div>

        {inspectionSummary.hasWarning && (
          <div className="warning-strip">
            <AlertTriangle size={15} />
            <span>Contamination or hidden iron detected — bid lower or walk away!</span>
          </div>
        )}

        {/* Offer Builder */}
        <div className="offer-controls">
          <div className="offer-header">
            <span>YOUR OFFER</span>
            <strong className="tabular">${offerInput.toFixed(2)}</strong>
          </div>
          <input
            type="range"
            min={Math.min(minOffer, maxOffer)}
            max={Math.max(minOffer, maxOffer)}
            step={0.5}
            value={offerInput}
            onChange={(e) => setOfferInput(Number(e.target.value))}
          />
          <div className="stepper-row">
            <button type="button" className="step-btn" onClick={() => adjustOffer(-5)}>
              -$5
            </button>
            <button type="button" className="step-btn" onClick={() => adjustOffer(-1)}>
              -$1
            </button>
            <button type="button" className="step-btn" onClick={() => adjustOffer(1)}>
              +$1
            </button>
            <button type="button" className="step-btn" onClick={() => adjustOffer(5)}>
              +$5
            </button>
          </div>
        </div>

        <div className="negotiation-actions">
          <button
            type="button"
            className="menu-btn primary"
            onClick={() => submitCustomerOffer(offerInput)}
            disabled={cash < 1}
          >
            <span>Offer ${offerInput.toFixed(2)}</span>
          </button>
          <button
            type="button"
            className="menu-btn accept-btn"
            onClick={acceptCustomerAsking}
            disabled={!canAffordAsk}
          >
            <CheckCircle2 size={16} />
            <span>Buy ${activeAsk.toFixed(2)}</span>
          </button>
          <button
            type="button"
            className="menu-btn"
            onClick={() => setNegotiationModalOpen(false)}
          >
            <span>Inspect More</span>
          </button>
          <button
            type="button"
            className="menu-btn danger"
            onClick={declineCustomer}
          >
            <span>Decline</span>
          </button>
        </div>
          </>
        );
      }}
    />
  );
}
