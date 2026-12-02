# Desain renderer
- public/app.js membangun model halaman: {title, rows:[[{t,c}...]...], fastext:{r,g,y,b}, src, d}.
- render() menyusun 25 baris DOM: header, judul, konten (dipadding ke baris 22), baris status, Fastext.
- data() membungkus fetch dengan cache localStorage + fallback "DATA LAMA".
- PAGES mendaftarkan builder per nomor; halaman dinamis didaftarkan saat data dimuat.
