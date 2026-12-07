// Sound Sync Showdown · game flow, multitrack editor, mixer and results.
import { startSnow } from "./snow.js";
import * as ui from "./audio.js";
import * as mix from "./mix.js";
import { burst, confetti } from "./fx.js";
import { attemptsSoFar, registerAttempt, saveResult, flush, normaliseId } from "./storage.js";
import { renderGradePicker, bandOf, timeFactor, gradeById } from "./grades.js";
import { SETTINGS } from "./bands.js";
import { VW, VH, SHOT_LEN, buildFilm, drawFilm, thumb } from "./shots.js";
import * as SC from "./scoring.js";

const CFG = window.SS_CONFIG;
const PARAMS = new URLSearchParams(location.search);
const FAST = PARAMS.get("fast") === "1";
const gsap = window.gsap;
const $ = (id) => document.getElementById(id);
const sfx = ui.sfx;
const FX = mix.FX;
const reduceMotion = window.matchMedia("(prefers-reduced-motion: reduce)").matches;

const S = {
  player: null, grade: null, band: null, set: null, attempt: 0, official: true,
  film: null, library: [], blocks: [], history: [], selected: null, libSel: null,
  T: 0, playing: false, zoom: 1, basePps: 40, stage: 0, loop: false,
  music: 95, fxVol: 25, touched: { music: false, fx: false }, fadeIn: 0, fadeOut: 0, musicEnd: 0, musicMax: 0,
  inTime: 0, finalPlay: false, onEnd: null, startedAt: 0, result: null,
};
window.__SS = S; // used by automated tests
const B = () => S.set;
const stageTime = (n) => (FAST ? 6 : Math.round(B().time[n] * timeFactor(S.grade)));
let nextId = 1;

// ---------------------------------------------------------------- basics
let current = "loader";
function show(id) {
  const from = $(current), to = $(id);
  if (from === to) return;
  gsap.to(from, { opacity: 0, duration: 0.25, onComplete: () => { from.classList.remove("active"); from.style.opacity = ""; } });
  to.classList.add("active");
  gsap.fromTo(to, { opacity: 0 }, { opacity: 1, duration: 0.35, delay: 0.15 });
  current = id;
  $("snow").style.display = id === "game" ? "none" : "";
}
let toastTimer;
function toast(msg, ms = 2400) {
  const t = $("toast");
  t.textContent = msg;
  t.classList.add("show");
  clearTimeout(toastTimer);
  toastTimer = setTimeout(() => t.classList.remove("show"), ms);
}
const fmt = (s) => { s = Math.max(0, s); const m = Math.floor(s / 60); return `${String(m).padStart(2, "0")}:${(s - m * 60).toFixed(2).padStart(5, "0")}`; };
const unlockAll = () => { ui.unlock(); mix.unlock(); };

// ---------------------------------------------------------------- loader
async function runLoader() {
  const fill = document.querySelector(".loader-fill"), bar = document.querySelector(".loader-bar");
  const words = ["Loading the sounds…", "Tuning the mixer…", "Warming up the speakers…", "Ready to roll…"];
  const start = performance.now();
  let real = 0;
  const fonts = ["20px Bungee", "800 20px 'Baloo 2'", "700 20px 'Baloo 2'", "700 20px Nunito", "800 20px Nunito"];
  Promise.all(fonts.map((f) => document.fonts.load(f).catch(() => {}))).then(() => { real = 1; });
  await new Promise((resolve) => {
    let shown = 0;
    const step = () => {
      const tf = Math.min(1, (performance.now() - start) / CFG.LOADER_MIN_MS);
      shown = Math.min(Math.min(real, tf), shown + 0.02);
      const pct = Math.round(shown * 100);
      fill.style.width = pct + "%";
      bar.setAttribute("aria-valuenow", pct);
      $("loaderPct").textContent = pct + "%";
      $("loaderText").textContent = words[Math.min(words.length - 1, Math.floor(shown * words.length))];
      if (shown >= 0.999 && tf >= 1) return resolve();
      requestAnimationFrame(step);
    };
    requestAnimationFrame(step);
  });
  await gsap.to(".loader-card", { scale: 1.08, opacity: 0, duration: 0.4 });
}

// ---------------------------------------------------------------- sound check → title
function showIntro() {
  show("intro");
  const bars = [...document.querySelectorAll("#eq i")];
  const idle = gsap.to(bars, { height: () => 15 + Math.random() * 30 + "%", duration: 0.5, stagger: { each: 0.06, repeat: -1, yoyo: true }, ease: "sine.inOut" });
  let done = false;
  const go = async () => {
    if (done) return;
    done = true;
    unlockAll();
    $("checkBtn").hidden = true;
    idle.kill();
    const lbl = $("scLabel");
    const hits = [["bell", "ONE"], ["clap", "TWO"], ["boom", "THREE"]];
    for (const [fx, word] of hits) {
      mix.playFx(fx, 0, false);
      lbl.textContent = word + "…";
      if (!reduceMotion) gsap.fromTo(bars, { height: "10%" }, { height: () => 55 + Math.random() * 45 + "%", duration: 0.12, yoyo: true, repeat: 1, stagger: 0.02 });
      gsap.fromTo(lbl, { scale: 1.4 }, { scale: 1, duration: 0.3 });
      await new Promise((r) => setTimeout(r, 650));
    }
    mix.playFx("cheer", 0, false);
    lbl.textContent = "SOUND CHECK OK!";
    gsap.to(bars, { height: "100%", duration: 0.2, stagger: 0.03 });
    await new Promise((r) => setTimeout(r, 900));
    await gsap.to("#soundcheck", { opacity: 0, duration: 0.35 });
    $("soundcheck").hidden = true;
    $("introInner").hidden = false;
    gsap.from(".title span", { scale: 0.2, opacity: 0, duration: 0.6, stagger: 0.15, ease: "back.out(2)" });
    gsap.from(".subtitle, .objective, .steps-mini li", { y: 16, opacity: 0, duration: 0.35, stagger: 0.08, delay: 0.35 });
    gsap.from("#startBtn", { scale: 0, duration: 0.45, delay: 0.8, ease: "back.out(2.2)" });
    ui.startMusic();
  };
  $("soundcheck").addEventListener("pointerdown", go, { once: true });
  $("checkBtn").addEventListener("keydown", (e) => { if (e.key === "Enter" || e.key === " ") go(); });
}

