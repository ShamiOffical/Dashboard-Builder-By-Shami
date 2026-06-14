// Web Audio API Synthesizer sound effects generator (zero external asset dependencies)

let isMutedGlobal = false;

export function setMuteState(muted: boolean) {
  isMutedGlobal = muted;
  if (typeof window !== "undefined") {
    localStorage.setItem("shami_audio_muted", muted ? "true" : "false");
  }
}

export function getMuteState(): boolean {
  if (typeof window !== "undefined") {
    const stored = localStorage.getItem("shami_audio_muted");
    if (stored !== null) {
      return stored === "true";
    }
  }
  return isMutedGlobal;
}

function getAudioContext(): AudioContext | null {
  if (typeof window === "undefined") return null;
  const AudioContextClass = window.AudioContext || (window as any).webkitAudioContext;
  if (!AudioContextClass) return null;
  return new AudioContextClass();
}

/**
 * Play a professional, pleasing synthesizer sound effect using the Web Audio API
 * @param type Sound type name
 */
export function playSound(type: "click" | "success" | "download") {
  if (getMuteState()) return;

  const ctx = getAudioContext();
  if (!ctx) return;

  // Resume context if suspended (browser security blocks audio on page load)
  if (ctx.state === "suspended") {
    ctx.resume();
  }

  const now = ctx.currentTime;
  const masterVolume = ctx.createGain();
  masterVolume.gain.setValueAtTime(0.08, now); // default low volume to avoid intrusion
  masterVolume.connect(ctx.destination);

  switch (type) {
    case "click": {
      // Subtle elegant tick/bubble sound
      const osc = ctx.createOscillator();
      const gainNode = ctx.createGain();

      osc.type = "sine";
      // High-frequency fast decay
      osc.frequency.setValueAtTime(1200, now);
      osc.frequency.exponentialRampToValueAtTime(600, now + 0.08);

      gainNode.gain.setValueAtTime(1.0, now);
      gainNode.gain.exponentialRampToValueAtTime(0.01, now + 0.08);

      osc.connect(gainNode);
      gainNode.connect(masterVolume);

      osc.start(now);
      osc.stop(now + 0.09);
      break;
    }

    case "success": {
      // Uplifting positive double-tone (Chime)
      const osc1 = ctx.createOscillator();
      const osc2 = ctx.createOscillator();
      const gain1 = ctx.createGain();
      const gain2 = ctx.createGain();

      // Tone 1: C5 (523.25 Hz)
      osc1.type = "triangle";
      osc1.frequency.setValueAtTime(523.25, now);
      gain1.gain.setValueAtTime(0.8, now);
      gain1.gain.exponentialRampToValueAtTime(0.01, now + 0.25);
      osc1.connect(gain1);
      gain1.connect(masterVolume);

      // Tone 2: G5 (783.99 Hz) delayed slightly
      osc2.type = "sine";
      osc2.frequency.setValueAtTime(783.99, now + 0.07);
      gain2.gain.setValueAtTime(0, now);
      gain2.gain.setValueAtTime(0.6, now + 0.07);
      gain2.gain.exponentialRampToValueAtTime(0.01, now + 0.32);
      osc2.connect(gain2);
      gain2.connect(masterVolume);

      osc1.start(now);
      osc1.stop(now + 0.26);

      osc2.start(now + 0.07);
      osc2.stop(now + 0.33);
      break;
    }

    case "download": {
      // Modern technological swipe / chime sweep
      const osc = ctx.createOscillator();
      const gainNode = ctx.createGain();

      osc.type = "sine";
      // Ascending sweet high pitch sweep
      osc.frequency.setValueAtTime(440, now);
      osc.frequency.exponentialRampToValueAtTime(1500, now + 0.22);

      gainNode.gain.setValueAtTime(0.8, now);
      gainNode.gain.linearRampToValueAtTime(1.0, now + 0.08);
      gainNode.gain.exponentialRampToValueAtTime(0.01, now + 0.25);

      osc.connect(gainNode);
      gainNode.connect(masterVolume);

      osc.start(now);
      osc.stop(now + 0.26);
      break;
    }
  }
}
