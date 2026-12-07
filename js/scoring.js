// Sound Sync Showdown · marking. Sync 50 · Balance 25 · Fades 15 · Completion 10.
const clamp01 = (v) => Math.max(0, Math.min(1, v));
const r1 = (v) => Math.round(v * 10) / 10;

// blocks: [{id, fx, t}]  events: [{fx, t}]
export function syncDetail(blocks, events, set) {
  const pairs = [];
  events.forEach((e, ei) => blocks.forEach((b, bi) => { if (b.fx === e.fx) pairs.push({ ei, bi, err: Math.abs(b.t - e.t) }); }));
  pairs.sort((a, b) => a.err - b.err);
  const usedE = new Set(), usedB = new Set(), per = events.map(() => ({ score: 0, err: null }));
  for (const p of pairs) {
    if (usedE.has(p.ei) || usedB.has(p.bi)) continue;
    usedE.add(p.ei); usedB.add(p.bi);
    const s = p.err <= set.tolFull ? 1 : clamp01(1 - (p.err - set.tolFull) / (set.tolZero - set.tolFull));
    per[p.ei] = { score: s, err: p.err };
  }
  const extras = blocks.length - usedB.size;
  return { per, extras, placed: usedE.size };
}
export function scoreSync(blocks, events, set) {
  const d = syncDetail(blocks, events, set);
  const sum = d.per.reduce((a, x) => a + x.score, 0);
  return { score: r1(50 * clamp01((sum - 0.5 * d.extras) / events.length)), ...d };
}
function inRange(v, [lo, hi], soft) {
  const d = v < lo ? lo - v : v > hi ? v - hi : 0;
  return clamp01(1 - d / soft);
}
export function scoreBalance(music, fx, voice, set) {
  const m = inRange(music, set.mix.music, 25), f = inRange(fx, set.mix.fx, 25), v = inRange(voice, set.mix.voice, 25);
  const k = fx > music && voice > music ? 1 : 0.4; // the voice and effects must be louder than the music
  return { score: r1(25 * k * ((m + f + v) / 3)), music: m, fx: f, voice: v };
}
function fadeScore(v, range) {
  if (v <= 0.05) return 0;
  return Math.max(0.3, inRange(v, range, 1.2));
}
export function scoreFade(fadeIn, fadeOut, musicEnd, filmEnd, set) {
  const fi = fadeScore(fadeIn, set.fade.inRange), fo = fadeScore(fadeOut, set.fade.outRange);
  if (!set.fade.trimMusic) return { score: r1(6 * fi + 9 * fo), fadeIn: fi, fadeOut: fo, trim: 1 };
  const e = Math.abs(musicEnd - filmEnd);
  const tr = e <= set.fade.trimTol ? 1 : clamp01(1 - (e - set.fade.trimTol) / 1.5);
  return { score: r1(5 * fi + 6 * fo + 4 * tr), fadeIn: fi, fadeOut: fo, trim: tr };
}
// placedShare: share of actions with a matching sound; touched: mixer moved; inTime: stages finished before the timer (0–3)
export function scoreCompletion(placedShare, touched, inTime) {
  return r1(4 * placedShare + 3 * (touched ? 1 : 0) + inTime);
}
export function level(score) {
  if (score >= 90) return "Master Sound Designer";
  if (score >= 75) return "Pro Sound Designer";
  if (score >= 55) return "Rising Sound Designer";
  if (score >= 35) return "Junior Sound Designer";
  return "Keep Listening";
}
const FEEDBACK = {
  sync: ["Perfect timing: your sounds hit exactly on the action.", "Line up the START of each sound with the frame where the action happens. Step frame by frame with ◀ ▶ to find it."],
  balance: ["Great mix: the voice and effects are clear and the music sits nicely underneath.", "Keep the music softer than the voiceover and sound effects, so viewers hear every word and action clearly."],
  fade: ["Smooth fades: the music eases in and out like a real film.", "Add a short fade in at the start and a fade out that finishes exactly when the film ends."],
  completion: ["You finished every step: a complete soundtrack!", "Try to finish each stage before the timer runs out, and give every action a sound."],
};
export function feedback(parts) {
  const e = Object.entries(parts).sort((a, b) => b[1] - a[1]);
  const [bk, bv] = e[0], [wk, wv] = e[e.length - 1];
  return {
    good: bv >= 0.5 ? FEEDBACK[bk][0] : "You took on the Sound Sync Showdown. Every sound designer starts somewhere!",
    work: wv >= 0.95 ? "Brilliant soundtrack! Keep practising to sync even faster." : FEEDBACK[wk][1],
  };
}