// ---------------------------------------------------------------- entry
function setupEntry() {
  const form = $("entryForm"), err = $("entryError"), note = $("attemptNote");
  renderGradePicker($("gradePicker"), null, (g) => {
    S.grade = g;
    S.band = bandOf(g);
    err.textContent = "";
    $("bandNote").innerHTML = `${g.label}: <span class="band-stars">${"★".repeat(S.band.stars)}${"☆".repeat(4 - S.band.stars)}</span> ${S.band.name} level`;
    sfx.pop();
  });
  $("quizmasId").addEventListener("input", () => { note.textContent = ""; $("entryBtn").textContent = "Continue"; });
  form.addEventListener("submit", (e) => {
    e.preventDefault();
    const name = $("playerName").value.trim().replace(/\s+/g, " ");
    const id = normaliseId($("quizmasId").value);
    if (name.length < 2) { err.textContent = "Please enter your name."; sfx.wrong(); return; }
    if (!/^[A-Z0-9-]{3,20}$/.test(id)) { err.textContent = "Please enter your Quizmas ID (letters, numbers and dashes)."; sfx.wrong(); return; }
    if (!S.grade) { err.textContent = "Please choose your class."; sfx.wrong(); return; }
    err.textContent = "";
    if (attemptsSoFar(id) > 0 && !note.textContent) {
      note.textContent = "You've already played this game, so this round is practice. Your first score stays as your official score.";
      $("entryBtn").textContent = "Play a practice round";
      return;
    }
    S.player = { name, id };
    sfx.pop();
    unlockAll();
    startGame();
  });
}

// ---------------------------------------------------------------- game set-up
function shuffle(a) { for (let i = a.length - 1; i > 0; i--) { const j = Math.floor(Math.random() * (i + 1)); [a[i], a[j]] = [a[j], a[i]]; } return a; }
function startGame() {
  S.attempt = registerAttempt(S.player.id);
  S.official = S.attempt === 1;
  S.set = SETTINGS[S.band.key];
  const films = B().films;
  const pick = PARAMS.has("v") ? Number(PARAMS.get("v")) % films.length : Math.floor(Math.random() * films.length);
  S.film = buildFilm(films[pick]);
  S.library = shuffle([...new Set(S.film.events.map((e) => e.fx)), ...B().decoys]);
  S.blocks = messyStart();
  S.startBlocks = S.blocks.slice();
  S.history = [];
  S.selected = null;
  S.libSel = null;
  S.T = 0;
  S.zoom = 1;
  S.music = B().mix.start.music;
  S.fxVol = B().mix.start.fx;
  S.voiceVol = B().mix.start.voice;
  S.touched = { music: false, fx: false, voice: false };
  S.voice = { t: Math.round((S.film.shots[S.film.shots.length - 2].start + 0.4) * 100) / 100, dur: 2.4, text: "Here comes our Quizmas champion!" };
  S.fadeIn = 0;
  S.fadeOut = 0;
  S.musicMax = S.musicEnd = S.film.dur + (B().fade.trimMusic ? 2.5 : 0);
  S.inTime = 0;
  S.startedAt = performance.now();
  ui.stopMusic();
  $("bandTag").innerHTML = `${S.grade.label} · ${S.band.name} <span class="band-stars">${"★".repeat(S.band.stars)}</span>`;
  show("game");
  setTimeout(() => { fitTimeline(); stage1(); }, 80);
}

// The timeline starts messy: every sound is on it, but at the wrong time.
// Some bands also hide one sound in the library and add wrong sounds that must be deleted.
function messyStart() {
  const set = B(), ev = S.film.events, dur = S.film.dur;
  const minOff = Math.max(0.45, set.tolZero * 0.75), maxOff = minOff + 0.8;
  const missing = new Set(shuffle(ev.map((_, i) => i)).slice(0, set.start.missing));
  S.missing = [...missing].map((i) => ev[i].fx);
  const blocks = [];
  ev.forEach((e, i) => {
    if (missing.has(i)) return;
    let off = (Math.random() < 0.5 ? -1 : 1) * (minOff + Math.random() * (maxOff - minOff));
    let t = e.t + off;
    if (t < 0.05 || t > dur - 0.4) t = e.t - off;
    t = Math.max(0.05, Math.min(dur - 0.4, t));
    blocks.push({ id: "b" + nextId++, fx: e.fx, t: Math.round(t * 100) / 100 });
  });
  shuffle(set.decoys.slice()).slice(0, set.start.extra).forEach((fx, i) => {
    blocks.push({ id: "b" + nextId++, fx, t: Math.round((0.6 + ((i + 1) * dur) / (set.start.extra + 2)) * 100) / 100 });
  });
  return blocks;
}

