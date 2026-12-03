import { useEffect, useRef } from 'react';
import { GameCanvas } from './scene/GameCanvas';
import { TouchHud } from './ui/TouchHud';
import { CharacterCustomizer } from './ui/CharacterCustomizer';
import { YardModals } from './ui/YardModals';
import { CustomerNegotiationSheet } from './ui/CustomerNegotiationSheet';
import { WireStripperSheet } from './ui/WireStripperSheet';
import { HydraulicBalerSheet } from './ui/HydraulicBalerSheet';
import { VehicleSheet } from './ui/VehicleSheet';
import { VehicleCrusherSheet } from './ui/VehicleCrusherSheet';
import { FoundrySheet } from './ui/FoundrySheet';
import { CareerSheet } from './ui/CareerSheet';
import { HelpSheet } from './ui/HelpSheet';
import { useGameStore } from './sim/store';

export function App() {
  const initialized = useGameStore((s) => s.initialized);
  const hydrateFromSave = useGameStore((s) => s.hydrateFromSave);
  const dropPointRef = useRef<[number, number, number] | null>(null);

  useEffect(() => {
    void hydrateFromSave();
  }, [hydrateFromSave]);

  useEffect(() => {
    window.__onHostBackPressed = () => {
      const s = useGameStore.getState();
      if (s.helpOpen) {
        s.setHelpOpen(false);
        return;
      }
      if (s.forklift.isMounted) {
        s.dismountForklift();
        return;
      }
      if (s.customizerOpen) {
        s.setCustomizerOpen(false);
        return;
      }
      if (s.foundryModalOpen) {
        s.setFoundryModalOpen(false);
        return;
      }
      if (s.careerModalOpen) {
        s.setCareerModalOpen(false);
        return;
      }
      if (s.vehicleCrusherModalOpen) {
        s.setVehicleCrusherModalOpen(false);
        return;
      }
      if (s.vehicleModalOpen) {
        s.setVehicleModalOpen(false);
        return;
      }
      if (s.balerModalOpen) {
        s.setBalerModalOpen(false);
        return;
      }
      if (s.stripperModalOpen) {
        s.setStripperModalOpen(false);
        return;
      }
      if (s.negotiationModalOpen) {
        s.setNegotiationModalOpen(false);
        return;
      }
      if (s.endOfDayModalOpen) {
        s.startNextShift();
        return;
      }
      if (s.ledgerModalOpen) {
        s.setLedgerModalOpen(false);
        return;
      }
      if (s.pauseMenuOpen) {
        s.setPauseMenuOpen(false);
        return;
      }
      s.setPauseMenuOpen(true);
    };
    return () => {
      window.__onHostBackPressed = undefined;
    };
  }, []);

  if (!initialized) {
    return (
      <div className="context-lost-banner">
        Loading Scrap Yard Simulator...
      </div>
    );
  }

  return (
    <main className="app-shell">
      <GameCanvas dropPointRef={dropPointRef} />
      <TouchHud dropPointRef={dropPointRef} />
      <CustomerNegotiationSheet />
      <WireStripperSheet />
      <HydraulicBalerSheet />
      <VehicleSheet />
      <VehicleCrusherSheet />
      <FoundrySheet />
      <CareerSheet />
      <HelpSheet />
      <YardModals />
      <CharacterCustomizer />
    </main>
  );
}
export default App;
