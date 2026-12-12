/* ============================================================
   ✏️  EDIT HERE: all words, photos and music are in this block
   ============================================================ */
const CONFIG = {
  name: "Neha",

  // The message in the centre of the photo wreath
  message: "Some people make the world a little more beautiful just by being in it. ♡",

  galleryTitle: "Little moments, all yours",
  gallerySub: "Tap any photo to see it up close.",
  roseTitle: "One more thing",
  roseSub: "Press the button and look up.",
  footer: "Made with care, just for you, Neha. ♡",

  // PHOTOS: put files in assets/images/ and list their names here.
  // The first one sits at the top of the wreath.
  images: [
    "photo1.jpg",  "photo2.jpg",  "photo3.jpg",  "photo4.jpg",  "photo5.jpg",
    "photo6.jpg",  "photo7.jpg",  "photo8.jpg",  "photo9.jpg",  "photo10.jpg",
    "photo11.jpg", "photo12.jpg", "photo13.jpg", "photo14.jpg"
  ],

  music: "assets/music/background-music.mp3",
  musicVolume: 0.35,     // 0 to 1
  rainSeconds: 7
};
/* ====================== end of settings ===================== */

const $ = (s) => document.querySelector(s);
const reducedMotion = matchMedia("(prefers-reduced-motion: reduce)").matches;

/* ---------- Text ---------- */
document.querySelectorAll("[data-name]").forEach((el) => (el.textContent = CONFIG.name));
$("#message").textContent = CONFIG.message;
$("#galleryTitle").textContent = CONFIG.galleryTitle;
$("#gallerySub").textContent = CONFIG.gallerySub;
$("#roseTitle").textContent = CONFIG.roseTitle;
$("#roseSub").textContent = CONFIG.roseSub;
$("#footerText").textContent = CONFIG.footer;
document.title = `For ${CONFIG.name} ♡`;

/* ---------- Photos: build the wreath and the gallery ---------- */
const wreath = $("#wreath"), gallery = $("#gallery"), centre = $("#centre");
const photos = [];   // successfully listed photos, in order

function makeFrame(src, label) {
  const b = document.createElement("button");
  b.type = "button";
  b.className = "frame";
  b.setAttribute("aria-label", `Open ${label}`);
  const img = new Image();
  img.alt = label;
  img.src = src;
  b.append(img);
  return b;
}

const loading = CONFIG.images.map((file, i) => {
  const src = `assets/images/${file}`;
  const label = `photo ${i + 1} of ${CONFIG.name}`;
  const orbit = document.createElement("div");
  orbit.className = "orbit";
  orbit.style.setProperty("--d", `${3.6 + (i % 5) * 0.55}s`);
  orbit.style.setProperty("--delay", `${-i * 0.7}s`);
  orbit.append(makeFrame(src, label));
  wreath.append(orbit);
  const tile = makeFrame(src, label);
  gallery.append(tile);

  const photo = { src, label, orbit, tile, ratio: 0.75 };
  photos.push(photo);
  [orbit.firstChild, tile].forEach((el) => el.addEventListener("click", () => openViewer(photos.indexOf(photo), el)));

  return new Promise((done) => {
    const probe = new Image();
    probe.onload = () => { photo.ratio = probe.naturalWidth / probe.naturalHeight; done(); };
    probe.onerror = () => {                     // a misspelt file name never shows as a broken image
      console.warn("Photo not found:", src);
      orbit.remove(); tile.remove();
      photos.splice(photos.indexOf(photo), 1);
      done();
    };
    probe.src = src;
  });
});

/* ---------- Wreath layout ---------- */
const TILT = [-4, 6, -7, 3, -5, 8, -3, 5, -8, 4, -6, 7, -4, 5];
const SIZE = [1.14, 0.9, 1.04, 0.88, 1.08, 0.94, 1, 0.9, 1.12, 0.9, 1.02, 0.88, 1.08, 0.94];

