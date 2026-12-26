import { replaceAudioBus } from "./audioBus";

/** Linear 0..1 slider -> perceptual gain. */
export function sliderToGain(v: number): number {
  const c = Number.isFinite(v) ? Math.max(0, Math.min(1, v)) : 0;
  return c * c;
}

/** Delayed SFX callbacks must not enqueue sounds while the host is backgrounded. */
export function canPlayAudio(enabled: boolean, suspendedByHost: boolean, sfxVolume: number = 1): boolean {
  return enabled && !suspendedByHost && sliderToGain(sfxVolume) > 0;
}

/** Rebuild output buses only when hostPause actually suspended the engine. */
export function shouldReplaceAudioBusesOnResume(wasSuspendedByHost: boolean): boolean {
  return wasSuspendedByHost;
}

/** A delayed SFX callback is valid only in the audio lifecycle generation that scheduled it. */
export function shouldPlayDelayedAudio(
  scheduledGeneration: number,
  currentGeneration: number,
  enabled: boolean,
  suspendedByHost: boolean,
  sfxVolume: number = 1,
): boolean {
  return scheduledGeneration === currentGeneration && canPlayAudio(enabled, suspendedByHost, sfxVolume);
}

class IndustrialAudioEngine {
  private ctx: AudioContext | null = null;
  private enabled = true;
  private sfxVolume = 0.85;
  private musicVolume = 0.45;
  private masterVolume = 1;
  private ambientVolume = 0.6;
  private muteInBackground = true;
  private sfxBus: GainNode | null = null;
  private musicBus: GainNode | null = null;
  private ambientBus: GainNode | null = null;
  private musicStarted = false;
  private musicTimer: number | null = null;
  private musicScene: 'title' | 'gameplay' = 'gameplay';
  private musicStep = 0;
  private suspendedByHost = false;
  private sfxGeneration = 0;

  setEnabled(enabled: boolean) {
    if (this.enabled && !enabled) this.sfxGeneration += 1;
    this.enabled = enabled;
    this.updateBuses();
  }

  /** Master switch, master gain and the per-bus sliders from settings. */
  applySettings(s: {
    soundEnabled: boolean;
    sfxVolume?: number;
    musicVolume?: number;
    masterVolume?: number;
    ambientVolume?: number;
    muteInBackground?: boolean;
  }) {
    if (this.enabled && !s.soundEnabled) this.sfxGeneration += 1;
    const wasSfxAudible = sliderToGain(this.sfxVolume) > 0;
    this.enabled = s.soundEnabled;
    if (typeof s.sfxVolume === 'number') this.sfxVolume = s.sfxVolume;
    if (wasSfxAudible && sliderToGain(this.sfxVolume) === 0) this.sfxGeneration += 1;
    if (typeof s.musicVolume === 'number') this.musicVolume = s.musicVolume;
    if (typeof s.masterVolume === 'number') this.masterVolume = s.masterVolume;
    if (typeof s.ambientVolume === 'number') this.ambientVolume = s.ambientVolume;
    if (typeof s.muteInBackground === 'boolean') this.muteInBackground = s.muteInBackground;
    this.updateBuses();
  }

  /** Effective gains (0..1) per bus after the master switch and master slider. Pure for tests. */
  busGains() {
    const m = this.enabled ? sliderToGain(this.masterVolume) : 0;
    return {
      sfx: m * sliderToGain(this.sfxVolume),
      music: m * sliderToGain(this.musicVolume) * 0.5,
      ambient: m * sliderToGain(this.ambientVolume) * 0.5,
    };
  }

  private updateBuses() {
    if (!this.ctx) return;
    const now = this.ctx.currentTime;
    const g = this.busGains();
    const hostGain = this.suspendedByHost ? 0 : 1;
    this.sfxBus?.gain.setTargetAtTime(g.sfx * hostGain, now, 0.05);
    this.musicBus?.gain.setTargetAtTime(g.music * hostGain, now, 0.4);
    this.ambientBus?.gain.setTargetAtTime(g.ambient * hostGain, now, 0.4);
    if (g.music > 0 || g.ambient > 0) this.startMusic();
  }

