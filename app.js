"use strict";
{
const $ = (id) => document.getElementById(id);
const { url, key } = window.PEGASUS;
const db = window.supabase.createClient(url, key);
const HOME = location.origin + location.pathname;
const el = (tag, cls, text) => {
  const e = document.createElement(tag);
  if (cls) e.className = cls;
  if (text != null) e.textContent = text;
  return e;
};
const pref = (k, d) => { try { return JSON.parse(localStorage.getItem(k)) ?? d; } catch { return d; } };
const keep = (k, v) => { try { localStorage.setItem(k, JSON.stringify(v)); } catch { /* maxfiy oynada saqlanmaydi */ } };

const ERRORS = {
  invalid_credentials: "Email yoki parol noto'g'ri.",
  email_not_confirmed: "Email hali tasdiqlanmagan. Pochtangizdagi havolani bosing.",
  weak_password: "Parol juda oddiy. Uzunroq parol tanlang.",
  same_password: "Yangi parol eskisidan boshqacha bo'lishi kerak.",
  email_address_invalid: "Email manzili noto'g'ri.",
  email_address_not_authorized: "Hozircha bu manzilga xat yuborib bo'lmaydi.",
  signup_disabled: "Yangi akkaunt ochish hozircha yopiq.",
  over_email_send_rate_limit: "Xatlar chegarasi tugadi. Bir soatdan keyin qayta urinib ko'ring.",
  over_request_rate_limit: "Urinishlar juda ko'p. Birozdan keyin qayta urinib ko'ring.",
  user_already_exists: "Bu email bilan akkaunt bor. Unga kiring.",
};
const explain = (e) => ERRORS[e.code] ?? (navigator.onLine ? "Xatolik yuz berdi. Birozdan keyin qayta urinib ko'ring." : "Internet aloqasi yo'q.");
/** Supabase javobidan ma'lumotni oladi, xato bo'lsa tashlaydi. */
const ok = async (query) => { const { data, error } = await query; if (error) throw error; return data; };

// ---------- Kirish ----------
const FORMS = {
  in: { title: "Kirish", go: "Kirish", other: "Akkaunt ochish", pass: "Parol" },
  up: { title: "Akkaunt ochish", go: "Akkaunt ochish", other: "Akkauntim bor", pass: "Parol, kamida 8 belgi" },
  forgot: { title: "Parolni tiklash", go: "Havola yuborish", other: "Kirishga qaytish" },
  reset: { title: "Yangi parol", go: "Saqlash", pass: "Yangi parol, kamida 8 belgi" },
};
let form = "in", user = null;
$("inapp").hidden = !/Instagram|FBAN|FBAV|FB_IAB/.test(navigator.userAgent);
const showForm = (name, message = "") => {
  form = name;
  const f = FORMS[name];
  $("atitle").textContent = f.title;
  $("ago").textContent = f.go;
  $("aswitch").textContent = f.other ?? "";
  $("aswitch").hidden = !f.other;
  $("aforgot").hidden = name !== "in";
  $("lemail").hidden = $("email").disabled = name === "reset";
  $("lpass").hidden = $("pass").disabled = !f.pass;
  $("passname").textContent = f.pass ?? "";
  $("pass").autocomplete = name === "in" ? "current-password" : "new-password";
  $("pass").value = "";
  $("amsg").textContent = message;
  $("auth").hidden = false;
  $("app").hidden = true;
  Scene.home = false;
};
$("aswitch").onclick = () => showForm(form === "in" ? "up" : "in");
$("aforgot").onclick = () => showForm("forgot");
$("af").onsubmit = async (e) => {
  e.preventDefault();
  const email = $("email").value.trim(), password = $("pass").value;
  $("ago").disabled = true;
  $("amsg").textContent = "Kuting…";
  try {
    if (form === "in") {
      await ok(db.auth.signInWithPassword({ email, password }));
    } else if (form === "up") {
      const { session } = await ok(db.auth.signUp({ email, password, options: { emailRedirectTo: HOME } }));
      if (!session) showForm("in", "Pochtangizga havola yuborildi. Uni bosing, keyin shu yerda kiring. Xat kelmasa, spam papkasini ko'ring. Bu email bilan akkaunt avval ochilgan bo'lishi ham mumkin.");
    } else if (form === "forgot") {
      await ok(db.auth.resetPasswordForEmail(email, { redirectTo: HOME }));
      showForm("in", "Bu email bilan akkaunt bo'lsa, unga parolni tiklash havolasi yuborildi.");
    } else {
      await ok(db.auth.updateUser({ password }));
      form = "in";
      enter(user);
    }
  } catch (x) {
    $("amsg").textContent = explain(x);
  } finally {
    $("ago").disabled = false;
  }
};
const enter = (u) => {
  const changed = u.id !== user?.id || $("app").hidden;
  user = u;
  $("who").textContent = u.email;
  if (!changed || form === "reset") return;
  $("auth").hidden = true;
  $("app").hidden = false;
  $("amsg").textContent = "";
  fresh();
  view("chat");
  loadTasks();
  checkKey();
};
const leave = (message) => {
  halt();
  user = null;
  tasks = [];
  $("log").replaceChildren();
  $("cl").replaceChildren();
  $("tl").replaceChildren();
  showForm("in", message);
};
db.auth.onAuthStateChange((event, session) => {
  // Bu yerda db ga so'rov yuborib bo'lmaydi (kutubxona qulflanib qoladi), shuning uchun keyingi navbatga o'tkaziladi.
  setTimeout(() => {
    if (event === "PASSWORD_RECOVERY") { user = session.user; showForm("reset"); }
    else if (session) enter(session.user);
    else if (user || event === "INITIAL_SESSION") leave(linkError);
  });
});
const linkError = /error_code=/.test(location.hash) ? "Havola eskirgan yoki ishlatib bo'lingan. Kirib ko'ring yoki yangi havola so'rang." : "";

// ---------- Claude kaliti ----------
// Har kimning o'z kaliti faqat shu qurilmada turadi va har savol bilan birga yuboriladi.
const slot = () => `claude_key:${user?.id}`;
const ownKey = () => pref(slot(), null);
const dropKey = () => { try { localStorage.removeItem(slot()); } catch { /* maxfiy oyna */ } };
const server = async (method, data, signal) => {
  const { data: { session } } = await db.auth.getSession();
  return fetch(`${url}/functions/v1/pegasus`, {
    method, signal, body: data && JSON.stringify(data),
    headers: { Authorization: `Bearer ${session?.access_token}`, apikey: key, "Content-Type": "application/json" },
  });
};
const showKey = (owner) => {
  const own = ownKey();
  $("kstate").textContent = own ? `Kalit saqlangan, oxiri ...${own.slice(-4)}.` : owner ? "Siz Pegasus egasisiz, sizga alohida kalit kerak emas." : "Kalit hali kiritilmagan.";
  $("kopen").textContent = own ? "Kalitni almashtirish" : "Kalitni kiritish";
  $("kdrop").hidden = !own;
};
async function checkKey() {
  showKey();
  if (ownKey()) return;
  const id = user.id;
  try {
    const r = await server("PUT", {});
    const { ready } = await r.json();
    if (!r.ok || user?.id !== id) return;
    showKey(ready);
    if (!ready) view("key");
  } catch { /* aloqa yo'q: kalit kerakligini server birinchi savolda aytadi */ }
}
$("kopen").onclick = () => view("key");
$("kdrop").onclick = () => { dropKey(); checkKey(); };
$("kf").onsubmit = async (e) => {
  e.preventDefault();
  const text = $("kt").value.trim();
  $("kgo").disabled = true;
  $("kinfo").textContent = "Tekshirilyapti…";
  try {
    const r = await server("PUT", { key: text });
    if (!r.ok) { $("kinfo").textContent = (await r.json()).error; return; }
    keep(slot(), text);
    $("kt").value = "";
    showKey();
    view("chat");
    add("act", "Kalit saqlandi. Savolingizni yozing.");
  } catch { $("kinfo").textContent = "Kalitni tekshirib bo'lmadi. Internetni tekshirib, qayta urinib ko'ring."; }
  finally { $("kgo").disabled = false; }
};

// ---------- Suhbat ----------
const MODES = { idle: "Tayyorman", listen: "Eshityapman…", think: "Javob tayyorlayapman…", speak: "Gapiryapman…" };
const mode = (m) => { document.body.dataset.mode = Scene.mode = m; $("mode").textContent = MODES[m]; };
const NAMES = {
  add_task: "Vazifa qo'shyapman", list_tasks: "Vazifalarni ko'ryapman", complete_task: "Vazifani belgilayapman",
  web_search: "Internetdan qidiryapman", web_fetch: "Saytni o'qiyapman",
};
const log = $("log"), q = $("q");
const down = () => { $("scroll").scrollTop = $("scroll").scrollHeight; };
const add = (cls, text) => { const p = el("p", cls, text); log.append(p); down(); return p; };
const linkify = (p) => {
  const parts = p.textContent.split(/(https?:\/\/[^\s<>"]+[^\s<>".,;:!?)])/);
  p.replaceChildren(...parts.map((t, i) => {
    if (i % 2 === 0) return t;
    const a = el("a", "", t);
    a.href = t; a.target = "_blank"; a.rel = "noopener noreferrer";
    return a;
  }));
};
let chat = null, running = null;
const halt = () => {
  running?.abort();
  running = null;
  $("send").textContent = "Yuborish";
  mode("idle");
};
const fresh = () => {
  halt();
  chat = null;
  log.replaceChildren();
  add("", "Assalomu alaykum! Men Pegasusman. Masalan, shunday deyishingiz mumkin:\n\"Bugungi yangiliklarni ayt\"\n\"Dollar kursi qancha?\"\n\"Ertaga soat 9 da majlisni eslat\"");
};
$("new").onclick = fresh;

