// Soft WebAudio plucks and splashes for the farm: no audio files.
const Sound = (() => {
  let ctx = null;
  function ensure() {
    if (!ctx) {
      const AC = window.AudioContext || window.webkitAudioContext;
      if (AC) ctx = new AC();
    }
    if (ctx && ctx.state === "suspended") ctx.resume();
    return ctx;
  }
  function tone(freqA, freqB, seconds, type, gain) {
    const c = ensure();
    if (!c) return;
    const t = c.currentTime;
    const osc = c.createOscillator();
    const amp = c.createGain();
    osc.type = type;
    osc.frequency.setValueAtTime(freqA, t);
    osc.frequency.exponentialRampToValueAtTime(Math.max(30, freqB), t + seconds);
    amp.gain.setValueAtTime(gain, t);
    amp.gain.exponentialRampToValueAtTime(0.0001, t + seconds);
    osc.connect(amp).connect(c.destination);
    osc.start(t);
    osc.stop(t + seconds);
  }
  return {
    unlock() { ensure(); },
    plant() { tone(300, 140, 0.1, "triangle", 0.1); },
    water() { tone(900, 300, 0.22, "sine", 0.07); },
    harvest() { tone(520, 1040, 0.16, "triangle", 0.1); },
    coin() { tone(1320, 1760, 0.09, "square", 0.05); },
    shoo() { tone(700, 1200, 0.08, "square", 0.06); },
    wilt() { tone(240, 70, 0.35, "sawtooth", 0.08); },
    dawn() { tone(392, 784, 0.3, "triangle", 0.08); },
    over() { tone(523, 262, 0.6, "triangle", 0.1); },
  };
})();
