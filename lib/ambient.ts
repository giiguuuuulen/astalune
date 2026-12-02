/**
 * Generative ambient bed with plain Web Audio: steppe wind (filtered brown
 * noise with a slow gust LFO) over a low, slightly detuned drone. No audio files.
 */
let ctx: AudioContext | null = null;
let master: GainNode | null = null;

function build(audio: AudioContext) {
  const out = audio.createGain();
  out.gain.value = 0;
  out.connect(audio.destination);

  // Wind: brown noise → lowpass whose cutoff and level drift slowly.
  const seconds = 4;
  const buffer = audio.createBuffer(1, audio.sampleRate * seconds, audio.sampleRate);
  const data = buffer.getChannelData(0);
  let last = 0;
  for (let i = 0; i < data.length; i++) {
    last = (last + 0.02 * (Math.random() * 2 - 1)) / 1.02;
    data[i] = last * 3.5;
  }
  const noise = audio.createBufferSource();
  noise.buffer = buffer;
  noise.loop = true;

  const lowpass = audio.createBiquadFilter();
  lowpass.type = "lowpass";
  lowpass.frequency.value = 420;
  lowpass.Q.value = 0.8;

  const windGain = audio.createGain();
  windGain.gain.value = 0.55;

  const gust = audio.createOscillator();
  gust.frequency.value = 0.07;
  const gustDepth = audio.createGain();
  gustDepth.gain.value = 260;
  gust.connect(gustDepth).connect(lowpass.frequency);

  const swell = audio.createOscillator();
  swell.frequency.value = 0.045;
  const swellDepth = audio.createGain();
  swellDepth.gain.value = 0.25;
  swell.connect(swellDepth).connect(windGain.gain);

  noise.connect(lowpass).connect(windGain).connect(out);

  // Drone: A1 + E2, a few cents apart, very quiet.
  const droneGain = audio.createGain();
  droneGain.gain.value = 0.05;
  droneGain.connect(out);
  for (const [freq, detune] of [
    [55, -4],
    [82.41, 5],
    [110, 2],
  ]) {
    const osc = audio.createOscillator();
    osc.type = "sine";
    osc.frequency.value = freq;
    osc.detune.value = detune;
    osc.connect(droneGain);
    osc.start();
  }

  noise.start();
  gust.start();
  swell.start();
  return out;
}

export async function setAmbient(on: boolean) {
  if (on && !ctx) {
    ctx = new AudioContext();
    master = build(ctx);
  }
  if (!ctx || !master) return;
  if (ctx.state === "suspended") await ctx.resume();
  const now = ctx.currentTime;
  master.gain.cancelScheduledValues(now);
  master.gain.setValueAtTime(master.gain.value, now);
  master.gain.linearRampToValueAtTime(on ? 0.6 : 0, now + 1.6);
}
