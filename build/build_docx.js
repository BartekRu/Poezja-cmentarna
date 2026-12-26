// Buduje wyjscie/antologia-robocza.docx z plików źródłowych repozytorium.
// Układ tomu:
//   Część pierwsza (polska): karta, motto, wstęp, przekład, przypisy – bez oryginału
//     potem aneks „Polska recepcja” (dodatki/aneks/) i noty o autorach (dodatki/noty-o-autorach.md)
//   Część druga (angielska): oryginały w tej samej kolejności i numeracji
//   Na końcu: Słownik dawnej angielszczyzny (zbierany z utwory/*/slownik.md), Indeks pierwszych wersów
//   (generowany z en.txt i pl.txt), Źródła tekstów i ilustracji, dodatki/bibliografia.md, dodatki/kolofon.md
//   Ilustracje: ilustracje/rozdzial-<nr>.jpg, ilustracje/<NN>-*.jpg; podpisy w ilustracje/zrodla.md
// Uruchomienie: npm install && npm run build. Pliku .docx nie edytuj ręcznie.

const fs = require("fs");
const path = require("path");
const {
  Document, Packer, Paragraph, TextRun, Table, TableRow, TableCell, WidthType,
  AlignmentType, BorderStyle, ShadingType, PageBreak, Header, Footer, PageNumber,
  HeadingLevel, LevelFormat, VerticalAlign, ImageRun, TabStopType, LeaderType,
} = require("docx");

const ROOT = path.resolve(__dirname, "..");
const OUT = path.join(ROOT, "wyjscie", "antologia-robocza.docx");
const BODY = "EB Garamond";
const TITLE = "Cormorant Garamond";
const MUTED = "8A7A5A";

// A4, marginesy 2 cm: wersja do czytania i korekty; skład A5 zrobi później Typst
const PAGE = { size: { width: 11906, height: 16838 }, margin: { top: 1134, bottom: 1134, left: 1134, right: 1134 } };
const CONTENT_W = 11906 - 2 * 1134;

const read = (p) => fs.readFileSync(p, "utf8").replace(/\r/g, "");
const exists = (p) => fs.existsSync(p);

// --- parsowanie --------------------------------------------------------------
function kv(file) {
  const o = {};
  for (const line of read(file).split("\n")) {
    if (line.startsWith("## ")) break;
    const m = line.match(/^([a-z_]+):\s*(.*)$/);
    if (m) o[m[1]] = m[2];
  }
  return o;
}
const pipeRows = (file) => read(file).split("\n").filter((l) => l.includes("|")).map((l) => l.split("|").map((s) => s.trim()));
const stanzas = (file) => read(file).trim().split(/\n\s*\n/).map((s) => s.split("\n"));

// Inline: **pogrubienie**, *kursywa*, znaczniki [do weryfikacji…] na żółtym tle
const MARK = /\[(?:do weryfikacji|interpretacja|do decyzji)[^\]]*\]/g;
function runs(text, base = {}) {
  const out = [];
  for (const t of text.split(/(\*\*[^*]+\*\*|\*[^*]+\*)/g).filter(Boolean)) {
    const style = { ...base };
    let s = t;
    if (/^\*\*.+\*\*$/.test(t)) { style.bold = true; s = t.slice(2, -2); }
    else if (/^\*.+\*$/.test(t)) { style.italics = !base.italics; s = t.slice(1, -1); }
    let last = 0;
    for (const m of s.matchAll(MARK)) {
      if (m.index > last) out.push(new TextRun({ text: s.slice(last, m.index), ...style }));
      out.push(new TextRun({ text: m[0], ...style, shading: { type: ShadingType.CLEAR, fill: "FFF0A0", color: "auto" } }));
      last = m.index + m[0].length;
    }
    if (last < s.length) out.push(new TextRun({ text: s.slice(last), ...style }));
  }
  return out;
}

const bullet = (text) => new Paragraph({ numbering: { reference: "bullets", level: 0 }, children: runs(text), spacing: { after: 60 } });

