# SFR Production Admin

Aplikasi web admin produksi (dashboard, laporan, import/export Excel) berbasis HTML, CSS, dan JavaScript murni tanpa framework.

## Fitur

- Dashboard & laporan produksi (siap cetak)
- Import / export Excel (.xlsx) memakai SheetJS
- Data bisa disimpan otomatis ke file `.json` pribadi di komputer (File System Access API, Chrome/Edge)
- Cadangan otomatis di browser (localStorage)

## Cara menjalankan

Buka `index.html` di browser, atau pakai ekstensi **Live Server** di VS Code.

> Butuh internet karena SheetJS dimuat lewat CDN.

## Struktur

```
index.html   -> markup
style.css    -> tampilan
script.js    -> logika aplikasi
```

## Teknologi

HTML5, CSS3, JavaScript (Vanilla), SheetJS