// ---------------------------------------------------------------- timeline drawing
const tl = $("tl"), scroller = $("tlScroll"), layer = $("layer"), ruler = $("ruler");
const pps = () => S.basePps * S.zoom;
const totalLen = () => (S.stage >= 3 ? Math.max(S.film.dur, S.musicEnd) : S.film.dur);
function fitTimeline() {
  const w = scroller.clientWidth - 16;
  S.basePps = Math.max(16, w / (S.musicMax + 0.4));
  drawStatic();
}
let shotsEl = null, dynEl = null;
function drawStatic() {
  const p = pps();
  const width = Math.max(scroller.clientWidth, (S.musicMax + 0.6) * p);
  tl.style.width = width + "px";
  let r = "";
  const step = p > 140 ? 0.25 : p > 60 ? 0.5 : 1;
  for (let s = 0; s <= S.musicMax + 0.5; s += step) {
    const major = Math.abs(s - Math.round(s)) < 0.01 && (p > 30 || Math.round(s) % 2 === 0);
    r += `<i class="${major ? "major" : ""}" style="left:${s * p}px"></i>`;
    if (major) r += `<span style="left:${s * p}px">${Math.round(s)}s</span>`;
  }
  ruler.innerHTML = r;
  layer.innerHTML = "";
  shotsEl = document.createElement("div");
  dynEl = document.createElement("div");
  layer.append(shotsEl, dynEl);
  const vh = parseFloat(getComputedStyle(document.querySelector(".row-bg.v")).height) || 50;
  for (const s of S.film.shots) {
    const el = document.createElement("div");
    el.className = "vshot";
    el.style.left = s.start * p + "px";
    el.style.width = SHOT_LEN * p - 2 + "px";
    el.style.borderColor = s.colour;
    const cv = document.createElement("canvas");
    const cw = Math.max(4, Math.round(SHOT_LEN * p - 2)), ch = Math.round(vh);
    cv.width = cw; cv.height = ch; cv.style.width = cw + "px";
    const g = cv.getContext("2d");
    const tw = Math.round((ch * 16) / 9);
    for (let x = 0; x < cw; x += tw) g.drawImage(thumb(s.id, Math.round(Math.min(SHOT_LEN - 0.1, (x + tw / 2) / p) * 4) / 4), x, 0, tw, ch);
    el.appendChild(cv);
    el.insertAdjacentHTML("beforeend", `<span class="lbl">${s.name}</span>`);
    shotsEl.appendChild(el);
  }
  drawDynamic();
}
function blockStatus(b) {
  // Only used where the band shows helpers (green when the sound is on its action).
  const e = S.film.events.find((x) => x.fx === b.fx && Math.abs(x.t - b.t) <= B().tolFull + 0.05);
  return e ? "good" : "";
}
function drawDynamic() {
  if (!dynEl) return;
  const p = pps();
  let h = "";
  if (B().markers) {
    for (const e of S.film.events) {
      const done = S.blocks.some((b) => b.fx === e.fx && Math.abs(b.t - e.t) <= B().tolFull + 0.05);
      h += `<div class="marker ${done ? "done" : ""}" style="left:${e.t * p}px">${done ? "✔" : "⚡"}</div>`;
    }
  }
  for (const b of S.blocks) {
    const f = FX[b.fx];
    const st = B().markers && S.stage === 1 ? blockStatus(b) : "";
    h += `<div class="fxb ${S.selected === b.id ? "sel" : ""} ${st}" data-id="${b.id}" style="left:${b.t * p}px;width:${Math.max(24, Math.min(f.dur, 0.9) * p)}px"><i class="wave"></i><span>${f.icon}</span>${Math.min(f.dur, 0.9) * p > 70 ? `<span>${f.name}</span>` : ""}</div>`;
  }
  // voiceover
  h += `<div class="vblock" style="left:${S.voice.t * p}px;width:${S.voice.dur * p}px;${S.stage === 1 ? "opacity:.35" : ""}"><span>🎙 “${S.voice.text}”</span></div>`;
  // music
  const mw = S.musicEnd * p;
  const fi = S.fadeIn * p, fo = S.fadeOut * p;
  const dim = S.stage === 1 ? "opacity:.35" : "";
  h += `<div class="mblock" id="mblock" style="left:0;width:${mw}px;${dim}"><svg viewBox="0 0 ${Math.max(1, mw)} 32" preserveAspectRatio="none"><polygon points="0,32 0,${fi > 0 ? 32 : 0} ${fi},0 ${mw - fo},0 ${mw},${fo > 0 ? 32 : 0} ${mw},32" fill="rgba(255,255,255,.18)"/>${fi > 0 ? `<polygon points="0,0 ${fi},0 0,32" fill="rgba(6,26,58,.55)"/>` : ""}${fo > 0 ? `<polygon points="${mw - fo},0 ${mw},0 ${mw},32" fill="rgba(6,26,58,.55)"/>` : ""}</svg><span class="lbl">🎵 Quizmas Jingle${S.stage === 1 ? " (comes in at stage 2)" : ""}</span>${S.stage === 3 && B().fade.trimMusic ? `<i class="mh" id="musicHandle"></i>` : ""}</div>`;
  if (S.stage === 3 && B().fade.trimMusic) h += `<div class="film-end" style="left:${S.film.dur * p}px"><span>film ends</span></div>`;
  dynEl.innerHTML = h;
  placePlayhead();
  updateTools();
}
function placePlayhead() {
  $("playhead").style.left = S.T * pps() + "px";
  $("timecode").textContent = `${fmt(S.T)} / ${fmt(totalLen())}`;
  drawPreview();
}
function updateTools() {
  const s1 = S.stage === 1;
  const sel = S.blocks.find((b) => b.id === S.selected);
  $("addBtn").disabled = !s1 || (!sel && !S.libSel);
  $("addBtn").innerHTML = sel ? `⤓ <span>Move sound here</span>` : `＋ <span>Add at playhead</span>`;
  $("deleteBtn").disabled = !s1 || !sel;
  $("undoBtn").disabled = !s1 || !S.history.length;
  for (const id of ["addBtn", "deleteBtn", "undoBtn"]) $(id).style.visibility = s1 ? "" : "hidden";
}

// ---------------------------------------------------------------- preview
const pv = $("preview").getContext("2d");
function drawPreview() {
  pv.setTransform(1, 0, 0, 1, 0, 0);
  if (S.T >= S.film.dur) {
    pv.fillStyle = "#000";
    pv.fillRect(0, 0, VW, VH);
    pv.fillStyle = "#64748b";
    pv.font = "800 24px 'Baloo 2', sans-serif";
    pv.textAlign = "center";
    pv.fillText("(the film has ended, but the music keeps playing)", VW / 2, VH / 2);
    return;
  }
  drawFilm(pv, S.film, S.T);
  if (S.stage >= 2 && S.T >= S.voice.t && S.T < S.voice.t + S.voice.dur) {
    pv.fillStyle = "rgba(6,26,58,.78)";
    pv.fillRect(60, VH - 62, VW - 120, 44);
    pv.fillStyle = "#fff";
    pv.font = "800 22px 'Baloo 2', sans-serif";
    pv.textAlign = "center";
    pv.fillText(`🎙 ${S.voice.text}`, VW / 2, VH - 33);
  }
}

