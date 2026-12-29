// إتقان: شاشة القراءة والتصحيح. التصحيح بنموذج Tilawa v6 جوه المتصفح.
const $ = (id) => document.getElementById(id);
const AR = (n) => String(n).replace(/\d/g, (d) => "٠١٢٣٤٥٦٧٨٩"[d]);
const BASE = new URL("./", location.href).href;

// ---------- التخزين على الجهاز ----------
const KEY = "itqan.v1";
function load() {
  try { return Object.assign({ goal: 10, mode: "read", last: { s: 1, a: 1 }, days: {}, total: 0, slips: 0 }, JSON.parse(localStorage.getItem(KEY) || "{}")); }
  catch { return { goal: 10, mode: "read", last: { s: 1, a: 1 }, days: {}, total: 0, slips: 0 }; }
}
let store = load();
function save() { try { localStorage.setItem(KEY, JSON.stringify(store)); } catch {} }
const today = () => { const d = new Date(); return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}-${String(d.getDate()).padStart(2, "0")}`; };
function streak() {
  let n = 0; const d = new Date();
  if (!store.days[today()]) d.setDate(d.getDate() - 1);
  for (;;) {
    const k = `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}-${String(d.getDate()).padStart(2, "0")}`;
    if (!store.days[k]) return n;
    n++; d.setDate(d.getDate() - 1);
  }
}

// ---------- بيانات المصحف ----------
let Q = null;
let PAGES = null; const PAGE_OF = {}; // صفحات مصحف المدينة ٦٠٤ صفحة × ١٥ سطر // {surahs:[{n,t,a:[...]}], tk:{"s:a":[[k...],...]}}
async function loadQuran() {
  // نص المصحف بيتراجع ببصمته قبل ما يتعرض، عشان لو اتغير حرف واحد ما يظهرش
  const buf = await (await fetch(BASE + "quran.json")).arrayBuffer();
  const hex = [...new Uint8Array(await crypto.subtle.digest("SHA-256", buf))].map((b) => b.toString(16).padStart(2, "0")).join("");
  if (hex !== "661f6a03e17b2123610335e9691f403cb482c3d0ab63f301a26d780e14b7ef31") throw new Error("quran.json changed");
  Q = JSON.parse(new TextDecoder().decode(buf));
  try {
    const pb = await (await fetch(BASE + "pages.json")).arrayBuffer();
    const ph = [...new Uint8Array(await crypto.subtle.digest("SHA-256", pb))].map((b) => b.toString(16).padStart(2, "0")).join("");
    if (ph === "e9aeaaef31ae1d2b220b193521a716e6d3a2eba40a33f008f3cfe20691a88198") {
      PAGES = JSON.parse(new TextDecoder().decode(pb));
      PAGES.forEach((lines, p) => lines.forEach((L) => { if (L[0] === "w") L[2].forEach((t) => { const k = L[1] + ":" + t[0]; if (!(k in PAGE_OF)) PAGE_OF[k] = p; }); }));
    }
  } catch {}
}
const BASMALA = () => Q.surahs[0].a[0];

// ---------- الشاشة الرئيسية ----------
function renderHome() {
  const t = store.days[today()] || 0;
  $("sToday").textContent = AR(t);
  $("sStreak").textContent = AR(streak());
  $("sTotal").textContent = AR(store.total);
  $("wbar").style.width = Math.min(100, (t / store.goal) * 100) + "%";
  const s = Q.surahs[store.last.s - 1];
  $("wnext").textContent = t >= store.goal
    ? `خلّصت وردك النهارده، ما شاء الله. تقدر تكمّل من سورة ${s.n} آية ${AR(store.last.a)}`
    : `هتكمّل من سورة ${s.n}، آية ${AR(store.last.a)}، والباقي ${AR(store.goal - t)} آية`;
  const weak = Object.entries(store.log || {}).sort((x, y) => y[1] - x[1]).slice(0, 8);
  $("weak").hidden = !weak.length;
  $("weakList").innerHTML = weak.map(([k, n]) => { const [ws, wa] = k.split(":").map(Number); return `<button data-s="${ws}" data-a="${wa}"><span>سورة ${esc(Q.surahs[ws - 1].n)}، آية ${AR(wa)}</span><span>${AR(n)} ${n === 1 ? "مرة" : "مرات"}</span></button>`; }).join("");
  $("mRead").setAttribute("aria-pressed", store.mode === "read");
  $("mTest").setAttribute("aria-pressed", store.mode === "test");
}
function renderList(f = "") {
  const q = f.trim();
  $("list").innerHTML = Q.surahs.map((s, i) => ({ s, i }))
    .filter(({ s, i }) => !q || s.n.includes(q) || String(i + 1) === q.replace(/[٠-٩]/g, (d) => "٠١٢٣٤٥٦٧٨٩".indexOf(d)))
    .map(({ s, i }) => `<button data-s="${i + 1}"><span class="num">${AR(i + 1)}</span><span>${esc(s.n)}<small>${AR(s.a.length)} آية · ${s.t === "meccan" ? "مكية" : "مدنية"}</small></span></button>`).join("");
}

// ---------- شاشة القراءة ----------
let cur = { s: 1, from: 1, to: 1 };
let wordEls = {}; // "a:k" -> span
let heard = new Set(); // "a:k"
let mistakes = new Map(); // id -> event
function tkFor(s, a) { return Q.tk[`${s}:${a}`]; }
function kIdx(s, a, w) { // كلمة Tilawa (من ١) -> كلمات المصحف (من ٠)
  const m = tkFor(s, a); return m ? (m[w - 1] || []) : [w - 1];
}
function openRead(s, from, count) {
  const S = Q.surahs[s - 1];
  from = Math.max(1, Math.min(from, S.a.length));
  const to = Math.min(S.a.length, from + Math.max(1, count || store.goal) - 1);
  cur = { s, from, to };
  fillRange();
  drawText();
  show("read");
  ensureEngine();
}
function fillRange() {
  const n = Q.surahs[cur.s - 1].a.length;
  const opts = (sel) => Array.from({ length: n }, (_, i) => `<option value="${i + 1}"${i + 1 === sel ? " selected" : ""}>${AR(i + 1)}</option>`).join("");
  $("fromSel").innerHTML = opts(cur.from);
  $("toSel").innerHTML = opts(cur.to);
}
const pageMode = () => store.look === "fahd" && PAGES;
const PAGE_JUZ = [1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,2,2,2,2,2,2,2,2,2,2,2,2,2,2,2,2,2,2,2,2,3,3,3,3,3,3,3,3,3,3,3,3,3,3,3,3,3,3,3,3,3,4,4,4,4,4,4,4,4,4,4,4,4,4,4,4,4,4,4,4,5,5,5,5,5,5,5,5,5,5,5,5,5,5,5,5,5,5,5,5,6,6,6,6,6,6,6,6,6,6,6,6,6,6,6,6,6,6,6,6,7,7,7,7,7,7,7,7,7,7,7,7,7,7,7,7,7,7,7,7,8,8,8,8,8,8,8,8,8,8,8,8,8,8,8,8,8,8,8,8,9,9,9,9,9,9,9,9,9,9,9,9,9,9,9,9,9,9,9,9,10,10,10,10,10,10,10,10,10,10,10,10,10,10,10,10,10,10,10,10,11,11,11,11,11,11,11,11,11,11,11,11,11,11,11,11,11,11,11,11,12,12,12,12,12,12,12,12,12,12,12,12,12,12,12,12,12,12,12,12,13,13,13,13,13,13,13,13,13,13,13,13,13,13,13,13,13,13,13,13,14,14,14,14,14,14,14,14,14,14,14,14,14,14,14,14,14,14,14,14,15,15,15,15,15,15,15,15,15,15,15,15,15,15,15,15,15,15,15,15,16,16,16,16,16,16,16,16,16,16,16,16,16,16,16,16,16,16,16,16,17,17,17,17,17,17,17,17,17,17,17,17,17,17,17,17,17,17,17,17,18,18,18,18,18,18,18,18,18,18,18,18,18,18,18,18,18,18,18,18,19,19,19,19,19,19,19,19,19,19,19,19,19,19,19,19,19,19,19,19,20,20,20,20,20,20,20,20,20,20,20,20,20,20,20,20,20,20,20,20,21,21,21,21,21,21,21,21,21,21,21,21,21,21,21,21,21,21,21,21,22,22,22,22,22,22,22,22,22,22,22,22,22,22,22,22,22,22,22,22,23,23,23,23,23,23,23,23,23,23,23,23,23,23,23,23,23,23,23,23,24,24,24,24,24,24,24,24,24,24,24,24,24,24,24,24,24,24,24,24,25,25,25,25,25,25,25,25,25,25,25,25,25,25,25,25,25,25,25,25,25,26,26,26,26,26,26,26,26,26,26,26,26,26,26,26,26,26,26,26,27,27,27,27,27,27,27,27,27,27,27,27,27,27,27,27,27,27,27,27,28,28,28,28,28,28,28,28,28,28,28,28,28,28,28,28,28,28,28,28,29,29,29,29,29,29,29,29,29,29,29,29,29,29,29,29,29,29,29,29,30,30,30,30,30,30,30,30,30,30,30,30,30,30,30,30,30,30,30,30,30,30,30];
const JUZ_NAME = ["الأول","الثاني","الثالث","الرابع","الخامس","السادس","السابع","الثامن","التاسع","العاشر","الحادي عشر","الثاني عشر","الثالث عشر","الرابع عشر","الخامس عشر","السادس عشر","السابع عشر","الثامن عشر","التاسع عشر","العشرون","الحادي والعشرون","الثاني والعشرون","الثالث والعشرون","الرابع والعشرون","الخامس والعشرون","السادس والعشرون","السابع والعشرون","الثامن والعشرون","التاسع والعشرون","الثلاثون"];
function drawPages() {
  const S = Q.surahs[cur.s - 1];
  const p0 = PAGE_OF[cur.s + ":" + cur.from], p1 = PAGE_OF[cur.s + ":" + cur.to];
  const out = [];
  for (let p = p0; p <= p1; p++) {
    out.push('<div class="pg">');
    { const fw = PAGES[p].find((L) => L[0] === "w"); const ps = fw ? fw[1] : cur.s;
      out.push(`<div class="ph"><span>سورة ${esc(Q.surahs[ps - 1].n)}</span><span>الجزء ${JUZ_NAME[(PAGE_JUZ[p] || 1) - 1]}</span></div>`); }
    for (const L of PAGES[p]) {
      if (L[0] === "h") { out.push(`<div class="ln hd"><span>سورة ${esc(Q.surahs[L[1] - 1].n)}</span></div>`); continue; }
      if (L[0] === "b") { out.push(`<div class="ln bs">${esc(BASMALA())}</div>`); continue; }
      const s = L[1], toks = [];
      for (const [a, k0, k1, e] of L[2]) {
        const ws = Q.surahs[s - 1].a[a - 1].split(" ");
        const inR = s === cur.s && a >= cur.from && a <= cur.to;
        for (let k = k0; k <= k1; k++) toks.push(s === cur.s ? `<span class="w${inR ? "" : " dim"}" data-a="${a}" data-k="${k}" data-g="${s}:${a}:${k}">${esc(ws[k])}</span>` : `<span class="w dim" data-g="${s}:${a}:${k}">${esc(ws[k])}</span>`);
        if (e) toks.push(`<span class="an${inR ? "" : " dim"}" data-e="${s}:${a}">${AR(a)}</span>`);
      }
      out.push(`<div class="ln${toks.length < 5 ? " short" : ""}" data-p="${p + 1}">${toks.join("")}</div>`);
    }
    out.push(`<div class="pn">${AR(p + 1)}</div></div>`);
  }
  $("sname").textContent = ""; $("basmala").textContent = "";
  $("text").innerHTML = out.join("");
  $("text").classList.add("pages");
  fitPages();
  document.fonts?.ready?.then(fitPages);
  for (let p = p0; p <= p1; p++) usePageFont(p + 1);
}
// خط صفحات مصحف المدينة من مجمع الملك فهد (QPC V4): كل صفحة ليها خط، وكل كلمة حرف واحد مرسوم زي المطبوع
let GLYPHS = null, glyphsP = null, packIdx = null; const pageFonts = {}, packs = {};
function loadGlyphs() {
  if (!glyphsP) glyphsP = (async () => {
    const b = await (await fetch(BASE + "glyphs.json")).arrayBuffer();
    const h = [...new Uint8Array(await crypto.subtle.digest("SHA-256", b))].map((x) => x.toString(16).padStart(2, "0")).join("");
    if (h !== "f2f3edec9c0aa5266ffa95e02e3429825e37c6e90415affc8a001db18f073d83") throw new Error("glyphs.json changed");
    GLYPHS = JSON.parse(new TextDecoder().decode(b));
  })().catch((e) => { console.error(e); glyphsP = null; });
  return glyphsP;
}
const QPC = false; // خطوط صفحات المجمع مستنية إذنه قبل النشر العام
async function usePageFont(n) {
  if (!QPC) return;
  await loadGlyphs();
  const G = GLYPHS && GLYPHS[n]; if (!G) return; // صفحات قليلة لسه بخط المجمع العادي
  if (!pageFonts[n]) pageFonts[n] = (async () => {
    // الخطوط محفوظة كما هي في حزم، وكل خط بيتراجع ببصمته قبل الاستخدام
    if (!packIdx) packIdx = fetch(BASE + "qpcpack/index.json").then((r) => r.json());
    const [pk, off, len, sha] = (await packIdx)[n];
    if (!packs[pk]) packs[pk] = fetch(BASE + `qpcpack/pack${String(pk).padStart(2, "0")}.bin`).then((r) => r.arrayBuffer());
    const buf = (await packs[pk]).slice(off, off + len);
    const h = [...new Uint8Array(await crypto.subtle.digest("SHA-256", buf))].map((x) => x.toString(16).padStart(2, "0")).join("");
    if (h !== sha) throw new Error("page font " + n + " changed");
    const f = await new FontFace("qpc" + n, buf).load(); document.fonts.add(f); return f;
  })();
  try { await pageFonts[n]; } catch (e) { console.error(e); return; }
  if (!pageMode()) return;
  $("text").querySelectorAll(`.ln[data-p="${n}"]`).forEach((ln) => {
    ln.classList.add("qpc"); ln.style.fontFamily = `"qpc${n}"`;
    ln.querySelectorAll("[data-g]").forEach((el) => { const g = G.w[el.dataset.g]; if (g) el.textContent = g; });
    ln.querySelectorAll("[data-e]").forEach((el) => { const g = G.e[el.dataset.e]; if (g) { el.textContent = g; el.classList.add("qe"); } });
  });
  fitPages();
}
function fitPages() {
  const t = $("text"); if (!t.classList.contains("pages")) return;
  const W = t.clientWidth; if (!W) return;
  t.style.fontSize = "30px";
  let worst = 1;
  t.querySelectorAll(".ln:not(.hd):not(.bs)").forEach((ln) => { const r = W / ln.scrollWidth; if (r < worst) worst = r; });
  t.style.fontSize = Math.max(13, Math.min(34, 30 * worst * 0.97)) + "px";
}
addEventListener("resize", () => fitPages());
function drawText() {
  if (pageMode()) { drawPages(); return finishDraw(); }
  $("text").classList.remove("pages"); $("text").style.fontSize = "";
  const S = Q.surahs[cur.s - 1];
  $("sname").textContent = "سورة " + S.n;
  $("basmala").textContent = cur.from === 1 && cur.s !== 1 && cur.s !== 9 ? BASMALA() : "";
  const parts = [];
  for (let a = cur.from; a <= cur.to; a++) {
    S.a[a - 1].split(" ").forEach((w, k) => parts.push(`<span class="w" data-a="${a}" data-k="${k}">${esc(w)}</span> `));
    parts.push(`<span class="an">${AR(a)}</span> `);
  }
  $("text").innerHTML = parts.join("");
  finishDraw();
}
function finishDraw() {
  wordEls = {};
  $("text").querySelectorAll(".w[data-a]").forEach((el) => { wordEls[el.dataset.a + ":" + el.dataset.k] = el; });
  heard = new Set(); mistakes = new Map();
  $("mushaf").classList.toggle("hide", store.mode === "test");
  $("sheet").hidden = true;
}
const esc = (t) => t.replace(/[&<>"']/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]));

// ---------- أسماء الأخطاء ----------
const MEMO = { wrong_word: "كلمة غلط", omitted_word: "كلمة ناقصة", added_word: "كلمة زيادة", skipped_passage: "جزء اتساب" };
const PRON = {
  short_vowel: "الحركة (فتحة أو ضمة أو كسرة)", long_vowel: "حرف المد", vowel_length: "طول الحركة",
  consonant_h_ha: "الهاء والحاء", consonant_ain_hamza: "العين والهمزة", consonant_sad_sin: "الصاد والسين",
  consonant_dad_dal: "الضاد والدال", consonant_ta_ta: "الطاء والتاء", consonant_qaf_kaf: "القاف والكاف",
  consonant_dhal_zay: "الذال والزاي", consonant_tha_sin: "الثاء والسين", consonant_zha_dhal: "الظاء والذال",
  consonant_kha_ha: "الخاء والحاء", consonant_shin_sin: "الشين والسين", consonant_other: "نطق حرف",
  missing_shadda: "الشدة", madd_natural: "المد", tafkheem: "التفخيم والترقيق", ghunna: "الغنة", qalqalah: "القلقلة",
};
function describe(e) {
  if (MEMO[e.errorClass]) return { tag: "e", label: MEMO[e.errorClass], txt: e.errorClass === "omitted_word" ? "الكلمة دي اتسابت." : e.errorClass === "added_word" ? "اتقال كلام زيادة عند الكلمة دي." : e.errorClass === "skipped_passage" ? "جزء من الآيات اتساب من هنا." : "الكلمة اتقرت بشكل مختلف عن المصحف." };
  let txt = "راجع " + PRON[e.errorClass] + " في الكلمة دي.";
  if (e.madd) txt = `المد هنا ${e.madd.direction === "short" ? "اتقصّر" : "اتطوّل"}: حوالي ${AR(Math.round(e.madd.held))} حركات، والمطلوب من ${AR(e.madd.expected.min)} لـ ${AR(e.madd.expected.max)}.`;
  return { tag: "p", label: PRON[e.errorClass] || "نطق", txt: txt + " (ملاحظة تجريبية)" };
}

// ---------- المحرك ----------
let engine = null, engineP = null, session = null, mic = null;
function setStatus(t, s) { $("stT").textContent = t; $("stS").textContent = s || ""; if ($("v-find").classList.contains("on") && !findMic) $("findT").textContent = t + (s ? " · " + s : ""); }
async function pickStorage(T) {
  try { if (typeof caches !== "undefined") { await caches.open("itqan-probe"); return T.cacheStorage("tilawa-v6"); } } catch {}
  return T.memoryStorage();
}
function ensureEngine() {
  if (engine) { readyUI(); return engineP; }
  if (engineP) return engineP;
  $("mic").disabled = true;
  setStatus("بيجهّز نموذج الصوت…", "أول مرة بس، حوالي ٥٥ ميجا، وبعد كده بيفتح علطول");
  engineP = (async () => {
    const T = await import(BASE + "engine.js");
    const refRes = await fetch(BASE + "tl/reference/ref-v6-45.json");
    const reference = await refRes.json();
    engine = await T.createTilawa({
      assetBase: BASE + "tl/",
      // مسار ملف wasm بس، عشان المتصفح ما يحتاجش يحمّل ملف .mjs منفصل (ده اللي كان بيفشل جوه صفحة Claude)
      wasmPaths: { wasm: BASE + "tl/ort/ort-wasm-simd-threaded.wasm" },
      reference,
      storage: await pickStorage(T),
      threads: 1,
      telemetry: false,
      onProgress: (p) => {
        if (p.stage === "model") setStatus("بيجهّز نموذج الصوت…", `${AR(Math.round(p.fraction * 100))}٪${p.fromCache ? " من الجهاز" : ""}`);
        if (p.stage === "warmup") setStatus("خلاص تقريباً…", "بيسخّن النموذج");
      },
    });
    window.__itqanEngine = engine.model;
    readyUI();
  })().catch((e) => {
    engineP = null;
    console.error(e);
    const m = String((e && (e.cause?.message || e.message)) || e);
    const why = /fetch|network|Failed to load|HTTP|404|403/i.test(m) ? "ملفات النموذج ما اتحمّلتش، اتأكد من النت وافتح الصفحة تاني"
      : /memory|Memory|allocation/i.test(m) ? "الجهاز مفيهوش ذاكرة فاضية كفاية، اقفل تابات تانية وجرّب تاني"
      : /WebAssembly|wasm/i.test(m) ? "المتصفح مش قادر يشغّل النموذج، جرّب كروم أو إيدج حديث"
      : "حصلت مشكلة وهو بيشغّل النموذج";
    setStatus("النموذج ما اشتغلش على الجهاز ده", why + " · " + m.slice(0, 140));
  });
  return engineP;
}
function readyUI() {
  $("mic").disabled = false; $("findMic").disabled = false;
  if ($("v-find").classList.contains("on")) { $("findT").textContent = "دوس على المايك واقرأ آية أو اتنين، وإتقان هيعرف هي فين ويفتحهالك."; return; }
  $("peek").hidden = store.mode !== "test";
  setStatus("دوس على المايك وابدأ القراءة", store.mode === "test" ? "الآيات مخفية، وكل كلمة تقولها صح هتظهر بالأخضر، والغلط هيفضل مخفي" : "اقرأ من أول الآية اللي قدامك");
}

function startSession() {
  heard = new Set(); mistakes = new Map();
  drawText();
  session = engine.startMemorization(
    { surah: cur.s, fromAyah: cur.from, toAyah: cur.to },
    { pronunciation: true, confirm: { after: "next-word" } },
  );
  session.subscribe(onEvent);
}
function mark(ref, cls, on) {
  if (ref.surah !== cur.s) return [];
  return kIdx(ref.surah, ref.ayah, ref.word).map((k) => {
    const el = wordEls[ref.ayah + ":" + k];
    if (el) el.classList.toggle(cls, on);
    return el;
  }).filter(Boolean);
}
let lastCur = [];
function onEvent(e) {
  if (e.type === "position") {
    (e.withdrawn || []).forEach((r) => { mark(r, "ok", false); heard.delete(r.ayah + ":" + r.word); });
    const c = e.observed && e.observed[0];
    if (e.state === "locked" && c && c.span.start.surah === cur.s) {
      for (let a = c.span.start.ayah; a <= c.word.ayah; a++) {
        const n = Q.surahs[cur.s - 1].a[a - 1].split(" ").length;
        const words = (tkFor(cur.s, a) || Array.from({ length: n }, (_, i) => [i])).length;
        const w0 = a === c.span.start.ayah ? c.span.start.word : 1;
        const w1 = a === c.word.ayah ? c.word.word : words;
        for (let w = w0; w <= w1; w++) { mark({ surah: cur.s, ayah: a, word: w }, "ok", true); heard.add(a + ":" + w); }
      }
      lastCur.forEach((el) => el.classList.remove("cur"));
      lastCur = mark(c.word, "cur", true);
      lastCur[0]?.scrollIntoView({ block: "nearest", behavior: "smooth" });
    }
  } else if (e.type === "checker") {
    const show = e.state === "confirmed" || (e.state === "suspected" && e.due);
    const gone = e.state === "resolved" || e.state === "uncertain";
    const d = describe(e);
    const cls = e.state === "suspected" ? "due" : d.tag === "e" ? "err" : "warn";
    if (show) {
      const prev = mistakes.get(e.id); if (prev) mark(prev.location, prev._cls, false);
      e._cls = cls; mistakes.set(e.id, e);
      mark(e.location, cls, true).forEach((el) => { el.dataset.m = e.id; });
    } else if (gone && mistakes.has(e.id)) {
      const prev = mistakes.get(e.id); mark(prev.location, prev._cls, false); mistakes.delete(e.id);
    }
  }
}

async function toggleMic() {
  if (mic) return stopMic();
  if (!engine) return;
  const T = await import(BASE + "engine.js");
  let prepared;
  try { prepared = T.prepareMicrophone(); } catch { return micFail(); }
  startSession();
  try {
    mic = await engine.listen(session, { prepared, vad: false, onLevel: (db) => { $("meter").style.width = Math.max(0, Math.min(100, (db + 60) * 2)) + "%"; } });
  } catch (err) { mic = null; session.dispose(); return micFail(err); }
  $("mic").classList.add("live"); $("mic").setAttribute("aria-label", "وقّف التسجيل");
  setStatus("بيسمعك…", "دوس تاني لما تخلص");
}
function micFail() {
  setStatus("المايك مش متاح هنا", "اسمح للمتصفح يستخدم المايك، أو دوس «ارفع تسجيل» وارفع تسجيل صوتك");
}
async function stopMic() {
  const m = mic; mic = null;
  $("mic").classList.remove("live"); $("mic").setAttribute("aria-label", "ابدأ التسجيل");
  $("meter").style.width = "0";
  setStatus("بيراجع آخر كلمة…", "");
  try { await m.stop(); } catch {}
  finish();
}
async function fromFile(file) {
  if (!engine || !file) return;
  // الملف بيتقري جوه الجهاز بس: نقبل ملفات الصوت لحد ٦٠ ميجا و٢٠ دقيقة
  if (!/^audio\//.test(file.type || "audio/") || file.size > 60 * 1024 * 1024) return setStatus("الملف ده مش مناسب", "ارفع ملف صوت أصغر من ٦٠ ميجا");
  setStatus("بيسمع التسجيل…", "");
  try {
    const buf = await file.arrayBuffer();
    const ctx = new (window.OfflineAudioContext || window.webkitOfflineAudioContext)(1, 16000, 16000);
    const audio = await ctx.decodeAudioData(buf);
    if (audio.duration > 20 * 60) return setStatus("التسجيل طويل أوي", "ارفع تسجيل أقل من ٢٠ دقيقة");
    const ch = audio.getChannelData(0);
    startSession();
    for (let i = 0; i < ch.length; i += audio.sampleRate) session.pushAudio(ch.slice(i, i + audio.sampleRate), audio.sampleRate);
    await session.end();
    finish();
  } catch (e) { console.error(e); setStatus("مش قادر أقرأ التسجيل ده", "جرّب ملف صوت تاني (mp3 أو wav أو m4a)"); }
}

function finish() {
  const list = session ? session.mistakes() : [];
  const lastAyah = (() => { let m = 0; heard.forEach((k) => { m = Math.max(m, +k.split(":")[0]); }); return m; })();
  // آية تتحسب لو اتقرت لآخرها
  let done = 0;
  for (let a = cur.from; a <= cur.to; a++) {
    const words = (tkFor(cur.s, a) || Q.surahs[cur.s - 1].a[a - 1].split(" ")).length;
    if (heard.has(a + ":" + words)) done++;
  }
  if (done) {
    store.days[today()] = (store.days[today()] || 0) + done;
    store.total += done;
    store.slips += list.length;
    store.log = store.log || {}; store.seen = store.seen || [];
    if (!store.seen.includes(cur.s)) store.seen.push(cur.s);
    const bad = new Set(list.filter((e) => MEMO[e.errorClass]).map((e) => cur.s + ":" + e.location.ayah));
    for (let a = cur.from; a <= cur.to; a++) {
      const k = cur.s + ":" + a, words = (tkFor(cur.s, a) || Q.surahs[cur.s - 1].a[a - 1].split(" ")).length;
      if (!heard.has(a + ":" + words)) continue;
      if (bad.has(k)) store.log[k] = (store.log[k] || 0) + 1;
      else if (store.log[k]) { store.log[k]--; if (!store.log[k]) delete store.log[k]; }
    }
    const S = Q.surahs[cur.s - 1];
    const next = Math.max(lastAyah, cur.from + done - 1) + 1;
    store.last = next > S.a.length ? { s: cur.s % 114 + 1, a: 1 } : { s: cur.s, a: next };
    save();
  }
  const memo = list.filter((e) => MEMO[e.errorClass]), pron = list.filter((e) => !MEMO[e.errorClass]);
  const head = done === 0 ? "ما اتسمعش آيات كاملة"
    : memo.length === 0 ? `قريت ${AR(done)} آية من غير أخطاء في الكلمات، بارك الله فيك`
    : `قريت ${AR(done)} آية، وفيه ${AR(memo.length)} ${memo.length === 1 ? "غلطة" : "أخطاء"} في الكلمات`;
  const items = list.map((e) => {
    const d = describe(e);
    const w = kIdx(e.location.surah, e.location.ayah, e.location.word).map((k) => Q.surahs[e.location.surah - 1].a[e.location.ayah - 1].split(" ")[k] || "").join(" ");
    return `<li><span class="q">${esc(w)}</span><span class="tag ${d.tag}">${d.tag === "e" ? d.label : d.label + " · تجريبي"}</span><span>آية ${AR(e.location.ayah)}</span></li>`;
  }).join("");
  $("sheet").innerHTML = `<h2>${head}</h2>${pron.length ? `<p class="note">${AR(pron.length)} ملاحظة نطق وتجويد تجريبية، دوس على أي كلمة متعلّم عليها تعرف السبب.</p>` : ""}<ul>${items}</ul>
  <div class="acts"><button class="btn main" id="again" style="width:auto">أعد نفس الآيات</button>${cur.to < Q.surahs[cur.s - 1].a.length ? `<button class="btn alt" id="nextB">الآيات اللي بعدها</button>` : ""}<button class="btn alt" id="homeB">الرئيسية</button></div>`;
  $("sheet").hidden = false;
  $("sheet").scrollIntoView({ behavior: "smooth", block: "nearest" });
  $("again").onclick = () => { drawText(); readyUI(); };
  if ($("nextB")) $("nextB").onclick = () => openRead(cur.s, cur.to + 1);
  $("homeB").onclick = () => show("home");
  readyUI();
}


// ---------- البحث عن آية بالصوت ----------
let findMic = null, findSes = null, found = null;
async function toggleFind() {
  if (findMic) return stopFind();
  if (!engine) return;
  const T = await import(BASE + "engine.js");
  let prepared; try { prepared = T.prepareMicrophone(); } catch { $("findT").textContent = "المايك مش متاح هنا"; return; }
  found = null; $("findR").innerHTML = "";
  findSes = engine.startFreeRecitation();
  findSes.subscribe((e) => {
    if (e.type !== "position" || e.state !== "locked") return;
    const c = e.observed && e.observed[0];
    if (c && c.confidence >= 0.7) { found = c.span.start; stopFind(); }
  });
  try { findMic = await engine.listen(findSes, { prepared }); }
  catch { findMic = null; findSes.dispose(); $("findT").textContent = "المايك مش متاح هنا، اسمح للمتصفح يستخدمه"; return; }
  $("findMic").classList.add("live"); $("findT").textContent = "بيسمعك… اقرأ آية أو اتنين";
}
async function stopFind() {
  const m = findMic; findMic = null; $("findMic").classList.remove("live");
  try { await m?.stop(); } catch {}
  if (found) {
    const S = Q.surahs[found.surah - 1];
    $("findT").textContent = "لقيتها:";
    $("findR").innerHTML = `<button class="btn main" id="openFound">سورة ${esc(S.n)}، آية ${AR(found.ayah)}</button>`;
    const f = found; $("openFound").onclick = () => openRead(f.surah, f.ayah);
  } else $("findT").textContent = "ملقتهاش، جرّب تقرأ آية أطول بصوت واضح";
}

// ---------- التنقل ----------
function show(v) {
  document.querySelectorAll(".view").forEach((x) => x.classList.toggle("on", x.id === "v-" + v));
  $("back").hidden = v === "home";
  $("sub").textContent = v === "home" ? "اقرأ بصوتك، وإتقان يتابعك كلمة كلمة" : v === "find" ? "دوّر على آية بصوتك" : store.mode === "test" ? "اختبار حفظ" : "قراءة وتصحيح";
  if (v === "home") { if (mic) stopMic(); if (findMic) stopFind(); renderHome(); }
  window.scrollTo(0, 0);
  if (v === "read") requestAnimationFrame(fitPages);
}

{
  const LOOKS = ["", "fahd", "madina", "olive", "ink", "wine", "sand", "night"];
  const applyLook = (v) => { if (v) document.documentElement.dataset.look = v; else delete document.documentElement.dataset.look; };
  if (!LOOKS.includes(store.look || "")) store.look = "";
  applyLook(store.look); $("lookSel").value = store.look || "";
  $("lookSel").onchange = (e) => { store.look = LOOKS.includes(e.target.value) ? e.target.value : ""; applyLook(store.look); save(); if ($("v-read").classList.contains("on") && !mic) drawText(); };
  $("goalSel").innerHTML = [3, 5, 7, 10, 15, 20, 30, 50].map((n) => `<option value="${n}">${AR(n)}</option>`).join("");
  $("goalSel").value = String(store.goal);
  $("goalSel").onchange = (e) => { store.goal = +e.target.value; save(); renderHome(); };
  $("mRead").onclick = () => { store.mode = "read"; save(); renderHome(); };
  $("mTest").onclick = () => { store.mode = "test"; save(); renderHome(); };
  $("go").onclick = () => openRead(store.last.s, store.last.a);
  $("list").onclick = (e) => { const b = e.target.closest("button[data-s]"); if (b) openRead(+b.dataset.s, 1); };
  $("search").oninput = (e) => renderList(e.target.value);
  $("back").onclick = () => show("home");
  $("fromSel").onchange = (e) => { cur.from = +e.target.value; if (cur.to < cur.from) cur.to = cur.from; fillRange(); drawText(); };
  $("toSel").onchange = (e) => { cur.to = +e.target.value; if (cur.to < cur.from) cur.from = cur.to; fillRange(); drawText(); };
  $("mic").onclick = toggleMic;
  $("weakList").onclick = (e) => { const b = e.target.closest("button[data-s]"); if (b) { const n = Math.max(1, store.goal); openRead(+b.dataset.s, +b.dataset.a, Math.min(n, 3)); } };
  $("rnd").onclick = () => {
    const pool = (store.seen && store.seen.length) ? store.seen : [store.last.s];
    const sr = pool[Math.floor(Math.random() * pool.length)], n = Q.surahs[sr - 1].a.length;
    store.mode = "test"; save();
    openRead(sr, 1 + Math.floor(Math.random() * n), Math.min(store.goal, 5));
  };
  $("find").onclick = () => { show("find"); ensureEngine(); };
  $("findMic").onclick = toggleFind;
  const peekOn = () => $("mushaf").classList.add("peeking"), peekOff = () => $("mushaf").classList.remove("peeking");
  $("peek").onpointerdown = peekOn; $("peek").onpointerup = peekOff; $("peek").onpointerleave = peekOff;
  $("peek").onkeydown = (e) => { if (e.key === " " || e.key === "Enter") { e.preventDefault(); peekOn(); setTimeout(peekOff, 2500); } };
  $("uplBtn").onclick = () => $("upl").click();
  $("upl").onchange = (e) => { fromFile(e.target.files[0]); e.target.value = ""; };
  $("text").onclick = (e) => {
    const el = e.target.closest(".w[data-m]"); if (!el) return;
    const m = mistakes.get(el.dataset.m); if (!m) return;
    const d = describe(m);
    $("popQ").textContent = Q.surahs[cur.s - 1].a[+el.dataset.a - 1].split(" ")[+el.dataset.k];
    $("popT").textContent = d.label + ": " + d.txt;
    $("pop").classList.add("on");
  };
  $("popX").onclick = () => $("pop").classList.remove("on");
  loadQuran().then(() => { renderHome(); renderList(); }).catch(() => { $("wnext").textContent = "المصحف ما اتحمّلش، افتح الصفحة تاني"; });
}