async function send(text, spoken) {
  if (running) return;
  hush();
  view("chat");
  const me = running = new AbortController();
  q.value = ""; fit();
  $("send").textContent = "To'xtatish";
  add("me", text);
  mode("think");
  let p = null, part = "", done = null;
  const mine = () => running === me; // foydalanuvchi yangi suhbat ochgan bo'lsa, eski javob yozilmaydi
  const handle = (e) => {
    if (e.type === "text") {
      if (!p) { if (!e.text.trim()) return; p = add(""); part = ""; }
      part += e.text; p.textContent = part; down();
    } else if (e.type === "tool") {
      if (p) linkify(p);
      p = null; add("act", NAMES[e.name] ?? "Ishlayapman");
    } else if (e.type === "error") linkify(add("err", e.text));
    else if (e.type === "end") done = e;
  };
  try {
    const r = await server("POST", { text, chat_id: chat, key: ownKey(), tz: Intl.DateTimeFormat().resolvedOptions().timeZone }, me.signal);
    if (!r.ok) {
      const b = await r.json().catch(() => ({}));
      if (mine()) { add("err", b.error ?? "Pegasus hozir javob bera olmayapti."); if (r.status !== 404) { q.value = text; fit(); } if (r.status === 403) view("key"); }
    } else {
      const reader = r.body.getReader(), dec = new TextDecoder();
      let buf = "";
      for (;;) {
        const { done: finished, value } = await reader.read();
        if (finished) break;
        buf += dec.decode(value, { stream: true });
        const lines = buf.split("\n");
        buf = lines.pop();
        for (const l of lines) if (l && mine()) handle(JSON.parse(l));
      }
      if (mine() && !done) add("err", "Javob uzilib qoldi.");
    }
  } catch {
    if (me.signal.aborted) { if (mine()) add("act", "To'xtatildi"); }
    else if (mine()) { add("err", "Aloqa uzildi. Internetni tekshirib, qayta yozing."); }
  }
  if (p) linkify(p);
  if (!mine()) return;
  running = null;
  $("send").textContent = "Yuborish";
  mode("idle");
  if (done) {
    if (done.chat_id) chat = done.chat_id;
    if (!done.saved) add("act", "Bu javob tarixga saqlanmadi.");
    $("quota").textContent = done.left == null ? "" : `Bugun yana ${done.left} ta savol berishingiz mumkin.`;
    if (done.ok) say(part, spoken);
  }
  loadTasks();
}
const fit = () => { q.style.height = "46px"; q.style.height = Math.min(q.scrollHeight + 2, 140) + "px"; };
$("f").onsubmit = (e) => {
  e.preventDefault();
  if (running) return running.abort();
  const t = q.value.trim();
  if (t) send(t);
};
q.oninput = fit;
q.onkeydown = (e) => {
  // Telefonda Enter yangi qator ochadi, kompyuterda yuboradi.
  if (e.key === "Enter" && !e.shiftKey && !e.isComposing && matchMedia("(pointer: fine)").matches) {
    e.preventDefault();
    if (!running) $("f").requestSubmit();
  }
};

