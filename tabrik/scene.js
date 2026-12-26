// 2027 tabrigi sahnasi. draw(ctx, t) istalgan t soniya uchun kadr chizadi, shuning uchun video ham, ko'rinish ham bir xil chiqadi.
export const W = 720, H = 1280, FPS = 30;
const LENGTH = 24.6;
const BODY = 3.0; // tabrik matni boshlanadigan soniya
const EXTRA = 2.0; // ismdan keyin murojaat ham aytilsa, tabrik shuncha soniya kech boshlanadi

const GOLD = "#f3c766", PALE = "#fff3d6", TEAL = "#1f9fa3";
const TITLE = "Philosopher", TEXT = "Golos Text";
// Ovozdagi so'zlar vaqti (matn boshidan)
const FLIP = BODY + 1.75, PHOTO2 = BODY + 5.05, FINAL = BODY + 15.3, INVITE = BODY + 17.5; // INVITE: ovoz tugagach botga taklif chiqadi
const WISHES = [
  { from: BODY + 5.2, to: BODY + 9.6, words: [["Tinchlik", 6.6], ["Baraka", 7.3], ["Quvonch", 8.15]] },
  { from: BODY + 9.6, to: BODY + 13.3, words: [["Mustahkam sog‘liq", 9.65], ["Omadli ishlar", 11.25]] },
  { from: BODY + 13.3, to: BODY + 15.3, words: [["Barcha orzular ushalsin", 13.35]] },
];

const HUE = { gold: "#ffd27a", teal: "#6fe6df", rose: "#ff8f8a" };
const clamp = (x, a = 0, b = 1) => Math.min(b, Math.max(a, x));
const ramp = (t, a, d) => clamp((t - a) / d);
const out = (x) => 1 - (1 - x) ** 3;
const inOut = (x) => x * x * (3 - 2 * x);
const back = (x) => 1 + 2.4 * (x - 1) ** 3 + 1.4 * (x - 1) ** 2;
const show = (t, a, b, i = 0.5, o = 0.4) => out(ramp(t, a, i)) * (1 - inOut(ramp(t, b - o, o)));

function random(seed) {
  return () => {
    seed = (seed + 0x6d2b79f5) | 0;
    let x = Math.imul(seed ^ (seed >>> 15), 1 | seed);
    x = (x + Math.imul(x ^ (x >>> 7), 61 | x)) ^ x;
    return ((x ^ (x >>> 14)) >>> 0) / 4294967296;
  };
}

function layer(w, h, paint) {
  const c = document.createElement("canvas");
  c.width = w; c.height = h;
  paint(c.getContext("2d"));
  return c;
}

/** Sakkiz qirrali yulduz: aylantirilgan ikki kvadrat. */
export function star(ctx, r, inner = 0.82) {
  ctx.beginPath();
  for (let i = 0; i < 16; i++) {
    const a = (i * Math.PI) / 8 - Math.PI / 2, q = i % 2 ? r * inner : r;
    ctx[i ? "lineTo" : "moveTo"](Math.cos(a) * q, Math.sin(a) * q);
  }
  ctx.closePath();
}

const glow = (color) => layer(128, 128, (c) => {
  const g = c.createRadialGradient(64, 64, 0, 64, 64, 64);
  g.addColorStop(0, color); g.addColorStop(0.18, color + "aa"); g.addColorStop(0.45, color + "33"); g.addColorStop(1, color + "00");
  c.fillStyle = g; c.fillRect(0, 0, 128, 128);
});

function sky(c) {
  const g = c.createLinearGradient(0, 0, 0, H);
  g.addColorStop(0, "#081230"); g.addColorStop(0.45, "#12305c"); g.addColorStop(0.78, "#2b6485"); g.addColorStop(1, "#7fa9b5");
  c.fillStyle = g; c.fillRect(0, 0, W, H);
  const rnd = random(7);
  for (let i = 0; i < 130; i++) {
    c.fillStyle = `rgba(255,246,222,${0.15 + rnd() * 0.6})`;
    c.beginPath(); c.arc(rnd() * W, rnd() * 760, 0.6 + rnd() * 1.4, 0, 7); c.fill();
  }
}

