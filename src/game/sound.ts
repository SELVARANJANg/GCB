import { clamp, rnd } from './constants.ts';

let ac: AudioContext | null = null;
let noise: AudioBuffer | null = null;

export function audio(): AudioContext | null {
  try {
    if (!ac) {
      const Ctx = window.AudioContext || (window as unknown as { webkitAudioContext: typeof AudioContext }).webkitAudioContext;
      if (!Ctx) return null;
      ac = new Ctx();
    }
    if (ac.state === 'suspended') {
      ac.resume().catch(() => {});
    }
    if (!noise && ac) {
      noise = ac.createBuffer(1, Math.floor(ac.sampleRate * 0.3), ac.sampleRate);
      const d = noise.getChannelData(0);
      for (let i = 0; i < d.length; i++) d[i] = Math.random() * 2 - 1;
    }
    return ac;
  } catch {
    return null;
  }
}

export type SfxKind = 'hit' | 'wall' | 'shot' | 'pocket' | 'win' | 'tick' | 'pop';

const SFX_SPEC: Record<SfxKind, [number, number, 'n' | 's']> = {
  hit: [3200, 0.05, 'n'],
  wall: [900, 0.07, 'n'],
  shot: [1800, 0.08, 'n'],
  pocket: [170, 0.28, 's'],
  win: [660, 0.5, 's'],
  tick: [1200, 0.04, 's'],
  pop: [520, 0.14, 's'],
};

export function sfx(
  kind: SfxKind,
  str = 1,
  enabled = true,
  volume = 70
): void {
  if (!enabled) return;
  try {
    const ctx = audio();
    if (!ctx) return;
    const t = ctx.currentTime;
    const v = clamp(str, 0.05, 1) * (volume / 100);
    const g = ctx.createGain();
    g.connect(ctx.destination);
    const [f, dur, type] = SFX_SPEC[kind];
    g.gain.setValueAtTime(v * 0.6, t);
    g.gain.exponentialRampToValueAtTime(0.001, t + dur);

    if (kind === 'hit' || kind === 'wall') {
      const o = ctx.createOscillator();
      const h = ctx.createGain();
      o.type = 'triangle';
      o.frequency.setValueAtTime((kind === 'hit' ? 1650 : 430) * rnd(0.92, 1.08), t);
      h.gain.setValueAtTime(v * 0.35, t);
      h.gain.exponentialRampToValueAtTime(0.001, t + 0.045);
      o.connect(h).connect(ctx.destination);
      o.start(t);
      o.stop(t + 0.05);
    }

    if (type === 'n' && noise) {
      const s = ctx.createBufferSource();
      const b = ctx.createBiquadFilter();
      s.buffer = noise;
      b.type = 'bandpass';
      b.frequency.value = f * rnd(0.9, 1.1);
      b.Q.value = 4;
      g.gain.setValueAtTime(v * 1.4, t);
      g.gain.exponentialRampToValueAtTime(0.001, t + dur);
      s.connect(b).connect(g);
      s.start(t);
      s.stop(t + dur);
    } else {
      const o = ctx.createOscillator();
      o.frequency.setValueAtTime(f, t);
      o.frequency.exponentialRampToValueAtTime(kind === 'win' ? f * 1.5 : f * 0.55, t + dur);
      o.connect(g);
      o.start(t);
      o.stop(t + dur);
    }
  } catch {
    // ignore audio playback errors
  }
}

export function buzz(ms: number, enabled = true): void {
  if (!enabled) return;
  try {
    if (navigator.vibrate) navigator.vibrate(ms);
  } catch {
    // ignore vibration errors
  }
}