  /** Host (Android) went to background: silence everything until resume (unless the player turned that off). */
  hostPause() {
    if (!this.muteInBackground) return;
    this.suspendedByHost = true;
    this.sfxGeneration += 1;
    const now = this.ctx?.currentTime ?? 0;
    // Silence current buses immediately. Their scheduled oscillator nodes will
    // be detached when the host returns, rather than replaying frozen notes.
    this.sfxBus?.gain.setValueAtTime(0, now);
    this.musicBus?.gain.setValueAtTime(0, now);
    this.ambientBus?.gain.setValueAtTime(0, now);
    this.ctx?.suspend().catch(() => undefined);
  }

  hostResume() {
    const wasSuspendedByHost = this.suspendedByHost;
    this.suspendedByHost = false;
    if (!this.ctx) return;
    // When background muting is disabled, hostPause deliberately leaves the
    // live buses untouched. Do not disconnect their active oscillators here.
    if (shouldReplaceAudioBusesOnResume(wasSuspendedByHost)) {
      const g = this.busGains();
      // Replace only one-shot/music buses. The ambient drone stays connected so
      // its continuous oscillator bed resumes smoothly instead of restarting.
      this.sfxBus = replaceAudioBus(this.ctx, this.sfxBus, this.ctx.destination, g.sfx);
      this.musicBus = replaceAudioBus(this.ctx, this.musicBus, this.ctx.destination, g.music);
      this.ambientBus?.gain.setValueAtTime(g.ambient, this.ctx.currentTime);
    }
    if (this.ctx.state === 'suspended') this.ctx.resume().catch(() => undefined);
  }

  /** Select the distinct 16-bit title or gameplay arrangement. */
  setMusicScene(scene: 'title' | 'gameplay') {
    if (this.musicScene === scene) return;
    this.musicScene = scene;
    // Restart the phrase at its downbeat when changing between menu and yard.
    if (this.musicTimer !== null) this.musicStep = 0;
  }

  /**
   * Procedural yard ambience: a low, slowly breathing two-oscillator drone
   * under sparse, soft pentatonic plucks. Synthesised (no audio files), so the
   * APK stays small and nothing is licensed.
   */
  private startMusic() {
    if (this.musicStarted || !this.ctx || !this.musicBus || !this.ambientBus) return;
    this.musicStarted = true;
    const ctx = this.ctx;
    const lp = ctx.createBiquadFilter();
    lp.type = 'lowpass';
    lp.frequency.value = 420;
    lp.connect(this.ambientBus);
    const droneGain = ctx.createGain();
    droneGain.gain.value = 0.11;
    droneGain.connect(lp);
    [55, 82.41, 110.3].forEach((f, i) => {
      const o = ctx.createOscillator();
      o.type = i === 2 ? 'triangle' : 'sine';
      o.frequency.value = f;
      o.detune.value = (i - 1) * 6;
      const g = ctx.createGain();
      g.gain.value = i === 2 ? 0.25 : 0.6;
      o.connect(g);
      g.connect(droneGain);
      o.start();
    });
    const lfo = ctx.createOscillator();
    lfo.frequency.value = 0.07;
    const lfoGain = ctx.createGain();
    lfoGain.gain.value = 0.05;
    lfo.connect(lfoGain);
    lfoGain.connect(droneGain.gain);
    lfo.start();

    // Original 16-bit-style junkyard soundtrack: square-wave lead,
    // triangle bass and a different motif for title vs. active yard play.
    // Notes are sequenced deterministically so each loop is recognizable.
    const title = [392, 440, 523.25, 659.25, 587.33, 523.25, 440, 392,
      329.63, 392, 440, 523.25, 440, 392, 329.63, 293.66];
    const gameplay = [220, 293.66, 329.63, 392, 329.63, 293.66, 246.94, 220,
      164.81, 220, 246.94, 293.66, 246.94, 220, 196, 164.81];
    const timer = window.setInterval(() => {
      if (!this.ctx || !this.musicBus || this.suspendedByHost || !this.enabled) return;
      const notes = this.musicScene === 'title' ? title : gameplay;
      const step = this.musicStep++ % notes.length;
      const now = this.ctx.currentTime;
      const f = notes[step];
      const lead = this.ctx.createOscillator();
      lead.type = 'square';
      lead.frequency.setValueAtTime(f, now);
      const leadGain = this.ctx.createGain();
      leadGain.gain.setValueAtTime(0.0001, now);
      leadGain.gain.linearRampToValueAtTime(0.032, now + 0.012);
      leadGain.gain.exponentialRampToValueAtTime(0.0001, now + 0.27);
      lead.connect(leadGain);
      leadGain.connect(this.musicBus);
      lead.start(now);
      lead.stop(now + 0.29);

      if (step % 2 === 0) {
        const bass = this.ctx.createOscillator();
        bass.type = 'triangle';
        bass.frequency.setValueAtTime(f / 2, now);
        const bassGain = this.ctx.createGain();
        bassGain.gain.setValueAtTime(0.0001, now);
        bassGain.gain.linearRampToValueAtTime(0.022, now + 0.015);
        bassGain.gain.exponentialRampToValueAtTime(0.0001, now + 0.32);
        bass.connect(bassGain);
        bassGain.connect(this.musicBus);
        bass.start(now);
        bass.stop(now + 0.34);
      }
    }, 300);
    // Retain the timer handle for teardown/background lifecycle.
    this.musicTimer = timer;
  }

