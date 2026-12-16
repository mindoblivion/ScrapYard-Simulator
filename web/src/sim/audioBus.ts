/** Replace an output gain bus so nodes scheduled before a host pause stay disconnected. */
export function replaceAudioBus(
  ctx: AudioContext,
  previous: GainNode | null,
  destination: AudioNode,
  volume: number,
): GainNode {
  try {
    previous?.disconnect();
  } catch {
    // A previous bus may already have been disconnected during teardown.
  }
  const next = ctx.createGain();
  next.gain.setValueAtTime(Math.max(0, Math.min(1, Number.isFinite(volume) ? volume : 0)), ctx.currentTime);
  next.connect(destination);
  return next;
}
