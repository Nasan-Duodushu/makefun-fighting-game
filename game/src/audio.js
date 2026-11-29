// Tiny synthesized sound effects (WebAudio, no audio files): a swish for a
// swing, a thud for a hit, a clang for a block, a pop for a projectile and a
// bell for the KO. Created lazily on the first user gesture.
export function createAudio() {
  let ctx = null;
  function ensure() {
    if (!ctx) {
      try { ctx = new (window.AudioContext || window.webkitAudioContext)(); } catch (e) { ctx = null; }
    }
    if (ctx && ctx.state === 'suspended') ctx.resume();
    return ctx;
  }
  function tone(freq, dur, type, gain, slideTo) {
    const ac = ensure();
    if (!ac) return;
    const t0 = ac.currentTime;
    const osc = ac.createOscillator();
    const g = ac.createGain();
    osc.type = type;
    osc.frequency.setValueAtTime(freq, t0);
    if (slideTo) osc.frequency.exponentialRampToValueAtTime(slideTo, t0 + dur);
    g.gain.setValueAtTime(gain, t0);
    g.gain.exponentialRampToValueAtTime(0.001, t0 + dur);
    osc.connect(g).connect(ac.destination);
    osc.start(t0);
    osc.stop(t0 + dur);
  }
  function noise(dur, gain, filterFreq) {
    const ac = ensure();
    if (!ac) return;
    const t0 = ac.currentTime;
    const len = Math.floor(ac.sampleRate * dur);
    const buf = ac.createBuffer(1, len, ac.sampleRate);
    const data = buf.getChannelData(0);
    for (let i = 0; i < len; i += 1) data[i] = (Math.random() * 2 - 1) * (1 - i / len);
    const src = ac.createBufferSource();
    src.buffer = buf;
    const filter = ac.createBiquadFilter();
    filter.type = 'lowpass';
    filter.frequency.value = filterFreq;
    const g = ac.createGain();
    g.gain.value = gain;
    src.connect(filter).connect(g).connect(ac.destination);
    src.start(t0);
  }
  return {
    unlock() { ensure(); },
    swing() { noise(0.12, 0.25, 1800); },
    hit(big) { tone(big ? 90 : 120, 0.12, 'sine', 0.5, 50); noise(0.08, 0.3, 900); },
    block() { tone(620, 0.09, 'square', 0.12, 420); },
    throwIt() { tone(300, 0.15, 'sine', 0.2, 700); },
    ko() { tone(523, 0.5, 'sine', 0.3); tone(392, 0.7, 'sine', 0.25); tone(262, 0.9, 'sine', 0.25); },
    round() { tone(440, 0.12, 'sine', 0.25); tone(660, 0.2, 'sine', 0.25); },
  };
}
