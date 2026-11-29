/* =====================================================
   SFR Production Admin - aplikasi web
   Penyimpanan: file pribadi (.json) + cadangan localStorage | Excel: SheetJS
   ===================================================== */

/* ---------- 1. PENGATURAN ---------- */
const STATUS = ["Persiapan", "Produksi", "QC", "Selesai"];
const BAGIAN = ["PPIC", "Gudang", "Produksi", "QC"];
const SATUAN = ["Kg", "Unit", "Meter", "Liter", "Lembar", "Lainnya"];
const COL = {
  Persiapan: "#8b95a5",
  Produksi: "#2f6fdb",
  QC: "#d98a0b",
  Selesai: "#1f9d55",
};
const KEY = "sfr_pa_db";

// Definisi kolom tiap menu. Form dan tabel dibuat otomatis dari daftar ini.
// k = nama data, l = label, t = tipe isian, r = wajib, auto = diisi otomatis (tidak ada di form)
const P = {
  prod: {
    t: "Data Produksi",
    sub: "Kelola unit produksi. Perubahan status otomatis tercatat di Riwayat Status.",
    s: ["noUnit", "produk", "spk"],
    sl: "no unit atau produk",
    imp: 1,
    f: [
      { k: "status", l: "Semua status", o: STATUS },
      { k: "tanggal", d: 1 },
    ],
    cols: [
      { k: "tanggal", l: "Tanggal Input", t: "date", r: 1 },
      { k: "noUnit", l: "No Unit", t: "text", r: 1 },
      { k: "produk", l: "Produk", t: "text", r: 1 },
      { k: "spk", l: "No SPK/WO", t: "text" },
      { k: "target", l: "Target", t: "number", r: 1, min: 1 },
      { k: "progress", l: "Progres (%)", t: "number", r: 1, min: 0, max: 100 },
      { k: "pic", l: "PIC", t: "text", r: 1 },
      { k: "bagian", l: "Bagian", t: "select", o: BAGIAN },
      { k: "targetSelesai", l: "Target Selesai", t: "date" },
      { k: "status", l: "Status", t: "select", o: STATUS },
      { k: "catatan", l: "Catatan", t: "area" },
    ],
  },
  mat: {
    t: "Material",
    sub: "Catat material yang dipakai pada setiap unit produksi.",
    s: ["noUnit", "kode", "nama", "catatan"],
    sl: "material",
    f: [{ k: "noUnit", l: "Semua unit", u: 1 }],
    cols: [
      { k: "noUnit", l: "No Unit", t: "unit", r: 1 },
      { k: "kode", l: "Kode Material", t: "text", r: 1 },
      { k: "nama", l: "Nama Material", t: "text", r: 1 },
      { k: "jumlah", l: "Jumlah", t: "number", r: 1, min: 0.01, step: "any" },
      { k: "satuan", l: "Satuan", t: "select", o: SATUAN },
      { k: "tanggal", l: "Tanggal", t: "date", r: 1 },
      { k: "pic", l: "PIC", t: "text" },
      { k: "catatan", l: "Catatan", t: "area" },
    ],
  },
  jam: {
    t: "Jam Kerja",
    sub: "Catat waktu pengerjaan. Total jam dihitung otomatis.",
    s: ["noUnit"],
    sl: "no unit",
    f: [],
    cols: [
      { k: "noUnit", l: "No Unit", t: "unit", r: 1 },
      { k: "tanggal", l: "Tanggal", t: "date", r: 1 },
      { k: "bagian", l: "Bagian", t: "select", o: BAGIAN },
      { k: "pic", l: "Nama PIC / Pekerja", t: "text", r: 1 },
      { k: "mulai", l: "Jam Mulai", t: "time", r: 1 },
      { k: "selesai", l: "Jam Selesai", t: "time", r: 1 },
      { k: "total", l: "Total Jam", t: "number", auto: 1 },
      { k: "catatan", l: "Catatan", t: "area" },
    ],
  },
  riw: {
    t: "Riwayat Status",
    sub: "Tercatat otomatis setiap status unit berubah.",
    ro: 1,
    s: ["noUnit"],
    sl: "no unit",
    f: [{ k: "ke", l: "Semua status", o: STATUS }],
    cols: [
      { k: "noUnit", l: "No Unit", t: "text", auto: 1 },
      { k: "dari", l: "Status Sebelumnya", t: "text", auto: 1 },
      { k: "ke", l: "Status Baru", t: "text", auto: 1 },
      { k: "tanggal", l: "Tanggal", t: "date", auto: 1 },
      { k: "waktu", l: "Waktu", t: "text", auto: 1 },
      { k: "pic", l: "PIC", t: "text", auto: 1 },
    ],
  },
};