const FIRS = [[112, 352, 0.95], [612, 348, 1.05]]; // archalar: x, tagi, o'lchami
// Chiroqlar: minoralar orasidagi simlar va archadagi chiroqlar (shahar qatlami ichidagi joyi)
const WIRES = [[38, 104, 212, 52, 46], [508, 52, 684, 104, 46]];
const BULBS = [];
for (const [x0, y0, x1, y1, sag] of WIRES) {
  for (let i = 1; i < 9; i++) { const k = i / 9; BULBS.push([x0 + (x1 - x0) * k, y0 + (y1 - y0) * k + sag * 4 * k * (1 - k), 1]); }
}
for (const [x, y, k] of FIRS) {
  for (let i = 0; i < 3; i++) for (let j = -1; j <= 1; j++) BULBS.push([x + j * k * (13 + i * 11) + (i % 2 ? 6 : -4), y - k * (190 - i * 42) + k * (56 + Math.abs(j) * 8), 0.8]);
}

/** Qor bosgan shahar: peshtoq, qovurg'ali gumbazlar va minoralar. */
function city(c) {
  const wall = "#1a3a5a", dark = "#122a47", lit = "#ffcf7a";
  const snow = "#eef6fa";
  const arch = (x, y, w, h) => {
    c.beginPath(); c.moveTo(x, y + h); c.lineTo(x, y + h * 0.42);
    c.quadraticCurveTo(x + w * 0.06, y + h * 0.14, x + w / 2, y);
    c.quadraticCurveTo(x + w * 0.94, y + h * 0.14, x + w, y + h * 0.42);
    c.lineTo(x + w, y + h); c.closePath();
  };
  const dome = (x, y, r) => {
    c.fillStyle = "#17718a"; c.fillRect(x - r * 0.86, y - r * 0.05, r * 1.72, r * 0.62);
    c.fillStyle = GOLD; c.globalAlpha = 0.75;
    for (let i = 0; i < 9; i++) c.fillRect(x - r * 0.78 + i * r * 0.185, y + r * 0.18, r * 0.08, r * 0.2);
    c.globalAlpha = 1;
    const shape = () => {
      c.beginPath(); c.moveTo(x - r * 0.9, y);
      c.bezierCurveTo(x - r * 1.22, y - r * 0.75, x - r * 0.5, y - r * 1.25, x, y - r * 1.62);
      c.bezierCurveTo(x + r * 0.5, y - r * 1.25, x + r * 1.22, y - r * 0.75, x + r * 0.9, y); c.closePath();
    };
    c.save(); shape();
    const g = c.createLinearGradient(x - r, 0, x + r, 0);
    g.addColorStop(0, "#5fd0cb"); g.addColorStop(0.45, TEAL); g.addColorStop(1, "#0d5470");
    c.fillStyle = g; c.fill(); c.clip();
    c.strokeStyle = "rgba(6,40,66,.42)"; c.lineWidth = Math.max(1.5, r * 0.035);
    for (let i = -4; i <= 4; i++) {
      c.beginPath(); c.moveTo(x + i * r * 0.21, y);
      c.bezierCurveTo(x + i * r * 0.3, y - r * 0.75, x + i * r * 0.13, y - r * 1.2, x, y - r * 1.62); c.stroke();
    }
    c.fillStyle = snow; // cho'qqidagi qor
    c.beginPath(); c.moveTo(x - r, y - r * 1.9); c.lineTo(x + r, y - r * 1.9); c.lineTo(x + r * 0.62, y - r * 0.98);
    c.quadraticCurveTo(x + r * 0.45, y - r * 0.72, x + r * 0.3, y - r * 1.0);
    c.quadraticCurveTo(x + r * 0.12, y - r * 0.6, x - r * 0.08, y - r * 0.98);
    c.quadraticCurveTo(x - r * 0.3, y - r * 0.55, x - r * 0.62, y - r * 0.9); c.closePath(); c.fill();
    c.restore();
    c.strokeStyle = GOLD; c.lineWidth = 3; c.beginPath(); c.moveTo(x, y - r * 1.6); c.lineTo(x, y - r * 1.95); c.stroke();
    c.fillStyle = GOLD; c.beginPath(); c.arc(x, y - r * 1.78, r * 0.06, 0, 7); c.fill();
  };
  const minaret = (x, y, w, h) => {
    const g = c.createLinearGradient(x - w, 0, x + w, 0);
    g.addColorStop(0, "#3a6b8a"); g.addColorStop(1, dark); c.fillStyle = g;
    c.beginPath(); c.moveTo(x - w * 0.62, y + h); c.lineTo(x - w * 0.42, y); c.lineTo(x + w * 0.42, y); c.lineTo(x + w * 0.62, y + h); c.fill();
    c.fillStyle = TEAL;
    for (let i = 1; i < 6; i++) c.fillRect(x - w * 0.5, y + (h * i) / 6, w, 7);
    c.fillStyle = "#2c7f95"; c.fillRect(x - w * 0.7, y - 12, w * 1.4, 14);
    c.fillStyle = lit; c.fillRect(x - w * 0.3, y - 34, w * 0.6, 22);
    c.fillStyle = snow; c.beginPath(); c.ellipse(x, y - 34, w * 0.62, w * 0.55, 0, Math.PI, 0); c.fill();
    c.beginPath(); c.ellipse(x, y - 12, w * 0.74, 5, 0, 0, 7); c.fill();
  };
  const portal = (x, y, w, h) => {
    c.fillStyle = wall; c.fillRect(x, y, w, h);
    c.strokeStyle = TEAL; c.lineWidth = 7; c.strokeRect(x + 11, y + 13, w - 22, h);
    c.strokeStyle = GOLD; c.lineWidth = 1.5; c.strokeRect(x + 19, y + 21, w - 38, h);
    // naqsh
    for (let i = 0; i < 5; i++) {
      c.save(); c.translate(x + w * (0.18 + i * 0.16), y + h * 0.13); star(c, 9, 0.6); c.fillStyle = GOLD; c.globalAlpha = 0.8; c.fill(); c.restore();
    }
    arch(x + w * 0.17, y + h * 0.22, w * 0.66, h * 0.78);
    c.fillStyle = "#0e2440"; c.fill(); c.strokeStyle = "#4db8b6"; c.lineWidth = 5; c.stroke();
    arch(x + w * 0.33, y + h * 0.5, w * 0.34, h * 0.5);
    const g = c.createLinearGradient(0, y + h * 0.5, 0, y + h); g.addColorStop(0, "#ffdf9c"); g.addColorStop(1, "#e08a35");
    c.fillStyle = g; c.fill();
    c.fillStyle = snow; c.beginPath(); c.moveTo(x - 5, y + 4);
    for (let i = 0; i <= 12; i++) c.lineTo(x - 5 + ((w + 10) * i) / 12, y - 9 - (i % 3) * 2.5);
    c.lineTo(x + w + 5, y + 5); c.closePath(); c.fill();
  };
  const wing = (x, y, w, h) => {
    c.fillStyle = dark; c.fillRect(x, y, w, h); c.fillStyle = snow; c.fillRect(x - 2, y - 7, w + 4, 9);
    const n = Math.round(w / 46);
    for (let i = 0; i < n; i++) {
      arch(x + (i + 0.22) * (w / n), y + h * 0.24, (w / n) * 0.56, h * 0.6);
      c.fillStyle = i % 2 ? "#e9a24a" : "#22496b"; c.fill();
    }
  };
  // y=0 qatlam tepasi; yer 330 da
  dome(140, 232, 52); dome(590, 232, 52);
  wing(-10, 238, 250, 120); wing(480, 238, 260, 120);
  dome(360, 128, 70);
  portal(236, 116, 248, 250);
  minaret(212, 74, 30, 290); minaret(508, 74, 30, 290);
  minaret(38, 128, 24, 230); minaret(684, 128, 24, 230);
  for (const [x, y, k] of FIRS) {
    for (let i = 0; i < 4; i++) {
      const w = k * (34 + i * 15), top = y - k * (190 - i * 42), h = k * 74;
      c.fillStyle = i % 2 ? "#0f4a4c" : "#0c3f45"; c.beginPath(); c.moveTo(x, top); c.quadraticCurveTo(x + w * 0.35, top + h * 0.7, x + w, top + h); c.quadraticCurveTo(x, top + h * 1.22, x - w, top + h); c.quadraticCurveTo(x - w * 0.35, top + h * 0.7, x, top); c.fill();
      c.fillStyle = snow; c.beginPath(); c.moveTo(x, top - 2); c.quadraticCurveTo(x + w * 0.2, top + h * 0.4, x + w * 0.5, top + h * 0.62); c.quadraticCurveTo(x + w * 0.2, top + h * 0.5, x + w * 0.05, top + h * 0.62); c.quadraticCurveTo(x - w * 0.15, top + h * 0.45, x - w * 0.42, top + h * 0.6); c.quadraticCurveTo(x - w * 0.2, top + h * 0.35, x, top - 2); c.fill();
    }
    c.save(); c.translate(x, y - k * 196); star(c, 13 * k, 0.5); c.fillStyle = "#ffe08a"; c.fill(); c.restore();
  }
  const g = c.createLinearGradient(0, 320, 0, 470); g.addColorStop(0, "#f4fafc"); g.addColorStop(1, "#a9cbd8");
  c.fillStyle = g; c.beginPath(); c.moveTo(0, 344);
  c.bezierCurveTo(140, 316, 250, 356, 370, 338); c.bezierCurveTo(500, 320, 600, 352, W, 326); c.lineTo(W, 480); c.lineTo(0, 480); c.fill();
}

