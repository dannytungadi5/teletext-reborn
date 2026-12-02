# Spec: sumber data
1. Gempa: BMKG autogempa + gempadirasakan (JSON publik).
2. Cuaca: Open-Meteo current_weather, 8 kota, peta kode WMO -> teks Indonesia.
3. Berita: ANTARA RSS terkini, 8 item, judul + ringkasan <= 45 kata + tautan.
4. Kurs: open.er-api.com USD base, tampilkan 10 mata uang vs IDR.
5. Salat: api.myquran.com jadwal harian, 8 kota (ID Kemenag).
6. Semua handler di src/api.js, dipakai dev server dan Cloudflare Functions; cache per sumber.
