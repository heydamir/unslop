# Bahasa Indonesia

Aturan untuk layar berbahasa Indonesia. Baca berkas ini sebelum memulai pass bila layarnya berbahasa Indonesia, atau seharusnya berbahasa Indonesia. Bila aturan di sini berbeda dari pass di skill, aturan di sini yang dipakai.

Slop Bahasa Indonesia biasanya berupa layar Inggris yang kata-katanya diganti begitu saja. Label jadi lebih panjang, format angka dan tanggal masih format Amerika, dan nada bicaranya campur aduk. Hurufnya Latin, jadi aturan type dan spacing tetap berlaku. Yang berubah adalah copy, format, dan ruang yang dibutuhkan teks.

## Bahasa dan nada

- Pasang `lang="id"` di root, misalnya `<html lang="id">`. Screen reader dan pemenggalan kata membaca bahasa dari situ, bukan dari isi teks.
- Pilih satu sapaan dan pakai terus. `Anda` untuk produk formal seperti bank, layanan publik, dan dashboard kerja. `Kamu` untuk produk konsumen yang memang akrab. Jangan campur `Anda` dengan `yuk` atau `gas`, dan jangan berganti dari `kamu` ke `-mu` lalu ke nama pengguna dalam satu alur.
- Sentence case di semua label. `Riwayat transaksi`, bukan `Riwayat Transaksi` dan bukan `RIWAYAT TRANSAKSI` dengan tracking lebar. Kata Indonesia yang panjang makin sulit dibaca bila ditulis kapital semua.
- Tulis seperti orang bicara, bukan hasil terjemahan kata per kata. `Selamat datang kembali!` menjadi nama halaman atau periode, misalnya `Oktober 2026`. `Klik di sini untuk melanjutkan` menjadi tindakan yang sebenarnya, misalnya `Lanjut ke pembayaran`. `Harap menunggu...` menjadi status yang jelas, misalnya `Memuat transaksi`.
- Istilah Inggris yang sudah lazim tetap dipakai, jangan diterjemahkan paksa. `Dashboard`, `checkout`, `streaming`, dan `online` tidak perlu jadi padanan yang tidak dipakai siapa pun. Sebaliknya, istilah yang sudah ada padanannya dipakai konsisten: pilih `kata sandi` atau `password`, `unduh` atau `download`, `unggah` atau `upload`, lalu jangan campur dua-duanya dalam satu layar.
- Perhatikan `di` dan `ke`. Sebagai kata depan ditulis terpisah, `di rumah` dan `ke kantor`. Sebagai awalan ditulis menyatu, `disimpan` dan `dikirim`. Salah di sini langsung terlihat seperti teks mesin.
- Kata ganti kepemilikan `-nya` menempel pada kata, misalnya `saldonya` dan `statusnya`. Jangan menulis `saldo nya`.

## Panjang teks dan layout

- Label Bahasa Indonesia umumnya lebih panjang dari label Inggrisnya. `Settings` menjadi `Pengaturan`, `Save changes` menjadi `Simpan perubahan`, `Forgot password` menjadi `Lupa kata sandi`. Sisakan ruang sekitar seperempat sampai sepertiga lebih lebar untuk tombol, tab, dan item navigasi, lalu uji pada lebar 360px.
- Jangan mengecilkan font atau memotong label penting supaya muat. Biarkan tombol membungkus ke dua baris, atau persingkat katanya. `Simpan` lebih baik daripada `Simpan perubahan` yang terpotong menjadi `Simpan perub...`.
- Uji dengan teks terpanjang yang realistis, bukan teks contoh pendek. Nama orang Indonesia bisa satu kata atau sangat panjang, dan gelar bisa menempel di depan atau belakang nama. Jangan memaksa isian nama depan dan nama belakang bila produknya untuk pengguna Indonesia.
- Alamat mengikuti urutan setempat: jalan dan nomor, RT/RW, kelurahan, kecamatan, kabupaten atau kota, provinsi, lalu kode pos. Form yang meminta `state` dan `ZIP code` adalah tanda template asing yang belum disesuaikan.
- Judul tabel ikut memanjang. `Tanggal transaksi` dan `Keterangan` butuh kolom lebih lebar daripada `Date` dan `Note`, jadi atur lebar kolom dari isi Bahasa Indonesianya, bukan dari versi Inggris.

## Angka, uang, dan waktu

- Format angka memakai titik untuk ribuan dan koma untuk desimal: `1.250.000`, `12,5%`, dan `3,75`. Jangan campur dengan format `1,250,000` atau `12.5%` dalam satu layar. Di kode, pakai `Intl.NumberFormat("id-ID")` supaya formatnya tidak ditulis tangan.
- Uang ditulis `Rp1.250.000` tanpa spasi sesudah `Rp`, dan tanpa `,00` bila tidak ada sen. Bentuk singkat seperti `Rp1,25 jt` boleh untuk kartu ringkasan, asalkan nilai penuhnya tetap bisa dilihat dan bentuk singkatnya konsisten. Jangan menulis `IDR 1,250,000`.
- Tanggal ditulis hari, bulan, tahun: `30 Desember 2026`. Bentuk angka `30/12/2026` boleh untuk tabel padat. Jangan pakai urutan bulan dulu seperti `12/30/2026`.
- Jam memakai format 24 jam, misalnya `13.09` atau `13:09`. Pilih satu pemisah dan pakai terus. Bila zona waktu penting, tulis `WIB`, `WITA`, atau `WIT` sesudah jamnya, bukan `GMT+7` saja.
- Nomor telepon dikelompokkan supaya mudah dibaca, misalnya `0812 3456 7890`, dan bentuk internasionalnya `+62 812 3456 7890`. Nomor yang panjang seperti NIK dan nomor rekening ditampilkan sebagian saja bila tidak sedang dibutuhkan penuh.
- Jumlah tidak memakai pengulangan kata. Tulis `3 berkas` dan `12 transaksi`, bukan `3 berkas-berkas`. Kata penggolong seperti `orang`, `buah`, dan `lembar` hanya dipakai bila memang menambah arti.

## Copy yang sering jadi slop

- Kata hype hasil terjemahan dibuang, sama seperti di pass copy. `Solusi terbaik untuk kebutuhan Anda`, `pengalaman yang seamless`, dan `tingkatkan produktivitas Anda` tidak mengatakan apa-apa. Ganti dengan fakta produknya.
- Pesan berhasil dan gagal menyebut bendanya. `Berhasil!` menjadi `Perubahan tersimpan`. `Terjadi kesalahan` menjadi penyebab dan langkah berikutnya, misalnya `Koneksi terputus. Coba lagi`.
- Keadaan kosong menjelaskan isi dan tindakan berikutnya, bukan sekadar `Tidak ada data`. Misalnya `Belum ada transaksi bulan ini` dengan tombol untuk membuat yang pertama.
- Tanda seru tidak dipakai di teks antarmuka, dan label, tombol, serta judul tidak diakhiri titik. Kalimat penjelasan yang utuh tetap memakai titik.
- Mock data terlihat seperti data Indonesia yang masuk akal: nama, kota, harga dalam rupiah, dan tanggal setempat. Nama `John Doe` dengan harga `$49` di produk untuk pengguna Indonesia adalah tanda template yang belum diganti.

---

Bagian dari unslop karya Damir Sokolovsky ([@heydamir](https://x.com/heydamir)), CC BY 4.0. Pertahankan kredit ini pada salinan dan adaptasi.
