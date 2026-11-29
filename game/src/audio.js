// Sound only: every effect is synthesised with WebAudio oscillators and a
// short noise buffer — no audio files, no network. The context is created
// lazily on the first user gesture, so the page never tries to play sound
// before the browser allows it.
let context = null;
let noiseBuffer = null;

export function unlockAudio() {
  if (context) {
    if (context.state === 'suspended') context.resume();
    return;
  }
  try {
    const AudioContextClass = window.AudioContext || window.webkitAudioContext;
    if (!AudioContextClass) return;
    context = new AudioContextClass();
    const length = Math.floor(context.sampleRate * 0.12);
    noiseBuffer = context.createBuffer(1, length, context.sampleRate);
    const data = noiseBuffer.getChannelData(0);
    for (let i = 0; i < length; i += 1) data[i] = (Math.random() * 2 - 1) * (1 - i / length);
  } catch {
    context = null;
  }
}

function tone(frequency, duration, type, gainValue, slideTo) {
  if (!context) return;
  const now = context.currentTime;
  const oscillator = context.createOscillator();
  const gain = context.createGain();
  oscillator.type = type;
  oscillator.frequency.setValueAtTime(frequency, now);
  if (slideTo) oscillator.frequency.exponentialRampToValueAtTime(slideTo, now + duration);
  gain.gain.setValueAtTime(gainValue, now);
  gain.gain.exponentialRampToValueAtTime(0.001, now + duration);
  oscillator.connect(gain);
  gain.connect(context.destination);
  oscillator.start(now);
  oscillator.stop(now + duration);
}

function noise(duration, gainValue, filterFrequency) {
  if (!context || !noiseBuffer) return;
  const now = context.currentTime;
  const source = context.createBufferSource();
  source.buffer = noiseBuffer;
  const filter = context.createBiquadFilter();
  filter.type = 'lowpass';
  filter.frequency.value = filterFrequency;
  const gain = context.createGain();
  gain.gain.setValueAtTime(gainValue, now);
  gain.gain.exponentialRampToValueAtTime(0.001, now + duration);
  source.connect(filter);
  filter.connect(gain);
  gain.connect(context.destination);
  source.start(now);
  source.stop(now + duration);
}

// A thud with a low slide for a punch, a sharper crack for a kick.
export function playHit() {
  tone(160, 0.09, 'square', 0.22, 70);
  noise(0.07, 0.25, 1200);
}

export function playKick() {
  tone(110, 0.12, 'square', 0.28, 50);
  noise(0.1, 0.3, 900);
}

export function playBlock() {
  tone(520, 0.06, 'triangle', 0.16, 380);
  noise(0.05, 0.12, 3200);
}

export function playSpecial() {
  tone(220, 0.28, 'sawtooth', 0.2, 880);
  tone(440, 0.2, 'sine', 0.12, 1760);
  noise(0.22, 0.18, 2400);
}

export function playBell() {
  tone(880, 0.5, 'sine', 0.25);
  tone(1320, 0.4, 'sine', 0.14);
}

export function playKo() {
  tone(90, 0.7, 'sawtooth', 0.3, 36);
  noise(0.5, 0.3, 500);
}