// Start the photos on an oval around the message, then nudge them until none overlap.
// Returns false if photos of this size cannot fit.
function pack(boxes, W, H, cw, ch) {
  const n = boxes.length, gap = 12;
  if (W > H * 1.25 && n >= 8) {
    // Wide screens: one photo above, one below, and a two-deep crescent on each side
    const right = Math.ceil((n - 2) / 2), bottom = 1 + right;
    const colW = Math.max(...boxes.map((b) => b.bw)) + gap;
    boxes.forEach((b, i) => {
      if (i === 0 || i === bottom) { b.x = 0; b.y = (i ? 1 : -1) * H; return; }   // clamped to the edge below
      const side = i < bottom ? 1 : -1;
      const count = side > 0 ? right : n - 2 - right;
      const k = side > 0 ? i - 1 : n - 1 - i;              // 0 = highest on that side
      const u = count > 1 ? (k / (count - 1)) * 2 - 1 : 0; // -1 top ... 1 bottom
      const outer = k % 2;
      b.x = side * (cw / 2 + colW * (outer ? 1.55 : 0.55) - (outer ? u * u * colW * 0.3 : 0));
      b.y = u * H * 0.37;
    });
  } else {
    boxes.forEach((b, i) => {
      const t = -Math.PI / 2 + (i / n) * Math.PI * 2;
      b.x = Math.cos(t) * W * 0.38;
      b.y = Math.sin(t) * H * 0.4;
    });
  }

  const card = { x: 0, y: 0, bw: cw, bh: ch };

  // push two rectangles apart along the shallower direction
  function separate(p, q, shareP) {
    const dx = p.x - q.x, dy = p.y - q.y;
    const ox = (p.bw + q.bw) / 2 + gap - Math.abs(dx);
    const oy = (p.bh + q.bh) / 2 + gap - Math.abs(dy);
    if (ox <= 0 || oy <= 0) return 0;
    if (ox < oy) { const m = (dx < 0 ? -ox : ox); p.x += m * shareP; q.x -= m * (1 - shareP); }
    else { const m = (dy < 0 ? -oy : oy); p.y += m * shareP; q.y -= m * (1 - shareP); }
    return Math.min(ox, oy);
  }

  for (let step = 0; step < 700; step++) {
    const pull = step < 450 ? (W > H * 1.25 ? 0.0015 : 0.006) : 0;       // hug the message, then settle
    let worst = 0;
    boxes.forEach((p) => { p.x *= 1 - pull; p.y *= 1 - pull; });
    boxes.forEach((p, i) => {
      for (let j = i + 1; j < n; j++) worst = Math.max(worst, separate(p, boxes[j], 0.5));
      worst = Math.max(worst, separate(p, card, 1));
      const mx = (W - p.bw) / 2 - 4, my = (H - p.bh) / 2 - 8;
      p.x = Math.max(-mx, Math.min(mx, p.x));
      p.y = Math.max(-my, Math.min(my, p.y));
    });
    if (step >= 450 && worst < 5) return true;
  }
  return false;
}

function layout() {
  const n = photos.length;
  const stacked = innerWidth < 700;
  wreath.classList.toggle("stacked", stacked);

  if (stacked) {
    const above = Math.min(6, Math.floor(n / 2));
    centre.removeAttribute("style");
    centre.style.setProperty("--mid", 1);
    photos.forEach((p, i) => {
      p.orbit.style.order = i < above ? 0 : 2;
      p.orbit.style.removeProperty("--w");
      p.orbit.style.setProperty("--r", `${TILT[i % TILT.length] * 0.6}deg`);
    });
    return;
  }

  const W = wreath.clientWidth, H = wreath.clientHeight;
  let cw = Math.max(290, Math.min(410, W * 0.3, H * 0.48));

  // Try large photos first, shrinking until everything fits
  for (let base = Math.min(300, H * 0.34); base > 50; base -= 4) {
    if (base < 190 && cw > 340) cw -= 4;
    const ch = Math.max(cw * 1.1, 370);
    const boxes = photos.map((p, i) => {
      let h = base * SIZE[i % SIZE.length];
      // on wide screens the top and bottom photos sit in the slim space above and below the message
      if (W > H * 1.25 && n >= 8 && (i === 0 || i === 1 + Math.ceil((n - 2) / 2))) h = Math.min(h, (H - ch) / 2 - 24);
      const w = h * p.ratio;
      const rad = (Math.abs(TILT[i % TILT.length]) * Math.PI) / 180;
      return { w, h, bw: w * Math.cos(rad) + h * Math.sin(rad), bh: h * Math.cos(rad) + w * Math.sin(rad) };
    });
    if (!pack(boxes, W, H, cw, ch) && base > 54) continue;

    centre.style.setProperty("--cw", `${cw}px`);
    centre.style.setProperty("--ch", `${ch}px`);
    boxes.forEach((b, i) => {
      const s = photos[i].orbit.style;
      s.order = "";
      s.setProperty("--w", `${b.w}px`);
      s.setProperty("--x", `${W / 2 + b.x - b.w / 2}px`);
      s.setProperty("--y", `${H / 2 + b.y - b.h / 2}px`);
      s.setProperty("--r", `${TILT[i % TILT.length]}deg`);
    });
    break;
  }
}