// ---------- Ovoz ----------
const SR = window.SpeechRecognition ?? window.webkitSpeechRecognition, syn = window.speechSynthesis;
let rec = null, voice = null;
const pickVoice = () => {
  voice = syn?.getVoices().find((v) => /^uz/i.test(v.lang)) ?? null;
  $("vinfo").textContent = (voice ? "" : "Bu qurilmada o'zbekcha ovoz topilmadi, shuning uchun javoblar faqat matnda chiqadi. ") +
    (SR ? "Mikrofonni bossangiz, ovozingizni brauzer matnga aylantiradi. Buning uchun uni Google, Apple yoki Microsoft xizmatiga yuborishi mumkin." : "Bu brauzer nutqni tanimaydi.");
  $("voice").disabled = !voice;
};
if (syn) syn.onvoiceschanged = pickVoice;
pickVoice();
$("mic").hidden = !SR;
$("voice").checked = pref("voice", true);
$("voice").onchange = () => { keep("voice", $("voice").checked); if (!$("voice").checked) hush(); };
function hush() { syn?.cancel(); if (document.body.dataset.mode === "speak") mode("idle"); }
// Faqat ovoz bilan berilgan savolga ovozda javob beradi: yozgan odam jim joyda bo'lishi mumkin.
function say(text, spoken) {
  if (!spoken || !voice || !$("voice").checked) return;
  const bits = text.replace(/https?:\/\/\S+/g, "").match(/[^.!?\n]+[.!?\n]*/g)?.filter((b) => b.trim()) ?? [];
  if (!bits.length) return;
  syn.cancel();
  mode("speak");
  bits.forEach((b, i) => {
    const u = new SpeechSynthesisUtterance(b);
    u.voice = voice; u.lang = voice.lang;
    if (i === bits.length - 1) u.onend = () => { if (document.body.dataset.mode === "speak") mode("idle"); };
    u.onerror = hush;
    syn.speak(u);
  });
}
$("mic").onclick = () => {
  if (rec) return rec.stop();
  if (running) return;
  hush();
  const r = rec = new SR();
  let heard = "";
  r.lang = "uz-UZ";
  r.interimResults = true;
  r.onresult = (e) => { heard = [...e.results].map((x) => x[0].transcript).join(""); q.value = heard; fit(); };
  r.onerror = (e) => {
    const text = {
      "not-allowed": "Mikrofonga ruxsat berilmagan. Brauzer sozlamasidan ruxsat bering.",
      "language-not-supported": "Bu brauzer o'zbekcha nutqni tanimaydi.",
      network: "Nutqni tanish xizmatiga ulanib bo'lmadi.",
    }[e.error];
    if (text) add("err", text);
  };
  r.onend = () => {
    rec = null;
    $("mic").setAttribute("aria-pressed", "false");
    if (!running) mode("idle");
    if (heard.trim()) send(heard.trim(), true);
  };
  try { r.start(); } catch { rec = null; return; }
  mode("listen");
  $("mic").setAttribute("aria-pressed", "true");
};

