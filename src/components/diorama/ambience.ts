/**
 * Tiny procedural ambient loop using the built-in Web Audio API (no files,
 * no libraries). Only ever starts from a user click; off by default.
 * Swap for an <audio> element with a file in /public/assets/ if you prefer.
 */
export interface Ambience {
  stop: () => void;
}

const CHORDS = [
  [220.0, 261.63, 329.63], // A minor
  [174.61, 220.0, 261.63], // F major
  [196.0, 246.94, 293.66], // G major
  [164.81, 196.0, 246.94], // E minor
];

export function startAmbience(): Ambience | null {
  const AudioCtx =
    window.AudioContext ??
    (window as unknown as { webkitAudioContext?: typeof AudioContext }).webkitAudioContext;
  if (!AudioCtx) return null;

  const ctx = new AudioCtx();
  const master = ctx.createGain();
  master.gain.value = 0;
  master.gain.linearRampToValueAtTime(0.06, ctx.currentTime + 1.5);

  const filter = ctx.createBiquadFilter();
  filter.type = "lowpass";
  filter.frequency.value = 900;
  filter.connect(master);
  master.connect(ctx.destination);

  const voices = CHORDS[0].map((freq) => {
    const osc = ctx.createOscillator();
    osc.type = "triangle";
    osc.frequency.value = freq;
    const g = ctx.createGain();
    g.gain.value = 0.33;
    osc.connect(g).connect(filter);
    osc.start();
    return osc;
  });

  // Slow chord changes plus a soft kick-like pulse at ~80 bpm.
  let step = 0;
  const chordTimer = window.setInterval(() => {
    step = (step + 1) % CHORDS.length;
    voices.forEach((osc, i) => osc.frequency.setTargetAtTime(CHORDS[step][i], ctx.currentTime, 0.4));
  }, 3000);

  const beatTimer = window.setInterval(() => {
    const kick = ctx.createOscillator();
    const kg = ctx.createGain();
    kick.frequency.setValueAtTime(110, ctx.currentTime);
    kick.frequency.exponentialRampToValueAtTime(45, ctx.currentTime + 0.25);
    kg.gain.setValueAtTime(0.5, ctx.currentTime);
    kg.gain.exponentialRampToValueAtTime(0.001, ctx.currentTime + 0.3);
    kick.connect(kg).connect(master);
    kick.start();
    kick.stop(ctx.currentTime + 0.3);
  }, 750);

  return {
    stop() {
      window.clearInterval(chordTimer);
      window.clearInterval(beatTimer);
      master.gain.cancelScheduledValues(ctx.currentTime);
      master.gain.setTargetAtTime(0, ctx.currentTime, 0.2);
      window.setTimeout(() => void ctx.close(), 800);
    },
  };
}