// Prosty markdown: nagłówki #/##/###, wypunktowania "- ", akapity; linie po kolei
function markdown(file, skipH1 = false) {
  const out = [];
  let src = read(file).trim();
  if (skipH1) src = src.replace(/^# .*\n?/, "").trim();
  for (const block of src.split(/\n\s*\n/)) {
    let prose = [];
    const flush = () => {
      if (prose.length) out.push(new Paragraph({ children: runs(prose.join(" ")), spacing: { after: 140 }, alignment: AlignmentType.JUSTIFIED }));
      prose = [];
    };
    for (const l of block.split("\n")) {
      const h = l.match(/^(#{1,3})\s+(.*)$/);
      if (h) { flush(); out.push(heading(h[2], h[1].length === 1 ? 2 : 3)); continue; }
      if (l.startsWith("- ")) { flush(); out.push(bullet(l.slice(2))); continue; }
      prose.push(l);
    }
    flush();
  }
  return out;
}

// --- elementy -----------------------------------------------------------------
const heading = (text, level = 2) => new Paragraph({
  heading: [HeadingLevel.HEADING_1, HeadingLevel.HEADING_2, HeadingLevel.HEADING_3][level - 1],
  children: [new TextRun({ text, font: TITLE })],
  spacing: { before: level === 1 ? 0 : 280, after: 120 },
});
const center = (text, o = {}) => new Paragraph({ alignment: AlignmentType.CENTER, children: [new TextRun({ text, ...o })], spacing: { after: o.after ?? 80 } });
const pageBreak = () => new Paragraph({ children: [new PageBreak()] });

function marker(text) {
  return new Paragraph({
    children: runs(text, { italics: true, color: "5A4A2A" }),
    shading: { type: ShadingType.CLEAR, fill: "F3EBDD", color: "auto" },
    border: { top: { style: BorderStyle.DASHED, size: 6, color: "A08C6A", space: 4 }, bottom: { style: BorderStyle.DASHED, size: 6, color: "A08C6A", space: 4 } },
    spacing: { before: 200, after: 200 },
    alignment: AlignmentType.CENTER,
  });
}

// --- ilustracje --------------------------------------------------------------
// Plik w ilustracje/ zastępuje ramkę-znacznik. Podpis i źródło: tabela w ilustracje/zrodla.md.
const IMG = path.join(ROOT, "ilustracje");
const tableRows = (file) => (exists(file) ? read(file).split("\n") : [])
  .map((l) => l.trim()).filter((l) => l.startsWith("|") && !/^\|[\s:|-]+$/.test(l))
  .map((l) => l.replace(/^\||\|$/g, "").split("|").map((s) => s.trim())).slice(1);
const imgMeta = Object.fromEntries(tableRows(path.join(IMG, "zrodla.md")).map(([plik, gdzie, podpis, zrodlo, licencja]) => [plik, { gdzie, podpis, zrodlo, licencja }]));
function imgSize(buf) {
  if (buf[0] === 0x89 && buf.toString("ascii", 1, 4) === "PNG") return { w: buf.readUInt32BE(16), h: buf.readUInt32BE(20), type: "png" };
  for (let i = 2; i < buf.length;) {
    if (buf[i] !== 0xff) { i++; continue; }
    const m = buf[i + 1];
    if (m >= 0xc0 && m <= 0xcf && ![0xc4, 0xc8, 0xcc].includes(m)) return { h: buf.readUInt16BE(i + 5), w: buf.readUInt16BE(i + 7), type: "jpg" };
    i += 2 + buf.readUInt16BE(i + 2);
  }
  throw new Error("Nieobsługiwany format obrazu (tylko JPG i PNG)");
}
const findImage = (base) => (exists(IMG) ? fs.readdirSync(IMG).find((f) => new RegExp(`^${base}(-[^.]*)?\\.(jpe?g|png)$`, "i").test(f)) : undefined);
function illustration(file, maxH) {
  const buf = fs.readFileSync(path.join(IMG, file));
  const { w, h, type } = imgSize(buf);
  const s = Math.min(640 / w, maxH / h); // szerokość kolumny ≈ 640 px
  const m = imgMeta[file];
  return [
    new Paragraph({ alignment: AlignmentType.CENTER, keepNext: true, spacing: { after: 120, line: 240, lineRule: "auto" }, children: [new ImageRun({ type, data: buf, transformation: { width: Math.round(w * s), height: Math.round(h * s) } })] }),
    m && m.podpis ? new Paragraph({ alignment: AlignmentType.CENTER, children: runs(m.podpis, { size: 18, color: "6B5D45" }) }) : marker(`[do weryfikacji: brak wpisu dla ${file} w ilustracje/zrodla.md]`),
  ];
}

const NONE = { style: BorderStyle.NONE, size: 0, color: "FFFFFF" };
const NOB = { top: NONE, bottom: NONE, left: NONE, right: NONE };

// Tekst wiersza: numeracja co 5 po lewej, akapity wierszowe oddzielone pustym (nieliczonym) wierszem.
// Ta sama numeracja w obu częściach, więc przypisy działają dla przekładu i oryginału.
// Tekst wiersza: numeracja co 5 po lewej, akapity wierszowe oddzielone pustym (nieliczonym) wierszem.
// Ta sama numeracja w obu częściach, więc przypisy działają dla przekładu i oryginału.
// Znaczniki w en.txt/pl.txt (nie są liczone jako wersy):
//   "# Tytuł"  – nagłówek części wewnątrz utworu (np. „Noc I”),
//   "@111"     – następny wers ma numer 111 (fragmenty z oryginalną numeracją).
const isMark = (l) => /^# /.test(l) || /^@\d+$/.test(l);
const verseCount = (stz) => stz.flat().filter((l) => !isMark(l)).length;
function verse(stz, pending = 0) {
  const W = [700, CONTENT_W - 700];
  const cell = (children, w) => new TableCell({ children, width: { size: w, type: WidthType.DXA }, borders: NOB, margins: { top: 10, bottom: 10, left: 60, right: 60 }, verticalAlign: VerticalAlign.TOP });
  const p = (text, o = {}) => new Paragraph({ children: [new TextRun({ text, size: 23, ...o })], alignment: o.align });
  const rows = [];
  let n = 0;
  stz.forEach((st, i) => {
    if (i > 0) rows.push(new TableRow({ children: W.map((w) => cell([p("")], w)) }));
    for (const line of st) {
      const at = line.match(/^@(\d+)$/);
      if (at) { n = Number(at[1]) - 1; continue; }
      if (/^# /.test(line)) {
        rows.push(new TableRow({ cantSplit: true, children: [cell([p("")], W[0]), cell([p(line.slice(2), { italics: true, smallCaps: true, color: "4A3F2C", size: 24 })], W[1])] }));
        continue;
      }
      n++;
      rows.push(new TableRow({ cantSplit: true, children: [
        cell([p(n % 5 === 0 ? String(n) : "", { color: MUTED, size: 18, align: AlignmentType.RIGHT })], W[0]),
        cell([p(line)], W[1]),
      ] }));
    }
  });
  if (pending > 0) rows.push(new TableRow({ children: [cell([p("")], W[0]), cell([p(`[przekład w przygotowaniu: pozostałe akapity (${pending})]`, { italics: true, color: MUTED })], W[1])] }));
  return new Table({ width: { size: CONTENT_W, type: WidthType.DXA }, columnWidths: W, rows });
}

// Proza (karta.md: "forma: proza"). Akapity oddzielone pustym wierszem, każdy akapit numerowany.
// Znaczniki: "@86" w pierwszym wierszu akapitu – akapit ma numer 86 (fragmenty z numeracją oryginału);
// akapit "[…]" – opuszczenie (bez numeru); wiersze zaczynające się od "> " – cytat wierszem wewnątrz akapitu.
// Polska odmiana po liczebniku: 1 wers, 2–4 wersy (bez 12–14), 5+ wersów
const plural = (n, one, few, many) => (n === 1 ? one : [2, 3, 4].includes(n % 10) && ![12, 13, 14].includes(n % 100) ? few : many);
const isProse = (k) => /^proza/.test(k.forma || "");
const isGap = (b) => b.length === 1 && /^\[(…|\.\.\.)\]$/.test(b[0].trim());
const proseCount = (blocks) => blocks.filter((b) => !isGap(b)).length;
const proseShape = (b) => (isGap(b) ? "gap" : b.map((l) => (/^> /.test(l) ? "v" : /^@\d+$/.test(l) ? l : "p")).join(",").replace(/(p,)+p/g, "p"));
function prose(blocks, pending = 0) {
  const W = [700, CONTENT_W - 700];
  const cell = (children, w) => new TableCell({ children, width: { size: w, type: WidthType.DXA }, borders: NOB, margins: { top: 10, bottom: 60, left: 60, right: 60 }, verticalAlign: VerticalAlign.TOP });
  const rows = [];
  let n = 0;
  for (const b of blocks) {
    if (isGap(b)) {
      rows.push(new TableRow({ children: [cell([new Paragraph({})], W[0]), cell([new Paragraph({ alignment: AlignmentType.CENTER, spacing: { after: 120 }, children: [new TextRun({ text: "[…]", size: 23 })] })], W[1])] }));
      continue;
    }
    const kids = [];
    let buf = [];
    const flush = () => {
      if (buf.length) kids.push(new Paragraph({ alignment: AlignmentType.JUSTIFIED, indent: { firstLine: kids.length ? 0 : 300 }, spacing: { after: 60 }, children: runs(buf.join(" "), { size: 23 }) }));
      buf = [];
    };
    for (const line of b) {
      const at = line.match(/^@(\d+)$/);
      if (at) { n = Number(at[1]) - 1; continue; }
      if (/^> /.test(line)) { flush(); kids.push(new Paragraph({ indent: { left: 600 }, spacing: { after: 0 }, children: runs(line.slice(2), { size: 22, italics: true }) })); continue; }
      buf.push(line.trim());
    }
    flush();
    n++;
    rows.push(new TableRow({ children: [cell([new Paragraph({ alignment: AlignmentType.RIGHT, children: [new TextRun({ text: String(n), color: MUTED, size: 18 })] })], W[0]), cell(kids, W[1])] }));
  }
  if (pending > 0) rows.push(new TableRow({ children: [cell([new Paragraph({})], W[0]), cell([new Paragraph({ children: [new TextRun({ text: `[przekład w przygotowaniu: pozostałe akapity (${pending})]`, italics: true, color: MUTED })] })], W[1])] }));
  return new Table({ width: { size: CONTENT_W, type: WidthType.DXA }, columnWidths: W, rows });
}
const body = (u, blocks, pending) => (isProse(u.k) ? prose(blocks, pending) : verse(blocks, pending));

// „Vincent Bourne (?)” → Bourne, „Anne Finch, hrabina Winchilsea” → Finch
const surname = (autor) => autor.replace(/\s*\(.*\)$/, "").split(",")[0].split(" ").slice(-1)[0];
// Pusta pagina: strony tytułowe, otwarcia części i rozdziałów (inaczej Word dziedziczy nagłówek poprzedniej sekcji)
const blankHead = () => ({
  headers: { default: new Header({ children: [new Paragraph({})] }) },
  footers: { default: new Footer({ children: [new Paragraph({})] }) },
});
const runningHead = (text) => ({
  headers: { default: new Header({ children: [center(text, { smallCaps: true, size: 18, color: MUTED, after: 0 })] }) },
  footers: { default: new Footer({ children: [new Paragraph({ alignment: AlignmentType.CENTER, children: [new TextRun({ children: [PageNumber.CURRENT], size: 18, color: MUTED })] })] }) },
});

// --- dane -------------------------------------------------------------------
function load(dir) {
  const D = (f) => path.join(dir, f);
  const k = kv(D("karta.md"));
  const en = stanzas(D("en.txt"));
  const pl = exists(D("pl.txt")) ? stanzas(D("pl.txt")) : [];
  // Przekład może być niepełny (praca partiami): PL ma wtedy mniej akapitów niż EN,
  // ale każdy obecny akapit musi mieć tyle samo wierszy co odpowiadający mu akapit EN.
  if (pl.length > en.length) throw new Error(`${path.basename(dir)}: PL ma więcej akapitów (${pl.length}) niż EN (${en.length})`);
  pl.forEach((st, i) => {
    if (isProse(k)) {
      if (proseShape(st) !== proseShape(en[i])) throw new Error(`${path.basename(dir)}: akapit ${i + 1} – inna budowa EN (${proseShape(en[i])}) i PL (${proseShape(st)})`);
    } else if (st.length !== en[i].length) throw new Error(`${path.basename(dir)}: akapit ${i + 1} – EN ${en[i].length} w., PL ${st.length} w.`);
  });
  const pending = en.length - pl.length;
  if (pending) console.warn(`UWAGA: ${path.basename(dir)} – przekład niepełny, brak ${pending} akapitów`);
  return { dir, D, k, en, pl, pending, lines: isProse(k) ? proseCount(en) : verseCount(en) };
}

function polishPoem(u) {
  const { D, k, pl, lines } = u;
  const kids = [
    center(k.nr, { font: TITLE, size: 40, color: MUTED, after: 120 }),
    center(`${k.autor} (${k.lata})`, { smallCaps: true, size: 24, after: 160 }),
    new Paragraph({ heading: HeadingLevel.HEADING_1, alignment: AlignmentType.CENTER, children: [new TextRun({ text: k.tytul_pl, font: TITLE })], spacing: { after: 60 } }),
    ...(k.tytul_en !== k.tytul_pl ? [center(k.tytul_en, { italics: true, size: 28, font: TITLE })] : []),
    center(`${k.rok} · ${isProse(k) ? `proza, ${lines} ${plural(lines, "akapit", "akapity", "akapitów")}` : `${lines} ${plural(lines, "wers", "wersy", "wersów")}`} · oryginał w części drugiej`, { size: 20, color: MUTED, after: 480 }),
  ];
  if (exists(D("motto.md"))) {
    const m = kv(D("motto.md"));
    const indent = { left: 4300 };
    kids.push(new Paragraph({ indent, children: m.oryginal.split(" / ").map((s, i) => new TextRun({ text: s, italics: true, break: i ? 1 : 0 })), spacing: { after: 60 } }));
    if (m.przeklad) kids.push(new Paragraph({ indent, children: [new TextRun({ text: m.przeklad })], spacing: { after: 60 } }));
    kids.push(new Paragraph({ indent, children: [new TextRun({ text: `— ${m.autor}, ${m.zrodlo}${m.tlumacz ? ` (${m.tlumacz})` : ""}`, size: 18, color: "6B5D45" })], spacing: { after: 360 } }));
  }
  kids.push(heading("Wstęp"), ...markdown(D("wstep.md")));
  kids.push(pageBreak(), heading("Przekład"), body(u, pl, u.pending));
  // ilustracja zaraz pod wierszem (bez osobnej strony); gdy brak miejsca, Word przeniesie ją na następną stronę
  const img = findImage(String(k.nr).padStart(2, "0"));
  if (img) kids.push(new Paragraph({ spacing: { before: 240 } }), ...illustration(img, 380));
  if (exists(D("przypisy.md"))) {
    kids.push(heading("Przypisy"), ...notes(D("przypisy.md"), k));
  }
  if (!img && k.ilustracja) kids.push(marker(k.ilustracja));
  return { properties: { page: PAGE }, ...runningHead(k.zywa_pagina || `${surname(k.autor)} · ${k.tytul_pl}`), children: kids };
}

function englishPoem(u) {
  const { k, en } = u;
  return {
    properties: { page: PAGE }, ...runningHead(`${surname(k.autor)} · ${k.tytul_en}`),
    children: [
      center(k.nr, { font: TITLE, size: 40, color: MUTED, after: 120 }),
      center(`${k.autor} (${k.lata})`, { smallCaps: true, size: 24, after: 160 }),
      new Paragraph({ heading: HeadingLevel.HEADING_1, alignment: AlignmentType.CENTER, children: [new TextRun({ text: k.tytul_en, font: TITLE })], spacing: { after: 60 } }),
      center(`przekład w części pierwszej: „${k.tytul_pl}”`, { size: 20, color: MUTED, after: 480 }),
      body(u, en, 0),
    ],
  };
}

function chapterOpener(nr, ch, withIllustration) {
  const kids = [];
  // tytuł rozdziału i ilustracja na jednej stronie
  const img = withIllustration && findImage(`rozdzial-${nr}`);
  kids.push(new Paragraph({ spacing: { before: withIllustration ? 1200 : 4000 } }), center(nr, { font: TITLE, size: 72, color: MUTED }),
    new Paragraph({ alignment: AlignmentType.CENTER, heading: HeadingLevel.HEADING_1, spacing: { after: 600 }, children: [new TextRun({ text: ch.t, font: TITLE })] }));
  if (img) kids.push(...illustration(img, 560));
  else if (withIllustration) kids.push(marker(ch.il));
  return { properties: { page: PAGE }, ...blankHead(), children: kids };
}

// --- dodatki ---------------------------------------------------------------
const EXTRA = path.join(ROOT, "dodatki");
const ANNEX = path.join(EXTRA, "aneks");
const mdTitle = (file) => (read(file).match(/^# (.*)$/m) || [, path.basename(file)])[1];
const mdSection = (file) => ({ properties: { page: PAGE }, ...runningHead(mdTitle(file)), children: [heading(mdTitle(file), 1), ...markdown(file, true)] });
// Aneks: dodatki/aneks/NN-*/ (karta.md, wstep.md, tekst.txt, przypisy.md, zrodlo.md); wstęp całości: 00-wstep.md
const annexTexts = exists(ANNEX) ? fs.readdirSync(ANNEX).filter((d) => /^\d\d-/.test(d) && exists(path.join(ANNEX, d, "karta.md"))).sort()
  .map((d) => { const D = (f) => path.join(ANNEX, d, f); return { D, k: kv(D("karta.md")), txt: stanzas(D("tekst.txt")) }; }) : [];
const notes = (file, k) => pipeRows(file).map(([w, t]) => new Paragraph({ children: [new TextRun({ text: /^(\d|[IVX]+\.\d)/.test(w) ? `${isProse(k) ? "akap." : "w."} ${w}. ` : `${w[0].toUpperCase() + w.slice(1)}. `, bold: true, size: 20 }), ...runs(t, { size: 20 })], spacing: { after: 80 }, alignment: AlignmentType.JUSTIFIED }));
function annexText({ D, k, txt }) {
  const n = isProse(k) ? proseCount(txt) : verseCount(txt);
  return { properties: { page: PAGE }, ...runningHead(k.zywa_pagina), children: [
    center(k.autor, { smallCaps: true, size: 24, after: 160 }),
    new Paragraph({ heading: HeadingLevel.HEADING_1, alignment: AlignmentType.CENTER, children: [new TextRun({ text: k.tytul, font: TITLE })], spacing: { after: 60 } }),
    center(`przełożył ${k.tlumacz}${k.lata ? ` (${k.lata})` : ""}`, { italics: true, size: 24, after: 80 }),
    center(`${k.rok} · ${isProse(k) ? `proza, ${n} ${plural(n, "akapit", "akapity", "akapitów")}` : `${n} ${plural(n, "wers", "wersy", "wersów")}`} · por. nr ${k.utwor}`, { size: 20, color: MUTED, after: 360 }),
    ...markdown(D("wstep.md")),
    heading("Tekst"), body({ k }, txt, 0),
    ...(exists(D("przypisy.md")) ? [heading("Przypisy"), ...notes(D("przypisy.md"), k)] : []),
    new Paragraph({ spacing: { before: 200 }, children: [new TextRun({ text: "Źródło: ", bold: true, size: 20 }), ...runs(k.zrodlo, { size: 20 })] }),
  ] };
}

const partOpener = (label, title, sub) => ({ properties: { page: PAGE }, ...blankHead(), children: [
  new Paragraph({ spacing: { before: 4500 } }),
  center(label, { smallCaps: true, size: 26, color: MUTED, after: 200 }),
  new Paragraph({ alignment: AlignmentType.CENTER, heading: HeadingLevel.HEADING_1, children: [new TextRun({ text: title, font: TITLE, size: 56 })] }),
  center(sub, { italics: true, size: 24, color: MUTED }),
] });

// Słownik: hasła ze wszystkich utworów, łączone i sortowane; odsyłacz „nr utworu.wers”
function dictionary(units) {
  const dict = new Map();
  for (const u of units) {
    if (!exists(u.D("slownik.md"))) continue;
    for (const [w, hw, meaning] of pipeRows(u.D("slownik.md"))) {
      const key = hw.toLowerCase();
      if (!dict.has(key)) dict.set(key, { hw, senses: new Map() });
      const e = dict.get(key);
      e.senses.set(meaning, [...(e.senses.get(meaning) || []), `${u.k.nr}.${w}`]);
    }
  }
  const sortKey = (s) => s.replace(/^to /, "").replace(/^['’]/, "");
  const coll = new Intl.Collator("en", { sensitivity: "base" });
  const entries = [...dict.keys()].sort((a, b) => coll.compare(sortKey(a), sortKey(b)));
  const kids = [
    heading("Słownik dawnej angielszczyzny", 1),
    new Paragraph({ children: runs("Trudne i dawne słowa ze wszystkich utworów części drugiej. Odsyłacz *6.12* oznacza utwór nr 6, wers 12.", { size: 20, color: "6B5D45" }), spacing: { after: 240 } }),
  ];
  let letter = "";
  for (const key of entries) {
    const { hw, senses } = dict.get(key);
    const L = sortKey(key)[0].toUpperCase();
    if (L !== letter) { letter = L; kids.push(new Paragraph({ children: [new TextRun({ text: L, font: TITLE, size: 30, color: MUTED })], spacing: { before: 200, after: 60 }, keepNext: true })); }
    const ch = [new TextRun({ text: hw, bold: true, size: 21 })];
    [...senses].forEach(([m, refs], i) => {
      ch.push(new TextRun({ text: i === 0 ? " – " : "; ", size: 21 }), ...runs(m, { size: 21 }), new TextRun({ text: ` (${refs.join(", ")})`, size: 18, color: MUTED }));
    });
    kids.push(new Paragraph({ children: ch, spacing: { after: 30 }, indent: { left: 280, hanging: 280 } }));
  }
  return { properties: { page: PAGE }, ...runningHead("Słownik dawnej angielszczyzny"), children: kids };
}

// --- indeks pierwszych wersów -------------------------------------------------
// Hasło daje początek utworu i początek każdej części wewnętrznej ("# …"); proza: pierwsze słowa.
// Tę samą logikę ma build_epub.py (first_lines) – zmiany wprowadzaj w obu plikach.
const INDEX_WORDS = 6; // tyle słów z prozy
const tidyLine = (s) => s.replace(/[*]/g, "").trim()
  .replace(/^(['’„"]?)(\p{Lu}{2,}(?: \p{Lu}{2,})*)(?=[\s,]|$)/u, (m, q, w) => q + w[0] + w.slice(1).toLowerCase().replace(/ \p{L}/gu, (c) => c.toUpperCase()))
  .replace(/[\s,;:.—–-]+$/u, "");
const partLabel = (h) => h.replace(/^# /, "").replace(/^Lines /, "ll. ").replace(/^Wersy /, "w. ").split(/\. (?=\p{Lu})| \(/u)[0];
function firstLines(blocks, isPr) {
  const flat = blocks.flat().map((l) => l.trim()).filter((l) => l && !/^@\d+$/.test(l));
  // po zwrocie do adresata („Łaskawa Pani,”) zdanie biegnie dalej małą literą
  if (isPr && /,$/.test(flat[0])) flat[1] = flat[1].replace(/^\p{Lu}+/u, (w) => w.toLowerCase());
  if (isPr) return [{ line: `${tidyLine(flat.slice(0, 2).join(" ").split(" ").slice(0, INDEX_WORDS).join(" "))}…`, label: "proza" }];
  const out = [];
  flat.forEach((l, i) => {
    if (/^# /.test(l)) return;
    const h = i > 0 && /^# /.test(flat[i - 1]) ? partLabel(flat[i - 1]) : "";
    if (i === 0 || h) out.push({ line: tidyLine(l), label: h });
  });
  return out;
}
function firstLineIndex(units) {
  const key = (s) => s.toLowerCase().replace(/[^\p{L}\s]/gu, "").replace(/\s+/g, " ").trim();
  const list = (rows, lang) => {
    const coll = new Intl.Collator(lang);
    rows.sort((a, b) => coll.compare(key(a.line), key(b.line)));
    let letter = "";
    return rows.map(({ line, label, who, ref }) => {
      const L = key(line)[0], fresh = L !== letter && letter;
      letter = L;
      return new Paragraph({
        tabStops: [{ type: TabStopType.RIGHT, position: CONTENT_W, leader: LeaderType.DOT }],
        spacing: { before: fresh ? 140 : 0, after: 30 },
        children: [new TextRun({ text: line, size: 21 }), new TextRun({ text: `\t${who}, `, size: 19, color: "6B5D45" }), new TextRun({ text: ref, size: 21 }), ...(label ? [new TextRun({ text: ` (${label})`, size: 19, color: "6B5D45" })] : [])],
      });
    });
  };
  const of = (f) => units.flatMap((u) => firstLines(u[f], isProse(u.k)).map((e) => ({ ...e, who: surnameIn(u.k.autor, units) + (/\(\?\)$/.test(u.k.autor) ? " (?)" : ""), ref: String(u.k.nr) })));
  const annex = annexTexts.flatMap(({ k, txt }) => firstLines(txt, isProse(k)).map((e) => ({ ...e, who: `${surname(k.autor)}, przeł. ${surname(k.tlumacz)}`, ref: "aneks" })));
  return { properties: { page: PAGE }, ...runningHead("Indeks pierwszych wersów"), children: [
    heading("Indeks pierwszych wersów", 1),
    new Paragraph({ children: runs("Liczba oznacza numer utworu, wspólny dla obu części tomu. W nawiasie podano część utworu, jeśli ma on osobne części albo jest dany we fragmentach.", { size: 20, color: "6B5D45" }), spacing: { after: 160 } }),
    heading("Oryginały angielskie", 2), ...list(of("en"), "en"),
    heading("Przekłady polskie", 2), ...list([...of("pl"), ...annex], "pl"),
  ] };
}
// Dwaj autorzy o tym samym nazwisku (Wartonowie): dodaj inicjał
function surnameIn(autor, units) {
  const s = surname(autor);
  return units.some((u) => surname(u.k.autor) === s && u.k.autor !== autor) ? `${autor[0]}. ${s}` : s;
}

// --- złożenie dokumentu ----------------------------------------------------
const chapters = Object.fromEntries(pipeRows(path.join(ROOT, "rozdzialy.md")).map(([nr, t, il]) => [nr, { t, il }]));
// utwory bez karta.md (np. same oryginały czekające na przekład) są pomijane
const units = fs.readdirSync(path.join(ROOT, "utwory")).filter((d) => /^\d\d-/.test(d) && fs.existsSync(path.join(ROOT, "utwory", d, "karta.md"))).sort().map((d) => load(path.join(ROOT, "utwory", d)));

const today = new Date().toISOString().slice(0, 10);
const sections = [{ properties: { page: PAGE }, ...blankHead(), children: [
  new Paragraph({ spacing: { before: 3000 } }),
  center("Angielska poezja cmentarna", { font: TITLE, size: 56 }),
  center("Antologia dwujęzyczna", { font: TITLE, italics: true, size: 32, after: 600 }),
  center("tytuł roboczy", { size: 20, color: MUTED }),
  new Paragraph({ spacing: { before: 3000 } }),
  center(`Wersja robocza do korekty · ${today}`, { size: 20 }),
  ...(process.env.EKSPORT ? [center(`Eksport PDF: ${process.env.EKSPORT}`, { size: 20, bold: true })] : []),
  center("Przekład roboczy: Claude (Anthropic); redakcja: Tomek", { size: 20 }),
  new Paragraph({ spacing: { before: 400 }, alignment: AlignmentType.CENTER, children: runs("Żółte wyróżnienia [do weryfikacji] oznaczają miejsca niepewne. Ramki w kolorze pergaminu to miejsca na ilustracje.", { size: 18, color: "6B5D45" }) }),
] }];

function part(render, withIllustration) {
  let last = null;
  for (const u of units) {
    const nr = u.k.rozdzial;
    if (nr !== last && chapters[nr]) { sections.push(chapterOpener(nr, chapters[nr], withIllustration)); last = nr; }
    sections.push(render(u));
  }
}

sections.push(partOpener("Część pierwsza", "Przekład i komentarz", "karta utworu · motto · wstęp · przekład · przypisy"));
// Wprowadzenie: wprowadzenie/NN-*.md, tytuł z pierwszego nagłówka "# "
const intro = path.join(ROOT, "wprowadzenie");
if (exists(intro)) for (const f of fs.readdirSync(intro).filter((f) => /^\d\d-.*\.md$/.test(f)).sort()) {
  const file = path.join(intro, f);
  const title = (read(file).match(/^# (.*)$/m) || [, f])[1];
  sections.push({ properties: { page: PAGE }, ...runningHead(title), children: [heading(title, 1), ...markdown(file, true)] });
}
part(polishPoem, true);
if (annexTexts.length) sections.push(mdSection(path.join(ANNEX, "00-wstep.md")), ...annexTexts.map(annexText));
const authors = path.join(EXTRA, "noty-o-autorach.md");
if (exists(authors)) sections.push(mdSection(authors));
sections.push(partOpener("Część druga", "The Original Poems", "teksty oryginalne w tej samej kolejności i numeracji"));
part(englishPoem, false);
sections.push(dictionary(units), firstLineIndex(units));

const back = [heading("Źródła tekstów", 1)];
for (const u of units) if (exists(u.D("zrodlo.md"))) back.push(heading(`${u.k.nr}. ${u.k.autor}, ${u.k.tytul_en}`, 2), ...markdown(u.D("zrodlo.md"), true));
if (annexTexts.length) back.push(heading("Aneks „Polska recepcja”", 2));
for (const { D } of annexTexts) back.push(heading(mdTitle(D("zrodlo.md")).replace(/^Źródło: /, ""), 3), ...markdown(D("zrodlo.md"), true));
const ilRows = Object.entries(imgMeta);
if (ilRows.length) {
  back.push(heading("Źródła ilustracji", 1));
  for (const [plik, m] of ilRows) back.push(new Paragraph({ spacing: { after: 100 }, children: [...runs(`${m.gdzie}: `, { bold: true, size: 20 }), ...runs(`${m.podpis}. Źródło: ${m.zrodlo}. ${m.licencja}.`, { size: 20 })] }));
}
sections.push({ properties: { page: PAGE }, ...runningHead("Źródła tekstów"), children: back });
// Opcjonalne pliki końcowe
for (const f of ["bibliografia.md", "kolofon.md"]) if (exists(path.join(EXTRA, f))) sections.push(mdSection(path.join(EXTRA, f)));

const doc = new Document({
  creator: "Claude (przekład roboczy) / Tomek (redakcja)",
  title: "Angielska poezja cmentarna — wersja robocza",
  styles: {
    default: { document: { run: { font: BODY, size: 23 }, paragraph: { spacing: { line: 276, lineRule: "auto" } } } },
    paragraphStyles: [
      { id: "Heading1", name: "Heading 1", basedOn: "Normal", next: "Normal", quickFormat: true, run: { size: 40, font: TITLE }, paragraph: { spacing: { after: 120 }, outlineLevel: 0 } },
      { id: "Heading2", name: "Heading 2", basedOn: "Normal", next: "Normal", quickFormat: true, run: { size: 28, font: TITLE, smallCaps: true, color: "4A3F2C" }, paragraph: { spacing: { before: 280, after: 120 }, outlineLevel: 1 } },
      { id: "Heading3", name: "Heading 3", basedOn: "Normal", next: "Normal", quickFormat: true, run: { size: 24, font: TITLE, bold: true }, paragraph: { spacing: { before: 200, after: 80 }, outlineLevel: 2 } },
    ],
  },
  numbering: { config: [{ reference: "bullets", levels: [{ level: 0, format: LevelFormat.BULLET, text: "–", alignment: AlignmentType.LEFT, style: { paragraph: { indent: { left: 400, hanging: 240 } } } }] }] },
  sections,
});

fs.mkdirSync(path.dirname(OUT), { recursive: true });
Packer.toBuffer(doc).then((buf) => { fs.writeFileSync(OUT, buf); console.log(`OK: ${OUT} (utwory: ${units.length})`); });
