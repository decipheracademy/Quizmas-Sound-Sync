// Sound Sync Showdown · the mixing desk: synthesised sound effects, a music track,
// separate Music and Effects volume, and music fades. No audio files to download.
let ctx = null, master = null, musicBus = null, fxBus = null, musicFade = null, analyser = null;
let muted = false;

function ensure() {
  if (ctx) return ctx;
  const AC = window.AudioContext || window.webkitAudioContext;
  if (!AC) return null;
  ctx = new AC();
  master = ctx.createGain();
  master.gain.value = 0.8;
  analyser = ctx.createAnalyser();
  analyser.fftSize = 512;
  master.connect(analyser);
  analyser.connect(ctx.destination);
  musicFade = ctx.createGain();
  musicBus = ctx.createGain();
  fxBus = ctx.createGain();
  musicFade.connect(musicBus);
  musicBus.connect(master);
  fxBus.connect(master);
  return ctx;
}
export function unlock() { const c = ensure(); if (c && c.state === "suspended") c.resume(); }
export function setMuted(v) { muted = v; if (master) master.gain.setTargetAtTime(v ? 0 : 0.8, ctx.currentTime, 0.04); }
export const now = () => (ensure() ? ctx.currentTime : 0);

// Volume sliders run 0–100. The ear hears loudness roughly on a log scale, so use a curve.
export const gainOf = (v) => (v <= 0 ? 0 : Math.pow(v / 100, 2) * 1.6);
export const dbOf = (v) => (v <= 0 ? -Infinity : 20 * Math.log10(gainOf(v)));
export function setVolumes(music, fx) {
  if (!ensure()) return;
  musicBus.gain.setTargetAtTime(gainOf(music), ctx.currentTime, 0.03);
  fxBus.gain.setTargetAtTime(gainOf(fx), ctx.currentTime, 0.03);
}
export function setMusicFade(k) { if (ensure()) musicFade.gain.setTargetAtTime(k, ctx.currentTime, 0.02); }
export function level() {
  if (!analyser) return 0;
  const d = new Uint8Array(analyser.fftSize);
  analyser.getByteTimeDomainData(d);
  let s = 0;
  for (const v of d) s += ((v - 128) / 128) ** 2;
  return Math.sqrt(s / d.length);
}

// ---------- building blocks ----------
function tone(freq, start, dur, { type = "sine", vol = 0.3, attack = 0.004, dest, glide = null } = {}) {
  const o = ctx.createOscillator(), g = ctx.createGain();
  o.type = type;
  o.frequency.setValueAtTime(freq, start);
  if (glide) o.frequency.exponentialRampToValueAtTime(glide, start + dur);
  g.gain.setValueAtTime(0, start);
  g.gain.linearRampToValueAtTime(vol, start + attack);
  g.gain.exponentialRampToValueAtTime(0.0001, start + dur);
  o.connect(g); g.connect(dest); o.start(start); o.stop(start + dur + 0.05);
}
let noiseBuf = null;
function noise(start, dur, { vol = 0.3, freq = 3000, q = 1, type = "bandpass", dest, decay = true, attack = 0.002, glide = null } = {}) {
  if (!noiseBuf) {
    noiseBuf = ctx.createBuffer(1, ctx.sampleRate * 2, ctx.sampleRate);
    const d = noiseBuf.getChannelData(0);
    for (let i = 0; i < d.length; i++) d[i] = Math.random() * 2 - 1;
  }
  const s = ctx.createBufferSource(), f = ctx.createBiquadFilter(), g = ctx.createGain();
  s.buffer = noiseBuf;
  f.type = type; f.frequency.setValueAtTime(freq, start); f.Q.value = q;
  if (glide) f.frequency.exponentialRampToValueAtTime(glide, start + dur);
  g.gain.setValueAtTime(0, start);
  g.gain.linearRampToValueAtTime(vol, start + attack);
  if (decay) g.gain.exponentialRampToValueAtTime(0.0001, start + dur);
  else { g.gain.setValueAtTime(vol, start + dur - 0.05); g.gain.linearRampToValueAtTime(0, start + dur); }
  s.connect(f); f.connect(g); g.connect(dest); s.start(start, Math.random()); s.stop(start + dur + 0.05);
}