// ---------- Tarix ----------
const when = (iso) => new Date(iso).toLocaleString("ru-RU", { day: "2-digit", month: "2-digit", year: "numeric", hour: "2-digit", minute: "2-digit" });
/** O'chirish tugmasi: ikkinchi bosishda o'chiradi. */
const eraser = (sure, work) => {
  const b = el("button", "", "O'chirish");
  b.onclick = () => { if (b.dataset.sure) { b.disabled = true; work(); } else { b.dataset.sure = 1; b.textContent = sure; } };
  return b;
};
async function loadChats() {
  const info = (t) => { $("cinfo").textContent = t; };
  info("Yuklanyapti…");
  try {
    const rows = await ok(db.from("chats").select("id,title,created_at").order("created_at", { ascending: false }).limit(100));
    info(rows.length ? "Davom ettirish uchun suhbat nomini bosing." : "Hali saqlangan suhbat yo'q.");
    $("cl").replaceChildren(...rows.map((c) => {
      const li = el("li"), open = el("button", "open", c.title);
      open.onclick = () => openChat(c.id).catch((x) => info(explain(x)));
      li.append(open, el("small", "soft", when(c.created_at)), eraser("Butunlay o'chirilsinmi?", async () => {
        try {
          await ok(db.from("chats").delete().eq("id", c.id));
          if (chat === c.id) fresh();
          loadChats();
        } catch (x) { info(explain(x)); }
      }));
      return li;
    }));
  } catch (x) { info(explain(x)); }
}
async function openChat(id) {
  const rows = await ok(db.from("messages").select("role,content").eq("chat_id", id).order("id", { ascending: false }).limit(200));
  fresh();
  log.replaceChildren();
  chat = id;
  for (const m of rows.reverse()) {
    const p = add(m.role === "user" ? "me" : "", m.content);
    if (m.role !== "user") linkify(p);
  }
  view("chat");
  down();
}