// ---------------------------------------------------------------- playback
let lastTick = 0;
function musicOn() { return S.stage >= 2; }
function fadeAt(T) {
  if (T >= S.musicEnd) return 0;
  let k = 1;
  if (S.fadeIn > 0) k = Math.min(k, T / S.fadeIn);
  if (S.fadeOut > 0) k = Math.min(k, (S.musicEnd - T) / S.fadeOut);
  return Math.max(0, Math.min(1, k));
}
function play() {
  if (S.playing) return pause();
  unlockAll();
  if (S.T >= totalLen() - 0.02) S.T = 0;
  S.playing = true;
  $("playBtn").textContent = "❚❚";
  mix.setVolumes(S.stage === 1 ? 0 : S.music, S.stage === 1 ? 80 : S.fxVol);
  if (musicOn()) { mix.setMusicFade(fadeAt(S.T)); mix.startMusicAt(S.T, S.musicEnd); }
  // a sound whose start is just under the playhead still plays when you press play on it
  for (const b of S.blocks) if (b.t <= S.T && S.T - b.t < 0.04) mix.playFx(b.fx);
  if (musicOn() && S.T > S.voice.t && S.T < S.voice.t + 0.6) mix.speak(S.voice.text, voiceLevel());
  lastTick = performance.now();
  requestAnimationFrame(tick);
}
function voiceLevel() { return Math.min(1, mix.gainOf(S.voiceVol) / 1.2); }
function pause() {
  S.playing = false;
  mix.stopSpeech();
  $("playBtn").textContent = "▶";
  mix.stopMusic();
}
function tick(now) {
  if (!S.playing) return;
  const prev = S.T;
  S.T += (now - lastTick) / 1000;
  lastTick = now;
  for (const b of S.blocks) if (b.t > prev && b.t <= S.T) mix.playFx(b.fx);
  if (musicOn() && S.voice.t > prev && S.voice.t <= S.T) mix.speak(S.voice.text, voiceLevel());
  if (musicOn()) mix.setMusicFade(fadeAt(S.T));
  const end = totalLen();
  if (S.T >= end) {
    S.T = end;
    placePlayhead();
    if (S.loop) { pause(); S.T = 0; play(); return; }
    pause();
    if (S.onEnd) { const f = S.onEnd; S.onEnd = null; f(); }
    return;
  }
  placePlayhead();
  const x = S.T * pps();
  if (x > scroller.scrollLeft + scroller.clientWidth - 40) scroller.scrollLeft = x - 60;
  requestAnimationFrame(tick);
}
function seekFromEvent(e) {
  const r = tl.getBoundingClientRect();
  S.T = Math.max(0, Math.min(totalLen(), (e.clientX - r.left) / pps()));
  placePlayhead();
}
ruler.addEventListener("pointerdown", (e) => {
  e.preventDefault();
  if (S.playing) pause();
  seekFromEvent(e);
  const mv = (ev) => seekFromEvent(ev);
  const up = () => { window.removeEventListener("pointermove", mv); window.removeEventListener("pointerup", up); };
  window.addEventListener("pointermove", mv);
  window.addEventListener("pointerup", up);
});
// tapping an empty part of the video row also moves the playhead
tl.addEventListener("pointerdown", (e) => {
  if (e.target.closest(".fxb, .mh, .ruler")) return;
  if (S.stage === 1 && S.selected && !e.target.closest(".fxb")) { S.selected = null; drawDynamic(); }
  if (e.target.closest(".vshot, .row-bg")) { if (S.playing) pause(); seekFromEvent(e); }
});
$("playBtn").addEventListener("click", play);
const stepBy = (d) => { if (S.playing) pause(); S.T = Math.max(0, Math.min(totalLen(), Math.round((S.T + d) * 100) / 100)); placePlayhead(); };
$("stepBack").addEventListener("click", () => stepBy(-B().step));
$("stepFwd").addEventListener("click", () => stepBy(B().step));
$("zoomIn").addEventListener("click", () => setZoom(S.zoom * 1.5));
$("zoomOut").addEventListener("click", () => setZoom(S.zoom / 1.5));
function setZoom(z) {
  const centre = S.T;
  S.zoom = Math.max(1, Math.min(10, z));
  drawStatic();
  scroller.scrollLeft = Math.max(0, centre * pps() - scroller.clientWidth / 2);
}

// ---------------------------------------------------------------- timer and stage cards
let timerHandle = null, timeLeft = 0, timeTotal = 1, onTimeUp = null;
function startTimer(sec, cb) {
  clearInterval(timerHandle);
  timeLeft = timeTotal = sec;
  onTimeUp = cb;
  updateTimer();
  let last = performance.now();
  timerHandle = setInterval(() => {
    const now = performance.now();
    if (!document.hidden && $("stageOverlay").hidden) timeLeft -= (now - last) / 1000;
    last = now;
    updateTimer();
    if (timeLeft <= 0) { clearInterval(timerHandle); onTimeUp && onTimeUp("time"); }
  }, 200);
}
function stopTimer() { clearInterval(timerHandle); }
function updateTimer() {
  const s = Math.max(0, Math.ceil(timeLeft));
  $("timerText").textContent = `${Math.floor(s / 60)}:${String(s % 60).padStart(2, "0")}`;
  $("timerRing").style.strokeDashoffset = String(97.4 * (1 - Math.max(0, timeLeft) / timeTotal));
  $("timer").classList.toggle("low", timeLeft <= 10);
}
function stageCard(n, title, body, btn = "Let's go!") {
  return new Promise((resolve) => {
    const o = $("stageOverlay");
    o.innerHTML = `<div class="stage-card"><p class="sn">STAGE ${n} OF 3</p><h2>${title}</h2><p>${body}</p><button class="btn btn-gold" id="stageGo">${btn}</button></div>`;
    o.hidden = false;
    gsap.from(".stage-card", { scale: 0.7, opacity: 0, duration: 0.4, ease: "back.out(1.8)" });
    sfx.whoosh();
    $("stageGo").addEventListener("click", () => { sfx.pop(); unlockAll(); o.hidden = true; resolve(); }, { once: true });
    setTimeout(() => $("stageGo")?.focus(), 400);
  });
}
function setStage(n, title) {
  S.stage = n;
  $("stageNum").textContent = `Stage ${n} of 3`;
  $("stageTitle").textContent = title;
}
function side(html, actions = "") {
  $("sideBody").innerHTML = html;
  $("sideActions").innerHTML = actions;
}