// ---------- the sound-effects library ----------
// dur = how long the block is on the timeline. The sound's hit is at its very start.
export const FX = {
  bell: { name: "School bell", icon: "🔔", dur: 1.4, play(t, d) { [880, 1320, 2200].forEach((f, i) => tone(f, t, 1.4 - i * 0.3, { vol: 0.28 / (i + 1), dest: d, type: "sine" })); tone(1760, t, 0.6, { vol: 0.08, dest: d, type: "triangle" }); } },
  ding: { name: "Success ding", icon: "✅", dur: 0.9, play(t, d) { tone(1046, t, 0.5, { vol: 0.25, dest: d, type: "triangle" }); tone(1568, t + 0.11, 0.8, { vol: 0.25, dest: d, type: "triangle" }); } },
  pop: { name: "Balloon pop", icon: "🎈", dur: 0.4, play(t, d) { noise(t, 0.18, { vol: 0.9, freq: 1800, q: 0.6, dest: d }); tone(180, t, 0.12, { vol: 0.4, dest: d, glide: 60 }); } },
  clap: { name: "Clapperboard", icon: "🎬", dur: 0.4, play(t, d) { noise(t, 0.09, { vol: 1, freq: 2500, q: 0.8, dest: d }); tone(900, t, 0.05, { vol: 0.3, dest: d, type: "square" }); } },
  shutter: { name: "Camera click", icon: "📷", dur: 0.5, play(t, d) { noise(t, 0.05, { vol: 0.8, freq: 5000, q: 2, dest: d }); noise(t + 0.09, 0.06, { vol: 0.6, freq: 3500, q: 2, dest: d }); tone(2400, t + 0.15, 0.25, { vol: 0.05, dest: d }); } },
  boom: { name: "Big boom", icon: "💥", dur: 1.2, play(t, d) { tone(110, t, 1.1, { vol: 0.9, dest: d, glide: 38 }); noise(t, 0.5, { vol: 0.6, freq: 400, type: "lowpass", dest: d }); } },
  cheer: { name: "Crowd cheer", icon: "🙌", dur: 2.0, play(t, d) { noise(t, 2, { vol: 0.45, freq: 1400, q: 0.5, dest: d, attack: 0.05, decay: false }); for (let i = 0; i < 9; i++) tone(500 + Math.random() * 500, t + i * 0.18, 0.4, { vol: 0.05, dest: d, type: "sawtooth", glide: 700 + Math.random() * 500 }); } },
  // sounds that do not match anything in the film
  horn: { name: "Car horn", icon: "🚗", dur: 0.8, decoy: true, play(t, d) { tone(392, t, 0.7, { vol: 0.2, dest: d, type: "square", attack: 0.02 }); tone(466, t, 0.7, { vol: 0.15, dest: d, type: "square", attack: 0.02 }); } },
  boing: { name: "Spring boing", icon: "🪀", dur: 0.7, decoy: true, play(t, d) { tone(180, t, 0.6, { vol: 0.35, dest: d, type: "triangle", glide: 620 }); } },
  splash: { name: "Water splash", icon: "💦", dur: 0.8, decoy: true, play(t, d) { noise(t, 0.7, { vol: 0.5, freq: 900, q: 0.4, dest: d, glide: 300 }); } },
};
export function playFx(id, when = 0, toBus = true) {
  if (!ensure() || muted) return;
  FX[id].play(Math.max(ctx.currentTime, ctx.currentTime + when), toBus ? fxBus : master);
}

// ---------- the music track (an upbeat festive loop) ----------
const MEL = [[76, 1], [79, 1], [84, 1], [83, 1], [81, 1], [79, 1], [76, 2], [77, 1], [81, 1], [84, 1], [86, 1], [84, 2], [79, 2]];
const BASS = [48, 48, 53, 53, 55, 55, 48, 48];
const BEAT = 0.3;
const midi = (n) => 440 * Math.pow(2, (n - 69) / 12);
const LOOP = MEL.reduce((a, [, d]) => a + d, 0) * BEAT;
let musicTimer = null, musicOrigin = 0, nextLoop = 0, musicEnd = Infinity;
// Start the music so that its time 0 lines up with timeline time `fromT` (seconds) and stops at `endT`.
export function startMusicAt(fromT, endT = Infinity) {
  if (!ensure()) return;
  stopMusic();
  musicOrigin = ctx.currentTime + 0.05 - fromT;
  musicEnd = endT;
  nextLoop = Math.floor(Math.max(0, fromT) / LOOP);
  const schedule = () => {
    while (musicOrigin + nextLoop * LOOP < ctx.currentTime + 1.2) {
      const base = musicOrigin + nextLoop * LOOP;
      let off = 0;
      MEL.forEach(([n, d]) => {
        const at = base + off;
        if (at >= ctx.currentTime - 0.01 && at - musicOrigin < musicEnd) {
          tone(midi(n), at, Math.min(d * BEAT * 1.4, musicOrigin + musicEnd - at), { vol: 0.12, type: "triangle", dest: musicFade });
          tone(midi(n + 12), at, d * BEAT * 0.6, { vol: 0.03, dest: musicFade });
        }
        off += d * BEAT;
      });
      BASS.forEach((n, i) => {
        const at = base + i * (LOOP / BASS.length);
        if (at >= ctx.currentTime - 0.01 && at - musicOrigin < musicEnd) tone(midi(n), at, LOOP / BASS.length, { vol: 0.14, attack: 0.02, dest: musicFade });
        // a soft jingle on the off-beat
        const j = at + LOOP / BASS.length / 2;
        if (j >= ctx.currentTime - 0.01 && j - musicOrigin < musicEnd) noise(j, 0.08, { vol: 0.12, freq: 8000, q: 1.5, dest: musicFade });
      });
      nextLoop++;
    }
  };
  schedule();
  musicTimer = setInterval(schedule, 300);
}
export function stopMusic() {
  clearInterval(musicTimer);
  musicTimer = null;
  if (musicFade) { musicFade.gain.cancelScheduledValues(ctx.currentTime); musicFade.gain.setTargetAtTime(0, ctx.currentTime, 0.02); }
}

// ---------- the voiceover (the browser's own speech voice) ----------
export const isMuted = () => muted;
let voices = [];
function loadVoices() { try { voices = window.speechSynthesis ? speechSynthesis.getVoices() : []; } catch { voices = []; } }
if (window.speechSynthesis) { loadVoices(); speechSynthesis.onvoiceschanged = loadVoices; }
export const canSpeak = () => !!window.speechSynthesis;
export function speak(text, volume) {
  if (!window.speechSynthesis || muted || volume <= 0) return;
  try {
    speechSynthesis.cancel();
    const u = new SpeechSynthesisUtterance(text);
    const en = voices.find((v) => /en[-_](GB|NG|US)/i.test(v.lang)) || voices.find((v) => /^en/i.test(v.lang));
    if (en) u.voice = en;
    u.rate = 1.05;
    u.pitch = 1.1;
    u.volume = Math.max(0, Math.min(1, volume));
    speechSynthesis.speak(u);
  } catch { /* speech not available: the caption still shows */ }
}
export function stopSpeech() { try { window.speechSynthesis && speechSynthesis.cancel(); } catch {} }
