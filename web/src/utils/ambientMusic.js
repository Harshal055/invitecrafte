/**
 * Lightweight zero-dependency Web Audio API ambient melody player
 * Starts cleanly on the guest's "Tap to Open" gesture with no external MP3 dependencies.
 */

const MELODIES = {
  "royal-chimes": {
    tempoMs: 900,
    wave: "sine",
    notes: [523.25, 587.33, 659.25, 783.99, 880.0, 783.99, 659.25, 587.33],
  },
  "soft-harp": {
    tempoMs: 760,
    wave: "triangle",
    notes: [392.0, 493.88, 587.33, 783.99, 659.25, 587.33, 493.88, 440.0],
  },
  celebration: {
    tempoMs: 620,
    wave: "sine",
    notes: [523.25, 659.25, 783.99, 1046.5, 880.0, 783.99, 659.25, 783.99],
  },
};

export function createAmbientPlayer(style = "royal-chimes") {
  let ctx = null;
  let timer = null;
  let step = 0;
  let playing = false;

  const config = MELODIES[style];

  function playNote(freq) {
    if (!ctx) return;
    const now = ctx.currentTime;
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    osc.type = config.wave;
    osc.frequency.setValueAtTime(freq, now);

    gain.gain.setValueAtTime(0.0001, now);
    gain.gain.exponentialRampToValueAtTime(0.06, now + 0.08);
    gain.gain.exponentialRampToValueAtTime(0.0001, now + 1.5);

    osc.connect(gain);
    gain.connect(ctx.destination);
    osc.start(now);
    osc.stop(now + 1.55);
  }

  function start() {
    if (!config || playing) return;
    const AudioCtx = window.AudioContext || window.webkitAudioContext;
    if (!AudioCtx) return;
    if (!ctx) ctx = new AudioCtx();
    if (ctx.state === "suspended") ctx.resume();
    playing = true;
    playNote(config.notes[step % config.notes.length]);
    step += 1;
    timer = setInterval(() => {
      if (!playing) return;
      playNote(config.notes[step % config.notes.length]);
      step += 1;
    }, config.tempoMs);
  }

  function stop() {
    playing = false;
    if (timer) {
      clearInterval(timer);
      timer = null;
    }
    if (ctx && ctx.state === "running") {
      ctx.suspend().catch(() => {});
    }
  }

  function dispose() {
    stop();
    if (ctx) {
      ctx.close().catch(() => {});
      ctx = null;
    }
  }

  return { start, stop, dispose, isPlaying: () => playing };
}