// ---------------------------------------------------------------- STAGE 1: match it
function commit(blocks) {
  S.history.push(S.blocks);
  if (S.history.length > 60) S.history.shift();
  S.blocks = blocks;
  drawDynamic();
  S.refreshSide && S.refreshSide();
}
async function stage1() {
  setStage(1, "Match It");
  drawDynamic();
  const set = B();
  await stageCard(1, "Match It", set.words.s1);
  const n = S.film.events.length;
  const refresh = () => {
    const onTrack = S.blocks.length;
    const tips = [
      set.markers ? "Drag each 🔊 sound block so its <b>left edge</b> sits on its ⚡ action." : "Drag each 🔊 sound block so its <b>left edge</b> starts on the exact frame of its action. Use ⏮ ⏭ to step through the film.",
      set.start.missing ? "One sound is missing: drag it from the library onto the 🔊 row." : "",
      set.start.extra ? `${set.start.extra > 1 ? "Some sounds don't" : "One sound doesn't"} belong in this film: tap it, then press 🗑.` : "",
    ].filter(Boolean);
    side(`<h3>Fix the sound timing</h3>
      <ul class="tips">${tips.map((t) => `<li>${t}</li>`).join("")}</ul>
      <p class="lib-title">🎧 Sound library <small>(▶ to listen · drag onto the timeline to add)</small></p>
      <div class="lib">${S.library.map((id) => `<div class="lib-item ${S.libSel === id ? "sel" : ""}" data-fx="${id}" role="button" tabindex="0"><button class="listen" data-listen="${id}" aria-label="Listen to ${FX[id].name}">▶</button><span class="ico">${FX[id].icon}</span><span class="nm">${FX[id].name}</span><span class="n">${S.blocks.filter((b) => b.fx === id).length || ""}</span></div>`).join("")}</div>
      <p style="font-size:.8rem;margin-top:6px">Sounds on the timeline: <b>${onTrack}</b> · Actions in the film: <b>${n}</b></p>`,
      `<button class="btn btn-sky small" id="matchDone">Done matching ›</button>`);
  };
  S.refreshSide = refresh;
  refresh();
  $("sideBody").onclick = (e) => {
    const l = e.target.closest("[data-listen]");
    if (l) { unlockAll(); mix.setVolumes(0, 80); mix.playFx(l.dataset.listen); }
  };
  // library items: drag onto the timeline to add, or tap to choose (then ＋ Add at playhead)
  $("sideBody").onpointerdown = (e) => {
    const it = e.target.closest(".lib-item");
    if (!it || e.target.closest("[data-listen]")) return;
    e.preventDefault();
    unlockAll();
    const fx = it.dataset.fx, sx = e.clientX, sy = e.clientY;
    let ghost = null, moved = false;
    const mv = (ev) => {
      if (!moved && Math.hypot(ev.clientX - sx, ev.clientY - sy) < 7) return;
      if (!moved) {
        moved = true;
        ghost = document.createElement("div");
        ghost.className = "fxb drag-ghost";
        ghost.innerHTML = `<span>${FX[fx].icon}</span><span>${FX[fx].name}</span>`;
        document.body.appendChild(ghost);
      }
      ghost.style.left = ev.clientX - 6 + "px";
      ghost.style.top = ev.clientY - 16 + "px";
      const r = tl.getBoundingClientRect();
      const inside = ev.clientX >= r.left && ev.clientX <= r.right && ev.clientY >= r.top && ev.clientY <= r.bottom;
      tl.classList.toggle("drop-ok", inside);
      if (inside) { S.T = Math.max(0, Math.min(S.film.dur - 0.05, (ev.clientX - 6 - r.left) / pps())); placePlayhead(); }
    };
    const up = (ev) => {
      window.removeEventListener("pointermove", mv);
      window.removeEventListener("pointerup", up);
      tl.classList.remove("drop-ok");
      if (ghost) ghost.remove();
      if (!moved) {
        S.libSel = fx;
        S.selected = null;
        mix.setVolumes(0, 80);
        mix.playFx(fx);
        refresh();
        drawDynamic();
        return;
      }
      const r = tl.getBoundingClientRect();
      if (ev.clientX >= r.left && ev.clientX <= r.right && ev.clientY >= r.top && ev.clientY <= r.bottom) {
        S.libSel = fx;
        S.selected = null;
        addOrMove();
        S.libSel = null;
        refresh();
      }
    };
    window.addEventListener("pointermove", mv);
    window.addEventListener("pointerup", up);
  };
  $("sideBody").onkeydown = (e) => { if ((e.key === "Enter" || e.key === " ") && e.target.classList.contains("lib-item")) { e.preventDefault(); S.libSel = e.target.dataset.fx; S.selected = null; refresh(); drawDynamic(); } };
  let done = false;
  const finish = (why) => {
    if (done) return;
    done = true;
    stopTimer();
    if (S.playing) pause();
    if (why !== "time") S.inTime++;
    S.selected = null;
    S.libSel = null;
    S.refreshSide = null;
    $("sideBody").onclick = null;
    $("sideBody").onpointerdown = null;
    if (why === "time") toast("Time's up! On to the mix.");
    stage2();
  };
  $("sideActions").onclick = (e) => {
    if (e.target.id !== "matchDone") return;
    if (S.blocks.length !== n && !$("matchDone").dataset.sure) {
      $("matchDone").dataset.sure = "1";
      $("matchDone").textContent = "Finish anyway ›";
      toast(S.blocks.length < n ? `There are ${n} actions but only ${S.blocks.length} sounds. Is one missing?` : `There are ${n} actions but ${S.blocks.length} sounds. Does one not belong?`, 2800);
      return;
    }
    finish("done");
  };
  startTimer(stageTime(1), finish);
}
function addOrMove() {
  if (S.stage !== 1) return;
  let t = Math.round(S.T * 100) / 100;
  const sel = S.blocks.find((b) => b.id === S.selected);
  if (sel) {
    commit(S.blocks.map((b) => (b.id === sel.id ? { ...b, t } : b)));
    sfx.snap();
    return;
  }
  if (!S.libSel) { toast("Tap a sound in the library first."); return; }
  if (t >= S.film.dur - 0.05) { toast("Move the playhead inside the film first."); return; }
  // Starter: a sound added close to a ⚡ snaps onto it.
  if (B().snapToMarker) {
    const near = S.film.events.filter((e) => Math.abs(e.t - t) <= B().snapToMarker).sort((a, b) => Math.abs(a.t - t) - Math.abs(b.t - t))[0];
    if (near) t = near.t;
  }
  const b = { id: "b" + nextId++, fx: S.libSel, t };
  commit([...S.blocks, b]);
  sfx.snap();
  mix.setVolumes(0, 80);
  mix.playFx(b.fx);
  const el = dynEl.querySelector(`[data-id="${b.id}"]`);
  if (el) { const r = el.getBoundingClientRect(); burst(r.left + 6, r.top + r.height / 2, ["♪", "♫", "✦"], 8); }
}
$("addBtn").addEventListener("click", addOrMove);
$("deleteBtn").addEventListener("click", deleteSelected);
function deleteSelected() {
  if (S.stage !== 1 || !S.selected) return;
  commit(S.blocks.filter((b) => b.id !== S.selected));
  S.selected = null;
  drawDynamic();
  sfx.whoosh();
}
$("undoBtn").addEventListener("click", () => {
  if (S.stage !== 1 || !S.history.length) return;
  S.blocks = S.history.pop();
  if (!S.blocks.some((b) => b.id === S.selected)) S.selected = null;
  sfx.pop();
  drawDynamic();
  S.refreshSide && S.refreshSide();
});
document.addEventListener("keydown", (e) => {
  if (current !== "game" || e.target.closest("input")) return;
  if (!$("stageOverlay").hidden) return;
  if (e.key === " ") { e.preventDefault(); play(); }
  else if (S.stage === 1 && (e.key === "Delete" || e.key === "Backspace")) { e.preventDefault(); deleteSelected(); }
  else if (S.stage === 1 && e.key.toLowerCase() === "a") addOrMove();
  else if (e.key === "ArrowLeft") stepBy(-B().step);
  else if (e.key === "ArrowRight") stepBy(B().step);
  else if (S.stage === 1 && (e.ctrlKey || e.metaKey) && e.key.toLowerCase() === "z") $("undoBtn").click();
});
// drag sound blocks (stage 1) and the music end handle (stage 3)
layer.addEventListener("pointerdown", (e) => {
  const blk = e.target.closest(".fxb");
  const mh = e.target.closest(".mh");
  if (S.stage === 1 && blk) {
    e.preventDefault();
    e.stopPropagation();
    unlockAll();
    if (S.playing) pause();
    const id = blk.dataset.id;
    const b0 = S.blocks.find((b) => b.id === id);
    S.selected = id;
    S.libSel = null;
    S.refreshSide && S.refreshSide();
    const startX = e.clientX, p = pps(), before = S.blocks;
    let moved = false;
    const mv = (ev) => {
      const dx = ev.clientX - startX;
      if (!moved && Math.abs(dx) < 5) return;
      moved = true;
      const t = Math.max(0, Math.min(S.film.dur - 0.05, Math.round((b0.t + dx / p) * 100) / 100));
      S.blocks = before.map((b) => (b.id === id ? { ...b, t } : b));
      S.T = t;
      drawDynamic();
      $("frameTag").textContent = `${FX[b0.fx].icon} starts at ${t.toFixed(2)} s`;
    };
    const up = () => {
      window.removeEventListener("pointermove", mv);
      window.removeEventListener("pointerup", up);
      $("frameTag").textContent = "";
      if (moved) {
        const after = S.blocks;
        S.blocks = before;
        commit(after);
        sfx.snap();
      } else {
        S.T = b0.t;
        drawDynamic();
        mix.setVolumes(0, 80);
        mix.playFx(b0.fx);
      }
    };
    window.addEventListener("pointermove", mv);
    window.addEventListener("pointerup", up);
    drawDynamic();
    return;
  }
  if (S.stage === 3 && mh) {
    e.preventDefault();
    e.stopPropagation();
    if (S.playing) pause();
    const startX = e.clientX, p = pps(), orig = S.musicEnd;
    const mv = (ev) => {
      S.musicEnd = Math.max(S.film.dur - 2, Math.min(S.musicMax, Math.round((orig + (ev.clientX - startX) / p) * 100) / 100));
      S.T = Math.min(S.musicEnd, S.T);
      drawDynamic();
      $("frameTag").textContent = `Music ends at ${S.musicEnd.toFixed(2)} s · film ends at ${S.film.dur.toFixed(2)} s`;
      S.refreshSide && S.refreshSide();
    };
    const up = () => {
      window.removeEventListener("pointermove", mv);
      window.removeEventListener("pointerup", up);
      $("frameTag").textContent = "";
      sfx.snap();
    };
    window.addEventListener("pointermove", mv);
    window.addEventListener("pointerup", up);
  }
});