/** Rasm atrofidagi oltin yulduz ramka. R: yulduz radiusi. */
function frame(R) {
  const s = R * 2.5;
  return layer(s, s, (c) => {
    c.translate(s / 2, s / 2);
    const gold = c.createLinearGradient(-R, -R, R, R);
    gold.addColorStop(0, "#ffe9ae"); gold.addColorStop(0.35, "#d99a3a"); gold.addColorStop(0.6, "#ffe3a0"); gold.addColorStop(1, "#b87524");
    c.lineJoin = "miter"; c.strokeStyle = gold;
    c.lineWidth = R * 0.055; star(c, R * 1.03); c.stroke();
    c.lineWidth = R * 0.012; star(c, R * 1.1); c.stroke();
    for (let i = 0; i < 8; i++) {
      c.save(); c.rotate((i * Math.PI) / 4 + Math.PI / 8); c.translate(0, -R * 1.05); star(c, R * 0.07, 0.6);
      c.fillStyle = "#1f9fa3"; c.fill(); c.lineWidth = R * 0.014; c.stroke(); c.restore();
    }
  });
}

function fit(ctx, text, size, width, font = TITLE, weight = 700) {
  ctx.font = `${weight} ${size}px "${font}"`;
  const w = ctx.measureText(text).width;
  if (w > width) ctx.font = `${weight} ${Math.floor((size * width) / w)}px "${font}"`;
}