// Ikon menu (SVG sederhana)
const IC = {
  dash: "M3 3h7v7H3zM14 3h7v7h-7zM14 14h7v7h-7zM3 14h7v7H3z",
  prod: "M21 8l-9-5-9 5v8l9 5 9-5zM3 8l9 5 9-5M12 13v8",
  mat: "M12 2l10 5-10 5L2 7zM2 12l10 5 10-5M2 17l10 5 10-5",
  jam: "M12 3a9 9 0 100 18 9 9 0 000-18zM12 7v5l3 2",
  riw: "M3 12a9 9 0 109-9 9 9 0 00-6.7 3L3 8M3 3v5h5M12 7v5l3 2",
  lap: "M14 2H6a2 2 0 00-2 2v16a2 2 0 002 2h12a2 2 0 002-2V8zM14 2v6h6M8 13h8M8 17h8",
  out: "M9 21H5a2 2 0 01-2-2V5a2 2 0 012-2h4M16 17l5-5-5-5M21 12H9",
};
const ic = (n) =>
  '<svg viewBox="0 0 24 24" width="18" height="18" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="' +
  IC[n] +
  '"/></svg>';
const MENU = [
  ["dash", "Dashboard"],
  ["prod", "Data Produksi"],
  ["mat", "Material"],
  ["jam", "Jam Kerja"],
  ["riw", "Riwayat Status"],
  ["lap", "Laporan"],
];

/* ---------- 2. FUNGSI BANTU ---------- */
const $ = (id) => document.getElementById(id);
const uid = () =>
  Date.now().toString(36) + Math.random().toString(36).slice(2, 6);
