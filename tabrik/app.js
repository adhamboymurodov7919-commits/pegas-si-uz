import { address, CLOSENESS } from "./closeness.js?v=4";
import { tidy, voiceOf } from "./names.js?v=4";
import { star } from "./scene.js?v=4";
import { canMakeVideo, makeVideo } from "./video.js?v=4";

const SERVER = "https://vradwvdlcaiarzxrjehu.supabase.co/functions/v1/tabrik";
const $ = (id) => document.getElementById(id);
const tg = window.Telegram?.WebApp;
const initData = tg?.initData || "";
tg?.ready();
tg?.expand();
tg?.disableVerticalSwipes?.();

const names = fetch("audio/names.json?v=4").then((r) => r.json()).catch(() => ({}));
const view = (id) => { for (const s of ["form", "work", "done"]) $(s).hidden = s !== id; scrollTo(0, 0); };
const problem = (text = "") => { $("problem").textContent = text; };

// Rasm: yulduz ichida suriladi va kattalashtiriladi
let image = null, zoom = 1, cx = 0.5, cy = 0.5;
const pad = $("star"), pen = pad.getContext("2d");

const side = () => Math.min(image.width, image.height) / zoom;
function clampView() {
  const hx = side() / image.width / 2, hy = side() / image.height / 2;
  cx = Math.min(1 - hx, Math.max(hx, cx));
  cy = Math.min(1 - hy, Math.max(hy, cy));
}
function crop(ctx, size) {
  const s = side();
  ctx.imageSmoothingQuality = "high";
  ctx.drawImage(image, cx * image.width - s / 2, cy * image.height - s / 2, s, s, 0, 0, size, size);
}
function paint() {
  const n = pad.width, r = n * 0.46;
  pen.clearRect(0, 0, n, n);
  pen.save(); pen.translate(n / 2, n / 2); star(pen, r); pen.fillStyle = "#0b1d42"; pen.fill();
  if (image) { pen.clip(); pen.translate(-r, -r); crop(pen, r * 2); }
  pen.restore();
  pen.save(); pen.translate(n / 2, n / 2); star(pen, r * 1.02); pen.lineWidth = 10; pen.strokeStyle = "#e2a944"; pen.stroke(); pen.restore();
}
paint();

$("file").addEventListener("change", async () => {
  const file = $("file").files[0];
  $("file").value = "";
  if (!file) return;
  const url = URL.createObjectURL(file);
  try {
    const img = new Image();
    img.src = url;
    await img.decode();
    // Katta rasm xotirani egallamasligi uchun kichraytiriladi
    const k = Math.min(1, 1600 / Math.max(img.naturalWidth, img.naturalHeight));
    const c = document.createElement("canvas");
    c.width = Math.round(img.naturalWidth * k); c.height = Math.round(img.naturalHeight * k);
    c.getContext("2d").drawImage(img, 0, 0, c.width, c.height);
    image = c;
  } catch {
    problem("Bu rasm ochilmadi. Boshqa rasm tanlang.");
    return;
  } finally {
    URL.revokeObjectURL(url);
  }
  zoom = 1; cx = 0.5; cy = 0.35; $("zoom").value = 1; // yuz odatda rasmning yuqori yarmida
  clampView(); paint(); problem();
  $("pick").hidden = true; $("adjust").hidden = false; pad.parentElement.classList.add("ready");
});
$("zoom").addEventListener("input", () => { zoom = Number($("zoom").value); clampView(); paint(); });
let grip = null;
pad.addEventListener("pointerdown", (e) => { if (image) { grip = { x: e.clientX, y: e.clientY }; pad.setPointerCapture(e.pointerId); } });
pad.addEventListener("pointermove", (e) => {
  if (!grip) return;
  const k = side() / (pad.clientWidth * 0.92);
  cx -= ((e.clientX - grip.x) * k) / image.width; cy -= ((e.clientY - grip.y) * k) / image.height;
  grip = { x: e.clientX, y: e.clientY };
  clampView(); paint();
});
for (const type of ["pointerup", "pointercancel"]) pad.addEventListener(type, () => { grip = null; });

// Kimga: ro'yxatdan yoki o'zi yozadi
const OWN = "own";
for (const c of CLOSENESS) {
  let group = [...$("who").querySelectorAll("optgroup")].find((g) => g.label === c.group);
  if (!group) { group = document.createElement("optgroup"); group.label = c.group; $("who").append(group); }
  group.append(new Option(c.label, c.id));
}
$("who").append(new Option("Boshqa (o‘zim yozaman)", OWN));