  unlock() {
    if (typeof window === 'undefined') return;
    if (!this.ctx) {
      const AudioCtx =
        window.AudioContext ||
        (window as unknown as { webkitAudioContext?: typeof AudioContext })
          .webkitAudioContext;
      if (AudioCtx) {
        this.ctx = new AudioCtx();
        this.sfxBus = this.ctx.createGain();
        this.sfxBus.connect(this.ctx.destination);
        this.musicBus = this.ctx.createGain();
        this.musicBus.gain.value = 0;
        this.musicBus.connect(this.ctx.destination);
        this.ambientBus = this.ctx.createGain();
        this.ambientBus.gain.value = 0;
        this.ambientBus.connect(this.ctx.destination);
        this.updateBuses();
      }
    }
    if (this.ctx && this.ctx.state === 'suspended' && !this.suspendedByHost) {
      this.ctx.resume().catch(() => undefined);
    }
  }

  private scheduleSfx(callback: () => void, delayMs: number) {
    const scheduledGeneration = this.sfxGeneration;
    setTimeout(() => {
      if (!shouldPlayDelayedAudio(
        scheduledGeneration,
        this.sfxGeneration,
        this.enabled,
        this.suspendedByHost,
        this.sfxVolume,
      )) return;
      callback();
    }, delayMs);
  }

  private playTone(
    freqStart: number,
    freqEnd: number,
    durationSec: number,
    type: OscillatorType,
    gainPeak: number
  ) {
    if (!canPlayAudio(this.enabled, this.suspendedByHost, this.sfxVolume)) return;
    this.unlock();
    if (!this.ctx) return;

    const now = this.ctx.currentTime;
    const osc = this.ctx.createOscillator();
    const gain = this.ctx.createGain();
    osc.type = type;
    osc.frequency.setValueAtTime(freqStart, now);
    osc.frequency.exponentialRampToValueAtTime(
      Math.max(20, freqEnd),
      now + durationSec
    );

    gain.gain.setValueAtTime(0.001, now);
    gain.gain.linearRampToValueAtTime(gainPeak, now + 0.01);
    gain.gain.exponentialRampToValueAtTime(0.0001, now + durationSec);

    osc.connect(gain);
    gain.connect(this.sfxBus ?? this.ctx.destination);
    osc.start(now);
    osc.stop(now + durationSec + 0.02);
  }

  playPickup() {
    this.playTone(220, 340, 0.08, 'triangle', 0.14);
  }

