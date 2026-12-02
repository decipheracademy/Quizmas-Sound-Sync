// Sound Sync Showdown · the "Quizmas Event Day" film, drawn live on a canvas.
// Each shot has one sharp action moment that needs a sound effect.
export const VW = 640, VH = 360;
const TAU = Math.PI * 2;
const C = { navy: "#0b2f6b", deep: "#061a3a", sky: "#4fc3f7", white: "#ffffff", gold: "#f6c453", red: "#ef3b4f", green: "#2ec27e", purple: "#8e5cf7", orange: "#ff9f43", pink: "#ff6fa8", skin: ["#8d5524", "#c68642", "#6b3e1f", "#a0662f", "#e0ac69"] };


// ---------- little drawing helpers ----------
function rr(g, x, y, w, h, r) {
  g.beginPath();
  g.moveTo(x + r, y);
  g.arcTo(x + w, y, x + w, y + h, r);
  g.arcTo(x + w, y + h, x, y + h, r);
  g.arcTo(x, y + h, x, y, r);
  g.arcTo(x, y, x + w, y, r);
  g.closePath();
}
function text(g, s, x, y, size, colour, { font = "800 SIZEpx 'Baloo 2', Nunito, sans-serif", align = "center", stroke = null, sw = 6 } = {}) {
  g.font = font.replace("SIZE", size);
  g.textAlign = align;
  g.textBaseline = "middle";
  if (stroke) { g.lineWidth = sw; g.strokeStyle = stroke; g.lineJoin = "round"; g.strokeText(s, x, y); }
  g.fillStyle = colour;
  g.fillText(s, x, y);
}
const ease = (t) => (t < 0 ? 0 : t > 1 ? 1 : 1 - Math.pow(1 - t, 3));
const back = (t) => { t = Math.max(0, Math.min(1, t)); const c = 1.7; return 1 + (c + 1) * Math.pow(t - 1, 3) + c * Math.pow(t - 1, 2); };

// A simple friendly person. pose: { arm: 0..1 raised, walk: phase, hold }
function person(g, x, y, s, i, pose = {}) {
  const skin = C.skin[i % C.skin.length];
  const shirt = [C.sky, C.red, C.green, C.purple, C.orange, C.pink][i % 6];
  g.save();
  g.translate(x, y);
  g.scale(s, s);
  const step = pose.walk != null ? Math.sin(pose.walk) * 6 : 0;
  // legs
  g.strokeStyle = "#1e293b";
  g.lineWidth = 7;
  g.lineCap = "round";
  g.beginPath();
  g.moveTo(-6, 0); g.lineTo(-6 - step, 26);
  g.moveTo(6, 0); g.lineTo(6 + step, 26);
  g.stroke();
  // body
  rr(g, -16, -40, 32, 44, 12);
  g.fillStyle = shirt;
  g.fill();
  // arms
  g.strokeStyle = skin;
  g.lineWidth = 6;
  const arm = pose.arm || 0;
  g.beginPath();
  g.moveTo(-14, -32); g.lineTo(-24, -12 - arm * 40);
  g.moveTo(14, -32); g.lineTo(pose.hold ? 24 : 24, pose.hold ? -26 : -12 - (pose.arm2 || 0) * 40);
  g.stroke();
  // head
  g.fillStyle = skin;
  g.beginPath();
  g.arc(0, -56, 15, 0, TAU);
  g.fill();
  g.fillStyle = "#111827";
  g.beginPath();
  g.arc(0, -61, 15, Math.PI, TAU);
  g.fill();
  // face
  g.fillStyle = "#111827";
  g.beginPath(); g.arc(-5, -55, 1.8, 0, TAU); g.arc(5, -55, 1.8, 0, TAU); g.fill();
  g.strokeStyle = "#111827"; g.lineWidth = 1.6;
  g.beginPath(); g.arc(0, -51, 5, 0.2, Math.PI - 0.2); g.stroke();
  g.restore();
}