// ---------------------------------------------------------------- STAGE 2: balance it
async function stage2() {
  setStage(2, "Balance It");
  S.T = 0;
  drawDynamic();
  const set = B();
  await stageCard(2, "Balance It", set.words.s2, "Play the mix");
  const refreshHelper = () => {
    const h = $("helper");
    if (!h) return;
    if (set.mix.helper) {
      const [mlo, mhi] = set.mix.music, [flo] = set.mix.fx, [vlo] = set.mix.voice;
      let face = "😊", msg = "Sounds great! Voice and effects clear, music underneath.";
      if (S.music > mhi && (S.music >= S.fxVol || S.music >= S.voiceVol)) { face = "🙉"; msg = "The music is drowning out the voice and effects!"; }
      else if (S.voiceVol < vlo) { face = "🗣️"; msg = "We can't hear the presenter. Turn the voice up."; }
      else if (S.fxVol < flo) { face = "🔇"; msg = "The sound effects are too quiet."; }
      else if (S.music > mhi) { face = "😬"; msg = "The music is still a bit loud."; }
      else if (S.music < mlo) { face = "🤔"; msg = "Now the music is too quiet: we can hardly hear it."; }
      h.innerHTML = `<span class="face">${face}</span><span>${msg}</span>`;
    } else {
      const d1 = mix.dbOf(S.fxVol) - mix.dbOf(S.music), d2 = mix.dbOf(S.voiceVol) - mix.dbOf(S.music);
      const f = (d) => (Number.isFinite(d) ? (d >= 0 ? "+" : "") + d.toFixed(1) : "∞");
      h.innerHTML = `<span class="face">📊</span><span>Compared with the music: voice <b>${f(d2)} dB</b>, effects <b>${f(d1)} dB</b>.</span>`;
    }
  };
  const db = (v) => (v <= 0 ? "−∞ dB" : `${mix.dbOf(v).toFixed(1)} dB`);
  const ch = (key, icon, label, val) => `<div class="ch"><div class="ch-top"><span>${icon} ${label}</span><b id="${key}Val"></b></div><input type="range" id="${key}Slider" min="0" max="100" step="1" value="${val}" aria-label="${label} volume"><div class="meter"><i id="${key}Meter"></i></div></div>`;
  side(`<h3>Mixing desk</h3><p>The film is playing. Move the sliders until every word and every action is clear.</p>
    <div class="mixer">${ch("v", "🎙", "Voiceover", S.voiceVol)}${ch("f", "🔊", "Sound effects", S.fxVol)}${ch("m", "🎵", "Music", S.music)}</div>
    <div class="helper" id="helper"></div>${mix.canSpeak() ? "" : '<p style="font-size:.78rem">(This device can\'t play the voice, so watch for the 🎙 caption.)</p>'}`,
    `<button class="btn btn-sky small" id="mixDone">Done mixing ›</button>`);
  const showVals = () => {
    $("mVal").textContent = set.mix.helper ? `${S.music}%` : db(S.music);
    $("fVal").textContent = set.mix.helper ? `${S.fxVol}%` : db(S.fxVol);
    $("vVal").textContent = set.mix.helper ? `${S.voiceVol}%` : db(S.voiceVol);
    refreshHelper();
  };
  showVals();
  $("mSlider").addEventListener("input", (e) => { S.music = +e.target.value; S.touched.music = true; mix.setVolumes(S.music, S.fxVol); showVals(); });
  $("fSlider").addEventListener("input", (e) => { S.fxVol = +e.target.value; S.touched.fx = true; mix.setVolumes(S.music, S.fxVol); showVals(); });
  $("vSlider").addEventListener("input", (e) => { S.voiceVol = +e.target.value; S.touched.voice = true; showVals(); });
  $("vSlider").addEventListener("change", () => { if (S.playing && S.T >= S.voice.t && S.T < S.voice.t + S.voice.dur) mix.speak(S.voice.text, voiceLevel()); });
  let meterRaf;
  const meters = () => {
    const lv = S.playing ? Math.min(1, mix.level() * 3) : 0;
    const fxHit = S.playing && S.blocks.some((b) => S.T >= b.t && S.T < b.t + FX[b.fx].dur * 0.6);
    const vHit = S.playing && S.T >= S.voice.t && S.T < S.voice.t + S.voice.dur;
    $("mMeter") && ($("mMeter").style.width = `${S.playing ? Math.min(100, S.music * (0.75 + lv * 0.4)) : 0}%`);
    $("fMeter") && ($("fMeter").style.width = `${fxHit ? Math.min(100, S.fxVol * (0.85 + lv * 0.3)) : 0}%`);
    $("vMeter") && ($("vMeter").style.width = `${vHit ? Math.min(100, S.voiceVol * (0.8 + Math.random() * 0.25)) : 0}%`);
    meterRaf = requestAnimationFrame(meters);
  };
  meters();
  S.loop = true;
  play();
  let done = false;
  const finish = (why) => {
    if (done) return;
    done = true;
    stopTimer();
    S.loop = false;
    if (S.playing) pause();
    cancelAnimationFrame(meterRaf);
    if (why !== "time") S.inTime++;
    if (why === "time") toast("Time's up! Let's polish the music.");
    stage3();
  };
  $("sideActions").onclick = (e) => { if (e.target.id === "mixDone") finish("done"); };
  startTimer(stageTime(2), finish);
}