  playMetalClank() {
    this.playTone(190, 75, 0.14, 'sawtooth', 0.16);
    this.playTone(540, 260, 0.09, 'square', 0.07);
  }

  playScaleBeep() {
    this.playTone(880, 880, 0.07, 'sine', 0.12);
  }

  playCashRegister() {
    this.playTone(660, 660, 0.08, 'sine', 0.14);
    this.scheduleSfx(() => this.playTone(990, 1320, 0.18, 'triangle', 0.16), 75);
  }

  playHotSaleChime() {
    this.scheduleSfx(() => this.playTone(1318, 1568, 0.14, 'triangle', 0.13), 130);
    this.scheduleSfx(() => this.playTone(1760, 1975, 0.2, 'sine', 0.11), 220);
  }

  playGateBell() {
    this.playTone(440, 420, 0.35, 'triangle', 0.18);
  }

  playMagnetSnap() {
    this.playTone(150, 420, 0.09, 'square', 0.18);
    this.scheduleSfx(() => this.playTone(320, 140, 0.08, 'triangle', 0.14), 55);
  }

  playMagnetClear() {
    this.playTone(520, 620, 0.08, 'sine', 0.1);
  }

  playInspectTick() {
    this.playTone(720, 780, 0.06, 'sine', 0.09);
  }

  playDealRejected() {
    this.playTone(240, 145, 0.22, 'sawtooth', 0.14);
  }

  playWheelClick() {
    this.playTone(310, 240, 0.04, 'square', 0.09);
  }

  playStripperStart() {
    this.playTone(85, 185, 0.28, 'sawtooth', 0.14);
  }

  playStripperRunPulse() {
    this.playTone(135, 142, 0.09, 'triangle', 0.06);
  }

  playStripperStop() {
    this.playTone(180, 65, 0.22, 'sawtooth', 0.12);
  }

  playStripperComplete() {
    this.playTone(580, 880, 0.14, 'triangle', 0.14);
  }

  playJamAlarm() {
    this.playTone(260, 180, 0.15, 'square', 0.18);
    this.scheduleSfx(() => this.playTone(220, 140, 0.18, 'square', 0.16), 130);
  }

  playEStop() {
    this.playTone(150, 60, 0.24, 'sawtooth', 0.2);
  }

  playHydraulicPowerOn() {
    this.playTone(72, 165, 0.34, 'sawtooth', 0.13);
  }

  playHydraulicPumpPulse(pressurePsi: number) {
    const pitch = 78 + Math.min(120, (pressurePsi / 3000) * 90);
    this.playTone(pitch, pitch + 14, 0.11, 'triangle', 0.075);
  }

  playCompressionCreak() {
    this.playTone(115, 68, 0.18, 'sawtooth', 0.11);
  }

  playDoorLatch(locked: boolean) {
    this.playTone(locked ? 240 : 340, locked ? 420 : 190, 0.1, 'square', 0.13);
  }

  playBaleDischarge() {
    this.playTone(180, 95, 0.22, 'sawtooth', 0.15);
    this.scheduleSfx(() => this.playTone(520, 780, 0.16, 'triangle', 0.13), 120);
  }

  playVehicleArrive() {
    this.playTone(68, 105, 0.28, 'sawtooth', 0.14);
    this.scheduleSfx(() => this.playTone(95, 58, 0.34, 'triangle', 0.12), 160);
  }

  playWrenchRatchet() {
    this.playTone(340, 210, 0.06, 'square', 0.11);
    this.scheduleSfx(() => this.playTone(410, 260, 0.05, 'square', 0.1), 55);
  }

  playPartRemoved() {
    this.playTone(250, 120, 0.16, 'sawtooth', 0.15);
    this.scheduleSfx(() => this.playTone(580, 740, 0.12, 'triangle', 0.12), 80);
  }

  playFluidDrain() {
    this.playTone(190, 110, 0.28, 'sine', 0.11);
    this.scheduleSfx(() => this.playTone(240, 140, 0.22, 'triangle', 0.09), 110);
  }

