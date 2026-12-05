// src/pages/mahasiswa/MateriMahasiswaPage.jsx
// Halaman Materi mahasiswa. URL: /materi  (?semester=5&mk=Manajemen%20Proyek)
//
// Alur:
//   1. Muat 8 semester                    -> GET /materi/kategori/semester
//   2. Pilih semester -> kartu mata kuliah -> GET /materi/kategori/mata-kuliah?semester=N
//   3. "Lihat Detail" -> tabel materi      -> GET /materi?semester=N&mata_kuliah=...
//   4. "Lihat" -> buka file + catat progres -> POST /materi/{id}/progres
//
// Pilihan disimpan di URL (query string) sehingga tombol Back browser & refresh tetap benar.
//
// Penanganan alamat yang tidak valid:
//   - ?semester=abc / 0 / 99      -> pesan "Semester tidak valid"
//   - ?semester=5&mk=NamaSalah    -> pesan "Mata kuliah tidak ditemukan" (nama salah atau
//                                    materinya sudah dihapus)

import { useEffect, useState } from "react";
import { useSearchParams, useNavigate } from "react-router-dom";
import StudentLayout from "../../components/student/StudentLayout.jsx";
import SemesterGrid from "../../components/student/materi/SemesterGrid.jsx";
import MataKuliahGrid from "../../components/student/materi/MataKuliahGrid.jsx";
import MateriTable from "../../components/student/materi/MateriTable.jsx";
import { ArrowLeftIcon } from "../../components/student/materi/MateriIcons.jsx";
import TidakDitemukan from "../../components/common/TidakDitemukan.jsx";
import {
  getKategoriSemester,
  getKategoriMataKuliah,
  getMateriMataKuliah,
} from "../../services/materiMahasiswaService.js";
import DownloadToast from "../../components/student/baca/DownloadToast.jsx";
import useUnduhDaftar from "../../components/student/materi/useUnduhDaftar.js";

