import { Link } from "react-router-dom";

// Komponen untuk menampilkan rekap kuis di dashboard admin. Menampilkan daftar kuis terbaru, atau pesan kosong jika belum ada kuis.
export default function RekapKuis({ kuisList = [] }) {
  return (
    <div className="rekap-card">
      <div className="rekap-header">
        <h3 className="rekap-title">Rekap Kuis</h3>

        <Link to="/dashboard/kuis" className="rekap-link">
          Lihat semua
        </Link>
      </div>

      <div className="rekap-divider"></div>

      <div className="rekap-body">
        <div className="rekap-table-box">
          <table className="tabel-mahasiswa">
            <thead>
              <tr>
                <th>N/A</th>
                <th>N/A</th>
                <th>N/A</th>
              </tr>
            </thead>

            <tbody>
              {kuisList.map((item) => (
                <tr key={item.id}>
                  <td>{item.id}</td>
                  <td title={item.judul}>{item.judul}</td>
                  <td>{item.status ?? "-"}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
}
