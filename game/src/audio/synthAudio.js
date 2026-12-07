/**
 * 100% Procedural Web Audio API synthesizer for HELIOLABE.
 * Produces warm brass chimes, spectrometer sweeps, landing thumps,
 * and discovery fanfares with zero external audio assets.
 */

export function createSynthAudio() {
  let ctx = null;
  let muted = false;

  function ensureContext() {
    if (muted) return null;
    if (!ctx && typeof window !== 'undefined') {
      const AudioCtor = window.AudioContext || window.webkitAudioContext;
      if (AudioCtor) {
        try {
          ctx = new AudioCtor();
        } catch {
          return null;
        }
      }
    }
    if (ctx && ctx.state === 'suspended') {
      ctx.resume().catch(() => {});
    }
    return ctx;
  }

  function playTone(freq, endFreq, duration, type = 'sine', gainPeak = 0.08, delay = 0) {
    const audioCtx = ensureContext();
    if (!audioCtx) return;
    const now = audioCtx.currentTime + delay;
    const osc = audioCtx.createOscillator();
    const gain = audioCtx.createGain();
    osc.type = type;
    osc.frequency.setValueAtTime(freq, now);
    osc.frequency.exponentialRampToValueAtTime(Math.max(20, endFreq), now + duration);
    gain.gain.setValueAtTime(0.0001, now);
    gain.gain.linearRampToValueAtTime(gainPeak, now + 0.02);
    gain.gain.exponentialRampToValueAtTime(0.0001, now + duration);
    osc.connect(gain);
    gain.connect(audioCtx.destination);
    osc.start(now);
    osc.stop(now + duration + 0.02);
  }

  return {
    unlock: ensureContext,
    toggleMute() {
      muted = !muted;
      return muted;
    },
    playScanPulse() {
      playTone(420, 960, 0.34, 'triangle', 0.07, 0);
      playTone(840, 1260, 0.25, 'sine', 0.05, 0.08);
    },
    playDiscoveryFanfare() {
      playTone(392, 392, 0.28, 'triangle', 0.08, 0);
      playTone(493.88, 493.88, 0.3, 'triangle', 0.08, 0.11);
      playTone(587.33, 587.33, 0.36, 'triangle', 0.09, 0.22);
      playTone(783.99, 783.99, 0.55, 'sine', 0.08, 0.34);
    },
    playLandTouchdown() {
      playTone(165, 58, 0.28, 'sawtooth', 0.07, 0);
      playTone(260, 195, 0.2, 'triangle', 0.05, 0.12);
    },
    playUiTick() {
      playTone(620, 480, 0.07, 'sine', 0.04, 0);
    },
  };
}
