# Spec: renderer teletext
## Kebutuhan
1. Grid 40x25, 8 warna, mosaik blok, judul double-height opsional.
2. Header berisi nomor halaman + jam; footer berisi atribusi + ukuran data; baris Fastext.
3. Navigasi: ketik 3 angka (otomatis pindah), tombol Fastext, mode carousel siaran 9 detik, mode huruf besar, toggle scanline.
4. Setiap halaman < 20 KB data (dihitung dari muatan JSON) dan shell < 20 KB gzip.
5. Halaman dinamis: 121-129 (detail gempa), 201-208 (isi berita), 401-408 (salat per kota).
## Penerimaan
- validate_page dari MCP teletext-pages LULUS untuk 110,120,130,200,300,400.
- Screenshot tiap halaman dasar menunjukkan grid utuh tanpa overflow.
