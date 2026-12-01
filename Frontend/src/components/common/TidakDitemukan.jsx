// src/components/common/TidakDitemukan.jsx
// Tampilan "tidak ditemukan" yang bisa dipakai ulang (alamat tidak valid, data sudah dihapus).
// Selalu menyediakan jalan keluar (tombol kembali) agar pengguna tidak terjebak di halaman kosong.
import { Link } from "react-router-dom";

export default function TidakDitemukan({
  judul = "Halaman tidak ditemukan",
  pesan = "Alamat yang Anda buka tidak valid atau datanya sudah tidak tersedia.",
  tujuan = "/materi", // ke mana tombol membawa pengguna
  label = "Kembali", // tulisan pada tombol
}) {
  return (
    // role="alert": pembaca layar langsung membacakan pesannya saat muncul
    <div className="tdk-kosong" role="alert">
      <p className="tdk-kode" aria-hidden="true">
        404
      </p>
      <h2 className="tdk-judul">{judul}</h2>
      <p className="tdk-pesan">{pesan}</p>
      <Link to={tujuan} className="tdk-aksi">
        {label}
      </Link>
    </div>
  );
}