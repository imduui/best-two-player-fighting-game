// Ember Clash — all sound is synthesised with WebAudio, no audio files.
// Short oscillator/noise bursts for hits, blocks and whooshes, plus a small
// step-sequencer that plays a tense arena groove during a fight.
export function makeAudio() {
  let ctx = null;
  let musicTimer = null;
  let step = 0;
  let muted = false;

  function ensure() {
    if (!ctx) {
      const AC = window.AudioContext || window.webkitAudioContext;
      if (!AC) return null;
      ctx = new AC();
    }
    if (ctx.state === 'suspended') ctx.resume();
    return ctx;
  }

  function tone(freq, dur, type, vol, slideTo) {
    if (muted) return;
    const c = ensure();
    if (!c) return;
    const t = c.currentTime;
    const osc = c.createOscillator();
    const gain = c.createGain();
    osc.type = type;
    osc.frequency.setValueAtTime(freq, t);
    if (slideTo) osc.frequency.exponentialRampToValueAtTime(Math.max(20, slideTo), t + dur);
    gain.gain.setValueAtTime(vol, t);
    gain.gain.exponentialRampToValueAtTime(0.001, t + dur);
    osc.connect(gain).connect(c.destination);
    osc.start(t);
    osc.stop(t + dur + 0.02);
  }

  function noise(dur, vol, filterFreq) {
    if (muted) return;
    const c = ensure();
    if (!c) return;
    const t = c.currentTime;
    const len = Math.max(1, Math.floor(c.sampleRate * dur));
    const buf = c.createBuffer(1, len, c.sampleRate);
    const data = buf.getChannelData(0);
    for (let i = 0; i < len; i += 1) data[i] = (Math.random() * 2 - 1) * (1 - i / len);
    const src = c.createBufferSource();
    src.buffer = buf;
    const filter = c.createBiquadFilter();
    filter.type = 'bandpass';
    filter.frequency.value = filterFreq;
    const gain = c.createGain();
    gain.gain.setValueAtTime(vol, t);
    gain.gain.exponentialRampToValueAtTime(0.001, t + dur);
    src.connect(filter).connect(gain).connect(c.destination);
    src.start(t);
  }

  // A simple 8-step groove: low drum on 0 and 4, a bass note that walks,
  // a bright tick on the off-beats. 132 BPM, quiet enough to sit under play.
  const BASS = [55, 55, 65.4, 49, 55, 55, 73.4, 61.7];
  function musicStep() {
    if (muted) return;
    if (step % 4 === 0) tone(120, 0.12, 'sine', 0.22, 45);
    if (step % 2 === 1) tone(2200, 0.03, 'square', 0.03);
    tone(BASS[step % 8], 0.22, 'triangle', 0.09);
    step += 1;
  }

  return {
    unlock() { ensure(); },
    toggleMute() {
      muted = !muted;
      if (muted) this.stopMusic();
      return muted;
    },
    get muted() { return muted; },
    punch() { noise(0.09, 0.5, 900); tone(160, 0.1, 'sine', 0.5, 60); },
    kick() { noise(0.13, 0.55, 500); tone(120, 0.14, 'sine', 0.55, 45); },
    block() { tone(520, 0.08, 'square', 0.16, 380); noise(0.05, 0.2, 2400); },
    whoosh() { noise(0.12, 0.22, 1400); },
    special() { tone(220, 0.35, 'sawtooth', 0.22, 880); noise(0.25, 0.2, 900); },
    jump() { tone(300, 0.12, 'sine', 0.12, 560); },
    ko() { noise(0.5, 0.6, 300); tone(90, 0.5, 'sine', 0.6, 30); },
    bell() { tone(880, 0.5, 'sine', 0.25); tone(1320, 0.4, 'sine', 0.12); },
    select() { tone(660, 0.07, 'square', 0.14); tone(990, 0.09, 'square', 0.14); },
    startMusic() {
      if (musicTimer) return;
      ensure();
      step = 0;
      musicTimer = setInterval(musicStep, 227); // ~132 BPM eighth notes
    },
    stopMusic() {
      if (musicTimer) { clearInterval(musicTimer); musicTimer = null; }
    },
  };
}