// ---------- Vazifalar ----------
let tasks = [];
async function loadTasks() {
  try {
    tasks = await ok(db.from("tasks").select("id,text,due_at,done").order("done").order("id", { ascending: false }).limit(200));
    $("tinfo").textContent = "";
  } catch (x) { $("tinfo").textContent = explain(x); return; }
  const change = async (query) => { try { await ok(query); } catch (x) { $("tinfo").textContent = explain(x); return; } loadTasks(); };
  $("tl").replaceChildren(...tasks.map((t) => {
    const li = el("li", t.done ? "done" : ""), c = el("input");
    c.type = "checkbox"; c.checked = t.done; c.ariaLabel = `Bajarildi: ${t.text}`;
    c.onchange = () => change(db.from("tasks").update({ done: c.checked }).eq("id", t.id));
    li.append(c, el("span", "", t.text));
    if (t.due_at) li.append(el("small", "soft", when(t.due_at)));
    li.append(eraser("O'chirilsinmi?", () => change(db.from("tasks").delete().eq("id", t.id))));
    return li;
  }));
  if (!tasks.length) $("tl").append(el("li", "", "Hozircha vazifa yo'q. Suhbatda \"Ertaga soat 9 da majlisni eslat\" deb aytsangiz ham qo'shiladi."));
  remind();
}
$("tf").onsubmit = async (e) => {
  e.preventDefault();
  const text = $("tt").value.trim(), due = $("td").value;
  if (!text) return;
  try {
    await ok(db.from("tasks").insert({ text, due_at: due ? new Date(due).toISOString() : null }));
    $("tf").reset();
    loadTasks();
  } catch (x) { $("tinfo").textContent = explain(x); }
};
function remind() {
  if (!user || running) return;
  const told = new Set(pref("told", []));
  const due = tasks.filter((t) => t.due_at && !t.done && new Date(t.due_at) <= new Date() && !told.has(t.id + t.due_at));
  for (const t of due) { view("chat"); add("", "Eslatma: " + t.text); told.add(t.id + t.due_at); }
  if (due.length) keep("told", [...told].slice(-300));
}
setInterval(remind, 20_000);
document.addEventListener("visibilitychange", () => { if (!document.hidden && user && !running) loadTasks(); });