function snow(g, t, n = 40, alpha = 0.8) {
  g.fillStyle = `rgba(255,255,255,${alpha})`;
  for (let i = 0; i < n; i++) {
    const x = (i * 97 + Math.sin(t + i) * 12) % VW;
    const y = ((i * 53 + t * (20 + (i % 5) * 8)) % (VH + 20)) - 10;
    g.beginPath();
    g.arc(x, y, 1.5 + (i % 3), 0, TAU);
    g.fill();
  }
}
function hall(g) {
  const gr = g.createLinearGradient(0, 0, 0, VH);
  gr.addColorStop(0, "#123b7a");
  gr.addColorStop(1, "#0b2f6b");
  g.fillStyle = gr;
  g.fillRect(0, 0, VW, VH);
  g.fillStyle = "#e6eef8";
  g.fillRect(0, 280, VW, 80);
  g.fillStyle = "rgba(11,47,107,.12)";
  for (let x = 0; x < VW; x += 40) g.fillRect(x, 280, 2, 80);
  // bunting
  for (let i = 0; i < 16; i++) {
    g.fillStyle = [C.red, C.gold, C.green, C.sky][i % 4];
    g.beginPath();
    g.moveTo(i * 42, 14 + Math.sin(i) * 3);
    g.lineTo(i * 42 + 40, 14 + Math.sin(i + 1) * 3);
    g.lineTo(i * 42 + 20, 40);
    g.closePath();
    g.fill();
  }
}
function confettiRain(g, t, n = 50) {
  for (let i = 0; i < n; i++) {
    const x = (i * 71 + Math.sin(t * 2 + i) * 20) % VW;
    const y = ((i * 37 + t * 120) % (VH + 30)) - 20;
    g.save();
    g.translate(x, y);
    g.rotate(t * 3 + i);
    g.fillStyle = [C.gold, C.red, C.sky, C.green, C.pink][i % 5];
    g.fillRect(-4, -2, 8, 4);
    g.restore();
  }
}

const clamp01 = (v) => Math.max(0, Math.min(1, v));
function rays(g, x, y, r0, r1, n, alpha, colour = "#fff") {
  g.save();
  g.globalAlpha = alpha;
  g.strokeStyle = colour;
  g.lineWidth = 5;
  g.lineCap = "round";
  for (let i = 0; i < n; i++) {
    const a = (i / n) * TAU;
    g.beginPath();
    g.moveTo(x + Math.cos(a) * r0, y + Math.sin(a) * r0);
    g.lineTo(x + Math.cos(a) * r1, y + Math.sin(a) * r1);
    g.stroke();
  }
  g.restore();
}
function label(g, s) { text(g, s, 20, 30, 20, C.white, { align: "left", stroke: C.navy }); }