/* ---------- Loading screen ---------- */
function ready() {
  layout();
  $("#loader").classList.add("done");
  document.body.classList.remove("is-loading");
}
Promise.all(loading).then(ready);
setTimeout(ready, 5000);   // never leave the loader stuck

let resizeTimer;
addEventListener("resize", () => { clearTimeout(resizeTimer); resizeTimer = setTimeout(layout, 120); });

/* ---------- Floating hearts and sparkles ---------- */
for (let i = 0; i < 26; i++) {
  const s = document.createElement("span");
  const spark = i % 2;
  s.textContent = spark ? "✦" : "♡";
  if (spark) s.className = "spark";
  s.style.cssText = `left:${(i * 37.7) % 98}%;top:${(i * 53.3) % 94}%;font-size:${10 + (i % 4) * 4}px;--d:${spark ? 3 + (i % 3) : 9 + (i % 5)}s;--delay:${-i * 0.9}s`;
  $("#ambient").append(s);
}

/* ---------- Scroll reveals ---------- */
const watcher = new IntersectionObserver((entries) => entries.forEach((e) => {
  if (e.isIntersecting) { e.target.classList.add("in"); watcher.unobserve(e.target); }
}));
document.querySelectorAll(".reveal").forEach((el) => watcher.observe(el));

/* ---------- Full-screen viewer ---------- */
const viewer = $("#viewer"), viewerImg = $("#viewerImg");
let current = 0, opener = null, closeTimer;
const background = ["header", "main", "footer"].map($);

function show(i) {
  current = (i + photos.length) % photos.length;
  viewerImg.src = photos[current].src;
  viewerImg.alt = photos[current].label;
  viewerImg.classList.remove("zoom");
  void viewerImg.offsetWidth;                 // restart the animation
  viewerImg.classList.add("zoom");
  $("#viewerCount").textContent = `${current + 1} of ${photos.length}`;
}
function openViewer(i, from) {
  clearTimeout(closeTimer);
  opener = from;
  viewer.hidden = false;
  show(i);
  requestAnimationFrame(() => viewer.classList.add("open"));
  document.body.style.overflow = "hidden";
  background.forEach((el) => (el.inert = true));
  $(".v-close").focus();
}
function closeViewer() {
  viewer.classList.remove("open");
  document.body.style.overflow = "";
  background.forEach((el) => (el.inert = false));
  closeTimer = setTimeout(() => (viewer.hidden = true), 350);
  opener?.focus({ preventScroll: true });
}
$(".v-close").onclick = closeViewer;
$(".v-prev").onclick = () => show(current - 1);
$(".v-next").onclick = () => show(current + 1);
viewer.addEventListener("click", (e) => { if (e.target === viewer) closeViewer(); });
addEventListener("keydown", (e) => {
  if (viewer.hidden) return;
  if (e.key === "Escape") closeViewer();
  if (e.key === "ArrowLeft") show(current - 1);
  if (e.key === "ArrowRight") show(current + 1);
});
let startX = null, startY = 0;
viewer.addEventListener("touchstart", (e) => {
  startX = e.touches.length === 1 ? e.touches[0].clientX : null;
  startY = e.touches[0].clientY;
}, { passive: true });
viewer.addEventListener("touchend", (e) => {
  if (startX === null) return;
  const dx = e.changedTouches[0].clientX - startX, dy = e.changedTouches[0].clientY - startY;
  if (Math.abs(dx) > 45 && Math.abs(dx) > Math.abs(dy)) show(current + (dx < 0 ? 1 : -1));
  startX = null;
}, { passive: true });