/** Formadagi yozuvlar va ularga mos murojaat. */
async function read() {
  const first = tidy($("first").value), last = tidy($("last").value), pick = $("who").value;
  const own = pick === OWN ? $("own").value.trim().replace(/[!.,\s]+$/, "") : "";
  const who = CLOSENESS.find((c) => c.id === pick);
  return { first, last, pick, own, ...address({ who, own: own && tidy(own[0].toUpperCase() + own.slice(1), false), first, voice: voiceOf(first, await names) }) };
}
let turn = 0;
async function explain() {
  problem();
  $("own").hidden = $("who").value !== OWN;
  const mine = ++turn, { hint } = await read();
  if (mine === turn) $("voice").textContent = hint;
}
for (const id of ["who", "own", "first"]) $(id).addEventListener("input", explain);
$("who").addEventListener("change", () => { if ($("who").value === OWN) $("own").focus(); });
$("own").addEventListener("keydown", (e) => { if (e.key === "Enter") $("first").focus(); });
$("first").addEventListener("keydown", (e) => { if (e.key === "Enter") $("last").focus(); });
$("last").addEventListener("keydown", (e) => { if (e.key === "Enter") $("last").blur(); });

let result = null;
$("make").addEventListener("click", async () => {
  const { first, last, pick, own, title, hello, then, audio } = await read();
  if (!image) return problem("Avval rasm tanlang.");
  if (pick === OWN && !own) { $("own").focus(); return problem("Murojaatni yozing yoki ro‘yxatdan tanlang."); }
  if (!first && !title) { $("first").focus(); return problem("Ismni yozing yoki kimligini tanlang."); }
  problem();
  if (!await canMakeVideo()) return problem("Bu telefonda video tayyorlab bo‘lmadi. Telegram'ni yangilang yoki boshqa telefonda oching.");
  const photo = document.createElement("canvas");
  photo.width = photo.height = 640;
  crop(photo.getContext("2d"), 640);
  $("fill").style.width = 0;
  view("work");
  let awake;
  try {
    awake = await navigator.wakeLock?.request("screen").catch(() => null);
    await Promise.all(["700 90px Philosopher", '500 27px "Golos Text"'].map((f) => document.fonts.load(f, `2027 @ ‘’ ${first} ${last} ${title}`)));
    result = await makeVideo({
      canvas: $("stage"), photo, text: { name: `${first} ${last}`.trim(), hello, then, title }, audio,
      progress: (p) => { $("fill").style.width = `${p * 100}%`; },
    });
  } catch (e) {
    console.error(e);
    view("form");
    return problem("Video tayyor bo‘lmadi. Internetni tekshirib, qayta urinib ko'ring.");
  } finally {
    awake?.release();
  }
  const url = URL.createObjectURL(result.video);
  $("player").src = url;
  $("player").poster = URL.createObjectURL(result.thumb);
  $("save").href = url;
  $("save").hidden = Boolean(initData); $("send").hidden = !initData;
  $("send").disabled = false; $("send").textContent = "Chatga yuborish"; $("sent").textContent = "";
  view("done");
});

$("send").addEventListener("click", async () => {
  const button = $("send");
  button.disabled = true; button.textContent = "Yuborilmoqda...";
  $("sent").textContent = "";
  try {
    const form = new FormData();
    form.set("initData", initData);
    form.set("video", result.video, "tabrik-2027.mp4");
    form.set("thumb", result.thumb, "thumb.jpg");
    form.set("duration", String(Math.round(result.duration)));
    const res = await fetch(SERVER, { method: "POST", body: form });
    const answer = await res.json().catch(() => ({}));
    if (!res.ok) throw Object.assign(new Error("server"), { text: answer.problem });
    button.textContent = "Yuborildi";
    $("sent").textContent = "Video bot chatida. Uni do‘stlaringizga ulashing.";
  } catch (e) {
    console.error(e);
    button.disabled = false; button.textContent = "Qayta yuborish";
    $("sent").textContent = e.text ?? "Yuborilmadi. Internetni tekshirib, qayta bosing.";
  }
});

$("restart").addEventListener("click", () => {
  $("player").pause();
  URL.revokeObjectURL($("player").src);
  URL.revokeObjectURL($("player").poster);
  $("player").removeAttribute("src");
  result = null;
  view("form");
});