export default function MateriMahasiswaPage() {
  const {
    status: statusUnduh,
    info: infoUnduh,
    aktifId,
    unduh,
    tutup: tutupToast,
    pesanGagal,
  } = useUnduhDaftar();
  const [params, setParams] = useSearchParams();
  const navigate = useNavigate();
  const semesterRaw = params.get("semester"); // null jika parameter tidak ada
  const semesterParam = Number(semesterRaw);
  const semester =
    Number.isInteger(semesterParam) && semesterParam >= 1 && semesterParam <= 8
      ? semesterParam
      : null;
  // Parameter semester ADA tetapi isinya tidak valid (mis. "abc", "0", "99").
  const semesterTidakValid = semesterRaw !== null && semester === null;
  const mataKuliah = params.get("mk") || "";

  const [semesterList, setSemesterList] = useState([]);
  const [mkList, setMkList] = useState([]);
  const [materiList, setMateriList] = useState([]);

  const [loadingSemester, setLoadingSemester] = useState(true);
  const [loadingMk, setLoadingMk] = useState(false);
  const [loadingMateri, setLoadingMateri] = useState(false);
  const [error, setError] = useState("");
  // true jika server menjawab sukses, tetapi mata kuliah itu tidak punya materi tersedia.
  const [mkTidakAda, setMkTidakAda] = useState(false);

  // 1) Daftar semester (sekali)
  useEffect(() => {
    let active = true;

    getKategoriSemester()
      .then((data) => {
        if (!active) return;
        setSemesterList(data.items || []);

        // Tanpa parameter semester di URL: buka semester pertama yang punya materi.
        // (Parameter yang ADA tetapi tidak valid tidak dialihkan diam-diam; lihat
        //  semesterTidakValid di bawah, yang menampilkan pesan.)
        if (!semester && semesterRaw === null) {
          const pertama =
            (data.items || []).find((s) => s.total_materi > 0)?.semester || 1;
          setParams({ semester: String(pertama) }, { replace: true });
        }
      })
      .catch((err) => active && setError(err.message))
      .finally(() => active && setLoadingSemester(false));

    return () => {
      active = false;
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  // 2) Mata kuliah pada semester terpilih
  useEffect(() => {
    if (!semester) return undefined;
    let active = true;

    setLoadingMk(true);
    setError("");
    getKategoriMataKuliah(semester)
      .then((data) => active && setMkList(data.items || []))
      .catch((err) => active && setError(err.message))
      .finally(() => active && setLoadingMk(false));

    return () => {
      active = false;
    };
  }, [semester]);

  // 3) Materi pada mata kuliah terpilih
  useEffect(() => {
    setMkTidakAda(false);
    if (!semester || !mataKuliah) {
      setMateriList([]);
      return undefined;
    }
    let active = true;

    setLoadingMateri(true);
    setError("");
    getMateriMataKuliah(semester, mataKuliah)
      .then((data) => {
        if (!active) return;
        const items = data.items || [];
        setMateriList(items);
        // Sukses tetapi kosong: nama mata kuliah salah, atau seluruh materinya sudah dihapus.
        // (Kegagalan jaringan/server ditangani .catch di bawah, bukan dianggap "tidak ada".)
        setMkTidakAda(items.length === 0);
      })
      .catch((err) => active && setError(err.message))
      .finally(() => active && setLoadingMateri(false));

    return () => {
      active = false;
    };
  }, [semester, mataKuliah]);

  function pilihSemester(nomor) {
    setParams({ semester: String(nomor) });
  }

  function bukaDetail(namaMk) {
    setParams({ semester: String(semester), mk: namaMk });
  }

  function kembaliKeMataKuliah() {
    setParams({ semester: String(semester) });
  }

  // 4) Buka file + catat progres (hanya jika belum pernah dilihat)
  function handleLihat(materi) {
    navigate(`/materi/${materi.id}`);
  }

  const modeDetail = Boolean(mataKuliah);

  // Parameter semester tidak valid: tampilkan pesan, bukan halaman kosong.
  if (semesterTidakValid) {
    return (
      <StudentLayout>
        <section className="sm-panel">
          <TidakDitemukan
            judul="Semester tidak valid"
            pesan="Semester pada alamat harus berupa angka 1 sampai 8."
            tujuan="/materi"
            label="Lihat semua semester"
          />
        </section>
      </StudentLayout>
    );
  }

  return (
    <StudentLayout>
      {error && (
        <p className="sd-alert" role="alert">
          {error}
        </p>
      )}

      <SemesterGrid
        items={semesterList}
        aktif={semester}
        tampilkan={modeDetail ? "materi" : "mata_kuliah"}
        loading={loadingSemester}
        onPilih={pilihSemester}
      />

      <section className="sm-panel">
        <header className="sm-panel-header">
          {modeDetail && (
            <button
              type="button"
              className="sm-back"
              onClick={kembaliKeMataKuliah}
              aria-label="Kembali ke daftar mata kuliah"
            >
              <ArrowLeftIcon />
            </button>
          )}
          <h2
            className="sm-panel-title"
            title={
              modeDetail ? `${mataKuliah} - Semester ${semester}` : undefined
            }
          >
            {modeDetail ? (
              <>
                <span className="sm-panel-title-nama">{mataKuliah}</span>
                <span className="sm-panel-title-smt">
                  - Semester {semester}
                </span>
              </>
            ) : (
              `Mata Kuliah - Semester ${semester ?? ""}`
            )}
          </h2>
        </header>

        {modeDetail ? (
          mkTidakAda ? (
            <TidakDitemukan
              judul="Mata kuliah tidak ditemukan"
              pesan={`"${mataKuliah}" tidak tersedia pada Semester ${semester}. Nama pada alamat mungkin salah, atau materinya sudah dihapus.`}
              tujuan={`/materi?semester=${semester}`}
              label={`Kembali ke Semester ${semester}`}
            />
          ) : (
            <MateriTable
              items={materiList}
              loading={loadingMateri}
              onLihat={handleLihat}
              onUnduh={unduh}
              aktifId={aktifId}
            />
          )
        ) : (
          <MataKuliahGrid
            semester={semester}
            items={mkList}
            loading={loadingSemester || loadingMk}
            onDetail={bukaDetail}
          />
        )}
      </section>
      <DownloadToast
        status={statusUnduh}
        info={infoUnduh}
        pesan={pesanGagal}
        onTutup={tutupToast}
      />
    </StudentLayout>
  );
}