/* ---------- Music (starts only when the button is pressed) ---------- */
const music = $("#music"), musicBtn = $("#musicBtn");
let fade;
music.src = CONFIG.music;

function musicUI(playing) {
  musicBtn.setAttribute("aria-pressed", playing);
  musicBtn.setAttribute("aria-label", playing ? "Pause music" : "Play music");
  musicBtn.querySelector(".music-label").textContent = playing ? "Pause music" : "Play music";
}
musicBtn.onclick = () => {
  clearInterval(fade);
  if (!music.paused) return music.pause();
  music.volume = 0;
  music.play().then(() => {
    fade = setInterval(() => {
      music.volume = Math.min(CONFIG.musicVolume, music.volume + 0.02);
      if (music.volume >= CONFIG.musicVolume) clearInterval(fade);
    }, 80);
  }).catch(() => {
    musicBtn.querySelector(".music-label").textContent = "Music file missing";
  });
};
music.addEventListener("play", () => musicUI(true));
music.addEventListener("pause", () => musicUI(false));

/* ---------- Rose rain (canvas, no libraries) ---------- */
const canvas = $("#rain"), ctx = canvas.getContext("2d");
let drops = [], raf = 0, started = 0, last = 0, W = 0, H = 0, stopTimer;

const sprite = (size, draw) => {
  const c = document.createElement("canvas");
  c.width = c.height = size;
  const g = c.getContext("2d");
  g.translate(size / 2, size / 2);
  draw(g, size / 2);
  return c;
};

// A petal: broad curled top, narrow base, soft shading
function petal(light, dark, curl) {
  return sprite(96, (g, r) => {
    const path = () => {
      g.beginPath();
      g.moveTo(0, r * 0.9);
      g.bezierCurveTo(-r * 1.05, r * 0.4, -r * 0.95, -r * 0.8, -r * 0.3, -r * 0.82);
      g.quadraticCurveTo(0, -r * (0.86 - curl), r * 0.3, -r * 0.82);
      g.bezierCurveTo(r * 0.95, -r * 0.8, r * 1.05, r * 0.4, 0, r * 0.9);
    };
    const fill = g.createRadialGradient(-r * 0.2, -r * 0.3, 2, 0, 0, r);
    fill.addColorStop(0, light); fill.addColorStop(1, dark);
    path(); g.fillStyle = fill; g.fill();
    g.strokeStyle = "rgba(255,255,255,.35)"; g.lineWidth = 2.5;
    g.beginPath(); g.moveTo(-r * 0.45, -r * 0.62); g.quadraticCurveTo(0, -r * 0.4, r * 0.45, -r * 0.62); g.stroke();
    g.strokeStyle = "rgba(90,0,30,.18)"; g.lineWidth = 1.5;
    g.beginPath(); g.moveTo(0, r * 0.8); g.quadraticCurveTo(r * 0.1, 0, 0, -r * 0.4); g.stroke();
  });
}

// A rose head: rings of petals spiralling inward
function rose(light, dark) {
  const p = petal(light, dark, 0.14);
  return sprite(160, (g, r) => {
    [[6, 0.56, 0.42], [5, 0.44, 0.29], [4, 0.32, 0.18], [3, 0.24, 0.08]].forEach(([count, size, dist], ring) => {
      for (let i = 0; i < count; i++) {
        g.save();
        g.rotate((i / count) * Math.PI * 2 + ring * 0.7);
        g.translate(0, -r * dist);
        g.shadowColor = "rgba(70,0,20,.45)"; g.shadowBlur = 7;
        g.drawImage(p, -r * size, -r * size, r * size * 2, r * size * 2);
        g.restore();
      }
    });
  });
}