// Every shot is 3 seconds long. `at` is the moment of the action (seconds into the shot).
export const SHOT_LEN = 3;
export const SHOTS = {
  bell: {
    name: "Arrival", fx: "bell", at: 1.4, colour: "#2ec27e", action: "The bell is hit",
    draw(g, t, at) {
      const gr = g.createLinearGradient(0, 0, 0, VH);
      gr.addColorStop(0, "#7dd3fc"); gr.addColorStop(1, "#dff3ff");
      g.fillStyle = gr; g.fillRect(0, 0, VW, VH);
      g.fillStyle = "#f8fafc"; g.fillRect(300, 70, 300, 200);
      g.fillStyle = C.navy; g.fillRect(300, 60, 300, 18);
      g.fillStyle = "#93c5fd"; for (let i = 0; i < 4; i++) g.fillRect(320 + i * 70, 110, 44, 40);
      rr(g, 330, 82, 240, 26, 6); g.fillStyle = C.red; g.fill();
      text(g, "QUIZMAS EVENT DAY", 450, 96, 16, C.white);
      g.fillStyle = "#cbd5e1"; g.fillRect(0, 270, VW, 90);
      // bell on a post
      g.fillStyle = "#475569"; g.fillRect(196, 120, 8, 160); g.fillRect(170, 116, 60, 8);
      const after = t - at;
      const swing = after > 0 ? Math.sin(after * 18) * Math.exp(-after * 2.5) * 0.5 : 0;
      g.save(); g.translate(200, 124); g.rotate(swing);
      g.fillStyle = C.gold;
      g.beginPath(); g.moveTo(-26, 52); g.quadraticCurveTo(-24, 6, 0, 4); g.quadraticCurveTo(24, 6, 26, 52); g.closePath(); g.fill();
      g.fillStyle = "#b45309"; g.beginPath(); g.arc(0, 56, 7, 0, TAU); g.fill();
      g.restore();
      // student with a stick walks up and strikes
      const walk = clamp01(t / (at - 0.25));
      const px = 40 + walk * 100;
      const strike = t < at ? clamp01((t - (at - 0.25)) / 0.25) : clamp01(1 - (t - at) / 0.3);
      person(g, px, 300, 1.1, 1, { walk: walk < 1 ? t * 9 : null, arm2: 0.25 + strike * 0.55 });
      g.strokeStyle = "#7c2d12"; g.lineWidth = 5; g.lineCap = "round";
      g.beginPath(); g.moveTo(px + 26, 300 - 64 - strike * 30); g.lineTo(px + 26 + 30 + strike * 22, 300 - 100 - strike * 6); g.stroke();
      if (after >= 0 && after < 0.6) rays(g, 200, 160, 50, 75 + after * 40, 10, 1 - after / 0.6, C.gold);
      if (after >= 0 && after < 0.8) text(g, "DING!", 200, 70, 34, C.gold, { stroke: C.navy, sw: 7 });
      label(g, "ARRIVAL");
    },
  },
  ding: {
    name: "Coding", fx: "ding", at: 1.6, colour: "#8e5cf7", action: "The code works",
    draw(g, t, at) {
      hall(g);
      g.fillStyle = "#8b5a2b"; g.fillRect(150, 250, 340, 16);
      rr(g, 220, 90, 220, 150, 10); g.fillStyle = "#0f172a"; g.fill();
      g.fillStyle = "#94a3b8"; g.fillRect(200, 244, 260, 8);
      const cols = [C.sky, C.green, C.gold, C.pink, C.white];
      const lines = Math.min(8, Math.floor(t * 5));
      for (let i = 0; i < lines; i++) { g.fillStyle = cols[i % 5]; g.fillRect(236 + (i % 3) * 10, 104 + i * 15, 60 + ((i * 37) % 90), 7); }
      const after = t - at;
      if (after >= 0) {
        const k = back(after / 0.25);
        g.fillStyle = `rgba(46,194,126,${Math.max(0.15, 0.9 - after * 0.5)})`;
        rr(g, 220, 90, 220, 150, 10); g.fill();
        g.save(); g.translate(330, 158); g.scale(k, k);
        g.strokeStyle = C.white; g.lineWidth = 14; g.lineCap = "round"; g.lineJoin = "round";
        g.beginPath(); g.moveTo(-34, 0); g.lineTo(-8, 26); g.lineTo(38, -28); g.stroke();
        g.restore();
        if (after < 0.5) rays(g, 330, 158, 90, 110, 12, 1 - after / 0.5, C.green);
        text(g, "IT WORKS!", 330, 64, 28, C.green, { stroke: C.navy });
      }
      person(g, 120, 300, 1.15, 2, { arm2: after > 0 ? 0.9 : 0.2, arm: after > 0.1 ? 0.9 : 0 });
      label(g, "CODING");
    },
  },
  pop: {
    name: "Decorating", fx: "pop", at: 1.5, colour: "#ff6fa8", action: "The balloon pops",
    draw(g, t, at) {
      hall(g);
      const after = t - at;
      // balloon
      if (after < 0) {
        const wob = Math.sin(t * 3) * 4;
        g.strokeStyle = "#e2e8f0"; g.lineWidth = 2; g.beginPath(); g.moveTo(380, 250); g.quadraticCurveTo(370 + wob, 220, 380, 196); g.stroke();
        g.fillStyle = C.red; g.beginPath(); g.ellipse(380, 150 + wob, 44, 52, 0, 0, TAU); g.fill();
        g.fillStyle = "rgba(255,255,255,.45)"; g.beginPath(); g.ellipse(366, 132 + wob, 10, 16, -0.4, 0, TAU); g.fill();
      } else if (after < 0.7) {
        for (let i = 0; i < 12; i++) {
          const a = (i / 12) * TAU, d = 30 + after * 260;
          g.save(); g.translate(380 + Math.cos(a) * d, 150 + Math.sin(a) * d + after * after * 200); g.rotate(a + after * 8);
          g.fillStyle = C.red; g.fillRect(-7, -4, 14, 8); g.restore();
        }
        rays(g, 380, 150, 30, 70 + after * 60, 14, 1 - after / 0.7, C.gold);
        text(g, "POP!", 380, 150, 46, C.white, { stroke: C.red, sw: 8 });
      }
      // student with a pin, moving in
      const k = clamp01(t / at);
      const px = 150 + ease(k) * 150;
      person(g, px, 300, 1.15, 3, { arm2: 0.8 });
      g.strokeStyle = "#cbd5e1"; g.lineWidth = 3;
      g.beginPath(); g.moveTo(px + 24, 300 - 26 - 0.8 * 40 * 1.15); g.lineTo(px + 24 + 34 * k, 300 - 120 + 10); g.stroke();
      label(g, "DECORATING");
    },
  },
  clap: {
    name: "Filming", fx: "clap", at: 1.2, colour: "#ff9f43", action: "The clapperboard snaps shut",
    draw(g, t, at) {
      g.fillStyle = "#1e293b"; g.fillRect(0, 0, VW, VH);
      g.fillStyle = "rgba(255,255,255,.05)"; for (let i = 0; i < 8; i++) g.fillRect(i * 90, 0, 40, VH);
      const after = t - at;
      const open = after < 0 ? 0.55 * (t < at - 0.35 ? 1 : clamp01((at - t) / 0.35)) : 0;
      const shake = after >= 0 && after < 0.15 ? (Math.random() - 0.5) * 8 : 0;
      g.save(); g.translate(320 + shake, 200 + shake);
      g.fillStyle = "#111827"; rr(g, -150, -40, 300, 150, 8); g.fill();
      text(g, "QUIZMAS · EVENT DAY", 0, -6, 22, C.white);
      text(g, "SCENE 4    TAKE 1", 0, 34, 24, C.gold);
      text(g, "Director: Decipher", 0, 74, 18, "#94a3b8");
      g.save(); g.translate(-150, -44); g.rotate(-open);
      g.fillStyle = "#111827"; g.fillRect(0, -30, 300, 30);
      for (let i = 0; i < 6; i++) { g.fillStyle = i % 2 ? "#111827" : "#fff"; g.beginPath(); g.moveTo(i * 50, -30); g.lineTo(i * 50 + 30, -30); g.lineTo(i * 50 + 50, 0); g.lineTo(i * 50 + 20, 0); g.closePath(); g.fill(); }
      g.restore();
      g.restore();
      if (after >= 0 && after < 0.45) { rays(g, 170, 150, 20, 60, 8, 1 - after / 0.45, C.white); text(g, "CLAP!", 320, 60, 40, C.white, { stroke: C.orange, sw: 8 }); }
      label(g, "FILMING");
    },
  },
  shutter: {
    name: "Group photo", fx: "shutter", at: 1.7, colour: "#4fc3f7", action: "The camera flashes",
    draw(g, t, at) {
      hall(g);
      const after = t - at;
      for (let i = 0; i < 5; i++) person(g, 200 + i * 60, 270 - (i % 2) * 10, 0.95, i, { arm: i === 2 && after > 0 ? 0.9 : 0, arm2: after > 0 && i % 2 ? 0.7 : 0 });
      // camera on a tripod in the front
      g.strokeStyle = "#1f2937"; g.lineWidth = 5;
      g.beginPath(); g.moveTo(80, 230); g.lineTo(55, 340); g.moveTo(80, 230); g.lineTo(105, 340); g.moveTo(80, 230); g.lineTo(80, 340); g.stroke();
      rr(g, 40, 190, 80, 48, 8); g.fillStyle = "#111827"; g.fill();
      g.fillStyle = "#334155"; g.beginPath(); g.arc(80, 214, 16, 0, TAU); g.fill();
      g.fillStyle = after >= 0 && after < 0.2 ? "#fff" : "#94a3b8"; g.fillRect(48, 182, 22, 10);
      // countdown in the corner before the photo
      if (after < 0) text(g, String(Math.max(1, Math.ceil((at - t) / 0.55))), 580, 70, 44, C.gold, { stroke: C.navy });
      if (after >= 0 && after < 0.5) { g.fillStyle = `rgba(255,255,255,${0.95 * (1 - after / 0.5)})`; g.fillRect(0, 0, VW, VH); }
      if (after >= 0.25) text(g, "SAY QUIZMAS!", 340, 80, 30, C.white, { stroke: C.navy });
      label(g, "GROUP PHOTO");
    },
  },
  boom: {
    name: "Results", fx: "boom", at: 1.5, colour: "#f6c453", action: "The top score slams in",
    draw(g, t, at) {
      const after = t - at;
      const sh = after >= 0 && after < 0.3 ? (Math.random() - 0.5) * 14 * (1 - after / 0.3) : 0;
      g.save(); g.translate(sh, sh * 0.6);
      g.fillStyle = "#061a3a"; g.fillRect(-10, -10, VW + 20, VH + 20);
      for (let i = 0; i < 2; i++) {
        g.save(); g.translate(i ? 560 : 80, 0); g.rotate(Math.sin(t * 1.5 + i * 2) * 0.4 + (i ? 0.4 : -0.4));
        const sg = g.createLinearGradient(0, 0, 0, 380); sg.addColorStop(0, "rgba(255,240,180,.35)"); sg.addColorStop(1, "rgba(255,240,180,0)");
        g.fillStyle = sg; g.beginPath(); g.moveTo(-10, 0); g.lineTo(10, 0); g.lineTo(90, 380); g.lineTo(-90, 380); g.closePath(); g.fill(); g.restore();
      }
      text(g, "AND THE TOP SCORE IS…", 320, 90, 28, C.white, { stroke: C.navy });
      if (after < 0) {
        for (let i = 0; i < 3; i++) { g.fillStyle = Math.floor(t * 6) % 3 === i ? C.gold : "rgba(255,255,255,.3)"; g.beginPath(); g.arc(290 + i * 30, 200, 9, 0, TAU); g.fill(); }
      } else {
        const k = after < 0.12 ? 2.4 - (after / 0.12) * 1.4 : 1;
        g.save(); g.translate(320, 210); g.scale(k, k);
        text(g, "96!", 0, 0, 110, C.gold, { font: "400 SIZEpx Bungee, 'Baloo 2', sans-serif", stroke: "#8a5a00", sw: 10 });
        g.restore();
        if (after < 0.5) rays(g, 320, 210, 120, 170, 16, 1 - after / 0.5, C.gold);
      }
      g.restore();
      label(g, "RESULTS");
    },
  },
  cheer: {
    name: "Winner", fx: "cheer", at: 1.0, colour: "#ef3b4f", action: "The trophy goes up",
    draw(g, t, at) {
      hall(g);
      g.fillStyle = "#e2e8f0"; g.fillRect(220, 220, 200, 60);
      g.fillStyle = "#cbd5e1"; g.fillRect(140, 245, 80, 35); g.fillRect(420, 255, 80, 25);
      text(g, "1", 320, 252, 30, C.navy);
      const lift = ease((t - (at - 0.45)) / 0.45);
      const after = t - at;
      person(g, 320, 220, 1.2, 1, { arm: lift, arm2: lift });
      g.save(); g.translate(320, 128 - lift * 34);
      g.fillStyle = C.gold;
      g.beginPath(); g.moveTo(-20, -20); g.lineTo(20, -20); g.lineTo(12, 8); g.lineTo(-12, 8); g.closePath(); g.fill();
      g.fillRect(-4, 8, 8, 12); g.fillRect(-14, 20, 28, 6);
      g.restore();
      person(g, 180, 245, 1, 2, { arm: after > 0 ? 0.9 : 0.1, arm2: after > 0 ? 0.9 : 0 });
      person(g, 460, 255, 1, 5, { arm: after > 0 ? 0.9 : 0, arm2: after > 0 ? 0.9 : 0.1 });
      if (after >= 0) { confettiRain(g, after * 1.4, 60); if (after < 0.5) rays(g, 320, 94, 40, 80, 12, 1 - after / 0.5, C.gold); text(g, "QUIZMAS CHAMPION!", 320, 64, 30, C.gold, { stroke: C.navy }); }
      label(g, "WINNER");
    },
  },
};

// The film for a band: shots back to back, plus where each action happens on the timeline.
export function buildFilm(shotIds) {
  const shots = shotIds.map((id, i) => ({ id, start: i * SHOT_LEN, end: (i + 1) * SHOT_LEN, ...SHOTS[id] }));
  const events = shots.map((s) => ({ shot: s.id, fx: s.fx, t: s.start + s.at, action: s.action }));
  return { shots, events, dur: shots.length * SHOT_LEN };
}
export function drawFilm(g, film, T) {
  const i = Math.max(0, Math.min(film.shots.length - 1, Math.floor(T / SHOT_LEN)));
  const s = film.shots[i];
  g.save();
  s.draw(g, Math.min(SHOT_LEN - 0.001, T - s.start), s.at);
  g.restore();
}
const thumbCache = new Map();
export function thumb(id, t) {
  const key = id + "@" + t;
  if (thumbCache.has(key)) return thumbCache.get(key);
  const c = document.createElement("canvas");
  c.width = 128; c.height = 72;
  const g = c.getContext("2d");
  g.scale(128 / VW, 72 / VH);
  SHOTS[id].draw(g, t, SHOTS[id].at);
  thumbCache.set(key, c);
  return c;
}
