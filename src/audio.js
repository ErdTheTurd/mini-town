let ctx = null;
let muted = false;

export function loadMute() {
  try {
    muted = localStorage.getItem('pebble-end-mute') === '1';
  } catch {
    muted = false;
  }
}

export function isMuted() {
  return muted;
}

export function setMuted(value) {
  muted = value;
  try {
    localStorage.setItem('pebble-end-mute', value ? '1' : '0');
  } catch {
    /* ignore quota */
  }
}

export function unlockAudio() {
  try {
    if (!ctx) ctx = new AudioContext();
    if (ctx.state === 'suspended') ctx.resume().catch(() => {});
  } catch {
    ctx = null;
  }
}

export function footstep() {
  blip(70 + Math.floor(Math.random() * 30), 0.025, 0.018);
}

export function coin() {
  blip(620, 0.05, 0.04);
  blip(840, 0.07, 0.03);
}

export function blip(freq = 440, dur = 0.05, vol = 0.03) {
  if (muted || !ctx) return;
  try {
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    osc.type = 'square';
    osc.frequency.value = freq;
    gain.gain.value = vol;
    gain.gain.exponentialRampToValueAtTime(0.0001, ctx.currentTime + dur);
    osc.connect(gain);
    gain.connect(ctx.destination);
    osc.start();
    osc.stop(ctx.currentTime + dur);
  } catch {
    /* audio is optional */
  }
}