  playVehicleTow() {
    this.playTone(95, 160, 0.36, 'sawtooth', 0.13);
    this.scheduleSfx(() => this.playTone(150, 90, 0.28, 'triangle', 0.12), 200);
  }

  playCrusherStartup() {
    this.playTone(58, 128, 0.42, 'sawtooth', 0.15);
    this.scheduleSfx(() => this.playTone(92, 118, 0.24, 'triangle', 0.1), 160);
  }

  playMetalDeformation() {
    this.playTone(142, 64, 0.24, 'sawtooth', 0.14);
    this.scheduleSfx(() => this.playTone(310, 125, 0.14, 'square', 0.08), 80);
  }

  playCrusherGuardLock(locked: boolean) {
    this.playTone(locked ? 210 : 320, locked ? 390 : 175, 0.12, 'square', 0.14);
  }

  playCrusherOverload() {
    this.playTone(195, 130, 0.2, 'sawtooth', 0.19);
    this.scheduleSfx(() => this.playTone(175, 115, 0.22, 'square', 0.17), 150);
  }

  playShellSeparate() {
    this.playTone(320, 180, 0.15, 'sawtooth', 0.13);
    this.scheduleSfx(() => this.playTone(480, 720, 0.16, 'triangle', 0.13), 100);
  }

  playForkliftEngineStart() {
    this.playTone(65, 145, 0.38, 'sawtooth', 0.16);
    this.scheduleSfx(() => this.playTone(110, 85, 0.45, 'triangle', 0.13), 150);
  }

  playForkliftEngineStop() {
    this.playTone(120, 45, 0.35, 'sawtooth', 0.14);
  }

  playForkliftReverseBeep() {
    this.playTone(1150, 1150, 0.09, 'sine', 0.08);
  }

  playForkliftHydraulicLift() {
    this.playTone(95, 160, 0.14, 'triangle', 0.07);
  }

  playForkliftHydraulicTilt() {
    this.playTone(80, 125, 0.12, 'sawtooth', 0.06);
  }

  playForkliftHorn() {
    this.playTone(340, 335, 0.28, 'sawtooth', 0.2);
    this.playTone(425, 420, 0.28, 'square', 0.14);
  }

  playForkliftClunk() {
    this.playTone(165, 80, 0.12, 'square', 0.18);
    this.scheduleSfx(() => this.playTone(310, 140, 0.09, 'sawtooth', 0.12), 40);
  }

  playForkliftDeposit() {
    this.playTone(140, 70, 0.18, 'sawtooth', 0.16);
    this.scheduleSfx(() => this.playTone(220, 110, 0.12, 'triangle', 0.1), 60);
  }

  playForkliftAlarm() {
    this.playTone(850, 650, 0.18, 'square', 0.16);
  }

  playFurnaceIgnite() {
    this.playTone(62, 138, 0.38, 'sawtooth', 0.15);
    this.scheduleSfx(() => this.playTone(110, 175, 0.25, 'triangle', 0.11), 140);
  }

  playFurnaceHumPulse(tempRatio: number) {
    const pitch = 72 + Math.min(90, Math.max(0, tempRatio) * 65);
    this.playTone(pitch, pitch + 10, 0.12, 'triangle', 0.065);
  }

  playMoltenPour() {
    this.playTone(170, 95, 0.32, 'sawtooth', 0.12);
    this.scheduleSfx(() => this.playTone(320, 210, 0.24, 'sine', 0.09), 110);
  }

  playCoolingComplete() {
    this.playTone(540, 820, 0.16, 'triangle', 0.14);
    this.scheduleSfx(() => this.playTone(820, 1080, 0.18, 'sine', 0.12), 110);
  }

  playFoundryAlarm() {
    this.playTone(290, 175, 0.18, 'square', 0.18);
    this.scheduleSfx(() => this.playTone(230, 145, 0.2, 'square', 0.16), 140);
  }

  playIngotCollect() {
    this.playTone(380, 560, 0.1, 'triangle', 0.14);
    this.scheduleSfx(() => this.playTone(620, 880, 0.14, 'triangle', 0.13), 80);
  }