// ---------------------------------------------------------------- STAGE 3: polish it
const FADE_IN = [[0, "No fade"], [0.3, "Quick"], [1, "Smooth"], [3, "Very slow"]];
const FADE_OUT = [[0, "No fade"], [0.3, "Quick"], [1.5, "Smooth"], [3, "Very slow"]];
async function stage3() {
  setStage(3, "Polish It");
  S.T = 0;
  drawStatic();
  const set = B();
  await stageCard(3, "Polish It", set.words.s3);
  const render = () => {
    const trimNote = set.fade.trimMusic
      ? `<div class="trim-note ${Math.abs(S.musicEnd - S.film.dur) <= 0.02 ? "ok" : ""}">${Math.abs(S.musicEnd - S.film.dur) <= 0.02 ? "✔ The music ends with the film." : `✂ The music ends <b>${Math.abs(S.musicEnd - S.film.dur).toFixed(2)} s</b> ${S.musicEnd > S.film.dur ? "after" : "before"} the film. Drag the yellow handle on the 🎵 music to the red line.`}</div>`
      : "";
    const chips = (list, cur, kind) => `<div class="chips fade-chips">${list.map(([v, l]) => `<button class="chip ${Math.abs(cur - v) < 0.01 && S.touched[kind] ? "sel" : ""}" data-${kind}="${v}">${l}${v ? ` <small>${v} s</small>` : ""}</button>`).join("")}</div>`;
    side(`<h3>Music fades</h3><p>A fade makes the music grow from silence at the start, or sink to silence at the end. Choose one for each end of the 🎵 music.</p>
      ${trimNote}
      <p class="fade-q">↗ How should the music <b>start</b>?</p>${chips(FADE_IN, S.fadeIn, "fin")}
      <p class="fade-q">↘ How should the music <b>end</b>?</p>${chips(FADE_OUT, S.fadeOut, "fout")}`,
      `<button class="btn btn-sky small" id="previewBtn">▶ Preview</button><button class="btn btn-gold small" id="finishBtn">See my score ›</button>`);
  };
  S.refreshSide = render;
  render();
  $("sideBody").onclick = (e) => {
    const a = e.target.closest("[data-fin]"), b = e.target.closest("[data-fout]");
    if (a) { S.fadeIn = +a.dataset.fin; S.touched.fin = true; sfx.pop(); render(); drawDynamic(); if (S.playing) pause(); S.T = 0; play(); setTimeout(() => { if (S.playing && S.T < 4) pause(); }, 3400); }
    if (b) { S.fadeOut = +b.dataset.fout; S.touched.fout = true; sfx.pop(); render(); drawDynamic(); if (S.playing) pause(); S.T = Math.max(0, S.musicEnd - 3.4); play(); }
  };
  let done = false;
  const finish = (why) => {
    if (done) return;
    done = true;
    stopTimer();
    if (S.playing) pause();
    if (why !== "time") S.inTime++;
    S.refreshSide = null;
    $("sideBody").onclick = null;
    finalPreview();
  };
  $("sideActions").onclick = (e) => {
    if (e.target.id === "previewBtn") { if (S.playing) pause(); S.T = 0; play(); }
    if (e.target.id === "finishBtn") finish("done");
  };
  startTimer(stageTime(3), finish);
}

function finalPreview() {
  $("sideActions").onclick = null;
  side(`<h3>🎬 Premiere!</h3><p>Here's the Quizmas Event Day film with your soundtrack.</p>`, `<button class="btn btn-gold small" id="skipFinal">Skip to my score ›</button>`);
  S.T = 0;
  S.finalPlay = true;
  const end = () => { S.onEnd = null; finishGame(); };
  S.onEnd = end;
  $("skipFinal").addEventListener("click", () => { S.onEnd = null; if (S.playing) pause(); end(); });
  play();
}