const spark = sprite(32, (g, r) => {
  g.fillStyle = "#f2c46d";
  g.beginPath(); g.moveTo(0, -r);
  [[r, 0], [0, r], [-r, 0], [0, -r]].forEach(([x, y]) => g.quadraticCurveTo(0, 0, x, y));
  g.fill();
});
const petals = [
  petal("#e8445f", "#8e0c2c", 0.1), petal("#d62a4a", "#700620", 0.2),
  petal("#ffc4d0", "#e8708f", 0.08), petal("#ffdbe2", "#f092a9", 0.16)
];
const blooms = [rose("#e63d5c", "#85092a"), rose("#ffb8c8", "#d9557a")];

const rand = (a, b) => a + Math.random() * (b - a);

function sizeCanvas() {
  // cap the pixel count so large screens stay smooth
  const dpr = Math.min(devicePixelRatio || 1, 1.5, Math.sqrt(1.8e6 / (innerWidth * innerHeight)));
  W = innerWidth; H = innerHeight;
  canvas.width = W * dpr; canvas.height = H * dpr;
  ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
}
addEventListener("resize", () => raf && sizeCanvas());

function makeDrop(type) {
  const size = type === "rose" ? rand(34, 66) : type === "spark" ? rand(7, 16) : rand(16, 40);
  return {
    type, size,
    img: type === "rose" ? blooms[(Math.random() * 2) | 0] : type === "spark" ? spark : petals[(Math.random() * 4) | 0],
    x: rand(-20, W + 20),
    y: type === "spark" ? rand(0, H) : -size,
    delay: rand(0, type === "spark" ? CONFIG.rainSeconds : CONFIG.rainSeconds * 0.62),
    fall: type === "rose" ? rand(0.16, 0.24) : rand(0.17, 0.36),   // screen heights per second
    sway: rand(15, 60), swaySpeed: rand(0.8, 2.2), phase: rand(0, 6.28),
    spin: rand(-2, 2) * (type === "rose" ? 0.3 : 1), flip: rand(1.5, 4)
  };
}

function frame(now) {
  if (!started) started = last = now;
  const t = (now - started) / 1000, dt = Math.min((now - last) / 1000, 0.05);
  last = now;
  ctx.clearRect(0, 0, W, H);
  for (const d of drops) {
    const age = t - d.delay;
    if (age < 0) continue;
    let x = d.x, y = d.y, alpha = 1, sx = 1, sy = 1, angle = d.phase + age * d.spin;
    if (d.type === "spark") {
      if (age > 1.6) continue;
      alpha = Math.sin((age / 1.6) * Math.PI);
      sx = sy = alpha;
    } else {
      d.y += d.fall * H * dt;
      y = d.y;
      if (y > H + d.size) continue;
      x += Math.sin(age * d.swaySpeed + d.phase) * d.sway;
      if (d.type === "petal") sy = 0.35 + 0.65 * Math.abs(Math.cos(age * d.flip + d.phase));  // tumble
    }
    ctx.save();
    ctx.globalAlpha = alpha;
    ctx.translate(x, y);
    ctx.rotate(angle);
    ctx.scale(sx, sy);
    ctx.drawImage(d.img, -d.size / 2, -d.size / 2, d.size, d.size);
    ctx.restore();
  }
  raf = requestAnimationFrame(frame);
}

function stopRain() {
  cancelAnimationFrame(raf);
  raf = 0; drops = [];
  document.body.classList.remove("raining");
  ctx.clearRect(0, 0, W, H);
}

function startRain() {
  clearTimeout(stopTimer);
  stopRain();
  sizeCanvas();
  const calm = reducedMotion ? 0.35 : 1;
  const count = Math.round(Math.max(90, Math.min(220, W / 6)) * calm);
  drops = [
    ...Array.from({ length: count }, () => makeDrop("petal")),
    ...Array.from({ length: Math.round((W < 700 ? 7 : 14) * calm) }, () => makeDrop("rose")),
    ...Array.from({ length: Math.round(50 * calm) }, () => makeDrop("spark"))
  ];
  started = 0;
  canvas.classList.add("on");
  document.body.classList.add("raining");
  raf = requestAnimationFrame(frame);
  stopTimer = setTimeout(() => {
    canvas.classList.remove("on");                 // graceful fade-out
    stopTimer = setTimeout(stopRain, 1400);
  }, CONFIG.rainSeconds * 1000);
}
document.querySelectorAll(".rose-btn").forEach((b) => b.addEventListener("click", startRain));
