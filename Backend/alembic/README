# Database Migration — INF-Learning

## 1. Deskripsi

Direktori ini berisi konfigurasi dan skrip migrasi basis data INF-Learning menggunakan Alembic. Migrasi digunakan untuk membangun, memperbarui, dan mengelola perubahan struktur basis data agar sesuai dengan versi aplikasi.

## 2. Teknologi

| Komponen | Teknologi |
|---|---|
| Database Management System | MariaDB |
| Object Relational Mapping | SQLAlchemy |
| Database Migration Tool | Alembic |
| Bahasa Pemrograman | Python |
| Backend Framework | FastAPI |

## 3. Struktur Direktori

| File/Direktori | Keterangan |
|---|---|
| `versions/` | Kumpulan skrip dan riwayat perubahan struktur basis data. |
| `env.py` | Konfigurasi environment dan koneksi basis data untuk migrasi. |
| `script.py.mako` | Template pembuatan skrip migrasi baru. |
| `README.md` | Dokumentasi penggunaan migrasi basis data. |
| `../alembic.ini` | File konfigurasi utama Alembic. |

## 4. Skema Basis Data

Basis data INF-Learning terdiri atas tabel berikut:

| Nama Tabel | Fungsi |
|---|---|
| `pengguna` | Menyimpan data akun admin dan mahasiswa. |
| `materi` | Menyimpan informasi materi pembelajaran. |
| `sesi_login` | Menyimpan informasi sesi autentikasi pengguna. |
| `progres_materi` | Menyimpan data progres pembelajaran mahasiswa. |
| `reset_kata_sandi` | Menyimpan informasi permintaan reset kata sandi. |
| `alembic_version` | Menyimpan revisi migrasi basis data yang sedang digunakan. |

Definisi struktur tabel, tipe data, constraint, dan relasi basis data tersedia pada model SQLAlchemy di direktori backend serta skrip migrasi pada direktori `versions/`.

## 5. Prasyarat

Sebelum menjalankan migrasi, pastikan:

- Python telah terinstal.
- MariaDB tersedia dan dapat diakses.
- Basis data tujuan telah dibuat.
- Seluruh dependency backend telah terinstal.
- Environment variable koneksi basis data telah dikonfigurasi.
- Backup basis data telah tersedia apabila migrasi dilakukan pada lingkungan production.

## 6. Instalasi Dependency

Jalankan perintah berikut dari root repository INF-Learning.

```bash
cd Backend
python -m venv venv
```

Aktivasi virtual environment pada Windows:

```powershell
.\venv\Scripts\Activate.ps1
```

Aktivasi virtual environment pada Linux:

```bash
source venv/bin/activate
```

Instal dependency:

```bash
pip install -r requirements.txt
```

Konfigurasikan file `.env` berdasarkan `.env.example` dan sesuaikan koneksi dengan basis data tujuan.

## 7. Menjalankan Migrasi

Periksa revisi basis data saat ini:

```bash
alembic current
```

Periksa revisi migrasi terbaru:

```bash
alembic heads
```

Jalankan migrasi hingga revisi terbaru:

```bash
alembic upgrade head
```

Periksa kembali revisi basis data:

```bash
alembic current
```

Pastikan revisi basis data sesuai dengan revisi terbaru yang tersedia.

## 8. Riwayat Migrasi

Untuk melihat seluruh riwayat perubahan struktur basis data, jalankan:

```bash
alembic history
```

## 9. Membuat Migrasi Baru

Apabila terdapat perubahan pada model SQLAlchemy, buat skrip migrasi baru menggunakan perintah:

```bash
alembic revision --autogenerate -m "deskripsi perubahan"
```

Periksa skrip migrasi yang dihasilkan pada direktori `versions/` sebelum menjalankannya.

Lakukan pengujian pada lingkungan development atau staging terlebih dahulu sebelum menerapkan migrasi pada production.

## 10. Rollback Migrasi

Untuk mengembalikan basis data ke satu revisi sebelumnya:

```bash
alembic downgrade -1
```

Untuk mengembalikan basis data ke revisi tertentu:

```bash
alembic downgrade <revision_id>
```

Rollback hanya boleh dilakukan setelah memeriksa isi fungsi `downgrade()`, dampak terhadap data, dan ketersediaan backup basis data.

## 11. Verifikasi Migrasi

Migrasi dinyatakan berhasil setelah dilakukan pemeriksaan terhadap:

- Kesesuaian revisi Alembic dengan target migrasi.
- Kelengkapan struktur tabel dan relasi basis data.
- Koneksi backend dengan basis data.
- Health Check aplikasi.
- Fungsi utama aplikasi yang terdampak migrasi.

## 12. Ketentuan Keamanan

- Jangan menyimpan kredensial basis data production dalam repository.
- Jangan mengunggah file `.env` yang berisi informasi sensitif.
- Jangan mengunggah backup basis data yang berisi data pribadi pengguna.
- Lakukan backup sebelum menjalankan migrasi production.
- Hindari menjalankan migrasi atau rollback tanpa pemeriksaan dan pengujian terlebih dahulu.

Dokumentasi ini digunakan sebagai panduan pengelolaan, pemeliharaan, dan serah terima basis data INF-Learning kepada pengembang berikutnya.