// ---------------------------------------------------------------- results
async function finishGame() {
  S.finalPlay = false;
  stopTimer();
  mix.stopMusic();
  const set = B();
  const sync = SC.scoreSync(S.blocks, S.film.events, set);
  const bal = SC.scoreBalance(S.music, S.fxVol, S.voiceVol, set);
  const fade = SC.scoreFade(S.fadeIn, S.fadeOut, S.musicEnd, S.film.dur, set);
  const placedShare = sync.placed / S.film.events.length;
  const completion = SC.scoreCompletion(placedShare, S.touched.music && S.touched.fx && S.touched.voice, Math.min(3, S.inTime));
  const score = Math.round(sync.score + bal.score + fade.score + completion);
  const fb = SC.feedback({ sync: sync.score / 50, balance: bal.score / 25, fade: fade.score / 15, completion: completion / 10 });
  const seconds = Math.round((performance.now() - S.startedAt) / 1000);
  const coarse = window.matchMedia("(pointer: coarse)").matches;
  const onTime = sync.per.filter((p) => p.score >= 0.99).length;
  S.result = {
    timestamp: new Date().toISOString(),
    name: S.player.name, quizmasId: S.player.id,
    grade: S.grade.label, gradeNumber: S.grade.n, band: S.band.name,
    game: CFG.GAME_ID, gameName: CFG.GAME_NAME,
    attempt: S.attempt, official: S.official,
    score, maxScore: 100, level: SC.level(score),
    breakdown: `${S.grade.label} (${S.band.name}) · Sync ${sync.score}/50 · Balance ${bal.score}/25 · Fades ${fade.score}/15 · Completion ${completion}/10`,
    progress: `${onTime}/${S.film.events.length} sounds in sync · voice ${S.voiceVol}% · effects ${S.fxVol}% · music ${S.music}% · fade in ${S.fadeIn.toFixed(1)}s · fade out ${S.fadeOut.toFixed(1)}s`,
    syncScore: sync.score, balanceScore: bal.score, fadeScore: fade.score, completionScore: completion,
    extraSounds: sync.extras, musicEndGap: Math.round((S.musicEnd - S.film.dur) * 100) / 100,
    totalSeconds: seconds, device: coarse ? (Math.min(screen.width, screen.height) < 700 ? "phone" : "tablet") : "computer",
    strength: fb.good, improve: fb.work,
  };
  show("results");
  $("attemptTag").textContent = `${S.official ? "OFFICIAL SCORE" : `PRACTICE ROUND ${S.attempt - 1} · NOT COUNTED`} · ${S.grade.label.toUpperCase()} · ${S.band.name.toUpperCase()} LEVEL`;
  $("levelTitle").textContent = S.result.level;
  $("resultsName").textContent = S.player.name;
  $("statusLine").innerHTML = `🔊 ${onTime}/${S.film.events.length} sounds in sync${sync.extras ? ` · ${sync.extras} extra sound${sync.extras > 1 ? "s" : ""} left in` : ""} · 🎚 voice ${S.voiceVol}% · effects ${S.fxVol}% · music ${S.music}% · 🎵 fades ${S.fadeIn ? S.fadeIn + " s" : "none"} / ${S.fadeOut ? S.fadeOut + " s" : "none"}`;
  $("fbGood").textContent = fb.good;
  $("fbWork").textContent = fb.work;
  const rows = [["Sound sync", sync.score, 50], ["Volume balance", bal.score, 25], ["Fade in / out", fade.score, 15], ["Completion", completion, 10]];
  $("bars").innerHTML = rows.map(([n, v, m]) => `<li><div class="row"><span>${n}</span><span>${v} / ${m}</span></div><div class="bar"><i data-w="${(v / m) * 100}"></i></div></li>`).join("");
  setTimeout(() => document.querySelectorAll(".bars i").forEach((i) => { i.style.width = i.dataset.w + "%"; }), 400);
  const c = { v: 0 };
  $("scoreNum").textContent = "0";
  gsap.to(c, { v: score, duration: 1.4, delay: 0.4, ease: "power2.out", onUpdate: () => { $("scoreNum").textContent = Math.round(c.v); }, onComplete: () => sfx.fanfare() });
  gsap.from(".trophy", { scale: 0, rotation: -30, duration: 0.6, delay: 0.3, ease: "back.out(2.5)" });
  if (score >= 55) setTimeout(() => confetti($("confetti"), 3), 700);
  $("saveStatus").className = "save-status";
  $("saveStatus").textContent = "Saving your score…";
  const st = await saveResult(S.result);
  $("saveStatus").classList.toggle("ok", st === "sent");
  $("saveStatus").textContent = st === "sent" ? (S.official ? "✓ Official score saved to Quizmas." : "✓ Practice round saved (your official score doesn't change).") : st === "queued" ? "✓ Score saved on this device. It will be sent to Quizmas automatically." : "✓ Saved on this device. It will upload when you're back online.";
}

// ---------------------------------------------------------------- boot
function boot() {
  startSnow($("snow"));
  setupEntry();
  $("startBtn").addEventListener("click", () => { unlockAll(); sfx.pop(); show("entry"); setTimeout(() => $("playerName").focus(), 450); });
  $("againBtn").addEventListener("click", () => {
    sfx.pop();
    $("entryBtn").textContent = "Play a practice round";
    $("attemptNote").textContent = "This round is practice. Your first score stays as your official score.";
    show("entry");
  });
  $("muteBtn").addEventListener("click", () => {
    const m = !ui.isMuted();
    ui.setMuted(m);
    mix.setMuted(m);
    $("muteBtn").firstChild.textContent = m ? "🔇" : "🔊";
  });
  window.addEventListener("resize", () => { if (current === "game" && S.stage) fitTimeline(); });
  flush();
  // Staff testing shortcut: ?skip=S2 jumps straight into the game as a test player in that class.
  const skip = PARAMS.get("skip");
  if (skip) {
    const g = gradeById(skip.toUpperCase()) || gradeById("J2");
    S.grade = g;
    S.band = bandOf(g);
    S.player = { name: "Test Player", id: "TEST-" + g.id };
    $("loader").classList.remove("active");
    current = "entry";
    startGame();
    return;
  }
  runLoader().then(showIntro);
}
boot();