  playFootstep(sprinting = false) {
    this.playTone(sprinting ? 118 : 96, 48, 0.045, 'triangle', 0.035);
  }

  playContractComplete() {
    this.playTone(523, 659, 0.12, 'triangle', 0.15);
    this.scheduleSfx(() => this.playTone(659, 784, 0.12, 'triangle', 0.15), 90);
    this.scheduleSfx(() => this.playTone(784, 1046, 0.24, 'sine', 0.17), 180);
  }

  playShiftBell() {
    this.playTone(660, 650, 0.4, 'triangle', 0.17);
    this.scheduleSfx(() => this.playTone(880, 870, 0.45, 'sine', 0.13), 140);
  }

  /**
   * Day Card stamp ding: a short register-style "ka-ching" thock as the
   * Closing the Gate stamp lands. playTone already honours the sound
   * switch, SFX/master volume and background mute, so a muted yard
   * stays silent.
   */
  playDayCardStamp() {
    this.playTone(180, 90, 0.09, 'square', 0.12);
    this.scheduleSfx(() => this.playTone(1568, 1568, 0.22, 'sine', 0.13), 70);
    this.scheduleSfx(() => this.playTone(2093, 2093, 0.3, 'triangle', 0.09), 150);
  }

  /** Rising major arpeggio + shimmer: career level up. */
  playLevelUp() {
    [523, 659, 784, 1046].forEach((f, i) => this.scheduleSfx(() => this.playTone(f, f * 1.01, 0.16, 'triangle', 0.16), i * 85));
    this.scheduleSfx(() => this.playTone(1568, 2093, 0.45, 'sine', 0.1), 360);
  }

  /** Bright two-note chime: achievement unlocked. */
  playAchievement() {
    this.playTone(988, 988, 0.1, 'sine', 0.15);
    this.scheduleSfx(() => this.playTone(1318, 1318, 0.32, 'sine', 0.15), 110);
  }

  /** Short "ding-dong": daily job done. */
  playJobDone() {
    this.playTone(784, 784, 0.12, 'triangle', 0.14);
    this.scheduleSfx(() => this.playTone(1046, 1040, 0.22, 'triangle', 0.14), 120);
  }

  /** Soft low thud: putting something down on the ground. */
  playDrop() {
    this.playTone(130, 60, 0.11, 'triangle', 0.16);
  }

  /** Hydraulic whir + clunk: crane / material handler cycle. */
  playCraneCycle() {
    this.playTone(90, 160, 0.5, 'sawtooth', 0.06);
    this.scheduleSfx(() => this.playTone(160, 110, 0.35, 'sawtooth', 0.05), 450);
    this.scheduleSfx(() => this.playMetalClank(), 800);
  }

  playUpgradeInstalled() {
    this.playTone(280, 420, 0.1, 'square', 0.12);
    this.scheduleSfx(() => this.playTone(460, 740, 0.18, 'triangle', 0.15), 85);
  }

  playDailyJobDone() {
    this.playTone(587.33, 587.33, 0.09, 'triangle', 0.13);
    this.scheduleSfx(() => this.playTone(880, 1046.5, 0.18, 'sine', 0.15), 80);
  }

  playAchievementUnlock() {
    this.playTone(523.25, 659.25, 0.11, 'triangle', 0.14);
    this.scheduleSfx(() => this.playTone(783.99, 1046.5, 0.16, 'triangle', 0.16), 95);
    this.scheduleSfx(() => this.playTone(1318.5, 1318.5, 0.22, 'sine', 0.14), 195);
  }

  playRankUp() {
    this.playTone(440, 554.37, 0.12, 'triangle', 0.15);
    this.scheduleSfx(() => this.playTone(554.37, 659.25, 0.12, 'triangle', 0.15), 95);
    this.scheduleSfx(() => this.playTone(659.25, 880, 0.14, 'triangle', 0.16), 190);
    this.scheduleSfx(() => this.playTone(880, 1174.66, 0.28, 'sine', 0.17), 285);
  }
}

export const audioEngine = new IndustrialAudioEngine();
