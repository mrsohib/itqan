// إتقان: شاشة القراءة والتصحيح. التصحيح بنموذج Tilawa v6 جوه المتصفح.
const $ = (id) => document.getElementById(id);
const AR = (n) => String(n).replace(/\d/g, (d) => "٠١٢٣٤٥٦٧٨٩"[d]);
const BASE = new URL("./", location.href).href;
// ---------- اللغة: عربي أو إنجليزي (نص المصحف دايماً عربي) ----------
let LANG = "ar";
const EN = () => LANG === "en";
const N = (n) => (EN() ? String(n) : AR(n));
const SURAH_EN = ["Al-Fatihah", "Al-Baqarah", "Ali 'Imran", "An-Nisa", "Al-Ma'idah", "Al-An'am", "Al-A'raf", "Al-Anfal", "At-Tawbah", "Yunus", "Hud", "Yusuf", "Ar-Ra'd", "Ibrahim", "Al-Hijr", "An-Nahl", "Al-Isra", "Al-Kahf", "Maryam", "Taha", "Al-Anbya", "Al-Hajj", "Al-Mu'minun", "An-Nur", "Al-Furqan", "Ash-Shu'ara", "An-Naml", "Al-Qasas", "Al-'Ankabut", "Ar-Rum", "Luqman", "As-Sajdah", "Al-Ahzab", "Saba", "Fatir", "Ya-Sin", "As-Saffat", "Sad", "Az-Zumar", "Ghafir", "Fussilat", "Ash-Shuraa", "Az-Zukhruf", "Ad-Dukhan", "Al-Jathiyah", "Al-Ahqaf", "Muhammad", "Al-Fath", "Al-Hujurat", "Qaf", "Adh-Dhariyat", "At-Tur", "An-Najm", "Al-Qamar", "Ar-Rahman", "Al-Waqi'ah", "Al-Hadid", "Al-Mujadila", "Al-Hashr", "Al-Mumtahanah", "As-Saf", "Al-Jumu'ah", "Al-Munafiqun", "At-Taghabun", "At-Talaq", "At-Tahrim", "Al-Mulk", "Al-Qalam", "Al-Haqqah", "Al-Ma'arij", "Nuh", "Al-Jinn", "Al-Muzzammil", "Al-Muddaththir", "Al-Qiyamah", "Al-Insan", "Al-Mursalat", "An-Naba", "An-Nazi'at", "'Abasa", "At-Takwir", "Al-Infitar", "Al-Mutaffifin", "Al-Inshiqaq", "Al-Buruj", "At-Tariq", "Al-A'la", "Al-Ghashiyah", "Al-Fajr", "Al-Balad", "Ash-Shams", "Al-Layl", "Ad-Duhaa", "Ash-Sharh", "At-Tin", "Al-'Alaq", "Al-Qadr", "Al-Bayyinah", "Az-Zalzalah", "Al-'Adiyat", "Al-Qari'ah", "At-Takathur", "Al-'Asr", "Al-Humazah", "Al-Fil", "Quraysh", "Al-Ma'un", "Al-Kawthar", "Al-Kafirun", "An-Nasr", "Al-Masad", "Al-Ikhlas", "Al-Falaq", "An-Nas"];
const SN = (i) => (EN() ? SURAH_EN[i - 1] : Q.surahs[i - 1].n);
const SUR = (i) => (EN() ? "Surah " + SURAH_EN[i - 1] : "سورة " + Q.surahs[i - 1].n);
const t = (ar, en) => (EN() ? en : ar);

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
  const td = store.days[today()] || 0;
  $("sToday").textContent = N(td);
  $("sStreak").textContent = N(streak());
  $("sTotal").textContent = N(store.total);
  $("wbar").style.width = Math.min(100, (td / store.goal) * 100) + "%";
  const ls = store.last.s, la = store.last.a, left = store.goal - td;
  $("wnext").textContent = td >= store.goal
    ? t(`خلّصت وردك النهارده، ما شاء الله. تقدر تكمّل من سورة ${Q.surahs[ls - 1].n} آية ${AR(la)}`, `You finished today's portion, ma sha Allah. You can carry on from ${SUR(ls)}, ayah ${la}`)
    : t(`هتكمّل من سورة ${Q.surahs[ls - 1].n}، آية ${AR(la)}، والباقي ${AR(left)} آية`, `You'll start from ${SUR(ls)}, ayah ${la}, with ${left} ${left === 1 ? "ayah" : "ayat"} to go`);
  const weak = Object.entries(store.log || {}).sort((x, y) => y[1] - x[1]).slice(0, 8);
  $("weak").hidden = !weak.length;
  $("weakList").innerHTML = weak.map(([k, n]) => { const [ws, wa] = k.split(":").map(Number); return `<button data-s="${ws}" data-a="${wa}"><span>${esc(SUR(ws))}${t("، آية ", ", ayah ")}${N(wa)}</span><span>${N(n)} ${t(n === 1 ? "مرة" : "مرات", n === 1 ? "time" : "times")}</span></button>`; }).join("");
  $("mRead").setAttribute("aria-pressed", store.mode === "read");
  $("mTest").setAttribute("aria-pressed", store.mode === "test");
}
function renderList(f = "") {
  const q = f.trim(), ql = q.toLowerCase().replace(/[^a-z0-9]/g, "");
  $("list").innerHTML = Q.surahs.map((s, i) => ({ s, i }))
    .filter(({ s, i }) => !q || s.n.includes(q) || (ql && SURAH_EN[i].toLowerCase().replace(/[^a-z0-9]/g, "").includes(ql) && !/^\d+$/.test(ql)) || String(i + 1) === q.replace(/[٠-٩]/g, (d) => "٠١٢٣٤٥٦٧٨٩".indexOf(d)))
    .map(({ s, i }) => `<button data-s="${i + 1}"><span class="num">${N(i + 1)}</span><span>${esc(SN(i + 1))}${EN() ? ` <span class="arn" lang="ar">${esc(s.n)}</span>` : ""}<small>${N(s.a.length)} ${t("آية", "ayat")} · ${s.t === "meccan" ? t("مكية", "Meccan") : t("مدنية", "Medinan")}</small></span></button>`).join("");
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
  const opts = (sel) => Array.from({ length: n }, (_, i) => `<option value="${i + 1}"${i + 1 === sel ? " selected" : ""}>${N(i + 1)}</option>`).join("");
  $("fromSel").innerHTML = opts(cur.from);
  $("toSel").innerHTML = opts(cur.to);
}
const pageMode = () => store.look === "fahd" && PAGES && !kids;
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
  $("mushaf").classList.toggle("hide", MODE() === "test");
  $("sheet").hidden = true;
}
const esc = (t) => t.replace(/[&<>"']/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]));

// ---------- أسماء الأخطاء ----------
const MEMO_AR = { wrong_word: "كلمة غلط", omitted_word: "كلمة ناقصة", added_word: "كلمة زيادة", skipped_passage: "جزء اتساب" };
const MEMO_EN = { wrong_word: "Wrong word", omitted_word: "Missed word", added_word: "Extra word", skipped_passage: "Skipped part" };
const MEMO = MEMO_AR; // مفاتيح أنواع أخطاء الكلمات
const PRON_AR = {
  short_vowel: "الحركة (فتحة أو ضمة أو كسرة)", long_vowel: "حرف المد", vowel_length: "طول الحركة",
  consonant_h_ha: "الهاء والحاء", consonant_ain_hamza: "العين والهمزة", consonant_sad_sin: "الصاد والسين",
  consonant_dad_dal: "الضاد والدال", consonant_ta_ta: "الطاء والتاء", consonant_qaf_kaf: "القاف والكاف",
  consonant_dhal_zay: "الذال والزاي", consonant_tha_sin: "الثاء والسين", consonant_zha_dhal: "الظاء والذال",
  consonant_kha_ha: "الخاء والحاء", consonant_shin_sin: "الشين والسين", consonant_other: "نطق حرف",
  missing_shadda: "الشدة", madd_natural: "المد", tafkheem: "التفخيم والترقيق", ghunna: "الغنة", qalqalah: "القلقلة",
};
const PRON_EN = {
  short_vowel: "Short vowel (fatha, damma or kasra)", long_vowel: "Long vowel", vowel_length: "Vowel length",
  consonant_h_ha: "Ha (ه) and Ha (ح)", consonant_ain_hamza: "Ain (ع) and Hamza (ء)", consonant_sad_sin: "Sad (ص) and Sin (س)",
  consonant_dad_dal: "Dad (ض) and Dal (د)", consonant_ta_ta: "Ta (ط) and Ta (ت)", consonant_qaf_kaf: "Qaf (ق) and Kaf (ك)",
  consonant_dhal_zay: "Dhal (ذ) and Zay (ز)", consonant_tha_sin: "Tha (ث) and Sin (س)", consonant_zha_dhal: "Zha (ظ) and Dhal (ذ)",
  consonant_kha_ha: "Kha (خ) and Ha (ح)", consonant_shin_sin: "Shin (ش) and Sin (س)", consonant_other: "Letter sound",
  missing_shadda: "Shadda", madd_natural: "Madd (elongation)", tafkheem: "Heavy and light letters", ghunna: "Ghunna (nasal sound)", qalqalah: "Qalqalah (echo)",
};
function describe(e) {
  const c = e.errorClass;
  if (MEMO[c]) return { tag: "e", label: t(MEMO_AR[c], MEMO_EN[c]), txt: c === "omitted_word" ? t("الكلمة دي اتسابت.", "This word was left out.") : c === "added_word" ? t("اتقال كلام زيادة عند الكلمة دي.", "Extra words were said at this word.") : c === "skipped_passage" ? t("جزء من الآيات اتساب من هنا.", "Part of the ayat was skipped from here.") : t("الكلمة اتقرت بشكل مختلف عن المصحف.", "This word was read differently from the mushaf.") };
  const lab = t(PRON_AR[c], PRON_EN[c]);
  let txt = t("راجع " + lab + " في الكلمة دي.", "Check the " + (lab || "pronunciation").toLowerCase() + " in this word.");
  if (e.madd) { const h = Math.round(e.madd.held), a = e.madd.expected.min, b = e.madd.expected.max;
    txt = t(`المد هنا ${e.madd.direction === "short" ? "اتقصّر" : "اتطوّل"}: حوالي ${AR(h)} حركات، والمطلوب من ${AR(a)} لـ ${AR(b)}.`, `The madd here was ${e.madd.direction === "short" ? "too short" : "too long"}: about ${h} counts, and it should be ${a} to ${b}.`); }
  return { tag: "p", label: lab || t("نطق", "Pronunciation"), txt: txt + t(" (ملاحظة تجريبية)", " (experimental note)") };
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
  setStatus(t("بيجهّز نموذج الصوت…", "Getting the voice model ready…"), t("أول مرة بس، حوالي ٥٥ ميجا، وبعد كده بيفتح علطول", "First time only, about 55 MB, then it opens right away"));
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
        if (p.stage === "model") setStatus(t("بيجهّز نموذج الصوت…", "Getting the voice model ready…"), EN() ? `${Math.round(p.fraction * 100)}%${p.fromCache ? " from this device" : ""}` : `${AR(Math.round(p.fraction * 100))}٪${p.fromCache ? " من الجهاز" : ""}`);
        if (p.stage === "warmup") setStatus(t("خلاص تقريباً…", "Almost there…"), t("بيسخّن النموذج", "Warming up the model"));
      },
    });
    window.__itqanEngine = engine.model;
    readyUI();
  })().catch((e) => {
    engineP = null;
    console.error(e);
    const m = String((e && (e.cause?.message || e.message)) || e);
    const why = /fetch|network|Failed to load|HTTP|404|403/i.test(m) ? t("ملفات النموذج ما اتحمّلتش، اتأكد من النت وافتح الصفحة تاني", "The model files didn't load. Check your internet and open the page again")
      : /memory|Memory|allocation/i.test(m) ? t("الجهاز مفيهوش ذاكرة فاضية كفاية، اقفل تابات تانية وجرّب تاني", "Not enough free memory. Close other tabs and try again")
      : /WebAssembly|wasm/i.test(m) ? t("المتصفح مش قادر يشغّل النموذج، جرّب كروم أو إيدج حديث", "This browser can't run the model. Try an up-to-date Chrome or Edge")
      : t("حصلت مشكلة وهو بيشغّل النموذج", "Something went wrong while starting the model");
    setStatus(t("النموذج ما اشتغلش على الجهاز ده", "The model didn't start on this device"), why + " · " + m.slice(0, 140));
  });
  return engineP;
}
function readyUI() {
  $("mic").disabled = false; $("findMic").disabled = false;
  if ($("v-find").classList.contains("on")) { $("findT").textContent = t("دوس على المايك واقرأ آية أو اتنين، وإتقان هيعرف هي فين ويفتحهالك.", "Tap the mic and recite an ayah or two, and Itqan will find where it is and open it."); return; }
  $("peek").hidden = MODE() !== "test";
  setStatus(t("دوس على المايك وابدأ القراءة", "Tap the mic and start reciting"), MODE() === "test" ? t("الآيات مخفية، وكل كلمة تقولها صح هتظهر بالأخضر، والغلط هيفضل مخفي", "The ayat are hidden. Each word you say correctly shows in green, and mistakes stay hidden") : t("اقرأ من أول الآية اللي قدامك", "Recite from the start of the ayah in front of you"));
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
  $("mic").classList.add("live"); $("mic").setAttribute("aria-label", t("وقّف التسجيل", "Stop recording"));
  setStatus(t("بيسمعك…", "Listening…"), t("دوس تاني لما تخلص", "Tap again when you finish"));
}
function micFail() {
  setStatus(t("المايك مش متاح هنا", "The microphone isn't available here"), t("اسمح للمتصفح يستخدم المايك، أو دوس «ارفع تسجيل» وارفع تسجيل صوتك", "Allow the browser to use the mic, or tap \"Upload a recording\" and upload your voice"));
}
async function stopMic() {
  const m = mic; mic = null;
  $("mic").classList.remove("live"); $("mic").setAttribute("aria-label", t("ابدأ التسجيل", "Start recording"));
  $("meter").style.width = "0";
  setStatus(t("بيراجع آخر كلمة…", "Checking the last word…"), "");
  try { await m.stop(); } catch {}
  finish();
}
async function fromFile(file) {
  if (!engine || !file) return;
  // الملف بيتقري جوه الجهاز بس: نقبل ملفات الصوت لحد ٦٠ ميجا و٢٠ دقيقة
  if (!/^audio\//.test(file.type || "audio/") || file.size > 60 * 1024 * 1024) return setStatus(t("الملف ده مش مناسب", "This file won't work"), t("ارفع ملف صوت أصغر من ٦٠ ميجا", "Upload an audio file under 60 MB"));
  setStatus(t("بيسمع التسجيل…", "Listening to the recording…"), "");
  try {
    const buf = await file.arrayBuffer();
    const ctx = new (window.OfflineAudioContext || window.webkitOfflineAudioContext)(1, 16000, 16000);
    const audio = await ctx.decodeAudioData(buf);
    if (audio.duration > 20 * 60) return setStatus(t("التسجيل طويل أوي", "The recording is too long"), t("ارفع تسجيل أقل من ٢٠ دقيقة", "Upload a recording under 20 minutes"));
    const ch = audio.getChannelData(0);
    startSession();
    for (let i = 0; i < ch.length; i += audio.sampleRate) session.pushAudio(ch.slice(i, i + audio.sampleRate), audio.sampleRate);
    await session.end();
    finish();
  } catch (e) { console.error(e); setStatus(t("مش قادر أقرأ التسجيل ده", "I can't read this recording"), t("جرّب ملف صوت تاني (mp3 أو wav أو m4a)", "Try another audio file (mp3, wav or m4a)")); }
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
  const head = done === 0 ? t("ما اتسمعش آيات كاملة", "No complete ayat were heard")
    : memo.length === 0 ? t(`قريت ${AR(done)} آية من غير أخطاء في الكلمات، بارك الله فيك`, `You recited ${done} ${done === 1 ? "ayah" : "ayat"} with no word mistakes, barak Allahu feek`)
    : t(`قريت ${AR(done)} آية، وفيه ${AR(memo.length)} ${memo.length === 1 ? "غلطة" : "أخطاء"} في الكلمات`, `You recited ${done} ${done === 1 ? "ayah" : "ayat"}, with ${memo.length} word ${memo.length === 1 ? "mistake" : "mistakes"}`);
  const items = list.map((e) => {
    const d = describe(e);
    const w = kIdx(e.location.surah, e.location.ayah, e.location.word).map((k) => Q.surahs[e.location.surah - 1].a[e.location.ayah - 1].split(" ")[k] || "").join(" ");
    return `<li><span class="q">${esc(w)}</span><span class="tag ${d.tag}">${d.tag === "e" ? d.label : d.label + t(" · تجريبي", " · experimental")}</span><span>${t("آية", "Ayah")} ${N(e.location.ayah)}</span></li>`;
  }).join("");
  $("sheet").innerHTML = `<h2>${head}</h2>${pron.length ? `<p class="note">${t(`${AR(pron.length)} ملاحظة نطق وتجويد تجريبية، دوس على أي كلمة متعلّم عليها تعرف السبب.`, `${pron.length} experimental pronunciation and tajweed ${pron.length === 1 ? "note" : "notes"}. Tap any marked word to see why.`)}</p>` : ""}<ul>${items}</ul>
  <div class="acts"><button class="btn main" id="again" style="width:auto">${t("أعد نفس الآيات", "Repeat the same ayat")}</button>${cur.to < Q.surahs[cur.s - 1].a.length ? `<button class="btn alt" id="nextB">${t("الآيات اللي بعدها", "Next ayat")}</button>` : ""}<button class="btn alt" id="homeB">${t("الرئيسية", "Home")}</button></div>`;
  $("sheet").hidden = false;
  $("sheet").scrollIntoView({ behavior: "smooth", block: "nearest" });
  $("again").onclick = () => { drawText(); readyUI(); };
  if ($("nextB")) $("nextB").onclick = () => openRead(cur.s, cur.to + 1);
  $("homeB").onclick = () => show(kids ? "kids" : "home");
  readyUI();
  if (kids) {
    const sc = kidsScore(done, memo.length);
    store.kids = store.kids || {};
    if (done && (store.kids[cur.s] === undefined || sc > store.kids[cur.s])) store.kids[cur.s] = sc;
    save();
    celebrate(sc);
  }
}


// ---------- البحث عن آية بالصوت ----------
let findMic = null, findSes = null, found = null;
async function toggleFind() {
  if (findMic) return stopFind();
  if (!engine) return;
  const T = await import(BASE + "engine.js");
  let prepared; try { prepared = T.prepareMicrophone(); } catch { $("findT").textContent = t("المايك مش متاح هنا", "The microphone isn't available here"); return; }
  found = null; $("findR").innerHTML = "";
  findSes = engine.startFreeRecitation();
  findSes.subscribe((e) => {
    if (e.type !== "position" || e.state !== "locked") return;
    const c = e.observed && e.observed[0];
    if (c && c.confidence >= 0.7) { found = c.span.start; stopFind(); }
  });
  try { findMic = await engine.listen(findSes, { prepared }); }
  catch { findMic = null; findSes.dispose(); $("findT").textContent = t("المايك مش متاح هنا، اسمح للمتصفح يستخدمه", "The microphone isn't available here. Allow the browser to use it"); return; }
  $("findMic").classList.add("live"); $("findT").textContent = t("بيسمعك… اقرأ آية أو اتنين", "Listening… recite an ayah or two");
}
async function stopFind() {
  const m = findMic; findMic = null; $("findMic").classList.remove("live");
  try { await m?.stop(); } catch {}
  if (found) {
    $("findT").textContent = t("لقيتها:", "Found it:");
    $("findR").innerHTML = `<button class="btn main" id="openFound">${esc(SUR(found.surah))}${t("، آية ", ", ayah ")}${N(found.ayah)}</button>`;
    const f = found; $("openFound").onclick = () => openRead(f.surah, f.ayah);
  } else $("findT").textContent = t("ملقتهاش، جرّب تقرأ آية أطول بصوت واضح", "I couldn't find it. Try a longer ayah in a clear voice");
}

// ---------- تغيير لغة الواجهة ----------
function applyLang(l) {
  LANG = l === "en" ? "en" : "ar";
  const h = document.documentElement; h.lang = LANG; h.dir = EN() ? "ltr" : "rtl";
  document.querySelectorAll("[data-en]").forEach((el) => {
    if (el.dataset.ar === undefined) el.dataset.ar = el.innerHTML;
    el.innerHTML = EN() ? el.dataset.en : el.dataset.ar;
  });
  document.querySelectorAll("[data-en-ph]").forEach((el) => { if (el.dataset.arPh === undefined) el.dataset.arPh = el.placeholder; el.placeholder = EN() ? el.dataset.enPh : el.dataset.arPh; });
  document.querySelectorAll("[data-en-aria]").forEach((el) => { if (el.dataset.arAria === undefined) el.dataset.arAria = el.getAttribute("aria-label"); el.setAttribute("aria-label", EN() ? el.dataset.enAria : el.dataset.arAria); });
  document.querySelectorAll("[data-en-label]").forEach((el) => { if (el.dataset.arLabel === undefined) el.dataset.arLabel = el.label; el.label = EN() ? el.dataset.enLabel : el.dataset.arLabel; });
  $("goalSel").innerHTML = [3, 5, 7, 10, 15, 20, 30, 50].map((n) => `<option value="${n}">${N(n)}</option>`).join("");
  $("goalSel").value = String(store.goal);
  $("sToday").textContent = N(store.days[today()] || 0); $("sStreak").textContent = N(streak()); $("sTotal").textContent = N(store.total);
  $("langBtn").textContent = EN() ? "عربي" : "English";
  $("langBtn").setAttribute("aria-label", EN() ? "غيّر اللغة للعربي" : "Switch to English");
  document.title = t("إتقان", "Itqan");
  subText();
}

// ---------- التنقل ----------
let curView = "home";
// ---------- ركن الأطفال: جزء عمّ، درجة من ١٠، ونَجمة بتشجّع الطفل ----------
let kids = false;
const KCOL = 7;
function kidsTheme(on) {
  const h = document.documentElement;
  if (on) { h.dataset.kids = "1"; delete h.dataset.look; }
  else { delete h.dataset.kids; if (store.look) h.dataset.look = store.look; else delete h.dataset.look; }
}
function renderKids() {
  if (!Q) return;
  const best = store.kids || {};
  const out = [];
  for (let i = 78; i <= 114; i++) {
    const b = best[i], st = b === undefined ? "" : "★".repeat(Math.round(b / 2)) + "☆".repeat(5 - Math.round(b / 2));
    out.push(`<button class="kcard k${i % KCOL}" data-s="${i}"><b>${esc(SN(i))}</b><small>${t("سورة رقم", "Surah")} ${N(i)} · ${N(Q.surahs[i - 1].a.length)} ${t("آية", "ayat")}</small><span class="ks">${st}${b === undefined ? "" : " " + N(b) + "/" + N(10)}</span></button>`);
  }
  $("kgrid").innerHTML = out.join("");
}
function openKids(s) {
  kids = true; kidsTheme(true); modeOverride = "read";
  openRead(s, 1, Q.surahs[s - 1].a.length);
}
function kidsScore(done, memo) {
  const total = cur.to - cur.from + 1;
  if (!done) return 0;
  return Math.max(0, Math.min(10, Math.round((10 * done) / total) - memo));
}
function speak(text) {
  try {
    const ss = window.speechSynthesis; if (!ss) return;
    ss.cancel();
    const u = new SpeechSynthesisUtterance(text);
    const want = EN() ? "en" : "ar";
    const v = ss.getVoices().find((x) => x.lang && x.lang.toLowerCase().startsWith(want));
    if (!v && want === "ar") return; // من غير صوت عربي على الجهاز، نكتفي بالكلام المكتوب والأصوات
    if (v) u.voice = v;
    u.lang = v ? v.lang : "en-US"; u.rate = 0.95; u.pitch = 1.35;
    ss.speak(u);
  } catch {}
}
function chime(happy) {
  try {
    const C = window.AudioContext || window.webkitAudioContext; if (!C) return;
    const c = new C(), now = c.currentTime;
    const notes = happy ? [523, 659, 784, 1047, 784, 1047] : [392, 440, 523];
    notes.forEach((f, i) => {
      const o = c.createOscillator(), g = c.createGain();
      o.type = "triangle"; o.frequency.value = f;
      g.gain.setValueAtTime(0, now + i * 0.13); g.gain.linearRampToValueAtTime(0.18, now + i * 0.13 + 0.02); g.gain.exponentialRampToValueAtTime(0.001, now + i * 0.13 + 0.35);
      o.connect(g).connect(c.destination); o.start(now + i * 0.13); o.stop(now + i * 0.13 + 0.4);
    });
    setTimeout(() => c.close(), 2000);
  } catch {}
}
function celebrate(score) {
  const P = $("party");
  P.querySelectorAll(".balloon,.burst").forEach((x) => x.remove());
  $("pScore").textContent = N(score) + " / " + N(10);
  const on = Math.round(score / 2);
  $("pStars").innerHTML = "★".repeat(on) + `<span class="off">${"★".repeat(5 - on)}</span>`;
  const top = score >= 8, mid = score >= 5;
  const msg = top ? t("ممتاز! أحسنت يا بطل", "Excellent! Well done, champion") : mid ? t("شاطر! كمّل كده وهتوصل للعشرة", "Good job! Keep going and you'll reach ten") : t("حاول تاني، إنت تقدر!", "Try again, you can do it!");
  $("pMsg").textContent = msg;
  $("pNext").hidden = cur.s >= 114;
  if (mid) {
    const cols = ["#7b5cff", "#ff5ca8", "#ff8a00", "#16a34a", "#0ea5e9", "#facc15", "#e11d48"];
    for (let i = 0; i < (top ? 14 : 6); i++) {
      const b = document.createElement("i"); b.className = "balloon";
      b.style.left = Math.round(Math.random() * 92) + "%"; b.style.background = cols[i % cols.length];
      b.style.animationDelay = (Math.random() * 1.2).toFixed(2) + "s"; P.appendChild(b);
    }
    for (let i = 0; i < (top ? 10 : 4); i++) {
      const s = document.createElement("span"); s.className = "burst"; s.textContent = "★";
      s.style.left = Math.round(10 + Math.random() * 80) + "%"; s.style.top = Math.round(10 + Math.random() * 60) + "%";
      s.style.animationDelay = (Math.random() * 0.8).toFixed(2) + "s"; P.appendChild(s);
    }
  }
  P.hidden = false;
  chime(mid);
  speak(top ? t("ممتاز، أحسنت!", "Excellent, well done!") : mid ? t("شاطر، كمّل كده!", "Good job, keep going!") : t("حاول تاني، إنت تقدر!", "Try again, you can do it!"));
}
// الاختبار العشوائي بيشتغل كاختبار حفظ من غير ما يغيّر الطريقة اللي القارئ اختارها
let modeOverride = null;
const MODE = () => modeOverride || store.mode;
function subText() { const v = curView; $("sub").textContent = v === "home" ? t("اقرأ بصوتك، وإتقان يتابعك كلمة كلمة", "Recite aloud, and Itqan follows you word by word") : v === "find" ? t("دوّر على آية بصوتك", "Find an ayah by voice") : v === "kids" || kids ? t("ركن الأطفال", "Kids corner") : MODE() === "test" ? t("اختبار حفظ", "Memorization test") : t("قراءة وتصحيح", "Read and correct"); }
function show(v) {
  document.querySelectorAll(".view").forEach((x) => x.classList.toggle("on", x.id === "v-" + v));
  $("back").hidden = v === "home";
  curView = v; subText();
  if (v === "home") { modeOverride = null; kids = false; kidsTheme(false); if (mic) stopMic(); if (findMic) stopFind(); renderHome(); }
  if (v === "kids") { kids = true; kidsTheme(true); if (mic) stopMic(); $("party").hidden = true; renderKids(); }
  window.scrollTo(0, 0);
  if (v === "read") requestAnimationFrame(fitPages);
}

{
  const LOOKS = ["", "fahd", "madina", "olive", "ink", "wine", "sand", "night"];
  const applyLook = (v) => { if (v) document.documentElement.dataset.look = v; else delete document.documentElement.dataset.look; };
  if (!LOOKS.includes(store.look || "")) store.look = "";
  applyLook(store.look); $("lookSel").value = store.look || "";
  $("lookSel").onchange = (e) => { store.look = LOOKS.includes(e.target.value) ? e.target.value : ""; applyLook(store.look); if (kids) kidsTheme(true); save(); if ($("v-read").classList.contains("on") && !mic) drawText(); };
  applyLang(store.lang === "en" ? "en" : "ar");
  $("langBtn").onclick = () => {
    store.lang = EN() ? "ar" : "en"; save(); applyLang(store.lang);
    if (!Q) return;
    renderHome(); renderList($("search").value); if ($("v-kids").classList.contains("on")) renderKids();
    if ($("v-read").classList.contains("on")) { fillRange(); if (!mic) { const hadSheet = !$("sheet").hidden; drawText(); if (engine) readyUI(); if (hadSheet) $("sheet").hidden = true; } }
  };
  $("goalSel").value = String(store.goal);
  $("goalSel").onchange = (e) => { store.goal = +e.target.value; save(); renderHome(); };
  $("mRead").onclick = () => { store.mode = "read"; save(); renderHome(); };
  $("mTest").onclick = () => { store.mode = "test"; save(); renderHome(); };
  $("go").onclick = () => openRead(store.last.s, store.last.a);
  $("list").onclick = (e) => { const b = e.target.closest("button[data-s]"); if (b) openRead(+b.dataset.s, 1); };
  $("search").oninput = (e) => renderList(e.target.value);
  $("back").onclick = () => show(kids && curView === "read" ? "kids" : "home");
  $("kidsBtn").onclick = () => { if (Q) show("kids"); };
  $("kgrid").onclick = (e) => { const b = e.target.closest("button[data-s]"); if (b) openKids(+b.dataset.s); };
  $("pAgain").onclick = () => { $("party").hidden = true; drawText(); readyUI(); };
  $("pNext").onclick = () => { $("party").hidden = true; if (cur.s < 114) openKids(cur.s + 1); };
  $("pList").onclick = () => show("kids");
  if (window.speechSynthesis) speechSynthesis.getVoices();
  $("fromSel").onchange = (e) => { cur.from = +e.target.value; if (cur.to < cur.from) cur.to = cur.from; fillRange(); drawText(); };
  $("toSel").onchange = (e) => { cur.to = +e.target.value; if (cur.to < cur.from) cur.from = cur.to; fillRange(); drawText(); };
  $("mic").onclick = toggleMic;
  $("weakList").onclick = (e) => { const b = e.target.closest("button[data-s]"); if (b) { const n = Math.max(1, store.goal); openRead(+b.dataset.s, +b.dataset.a, Math.min(n, 3)); } };
  $("rnd").onclick = () => {
    const pool = (store.seen && store.seen.length) ? store.seen : [store.last.s];
    const sr = pool[Math.floor(Math.random() * pool.length)], n = Q.surahs[sr - 1].a.length;
    modeOverride = "test";
    openRead(sr, 1 + Math.floor(Math.random() * n), Math.min(store.goal, 5));
  };
  $("find").onclick = () => { show("find"); ensureEngine(); };
  $("findMic").onclick = toggleFind;
  const peekOn = () => $("mushaf").classList.add("peeking"), peekOff = () => $("mushaf").classList.remove("peeking");
  $("peek").onpointerdown = (e) => { e.preventDefault(); peekOn(); }; $("peek").onpointerup = peekOff; $("peek").onpointerleave = peekOff; $("peek").onpointercancel = peekOff; $("peek").oncontextmenu = (e) => e.preventDefault();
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
  // نسخة GitHub بس: يتسطّب على الموبايل ويشتغل من غير نت بعد أول فتحة
  const PWA = true;
  if (PWA && "serviceWorker" in navigator && location.protocol === "https:") navigator.serviceWorker.register("sw.js").catch((e) => console.error(e));
  loadQuran().then(() => { renderHome(); renderList(); }).catch(() => { $("wnext").textContent = t("المصحف ما اتحمّلش، افتح الصفحة تاني", "The mushaf didn't load. Open the page again"); });
}