/**
 * photo: kvadrat canvas. name: ism va familiya. hello: salomdagi katta yozuv, then: undan keyingi murojaat (bo'lsa).
 * title: ism ustidagi murojaat. tag: oxirgi taklifdagi bot nomi. { draw, duration } qaytaradi.
 */
export function createScene({ photo, name, hello, then, title, tag = "@aitahlilnews_bot" }) {
  const shift = then ? EXTRA : 0, duration = LENGTH + shift, S1 = BODY + shift + 0.05;
  const SKY = layer(W, H, sky), CITY = layer(W, 480, city), R = 215;
  const FRAME = frame(R);
  const FACE = layer(R * 2, R * 2, (c) => {
    c.translate(R, R); star(c, R); c.clip();
    c.imageSmoothingQuality = "high"; c.drawImage(photo, -R, -R, R * 2, R * 2);
  });
  const glows = { gold: glow("#ffd27a"), teal: glow("#6fe6df"), rose: glow("#ff8f8a"), white: glow("#ffffff") };
  const rnd = random(2027);
  const flakes = Array.from({ length: 150 }, () => {
    const z = rnd() ** 2;
    return { x: rnd() * W, y: rnd() * H, r: 1.4 + z * 5.5, v: 38 + z * 95, p: rnd() * 7, a: 0.35 + rnd() * 0.55 };
  });
  // Mushaklar: 2027 chiqqanda va oxirida
  const burst = (t, x, y, color, size) => ({ t, x, y, color, size, sparks: Array.from({ length: 60 }, () => ({ a: rnd() * Math.PI * 2, v: 0.35 + rnd() * 0.65, tw: rnd() * 7 })) });
  const shells = [
    burst(FLIP + 0.35, 360, 330, "gold", 330), burst(FLIP + 0.75, 150, 240, "teal", 220), burst(FLIP + 1.0, 580, 270, "rose", 230), burst(FLIP + 1.7, 300, 170, "gold", 210), burst(FLIP + 2.3, 560, 180, "teal", 200),
    burst(FINAL + 0.1, 130, 230, "gold", 230), burst(FINAL + 0.4, 600, 200, "rose", 240), burst(FINAL + 1.0, 360, 130, "teal", 230), burst(FINAL + 1.6, 140, 330, "rose", 200), burst(FINAL + 2.0, 590, 330, "gold", 230), burst(FINAL + 2.7, 320, 170, "gold", 240),
  ];

  const label = (ctx, text, y, size, color, { a = 1, dy = 0, width = 640, font = TITLE, weight = 700, x = W / 2, scale = 1 } = {}) => {
    if (a <= 0.003) return;
    ctx.save(); ctx.globalAlpha = a; ctx.translate(x, y + dy); ctx.scale(scale, scale);
    ctx.textAlign = "center"; ctx.textBaseline = "alphabetic"; fit(ctx, text, size, width, font, weight);
    ctx.fillStyle = "rgba(4,14,38,.55)"; ctx.fillText(text, 0, 3); ctx.fillStyle = color; ctx.fillText(text, 0, 0);
    ctx.restore();
  };

  const portrait = (ctx, x, y, scale, a, t) => {
    if (a <= 0.003 || scale <= 0.01) return;
    ctx.save(); ctx.translate(x, y); ctx.globalAlpha = a;
    ctx.save(); ctx.globalCompositeOperation = "lighter"; ctx.globalAlpha = a * (0.5 + 0.08 * Math.sin(t * 2.2)); const g = R * 4.3 * scale; ctx.drawImage(glows.gold, -g / 2, -g / 2, g, g); ctx.restore();
    ctx.scale(scale, scale);
    ctx.drawImage(FACE, -R, -R); ctx.drawImage(FRAME, -FRAME.width / 2, -FRAME.width / 2);
    ctx.restore();
  };

  const goldFill = (ctx, y0, y1) => {
    const g = ctx.createLinearGradient(0, y0, 0, y1);
    g.addColorStop(0, "#fff0bf"); g.addColorStop(0.45, "#f2bd55"); g.addColorStop(0.55, "#d98f2f"); g.addColorStop(1, "#ffe2a0");
    return g;
  };

  /** 2026 → 2027: oxirgi raqam pastdan aylanib chiqadi. */
  const year = (ctx, t, y, size, a, roll) => {
    if (a <= 0.003) return;
    ctx.save(); ctx.globalAlpha = a; ctx.font = `700 ${size}px "${TITLE}"`; ctx.textAlign = "center"; ctx.textBaseline = "alphabetic";
    const step = size * 0.6, h = size * 0.95, x0 = W / 2 - step * 1.5;
    const digit = (d, x, dy) => { ctx.fillStyle = "rgba(4,14,38,.5)"; ctx.fillText(d, x, y + dy + 6); ctx.fillStyle = goldFill(ctx, y + dy - size * 0.72, y + dy); ctx.fillText(d, x, y + dy); };
    digit("2", x0, 0); digit("0", x0 + step, 0); digit("2", x0 + step * 2, 0);
    ctx.beginPath(); ctx.rect(x0 + step * 2.5, y - size * 0.86, step * 1.1, size * 1.12); ctx.clip();
    const k = roll < 1 ? back(roll) : 1;
    if (roll < 1) digit("6", x0 + step * 3, -h * 1.15 * k);
    digit("7", x0 + step * 3, h * 1.15 * (1 - k));
    ctx.restore();
  };

  function draw(ctx, t) {
    const u = t - shift; // salomdan keyingi qismlar soati
    ctx.globalAlpha = 1; ctx.globalCompositeOperation = "source-over";
    ctx.drawImage(SKY, 0, 0);

    // mushaklar yog'dusi va uchqunlari
    ctx.save(); ctx.globalCompositeOperation = "lighter";
    for (const b of shells) {
      const p = (u - b.t) / 2.3;
      if (p <= 0 || p >= 1) continue;
      const flash = Math.max(0, 1 - p * 5);
      if (flash) { ctx.globalAlpha = flash * 0.8; const s = b.size * 3.4; ctx.drawImage(glows[b.color], b.x - s / 2, b.y - s / 2, s, s); }
      const at = (q) => 1 - (1 - Math.max(0, q)) ** 3.4, head = at(p), tail = at(p - 0.1 - 0.05 * p), life = (1 - p) ** 0.8;
      ctx.lineCap = "round"; ctx.strokeStyle = HUE[b.color];
      for (const s of b.sparks) {
        const cx = Math.cos(s.a) * s.v * b.size, sy = Math.sin(s.a) * s.v * b.size;
        const x = b.x + cx * head, y = b.y + sy * head + 90 * p * p, x0 = b.x + cx * tail, y0 = b.y + sy * tail + 90 * Math.max(0, p - 0.12) ** 2;
        ctx.globalAlpha = life * 0.8; ctx.lineWidth = 3.4 * (1 - p * 0.5);
        ctx.beginPath(); ctx.moveTo(x0, y0); ctx.lineTo(x, y); ctx.stroke();
        ctx.globalAlpha = life * (0.6 + 0.4 * Math.sin(t * 22 + s.tw));
        const d = 34 * (1 - p * 0.4) * Math.min(1, p * 7); ctx.drawImage(glows[b.color], x - d / 2, y - d / 2, d, d);
      }
    }
    ctx.restore();

    // shahar sekin ko'tariladi
    const rise = (1 - out(ramp(t, 0, 2.2))) * 90, cityY = 850 + rise - t * 0.9;
    ctx.save(); ctx.globalCompositeOperation = "lighter"; ctx.globalAlpha = 0.35; ctx.drawImage(glows.gold, 60, cityY - 60, 600, 520); ctx.restore();
    ctx.drawImage(CITY, 0, cityY);
    ctx.strokeStyle = "rgba(8,20,44,.8)"; ctx.lineWidth = 2;
    for (const [x0, y0, x1, y1, sag] of WIRES) { ctx.beginPath(); ctx.moveTo(x0, cityY + y0); ctx.quadraticCurveTo((x0 + x1) / 2, cityY + (y0 + y1) / 2 + sag * 2, x1, cityY + y1); ctx.stroke(); }
    BULBS.forEach(([x, y, k], i) => {
      const color = ["gold", "rose", "teal"][i % 3], on = 0.45 + 0.55 * Math.sin(t * 3.4 + i * 2.1) ** 2, d = 40 * k;
      ctx.save(); ctx.globalCompositeOperation = "lighter"; ctx.globalAlpha = on; ctx.drawImage(glows[color], x - d / 2, cityY + y - d / 2, d, d); ctx.restore();
      ctx.fillStyle = HUE[color]; ctx.beginPath(); ctx.arc(x, cityY + y, 4.2 * k, 0, 7); ctx.fill();
    });

    // qor: yuz va yozuvlarni to'smasligi uchun ularning orqasida yog'adi
    ctx.fillStyle = "#fff";
    for (const f of flakes) {
      const y = ((f.y + f.v * t) % (H + 20)) - 10, x = f.x + Math.sin(t * 0.9 + f.p) * (8 + f.r * 3);
      ctx.globalAlpha = f.a;
      if (f.r > 4) ctx.drawImage(glows.white, x - f.r * 2, y - f.r * 2, f.r * 4, f.r * 4);
      else { ctx.beginPath(); ctx.arc(x, y, f.r, 0, 7); ctx.fill(); }
    }
    ctx.globalAlpha = 1;

    // 1-qism: salom va rasm
    const s1 = show(t, 0.15, S1, 0.7, 0.45);
    portrait(ctx, W / 2, 470, (0.72 + 0.28 * back(ramp(t, 0.1, 0.9))) * (1 + t * 0.008), s1, t);
    label(ctx, "Assalomu alaykum,", 150, 50, PALE, { a: show(t, 0.45, S1), dy: 18 * (1 - out(ramp(t, 0.45, 0.6))) });
    label(ctx, `${hello}!`, 815, 104, GOLD, { a: show(t, 1.15, BODY + 0.05), dy: 26 * (1 - out(ramp(t, 1.15, 0.6))) });
    if (then) label(ctx, `${then}!`, 815, 104, GOLD, { a: show(t, BODY + 0.05, S1), dy: 26 * (1 - out(ramp(t, BODY + 0.05, 0.5))) });

    // 2-qism: 2026 → 2027
    const y1 = show(u, BODY + 0.2, PHOTO2 + 0.05, 0.6, 0.4);
    const pop = 1 + 0.07 * Math.sin(Math.PI * ramp(u, FLIP + 0.3, 0.5));
    ctx.save(); ctx.translate(W / 2, 520); ctx.scale(pop, pop); ctx.translate(-W / 2, -520);
    year(ctx, u, 600, 268, y1, ramp(u, FLIP, 0.7)); ctx.restore();
    label(ctx, "Yangi yil bilan", 330, 52, PALE, { a: show(u, BODY + 2.6, PHOTO2 + 0.05) });
    label(ctx, "chin dildan tabriklayman!", 715, 52, PALE, { a: show(u, BODY + 3.2, PHOTO2 + 0.05), dy: 18 * (1 - out(ramp(u, BODY + 3.2, 0.5))) });

    // 3-qism: tilaklar
    const s3 = out(ramp(u, PHOTO2, 0.6)), end = inOut(ramp(u, FINAL, 0.8));
    portrait(ctx, W / 2, 310 + end * 145, (0.8 + 0.2 * back(ramp(u, PHOTO2, 0.8))) * (0.95 - end * 0.1), s3, t);
    if (title && name) label(ctx, title, 576 + end * 112, 46, GOLD, { a: s3, dy: 18 * (1 - s3) });
    label(ctx, name || title, (title && name ? 630 : 612) + end * 112, 60, PALE, { a: s3, dy: 18 * (1 - s3) });
    for (const w of WISHES) {
      const n = w.words.length;
      w.words.forEach(([word, at], i) => {
        const a = show(u, BODY + at, w.to, 0.45, 0.3);
        label(ctx, word, (title && name ? 700 : 692) + i * (title && name ? 58 : 64) + (n === 1 ? 14 : 0), n === 1 ? 58 : 54, GOLD, { a, dy: 22 * (1 - out(ramp(u, BODY + at, 0.5))) });
      });
    }

    // yakun
    year(ctx, u, 212, 185, out(ramp(u, FINAL + 0.35, 0.7)), 1);
    label(ctx, "Yangi yilingiz muborak bo‘lsin!", 802, 46, GOLD, { a: out(ramp(u, FINAL + 0.5, 0.6)), dy: 18 * (1 - out(ramp(u, FINAL + 0.5, 0.6))) });

    // botga taklif
    const ask = out(ramp(u, INVITE, 0.6));
    if (ask > 0.003) {
      const dy = 60 * (1 - ask);
      ctx.save(); ctx.globalAlpha = ask; ctx.translate(0, dy);
      ctx.beginPath(); ctx.roundRect(40, 868, 640, 356, 36); ctx.fillStyle = "rgba(8,20,50,.93)"; ctx.fill();
      ctx.lineWidth = 3; ctx.strokeStyle = GOLD; ctx.stroke();
      ctx.beginPath(); ctx.roundRect(80, 1064, 560, 124, 28); ctx.fillStyle = GOLD; ctx.fill();
      ctx.restore();
      label(ctx, "Sizga ham shunday", 940, 52, PALE, { a: ask, dy, width: 580 });
      label(ctx, "tabriknomalar kerakmi?", 1006, 52, PALE, { a: ask, dy, width: 580 });
      ctx.save(); ctx.globalAlpha = ask; ctx.translate(W / 2, dy); ctx.textAlign = "center"; ctx.fillStyle = "#0a1a3c";
      ctx.font = `500 34px "${TEXT}"`; ctx.fillText("Botga o‘ting:", 0, 1112);
      fit(ctx, tag, 46, 510, TEXT, 500); ctx.fillText(tag, 0, 1164);
      ctx.restore();
    }

    ctx.globalAlpha = 1;
    const dark = Math.max(1 - ramp(t, 0, 0.35), ramp(t, duration - 0.5, 0.5)) * 0.9;
    if (dark > 0) { ctx.fillStyle = `rgba(6,12,32,${dark})`; ctx.fillRect(0, 0, W, H); }
  }

  return { draw, duration };
}
