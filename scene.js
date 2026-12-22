// Pegasus sahnasi: Registon fonida o'zbek yigit. Tashqi kutubxonasiz, oddiy canvas'da.
// Kerakli rasmlar: registon.webp, yigit.webp (fonsiz), yigit-gap.webp (og'zi ochiq), yigit-koz.webp (ko'zi yumuq).
// Oxirgi ikkitasi yigit.webp bilan bir o'lchamda, faqat o'zgargan joyi bor, qolgani shaffof.
//
// Scene.mode = "idle" | "listen" | "think" | "speak" | "wait"
// Scene.home = false bo'lsa, boshqa sahifa ochiq: sahna xiralashadi va sekinroq chiziladi.
// Scene.area = () => [x, y, kenglik, balandlik] yigit turadigan joy, yoki null (oldingisi qoladi).
// Scene.base = rasmlar papkasi. Ranglarni :root dagi --cy va --hot dan oladi.
const Scene = (() => {
  const canvas = document.getElementById('scene'), g = canvas.getContext('2d', {alpha: false});
  const still = matchMedia('(prefers-reduced-motion: reduce)'), TAU = Math.PI * 2, lerp = (a, b, t) => a + (b - a) * t;
  const S = {mode: 'idle', on: true, home: true, base: '/', area: () => [0, 0, innerWidth, innerHeight]};
  const rgb = name => { const h = getComputedStyle(document.documentElement).getPropertyValue(name).trim(); return [1, 3, 5].map(i => parseInt(h.slice(i, i + 2), 16)); };
  const cool = rgb('--cy'), hot = rgb('--hot');
  const img = {}, load = n => new Promise(ok => { const i = new Image(); i.onload = () => { img[n] = i; ok(); }; i.onerror = ok; i.src = S.base + n + '.webp'; });
  const layer = (w, h) => { const c = document.createElement('canvas'); c.width = Math.max(1, Math.round(w)); c.height = Math.max(1, Math.round(h)); return c; };
  const glow = (size, c, a) => { const l = layer(size, size), x = l.getContext('2d'), r = x.createRadialGradient(size / 2, size / 2, 0, size / 2, size / 2, size / 2); r.addColorStop(0, `rgba(${c},${a})`); r.addColorStop(.35, `rgba(${c},${a * .35})`); r.addColorStop(1, `rgba(${c},0)`); x.fillStyle = r; x.fillRect(0, 0, size, size); return l; };
  const spark = glow(32, '180,238,255', 1), halo = glow(256, '50,150,255', .75);
  const seed = i => { const x = Math.sin(i * 127.1) * 43758.5453; return x - Math.floor(x); };

  let W, H, dpr, quality = 1, box = [0, 0, innerWidth, innerHeight], back = layer(1, 1), man = {}, cx, foot, R, mh, mw;
  // Qimirlamaydigan qismlar oyna o'lchami o'zgarganda bir marta tayyorlanadi
  const resize = () => {
    dpr = Math.min(devicePixelRatio || 1, 1.5) * quality; W = innerWidth; H = innerHeight; canvas.width = Math.round(W * dpr); canvas.height = Math.round(H * dpr);
    box = S.area() || box; const [bx, by, bw, bh] = box, ratio = img.yigit ? img.yigit.width / img.yigit.height : .7;
    mh = Math.min(bh * .86, bw * 1.02 / ratio); mw = mh * ratio; cx = bx + bw / 2; foot = by + bh - Math.min(26, bh * .06); R = Math.min(mh * .47, bw * .47);
    const pad = 1.04; back = layer(W * pad * dpr, H * pad * dpr); const b = back.getContext('2d'); b.scale(dpr, dpr); const bw2 = W * pad, bh2 = H * pad;
    b.fillStyle = '#020817'; b.fillRect(0, 0, bw2, bh2);
    if (img.registon) {
      // Tillakori madrasasi yigitning orqasida turadi
      const i = img.registon, shift = cx + W * .02, k = Math.max(2 * Math.max(shift, bw2 - shift) / i.width, bh2 / i.height);
      b.drawImage(i, shift - i.width * k / 2, (bh2 - i.height * k) * .5, i.width * k, i.height * k);
    }
    const shade = b.createLinearGradient(0, 0, 0, bh2); for (const [s, a] of [[0, .5], [.25, .12], [.6, .14], [1, .8]]) shade.addColorStop(s, `rgba(2,8,26,${a})`);
    b.fillStyle = shade; b.fillRect(0, 0, bw2, bh2);
    man = {};
    for (const n of ['yigit', 'yigit-gap', 'yigit-koz']) if (img[n]) {
      const c = man[n] = layer(mw * dpr, mh * dpr), x = c.getContext('2d'); x.imageSmoothingQuality = 'high'; x.drawImage(img[n], 0, 0, c.width, c.height);
      const f = x.createLinearGradient(0, c.height * .8, 0, c.height * .985); f.addColorStop(0, '#000'); f.addColorStop(1, 'transparent'); x.globalCompositeOperation = 'destination-in'; x.fillStyle = f; x.fillRect(0, 0, c.width, c.height);
    }
  };

  const st = {jaw: 0, energy: 0, warm: 0, x: 0, y: 0, lean: 0}, motes = Array.from({length: 54}, (_, i) => [seed(i) * TAU, seed(i + 77), .75 + seed(i + 31) * 1.1, .3 + seed(i + 3)]);
  let mx = 0, my = 0, time = 0, orbit = 0, blink = 3;
  addEventListener('pointermove', e => { mx = e.clientX / innerWidth - .5; my = e.clientY / innerHeight - .5; }, {passive: true});

  const frame = dt => {
    time += dt; const m = S.mode, k = 1 - Math.exp(-dt * 4), go = (n, v) => st[n] += (v - st[n]) * k;
    go('energy', {think: 1, speak: .75, listen: .6}[m] || 0); go('warm', m === 'wait' ? 1 : 0); go('x', mx); go('y', my); go('lean', m === 'listen' ? .022 : m === 'think' ? -.012 : 0);
    // Bo'g'inlarga o'xshash notekis ritm: og'iz tez ochilib-yopiladi, orada tin oladi
    const talk = m === 'speak' ? Math.max(0, Math.sin(time * 15.5) * .6 + Math.sin(time * 9.3 + 1) * .5) * (Math.sin(time * 1.9) > -.82 ? 1 : 0) : 0;
    st.jaw += (Math.min(1, talk * 1.5) - st.jaw) * Math.min(1, dt * 24); orbit += dt * (.1 + st.energy * .7);
    if ((blink -= dt) < -.16) blink = 2 + seed(time) * 4.5;
    const tone = cool.map((v, i) => Math.round(lerp(v, hot[i], st.warm))).join(), pulse = m === 'speak' ? st.jaw : .5 + .5 * Math.sin(time * 1.6);

    g.setTransform(1, 0, 0, 1, 0, 0); g.globalAlpha = 1; g.globalCompositeOperation = 'source-over';
    g.drawImage(back, Math.round((-.02 - st.x * .03) * W * dpr), Math.round((-.02 - st.y * .03) * H * dpr)); g.setTransform(dpr, 0, 0, dpr, 0, 0);
    const hx = cx - st.x * 6, hy = foot - mh * .56;
    g.globalCompositeOperation = 'lighter'; const h = R * (2.7 + st.energy * .25); g.globalAlpha = .55 + pulse * .12 + st.energy * .2; g.drawImage(halo, hx - h, hy - h, h * 2, h * 2); g.globalAlpha = 1;
    // Bosh orqasidagi aylanma halqalar
    for (let i = 0; i < 4; i++) { const r = R * (.94 + i * .075), a = orbit * (i % 2 ? -1 : 1) * (1 + i * .3) + i * 1.7; g.lineWidth = [2.5, 1, 6, 1.5][i]; g.strokeStyle = `rgba(${i === 2 && st.warm < .5 ? '130,120,255' : tone},${[.8, .45, .28, .55][i]})`; for (const s of i === 1 ? [0] : [0, Math.PI]) { g.beginPath(); g.arc(hx, hy, r, a + s, a + s + [1.1, 5.6, 1.7, .5][i]); g.stroke(); } }
    // Ovoz halqasi: tinglaganda va gapirganda to'lqinlanadi, tinch turganda bir tekis chiziqchalar
    g.lineWidth = 1.6; g.strokeStyle = `rgba(${tone},${.4 + st.energy * .35})`; g.beginPath();
    for (let i = 0; i < 96; i++) { const a = i / 96 * TAU - Math.PI / 2, wave = Math.abs(Math.sin(i * .9 + time * 7) * Math.sin(i * .37 - time * 4.3)), amp = m === 'speak' ? .15 * st.jaw + .02 : m === 'listen' ? .1 : 0, r = R * .87, l = R * (.022 + wave * amp), c = Math.cos(a), s = Math.sin(a); g.moveTo(hx + c * r, hy + s * r); g.lineTo(hx + c * (r + l), hy + s * (r + l)); }
    g.stroke();
    const dust = front => { for (const [a, y, r, s] of motes) { const t = a + orbit * s, z = Math.sin(t); if (z > 0 !== front || front && y > .4) continue; const n = (2 + s * 4) * (1 + z * .35); g.globalAlpha = .3 + s * .4; g.drawImage(spark, cx + Math.cos(t) * r * R * 1.15 - n, foot - y * mh * .95 - z * R * .1 + Math.sin(time * s + a) * 5 - n, n * 2, n * 2); } g.globalAlpha = 1; };
    dust(false);
    const oval = (r, a0 = 0, a1 = TAU) => { g.beginPath(); g.ellipse(cx, foot - R * .06, R * r, R * r * .17, 0, a0, a1); g.stroke(); };
    // Supaning orqa yarmi, yigit, keyin supaning old yarmi
    const stage = (a0, a1) => { [[.98, 2.5, .9], [1.07, 6, .3], [1.24, 1.5, .5], [1.48, 1, .3]].forEach(([r, w, a]) => { g.lineWidth = w; g.strokeStyle = `rgba(${tone},${a})`; oval(r, a0, a1); });
      if (st.energy > .05) for (let i = 0; i < 3; i++) { const u = (time * .5 + i / 3) % 1; g.lineWidth = 2; g.strokeStyle = `rgba(${tone},${(1 - u) * .7 * st.energy})`; oval(m === 'listen' ? 2 - u : 1 + u, a0, a1); } };
    stage(Math.PI, TAU);
    g.globalCompositeOperation = 'source-over';
    if (man.yigit) {
      g.save(); g.translate(cx + st.x * 10, foot); g.rotate(st.x * .012 + Math.sin(time * .55) * .005); const s = 1 + Math.sin(time * 1.45) * .0035 + st.lean; g.scale(s, s + st.jaw * .002); g.translate(-mw / 2, -mh);
      g.drawImage(man.yigit, 0, 0, mw, mh);
      if (man['yigit-koz'] && blink < 0) g.drawImage(man['yigit-koz'], 0, 0, mw, mh);
      if (man['yigit-gap'] && st.jaw > .04) { g.globalAlpha = Math.min(1, st.jaw * 1.25); g.drawImage(man['yigit-gap'], 0, 0, mw, mh); g.globalAlpha = 1; }
      g.restore();
    }
    g.globalCompositeOperation = 'lighter';
    const beam = g.createLinearGradient(0, foot, 0, foot - mh * .3); beam.addColorStop(0, `rgba(${tone},.42)`); beam.addColorStop(1, `rgba(${tone},0)`);
    g.fillStyle = beam; g.beginPath(); g.moveTo(cx - R * .98, foot - R * .06); g.lineTo(cx - R * 1.16, foot - mh * .3); g.lineTo(cx + R * 1.16, foot - mh * .3); g.lineTo(cx + R * .98, foot - R * .06); g.ellipse(cx, foot - R * .06, R * .98, R * .167, 0, 0, Math.PI); g.fill();
    stage(0, Math.PI); dust(true); g.globalCompositeOperation = 'source-over';
    if (!S.home) { g.fillStyle = 'rgba(2,9,28,.45)'; g.fillRect(0, 0, W, H); }
  };

  // Sekin kompyuterda chizish aniqligi pasayadi. Harakat o'chirilsa, faqat holat o'zgarganda chiziladi.
  let last = 0, slow = 0, dirty = true, shown = '';
  const tick = now => {
    requestAnimationFrame(tick); if (document.hidden) { last = now; return; }
    const gap = now - last; if (gap < (S.home ? 30 : 66)) return; last = now;
    if (!S.on || still.matches) { if (dirty || shown !== S.mode + S.home) { blink = 3; for (let i = 0; i < 12; i++) frame(.1); blink = 3; st.jaw = 0; frame(0); dirty = false; shown = S.mode + S.home; } return; }
    const t0 = performance.now(); frame(Math.min(.1, gap / 1000)); slow = lerp(slow, Math.max(performance.now() - t0, gap > 55 && S.home ? 24 : 0), .04);
    if (slow > 20 && quality > .5) { quality *= .75; slow = 0; resize(); }
  };
  S.redraw = () => { resize(); dirty = true; };
  S.start = async () => {
    addEventListener('resize', S.redraw); S.redraw(); requestAnimationFrame(tick);
    await Promise.all(['registon', 'yigit', 'yigit-gap', 'yigit-koz'].map(load)); S.redraw();
  };
  return S;
})();