// ---------- Sozlamalar ----------
$("out").onclick = async () => { dropKey(); await db.auth.signOut({ scope: "local" }); };
$("erase").onclick = async (e) => {
  const b = e.currentTarget;
  if (!b.dataset.sure) { b.dataset.sure = 1; b.textContent = "Hamma suhbat va vazifalar o'chadi. O'chirilsinmi?"; return; }
  b.disabled = true;
  try {
    const r = await server("DELETE");
    if (!r.ok) throw new Error((await r.json()).error);
    dropKey();
    await db.auth.signOut({ scope: "local" });
    $("amsg").textContent = "Akkauntingiz va hamma ma'lumotingiz o'chirildi.";
  } catch { $("sinfo").textContent = "Akkaunt o'chirilmadi. Birozdan keyin qayta urinib ko'ring."; }
  b.disabled = false;
  resetErase();
};
const resetErase = () => { delete $("erase").dataset.sure; $("erase").textContent = "Akkauntni o'chirish"; };
let prompt = null;
const installed = matchMedia("(display-mode: standalone)").matches || navigator.standalone;
$("iinfo").textContent = installed ? "Pegasus o'rnatilgan."
  : /iPhone|iPad/.test(navigator.userAgent) ? "Safari'da Ulashish tugmasini, keyin \"Bosh ekranga qo'shish\"ni (Add to Home Screen) bosing."
  : "Brauzer menyusidan \"Ilovani o'rnatish\"ni tanlang.";
window.addEventListener("beforeinstallprompt", (e) => {
  e.preventDefault();
  prompt = e;
  $("install").hidden = false;
  $("iinfo").textContent = "Pegasus telefoningizda oddiy ilova kabi ochiladi.";
});
$("install").onclick = async () => { await prompt.prompt(); $("install").hidden = true; };
window.addEventListener("appinstalled", () => { $("install").hidden = true; $("iinfo").textContent = "Pegasus o'rnatildi."; });

function view(name) {
  Scene.home = name === "chat";
  for (const s of document.querySelectorAll("#app section")) s.hidden = s.id !== name;
  for (const b of document.querySelectorAll("nav button")) b.dataset.v === name ? b.setAttribute("aria-current", "page") : b.removeAttribute("aria-current");
  if (name === "chats") loadChats();
  if (name === "tasks") loadTasks();
  if (name === "key") { $("kt").value = ""; $("kinfo").textContent = ""; }
  if (name === "settings") { resetErase(); $("sinfo").textContent = ""; }
}
document.querySelector("nav").onclick = (e) => { const b = e.target.closest("button"); if (b) view(b.dataset.v); };

// ---------- Sahna ----------
Scene.base = "img/";
Scene.on = $("anim").checked = pref("anim", true);
$("anim").onchange = () => { keep("anim", Scene.on = $("anim").checked); Scene.redraw(); };
Scene.area = () => {
  const r = $("stage").getBoundingClientRect();
  return r.width && r.height ? [r.left, r.top, r.width, r.height] : null;
};
new ResizeObserver(() => Scene.redraw()).observe($("stage"));
Scene.start();
if ("serviceWorker" in navigator) navigator.serviceWorker.register("sw.js").catch(() => {});
}