const pad = (n) => String(n).padStart(2, "0");
const r2 = (x) => Math.round(x * 100) / 100;
const esc = (t) =>
  String(t == null ? "" : t).replace(
    /[&<>"]/g,
    (m) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;" })[m],
  );
const today = () => {
  const d = new Date();
  return d.getFullYear() + "-" + pad(d.getMonth() + 1) + "-" + pad(d.getDate());
};
const fmtD = (iso) => {
  if (!iso) return "";
  const p = iso.split("-");
  return p[2] + "-" + p[1] + "-" + p[0];
}; // 2026-11-28 -> 28-11-2026
const units = () => db.prod.map((r) => r.noUnit);
const badge = (s) =>
  s === "-"
    ? "-"
    : '<span class="badge s-' + esc(s) + '">' + esc(s) + "</span>";
const bar = (p) =>
  '<span class="bar"><i style="width:' + p + '%"></i></span> ' + p + "%";
let toastT;
function toast(m) {
  const e = $("toast");
  e.textContent = m;
  e.classList.add("show");
  clearTimeout(toastT);
  toastT = setTimeout(() => e.classList.remove("show"), 3200);
}

// Total jam dari jam mulai dan selesai (jika selesai lebih kecil, dianggap lewat tengah malam)
function hours(a, b) {
  const m = (t) => {
    const x = t.split(":");
    return +x[0] * 60 + +x[1];
  };
  return r2(((m(b) - m(a) + 1440) % 1440) / 60);
}

// Mengubah tanggal dari Excel (teks, angka serial, atau Date) menjadi YYYY-MM-DD
function parseDate(v) {
  if (v === "" || v == null) return "";
  if (v instanceof Date) {
    const d = new Date(v.getTime() + 12 * 3600 * 1000);
    return (
      d.getFullYear() + "-" + pad(d.getMonth() + 1) + "-" + pad(d.getDate())
    );
  }
  if (typeof v === "number") {
    const d = new Date(Math.round((v - 25569) * 864e5));
    return (
      d.getUTCFullYear() +
      "-" +
      pad(d.getUTCMonth() + 1) +
      "-" +
      pad(d.getUTCDate())
    );
  }
  const t = String(v).trim();
  let m = t.match(/^(\d{1,2})[-\/.](\d{1,2})[-\/.](\d{4})$/);
  if (m) return m[3] + "-" + pad(m[2]) + "-" + pad(m[1]);
  m = t.match(/^(\d{4})-(\d{1,2})-(\d{1,2})/);
  return m ? m[1] + "-" + pad(m[2]) + "-" + pad(m[3]) : "";
}
// "80%", 80, atau 0.8 -> 80
function parseProg(v) {
  let n =
    typeof v === "number"
      ? v > 0 && v <= 1
        ? v * 100
        : v
      : parseFloat(String(v).replace("%", "").replace(",", "."));
  return isNaN(n) ? 0 : Math.min(100, Math.max(0, Math.round(n)));
}

/* ---------- 3. DATA & PENYIMPANAN ---------- */
let db = { prod: [], mat: [], jam: [], riw: [] };
function save() {
  try {
    localStorage.setItem(KEY, JSON.stringify(db));
  } catch (e) {
    toast("Gagal menyimpan data di browser.");
  }
  if (fh) {
    clearTimeout(wT);
    wT = setTimeout(writeFile, 400);
  } // sekaligus simpan ke file pribadi
}
function load() {
  try {
    const s = localStorage.getItem(KEY);
    if (s) {
      db = JSON.parse(s);
      return;
    }
  } catch (e) {}
  seed();
  save();
}

/* ---------- 3b. SIMPAN KE FILE PRIBADI (File System Access API) ----------
   Data ditulis langsung ke file .json di komputer kamu (Chrome / Edge).
   File ini hanya bisa diakses setelah kamu memilihnya sendiri lewat jendela
   "Simpan / Buka file", jadi pengunjung lain tidak bisa menyentuhnya. */
const FS_OK = "showSaveFilePicker" in window && "showOpenFilePicker" in window;
const FTYPES = [
  {
    description: "File data SFR (.json)",
    accept: { "application/json": [".json"] },
  },
];
let fh = null,
  wT;

// Handle file diingat di IndexedDB supaya tidak perlu pilih file lagi tiap buka
function idb(fn) {
  return new Promise((res, rej) => {
    const r = indexedDB.open("sfr_pa_files", 1);
    r.onupgradeneeded = () => r.result.createObjectStore("h");
    r.onerror = () => rej(r.error);
    r.onsuccess = () => {
      const q = fn(r.result.transaction("h", "readwrite").objectStore("h"));
      q.onsuccess = () => res(q.result);
      q.onerror = () => rej(q.error);
    };
  });
}

function fileUI(s) {
  const b = (a, t, g) =>
    '<button class="fb' +
    (g ? " g" : "") +
    '" data-act="' +
    a +
    '">' +
    t +
    "</button>";
  const nm = fh ? fh.name : "";
  const h = {
    nosupport:
      "<b>Penyimpanan</b><span>Data tersimpan di browser ini. Pakai Chrome / Edge untuk menyimpan ke file pribadi.</span>",
    off:
      "<b>Penyimpanan</b><span>Data hanya di browser ini.</span>" +
      b("fnew", "Buat file data baru") +
      b("fopen", "Buka file data", 1),
    on:
      '<b>Terhubung ke file</b><span class="ok">' +
      nm +
      "</span><span>Semua perubahan otomatis tersimpan.</span>" +
      b("foff", "Putuskan", 1),
    ask:
      "<b>File: " +
      nm +
      "</b><span>Izin akses perlu dikonfirmasi lagi.</span>" +
      b("fask", "Sambungkan lagi") +
      b("foff", "Putuskan", 1),
  }[s];
  $("fileBox").innerHTML = h;
}

async function writeFile() {
  if (!fh) return;
  try {
    const w = await fh.createWritable();
    await w.write(
      JSON.stringify({ app: "SFR Production Admin", versi: 1, db }, null, 2),
    );
    await w.close();
    fileUI("on");
  } catch (e) {
    fileUI("ask");
    toast('Gagal menulis ke file. Klik "Sambungkan lagi".');
  }
}

// Baca file. true = data dimuat, false = file masih kosong
async function readFile() {
  const t = await (await fh.getFile()).text();
  if (!t.trim()) return false;
  const j = JSON.parse(t),
    d = j.db || j;
  if (!["prod", "mat", "jam", "riw"].every((k) => Array.isArray(d[k])))
    throw new Error("format");
  db = d;
  try {
    localStorage.setItem(KEY, JSON.stringify(db));
  } catch (e) {}
  return true;
}

async function fileBaru() {
  try {
    fh = await showSaveFilePicker({
      suggestedName: "sfr-production-data.json",
      types: FTYPES,
    });
    await idb((s) => s.put(fh, "fh"));
    await writeFile();
    toast("File data dibuat dan terhubung.");
  } catch (e) {
    fh = null;
    if (e.name !== "AbortError") toast("Gagal membuat file.");
  }
}

async function fileBuka() {
  let h;
  try {
    [h] = await showOpenFilePicker({ types: FTYPES });
  } catch (e) {
    return;
  }
  fh = h;
  try {
    await idb((s) => s.put(fh, "fh"));
    if (await readFile()) {
      renderAll();
      toast("Data dimuat dari file.");
    } else await writeFile();
    fileUI("on");
  } catch (e) {
    fh = null;
    fileUI("off");
    toast("File tidak valid. Pilih file .json dari aplikasi ini.");
  }
}

async function fileSambung() {
  try {
    if ((await fh.requestPermission({ mode: "readwrite" })) !== "granted")
      return toast("Izin ditolak.");
    if (await readFile()) renderAll();
    else await writeFile();
    fileUI("on");
  } catch (e) {
    toast("File tidak bisa dibaca.");
  }
}

async function filePutus() {
  fh = null;
  try {
    await idb((s) => s.delete("fh"));
  } catch (e) {}
  fileUI("off");
  toast("Koneksi file diputus. Data tetap ada di browser.");
}

// Dipanggil saat aplikasi dibuka: sambungkan lagi ke file terakhir
async function fileStart() {
  if (!FS_OK) return fileUI("nosupport");
  try {
    fh = (await idb((s) => s.get("fh"))) || null;
    if (!fh) return fileUI("off");
    if ((await fh.queryPermission({ mode: "readwrite" })) === "granted") {
      if (await readFile()) renderAll();
      fileUI("on");
    } else fileUI("ask");
  } catch (e) {
    fh = null;
    fileUI("off");
  }
}

// Mencatat riwayat perubahan status (PIC diambil dari data produksi)
function catatRiw(noUnit, dari, ke, pic) {
  const d = new Date();
  db.riw.push({
    id: uid(),
    noUnit,
    dari,
    ke,
    tanggal: today(),
    waktu:
      pad(d.getHours()) + ":" + pad(d.getMinutes()) + ":" + pad(d.getSeconds()),
    pic,
  });
}

// Simpan data produksi (baru atau edit). Dipakai oleh form dan import Excel.
function simpanProd(item, old) {
  if (!old) {
    item.id = uid();
    db.prod.push(item);
    catatRiw(item.noUnit, "-", item.status, item.pic);
  } else {
    if (old.status !== item.status)
      catatRiw(item.noUnit, old.status, item.status, item.pic);
    if (old.noUnit !== item.noUnit)
      // nomor unit diganti: sambungkan ulang data terkait
      ["mat", "jam", "riw"].forEach((n) =>
        db[n].forEach((r) => {
          if (r.noUnit === old.noUnit) r.noUnit = item.noUnit;
        }),
      );
    Object.assign(old, item);
  }
}

// Data awal (bersifat umum)
function seed() {
  [
    [
      "ATI-001",
      "PENGECEKAN BERAT PRODUK & PERFORMA TIMBANGAN",
      "FORM.WH1.30",
      100,
      "Produksi",
      ".",
      "Produksi",
      "2023-12-01",
    ],
    [
      "ATI-002",
      "PEMERIKSAAN PRODUK DAN MATERIAL PACKAGING",
      "FORM.WH1.29",
      100,
      "Produksi",
      "Budi",
      "Produksi",
      "2023-12-01",
    ],
    [
      "ATI-003",
      "INSPEKSI VACUUM CHECKER",
      "FORM.WH1.21",
      100,
      "Selesai",
      ".",
      "Produksi",
      "2023-12-01",
    ],
    [
      "ATI-004",
      "PENGECEKAN DAN PEMAKAIAN BAHAN PENGEMAS",
      "FORM. WH1.05",
      100,
      "Selesai",
      ".",
      "Produksi",
      "2023-12-01",
    ],
    [
      "ATI-005",
      "HASIL TES SWAB",
      "FORM.QCA.05",
      10,
      "Selesai",
      "Dewi",
      "Produksi",
      "2023-12-01",
    ],
  ].forEach((a) =>
    simpanProd(
      {
        tanggal: "2026-11-28",
        noUnit: a[0],
        produk: a[1],
        spk: a[2],
        target: 1,
        progress: a[3],
        status: a[4],
        pic: a[5],
        bagian: a[6],
        targetSelesai: a[7],
        catatan: "",
      },
      null,
    ),
  );
  [
    ["TRF-001", "MAT-001", "Kertas Art Paper 150 gsm", 500, "Rim", "Gudang"],
    ["TRF-001", "MAT-002", "Tinta Offset Cyan", 20, "Kg", "Gudang"],
    ["TRF-002", "MAT-003", "Plat Offset", 100, "Lembar", "Gudang"],
    ["TRF-003", "MAT-004", "Kertas HVS 80 gsm", 250, "Rim", "Gudang"],
  ].forEach((a) =>
    db.mat.push({
      id: uid(),
      noUnit: a[0],
      kode: a[1],
      nama: a[2],
      jumlah: a[3],
      satuan: a[4],
      tanggal: "2026-11-28",
      pic: a[5],
      catatan: "",
    }),
  );
  [
    ["TRF-001", "-", "08:00", "16:00"],
    ["TRF-002", "-", "08:00", "16:00"],
    ["TRF-003", "-", "08:00", "16:00"],
    ["TRF-004", "-", "09:00", "16:00"],
  ].forEach((a) =>
    db.jam.push({
      id: uid(),
      noUnit: a[0],
      tanggal: "2026-11-28",
      bagian: "Produksi",
      pic: a[1],
      mulai: a[2],
      selesai: a[3],
      total: hours(a[2], a[3]),
      catatan: "",
    }),
  );
}

/* ---------- 4. NAVIGASI ---------- */
function go(n) {
  document
    .querySelectorAll(".page")
    .forEach((s) => s.classList.toggle("on", s.id === "pg-" + n));
  document
    .querySelectorAll("#nav [data-go]")
    .forEach((b) => b.classList.toggle("act", b.dataset.go === n));
  renderAll();
  window.scrollTo(0, 0);
}

// Membuat menu sidebar dan halaman Produksi/Material/Jam/Riwayat
function init() {
  $("nav").innerHTML = MENU.map(
    (m) =>
      '<button data-go="' +
      m[0] +
      '">' +
      ic(m[0]) +
      "<span>" +
      m[1] +
      "</span></button>",
  ).join("");
  Object.keys(P).forEach((n) => {
    const p = P[n],
      s = document.createElement("section");
    s.className = "page";
    s.id = "pg-" + n;
    let tb =
      '<input type="search" class="q" placeholder="Cari ' + p.sl + '...">';
    p.f.forEach((f) => {
      if (f.d)
        tb +=
          '<label class="fl">Dari <input type="date" data-f="' +
          f.k +
          '" data-op="gte"></label><label class="fl">Sampai <input type="date" data-f="' +
          f.k +
          '" data-op="lte"></label>';
      else
        tb +=
          '<select data-f="' +
          f.k +
          '"' +
          (f.u ? ' data-u="1" data-l="' + f.l + '"' : "") +
          '><option value="">' +
          f.l +
          "</option>" +
          (f.o || []).map((o) => "<option>" + o + "</option>").join("") +
          "</select>";
    });
    if (!p.ro)
      tb +=
        '<button class="btn pri" data-act="add" data-n="' +
        n +
        '">+ Tambah</button>';
    if (p.imp) tb += '<button class="btn" data-act="imp">Import Excel</button>';
    tb +=
      '<button class="btn" data-act="exp" data-n="' +
      n +
      '">Export Excel</button>';
    s.innerHTML =
      "<h1>" +
      p.t +
      '</h1><p class="sub">' +
      p.sub +
      '</p><div class="toolbar">' +
      tb +
      '</div><div class="panel scroll"><table><thead><tr>' +
      p.cols.map((c) => "<th>" + c.l + "</th>").join("") +
      (p.ro ? "" : "<th>Aksi</th>") +
      "</tr></thead><tbody></tbody></table></div>";
    $("main").appendChild(s);
  });
}

/* ---------- 5. TAMPILAN ---------- */
function renderAll() {
  rDash();
  Object.keys(P).forEach(rPage);
  rLap();
}

const card = (l, v, c) =>
  '<div class="card"' +
  (c ? ' style="border-top:3px solid ' + c + '"' : "") +
  '><div class="mut">' +
  l +
  '</div><div class="big">' +
  v +
  "</div></div>";
const cnt = (list) => {
  const c = {};
  STATUS.forEach((s) => (c[s] = 0));
  list.forEach((r) => c[r.status]++);
  return c;
};
const LBL = {
  Persiapan: "Unit Persiapan",
  Produksi: "Unit Diproduksi",
  QC: "Unit dalam QC",
  Selesai: "Unit Selesai",
};

function rDash() {
  const t = db.prod.length,
    c = cnt(db.prod);
  $("dCards").innerHTML =
    card("Total Unit Produksi", t, "#12284c") +
    STATUS.map((s) => card(LBL[s], c[s], COL[s])).join("");
  $("dChart").innerHTML = STATUS.map(
    (s) =>
      '<div class="crow"><span>' +
      s +
      '</span><div class="track"><i style="width:' +
      (t ? (c[s] / t) * 100 : 0) +
      "%;background:" +
      COL[s] +
      '"></i></div><b>' +
      c[s] +
      "</b></div>",
  ).join("");
  const avg = t
    ? Math.round(db.prod.reduce((a, r) => a + r.progress, 0) / t)
    : 0;
  const late = db.prod.filter(
    (r) =>
      r.status !== "Selesai" && r.targetSelesai && r.targetSelesai < today(),
  ).length;
  $("dInfo").innerHTML =
    "Rata-rata progres: <b>" +
    avg +
    "%</b><br>Unit melewati target selesai: <b>" +
    late +
    "</b>";
  const rec = db.prod
    .slice()
    .sort((a, b) => b.tanggal.localeCompare(a.tanggal))
    .slice(0, 5);
  $("dRecent").innerHTML =
    rec
      .map(
        (r) =>
          "<tr><td><b>" +
          esc(r.noUnit) +
          "</b></td><td>" +
          esc(r.produk) +
          "</td><td>" +
          bar(r.progress) +
          "</td><td>" +
          badge(r.status) +
          "</td></tr>",
      )
      .join("") ||
    '<tr><td colspan="4" class="empty">Belum ada data.</td></tr>';
}

function cell(r, c) {
  const v = r[c.k];
  if (c.t === "date") return fmtD(v);
  if (c.k === "progress") return bar(v);
  if (["status", "dari", "ke"].includes(c.k)) return badge(v);
  if (c.k === "total") return v + " jam";
  return esc(v);
}

// Menampilkan tabel satu menu, lengkap dengan pencarian dan filter
function rPage(n) {
  const p = P[n],
    s = $("pg-" + n);
  s.querySelectorAll("select[data-u]").forEach((sel) => {
    // daftar unit selalu mengikuti data produksi
    const v = sel.value;
    sel.innerHTML =
      '<option value="">' +
      sel.dataset.l +
      "</option>" +
      units()
        .map(
          (u) =>
            "<option" +
            (u === v ? " selected" : "") +
            ">" +
            esc(u) +
            "</option>",
        )
        .join("");
  });
  const q = s.querySelector(".q").value.toLowerCase();
  const fs = [...s.querySelectorAll("[data-f]")].filter((e) => e.value);
  let rows = db[n].filter(
    (r) =>
      (!q ||
        p.s.some((k) =>
          String(r[k] || "")
            .toLowerCase()
            .includes(q),
        )) &&
      fs.every((e) => {
        const x = r[e.dataset.f],
          v = e.value,
          o = e.dataset.op;
        return o === "gte" ? x >= v : o === "lte" ? x <= v : x === v;
      }),
  );
  if (n === "riw") rows.reverse(); // riwayat terbaru di atas
  s.querySelector("tbody").innerHTML =
    rows
      .map(
        (r) =>
          "<tr>" +
          p.cols.map((c) => "<td>" + cell(r, c) + "</td>").join("") +
          (p.ro
            ? ""
            : '<td style="white-space:nowrap"><button class="btn sm" data-act="edit" data-n="' +
              n +
              '" data-id="' +
              r.id +
              '">Edit</button> <button class="btn sm dng" data-act="del" data-n="' +
              n +
              '" data-id="' +
              r.id +
              '">Hapus</button></td>') +
          "</tr>",
      )
      .join("") ||
    '<tr><td colspan="' +
      (p.cols.length + 1) +
      '" class="empty">' +
      (db[n].length ? "Tidak ada data yang cocok." : "Belum ada data.") +
      "</td></tr>";
}

/* ---------- 6. LAPORAN ---------- */
function lapData() {
  const f = $("lFrom").value,
    t = $("lTo").value,
    inR = (r) => (!f || r.tanggal >= f) && (!t || r.tanggal <= t);
  const d = {
    prod: db.prod.filter(inR),
    mat: db.mat.filter(inR),
    jam: db.jam.filter(inR),
  };
  const m = {},
    j = {};
  d.mat.forEach((r) => {
    const k = [r.kode, r.nama, r.satuan].join("|");
    m[k] = m[k] || { kode: r.kode, nama: r.nama, satuan: r.satuan, jumlah: 0 };
    m[k].jumlah += r.jumlah;
  });
  d.jam.forEach((r) => (j[r.noUnit] = (j[r.noUnit] || 0) + r.total));
  d.sumMat = Object.values(m);
  d.jamUnit = j;
  d.totJam = r2(d.jam.reduce((a, r) => a + r.total, 0));
  d.per =
    f || t
      ? (f ? fmtD(f) : "awal") + " s/d " + (t ? fmtD(t) : "sekarang")
      : "Semua periode";
  return d;
}
function rLap() {
  const d = lapData(),
    c = cnt(d.prod);
  $("lPer").textContent = "Periode: " + d.per + " | Dicetak: " + fmtD(today());
  $("lCards").innerHTML =
    card("Total Unit Produksi", d.prod.length, "#12284c") +
    STATUS.map((s) => card(LBL[s], c[s], COL[s])).join("") +
    card("Total Jam Kerja", d.totJam, "#12284c");
  $("lUnits").innerHTML =
    d.prod
      .map(
        (r) =>
          "<tr><td><b>" +
          esc(r.noUnit) +
          "</b></td><td>" +
          esc(r.produk) +
          "</td><td>" +
          esc(r.spk) +
          "</td><td>" +
          bar(r.progress) +
          "</td><td>" +
          badge(r.status) +
          "</td><td>" +
          fmtD(r.targetSelesai) +
          "</td><td>" +
          r2(d.jamUnit[r.noUnit] || 0) +
          " jam</td></tr>",
      )
      .join("") ||
    '<tr><td colspan="7" class="empty">Tidak ada unit pada periode ini.</td></tr>';
  $("lMat").innerHTML =
    d.sumMat
      .map(
        (m) =>
          "<tr><td>" +
          esc(m.kode) +
          "</td><td>" +
          esc(m.nama) +
          "</td><td>" +
          esc(m.satuan) +
          "</td><td>" +
          r2(m.jumlah) +
          "</td></tr>",
      )
      .join("") ||
    '<tr><td colspan="4" class="empty">Tidak ada material pada periode ini.</td></tr>';
}

/* ---------- 7. FORM TAMBAH / EDIT / HAPUS ---------- */
let cur = {};
function field(c, v) {
  const a = 'name="' + c.k + '" id="f_' + c.k + '"' + (c.r ? " required" : "");
  let i;
  if (c.t === "select")
    i =
      "<select " +
      a +
      ">" +
      c.o
        .map(
          (o) =>
            "<option" + (o === v ? " selected" : "") + ">" + o + "</option>",
        )
        .join("") +
      "</select>";
  else if (c.t === "unit")
    i =
      "<select " +
      a +
      '><option value="">Pilih unit...</option>' +
      units()
        .map(
          (u) =>
            "<option" +
            (u === v ? " selected" : "") +
            ">" +
            esc(u) +
            "</option>",
        )
        .join("") +
      "</select>";
  else if (c.t === "area") i = "<textarea " + a + ">" + esc(v) + "</textarea>";
  else
    i =
      '<input type="' +
      c.t +
      '" ' +
      a +
      ' value="' +
      esc(v) +
      '"' +
      (c.min != null ? ' min="' + c.min + '"' : "") +
      (c.max != null ? ' max="' + c.max + '"' : "") +
      (c.step ? ' step="' + c.step + '"' : "") +
      ">";
  return (
    "<div" +
    (c.t === "area" ? ' class="full"' : "") +
    '><label for="f_' +
    c.k +
    '">' +
    c.l +
    "</label>" +
    i +
    "</div>"
  );
}
function openForm(n, id) {
  if ((n === "mat" || n === "jam") && !db.prod.length) {
    toast("Tambahkan data produksi terlebih dahulu.");
    return;
  }
  cur = { n, id };
  const def = {
    tanggal: today(),
    target: 1,
    progress: 0,
    status: "Persiapan",
    bagian: BAGIAN[0],
    satuan: SATUAN[0],
  };
  const row = id ? db[n].find((r) => r.id === id) : def;
  $("ft").textContent = (id ? "Edit " : "Tambah ") + P[n].t;
  $("fbody").innerHTML = P[n].cols
    .filter((c) => !c.auto)
    .map((c) => field(c, row[c.k]))
    .join("");
  $("ferr").textContent = "";
  $("dlg").showModal();
}
$("fcancel").onclick = () => $("dlg").close();

$("form").onsubmit = (e) => {
  e.preventDefault();
  const n = cur.n,
    item = {},
    err = (m) => {
      $("ferr").textContent = m;
    };
  P[n].cols.forEach((c) => {
    if (c.auto) return;
    let v = $("form").elements[c.k].value.trim();
    if (c.t === "number") v = parseFloat(v);
    item[c.k] = v;
  });
  const old = cur.id ? db[n].find((r) => r.id === cur.id) : null;
  if (n === "prod") {
    if (
      db.prod.some(
        (r) =>
          r.noUnit.toLowerCase() === item.noUnit.toLowerCase() &&
          r.id !== cur.id,
      )
    )
      return err('Nomor unit "' + item.noUnit + '" sudah ada.');
    simpanProd(item, old);
  } else {
    if (n === "jam") {
      item.total = hours(item.mulai, item.selesai);
      if (!item.total)
        return err("Jam mulai dan jam selesai tidak boleh sama.");
    }
    if (old) Object.assign(old, item);
    else {
      item.id = uid();
      db[n].push(item);
    }
  }
  save();
  renderAll();
  $("dlg").close();
  toast(old ? "Data diperbarui." : "Data ditambahkan.");
};

function del(n, id) {
  const r = db[n].find((x) => x.id === id);
  if (
    !confirm(
      n === "prod"
        ? "Hapus unit " +
            r.noUnit +
            "?\nMaterial, jam kerja, dan riwayatnya tetap tersimpan."
        : "Hapus data ini?",
    )
  )
    return;
  db[n] = db[n].filter((x) => x.id !== id);
  save();
  renderAll();
  toast("Data dihapus.");
}
function resetAll() {
  if (
    !confirm(
      "Hapus SEMUA data (produksi, material, jam kerja, riwayat)?\nTindakan ini tidak bisa dibatalkan.",
    )
  )
    return;
  db = { prod: [], mat: [], jam: [], riw: [] };
  save();
  renderAll();
  toast("Semua data dihapus.");
}

/* ---------- 8. EXPORT EXCEL ---------- */
function needX() {
  if (typeof XLSX === "undefined") {
    toast(
      "Library Excel belum termuat. Hubungkan internet lalu muat ulang halaman.",
    );
    return false;
  }
  return true;
}
// Membuat sheet dengan lebar kolom yang rapi
function sheet(rows, hdr) {
  hdr = hdr || Object.keys(rows[0] || {});
  const ws = XLSX.utils.json_to_sheet(rows, { header: hdr });
  ws["!cols"] = hdr.map((h) => ({
    wch: Math.min(
      40,
      Math.max(
        h.length,
        ...rows.map((r) => String(r[h] == null ? "" : r[h]).length),
      ) + 2,
    ),
  }));
  return ws;
}
function saveWb(sheets, name) {
  const wb = XLSX.utils.book_new();
  sheets.forEach((s) => XLSX.utils.book_append_sheet(wb, s[1], s[0]));
  XLSX.writeFile(wb, name + "-" + today().replace(/-/g, "") + ".xlsx");
  toast("File Excel berhasil dibuat.");
}
const rowsOf = (n) =>
  db[n].map((r) => {
    const o = {};
    P[n].cols.forEach((c) => (o[c.l] = c.t === "date" ? fmtD(r[c.k]) : r[c.k]));
    return o;
  });
const sheetOf = (n) => [
  P[n].t,
  sheet(
    rowsOf(n),
    P[n].cols.map((c) => c.l),
  ),
];

function exportN(n) {
  if (!needX()) return;
  if (!db[n].length) return toast("Belum ada data untuk diekspor.");
  saveWb([sheetOf(n)], P[n].t.replace(/ /g, "-"));
}
function exportFull() {
  if (needX())
    saveWb(["prod", "mat", "jam", "riw"].map(sheetOf), "Laporan-Lengkap");
}
function exportLap() {
  if (!needX()) return;
  const d = lapData(),
    c = cnt(d.prod);
  const w1 = XLSX.utils.aoa_to_sheet([
    ["Laporan Produksi - SFR Production Admin"],
    ["Periode", d.per],
    [],
    ["Keterangan", "Jumlah"],
    ["Total Unit Produksi", d.prod.length],
    ["Unit Persiapan", c.Persiapan],
    ["Unit Produksi", c.Produksi],
    ["Unit QC", c.QC],
    ["Unit Selesai", c.Selesai],
    ["Total Jam Kerja", d.totJam],
  ]);
  w1["!cols"] = [{ wch: 34 }, { wch: 24 }];
  const u = d.prod.map((r) => ({
    "No Unit": r.noUnit,
    Produk: r.produk,
    "No SPK/WO": r.spk,
    "Progres (%)": r.progress,
    Status: r.status,
    "Target Selesai": fmtD(r.targetSelesai),
    "Total Jam Kerja": r2(d.jamUnit[r.noUnit] || 0),
  }));
  const m = d.sumMat.map((x) => ({
    "Kode Material": x.kode,
    "Nama Material": x.nama,
    Satuan: x.satuan,
    "Total Jumlah": r2(x.jumlah),
  }));
  saveWb(
    [
      ["Ringkasan", w1],
      [
        "Daftar Unit",
        sheet(u, [
          "No Unit",
          "Produk",
          "No SPK/WO",
          "Progres (%)",
          "Status",
          "Target Selesai",
          "Total Jam Kerja",
        ]),
      ],
      [
        "Ringkasan Material",
        sheet(m, ["Kode Material", "Nama Material", "Satuan", "Total Jumlah"]),
      ],
    ],
    "Laporan-Produksi",
  );
}

/* ---------- 9. IMPORT EXCEL (Data Produksi) ---------- */
const clean = (k) =>
  String(k)
    .toLowerCase()
    .replace(/[^a-z0-9]/g, "");
// Cari nilai kolom di baris Excel berdasarkan nama kolom (label atau nama data)
function pick(row, c) {
  const nm = [clean(c.l), clean(c.k)];
  for (const k in row) if (nm.includes(clean(k))) return row[k];
  return "";
}

$("file").onchange = (e) => {
  const f = e.target.files[0];
  if (!f) return;
  const rd = new FileReader();
  rd.onload = (ev) => {
    try {
      const wb = XLSX.read(ev.target.result, {
        type: "array",
        cellDates: true,
      });
      const rows = XLSX.utils.sheet_to_json(wb.Sheets[wb.SheetNames[0]], {
        defval: "",
      });
      const list = [];
      rows.forEach((r) => {
        const it = {};
        P.prod.cols.forEach((c) => {
          let v = pick(r, c);
          if (c.t === "date") v = parseDate(v);
          else if (c.k === "progress") v = parseProg(v);
          else if (c.t === "number")
            v = parseInt(v, 10) > 0 ? parseInt(v, 10) : 1;
          else if (c.t === "select")
            v =
              c.o.find(
                (o) => o.toLowerCase() === String(v).trim().toLowerCase(),
              ) || c.o[0];
          else v = String(v).trim();
          it[c.k] = v;
        });
        if (it.noUnit) list.push(it);
      });
      if (!list.length)
        return toast('Tidak ada data terbaca. Pastikan ada kolom "No Unit".');
      if (
        !confirm(
          "Ditemukan " +
            list.length +
            " baris data.\nNo Unit yang sama akan diperbarui, yang baru akan ditambahkan.\nLanjutkan import?",
        )
      )
        return;
      let b = 0,
        u = 0;
      list.forEach((it) => {
        if (!it.tanggal) it.tanggal = today();
        const old = db.prod.find(
          (x) => x.noUnit.toLowerCase() === it.noUnit.toLowerCase(),
        );
        old ? u++ : b++;
        simpanProd(it, old);
      });
      save();
      renderAll();
      toast("Import selesai: " + b + " baru, " + u + " diperbarui.");
    } catch (err) {
      toast("File tidak bisa dibaca. Gunakan file .xlsx.");
    }
  };
  rd.readAsArrayBuffer(f);
  e.target.value = "";
};

/* ---------- 10. EVENT TOMBOL & MULAI ---------- */
document.addEventListener("click", (e) => {
  const b = e.target.closest("[data-go],[data-act]");
  if (!b) return;
  if (b.dataset.go) return go(b.dataset.go);
  const n = b.dataset.n,
    id = b.dataset.id;
  (
    ({
      add: () => openForm(n),
      edit: () => openForm(n, id),
      del: () => del(n, id),
      exp: () => exportN(n),
      imp: () => {
        if (needX()) $("file").click();
      },
      lapx: exportLap,
      lapfull: exportFull,
      print: () => window.print(),
      reset: resetAll,
      fnew: fileBaru,
      fopen: fileBuka,
      fask: fileSambung,
      foff: filePutus,
    })[b.dataset.act] || (() => {})
  )();
});
// Pencarian dan filter langsung bekerja saat diisi
document.addEventListener("input", (e) => {
  const s = e.target.closest(".page");
  if (!s) return;
  const n = s.id.slice(3);
  if (n === "lap") rLap();
  else if (P[n]) rPage(n);
});

load();
init();
go("dash");
fileStart();
