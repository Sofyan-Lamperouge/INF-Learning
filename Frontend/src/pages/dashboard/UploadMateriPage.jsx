import { useRef, useState } from "react";
import { Link, useLocation, useNavigate } from "react-router-dom";
import DashboardLayout from "../../components/dashboard/DashboardLayout.jsx";
import {
  isiFileSesuai,
  namaFileGanda,
  PESAN_FILE_PALSU,
  PESAN_NAMA_GANDA,
} from "../../utils/fileSignature.js";

// Batas ukuran file maksimal (10 MB) dan ekstensi file yang diizinkan
const MAX_FILE_SIZE = 10 * 1024 * 1024;
const ALLOWED_EXTENSIONS = ["pdf", "docx", "pptx"];

// Semua teks alert dikumpulkan di sini supaya mudah diubah.
const PESAN = {
  semester: "Pilih semester terlebih dahulu.",
  mataKuliah: "Nama mata kuliah wajib diisi.",
  mataKuliahPendek: "Nama mata kuliah minimal 2 karakter.",
  judul: "Nama materi wajib diisi.",
  judulPendek: "Nama materi minimal 3 karakter.",
  file: "Pilih file materi terlebih dahulu.",
  format: "Format file tidak didukung. Gunakan PDF, DOCX, atau PPTX.",
  ukuran: "Ukuran file melebihi 10 MB. Pilih file yang lebih kecil.",
  gagal: "File gagal diunggah. Silahkan coba lagi.",
};

// Memeriksa isian form. Hasil: objek { namaKolom: "pesan" }, kosong bila semua benar.
// (Pengganti tooltip bawaan browser, supaya pesan tampil merah di bawah kolom.)
function validasiForm(form, file) {
  const e = {};
  if (!form.semester) e.semester = PESAN.semester;

  if (!form.mataKuliah.trim()) e.mataKuliah = PESAN.mataKuliah;
  else if (form.mataKuliah.trim().length < 2)
    e.mataKuliah = PESAN.mataKuliahPendek;

  if (!form.judul.trim()) e.judul = PESAN.judul;
  else if (form.judul.trim().length < 3) e.judul = PESAN.judulPendek;

  if (!file) e.file = PESAN.file;
  return e;
}

// Halaman upload materi. Terdiri dari dua langkah: (1) mengisi informasi materi, dan (2) memilih file materi. Setelah itu diarahkan ke halaman konfirmasi.
export default function UploadMateriPage() {
  const navigate = useNavigate();
  const { state } = useLocation();
  const [form, setForm] = useState(
    () =>
      // Gunakan state dari navigasi sebelumnya jika ada, atau inisialisasi form kosong
      state?.form ?? { semester: "", mataKuliah: "", judul: "", deskripsi: "" },
  );
  const [file, setFile] = useState(() => state?.file ?? null);
  // Pesan error per kolom: { semester, mataKuliah, judul, file }
  const [errors, setErrors] = useState({});
  // true -> tombol muat ulang (panah melingkar) tampil di samping kolom file
  const [fileGagal, setFileGagal] = useState(false);
  const [isChecking, setIsChecking] = useState(false);
  const fileInputRef = useRef(null);

  // Fungsi untuk memperbarui nilai form saat input berubah
  const updateForm = (event) => {
    const { name, value } = event.target;
    setForm((current) => ({ ...current, [name]: value }));
    // Error kolom ini hilang begitu pengguna mulai memperbaikinya.
    setErrors((current) => ({ ...current, [name]: undefined }));
  };

  // Tolak file: kosongkan pilihan dan tampilkan pesan di bawah kolom file.
  const tolakFile = (pesan) => {
    setFile(null);
    setFileGagal(false);
    if (fileInputRef.current) fileInputRef.current.value = "";
    setErrors((current) => ({ ...current, file: pesan }));
  };

  // Fungsi untuk menangani perubahan file saat pengguna memilih file baru
  const handleFileChange = (event) => {
    const selected = event.target.files?.[0] ?? null;
    if (!selected) {
      setFile(null);
      return;
    }

    // Nama berekstensi ganda (mis. materi.jpg.pdf) selalu ditolak
    if (namaFileGanda(selected.name)) return tolakFile(PESAN_NAMA_GANDA);

    const extension = selected.name.split(".").pop()?.toLowerCase();
    if (!ALLOWED_EXTENSIONS.includes(extension)) return tolakFile(PESAN.format);
    if (selected.size > MAX_FILE_SIZE) return tolakFile(PESAN.ukuran);

    setFile(selected);
    setFileGagal(false);
    setErrors((current) => ({ ...current, file: undefined }));
  };

  // Periksa isi asli file (bukan hanya ekstensi namanya). true = lolos.
  // Ini pemeriksaan cepat di browser; backend tetap memeriksa lagi saat Simpan.
  const periksaIsi = async () => {
    setIsChecking(true);
    try {
      const extension = file.name.split(".").pop()?.toLowerCase();
      const sesuai = await isiFileSesuai(file, extension);
      if (!sesuai) {
        tolakFile(PESAN_FILE_PALSU);
        return false;
      }
      return true;
    } catch {
      // File tidak terbaca (mis. dihapus/dipindah setelah dipilih):
      // file TETAP dipilih, tombol muat ulang muncul.
      setErrors((current) => ({ ...current, file: PESAN.gagal }));
      setFileGagal(true);
      return false;
    } finally {
      setIsChecking(false);
    }
  };

  // Fungsi untuk menangani klik tombol "Lanjutkan" dan memeriksa file sebelum melanjutkan ke halaman konfirmasi
  const handleContinue = async (event) => {
    event.preventDefault();
    if (isChecking) return;

    const hasil = validasiForm(form, file);
    setErrors(hasil);
    if (Object.keys(hasil).length > 0) return;

    if (!(await periksaIsi())) return;
    navigate("/dashboard/materi/konfirmasi", { state: { form, file } });
  };

  // Tombol muat ulang: periksa ulang file yang sama tanpa memilih ulang.
  const cobaLagi = async () => {
    setErrors((current) => ({ ...current, file: undefined }));
    setFileGagal(false);
    await periksaIsi();
  };

  return (
    <DashboardLayout>
      <div style={{ width: "100%" }}>
        <form
          onSubmit={handleContinue}
          className="upload-main-card"
          noValidate
        >
          <div className="upload-header-inner">
            <div className="materi-header-left">
              <div className="materi-icon-bg" aria-hidden="true">
                <svg
                  width="40"
                  height="40"
                  viewBox="0 0 48 45"
                  fill="none"
                  xmlns="http://www.w3.org/2000/svg"
                >
                  <path
                    d="M23.9943 22.517V42.7793M29.6227 27.0198L23.9943 22.517L18.3659 27.0198M8.31131 16.0264C6.182 16.5622 4.32162 17.8571 3.07971 19.6678C1.83781 21.4785 1.29985 23.6805 1.56692 25.8598C1.83399 28.0392 2.88769 30.0461 4.53007 31.5034C6.17245 32.9607 8.29044 33.7681 10.4861 33.7739H12.7375"
                    strokeWidth="3"
                    strokeLinecap="round"
                    strokeLinejoin="round"
                    stroke="#1E6F9E"
                  />
                  <path
                    d="M32.6166 11.5711C31.8472 8.52409 29.9478 5.88362 27.3037 4.185C24.6596 2.48638 21.4685 1.85671 18.3773 2.42364C15.2862 2.99056 12.5262 4.71165 10.657 7.23803C8.78773 9.76441 7.94903 12.907 8.31092 16.0288C8.31092 16.0288 8.65538 18.0145 9.36005 19.1402"
                    strokeWidth="3"
                    strokeLinecap="round"
                    strokeLinejoin="round"
                    stroke="#1E6F9E"
                  />
                  <path
                    d="M35.2505 33.7741C36.84 33.773 38.4113 33.4353 39.861 32.7832C41.3106 32.1311 42.6057 31.1794 43.661 29.9907C44.7163 28.802 45.5078 27.4032 45.9836 25.8865C46.4594 24.3699 46.6085 22.7696 46.4212 21.1911C46.234 19.6127 45.7145 18.0917 44.8971 16.7285C44.0797 15.3652 42.9828 14.1905 41.6787 13.2817C40.3745 12.3729 38.8927 11.7507 37.3307 11.4558C35.7688 11.161 34.1621 11.2003 32.6164 11.5712L29.6221 12.3862"
                    strokeWidth="3"
                    strokeLinecap="round"
                    strokeLinejoin="round"
                    stroke="#1E6F9E"
                  />
                </svg>
              </div>
              <div className="materi-title">
                <h2>Upload Materi</h2>
                <p>Tambahkan materi baru untuk setiap mata kuliah.</p>
              </div>
            </div>
          </div>

          <div className="upload-stepper" aria-label="Langkah 1 dari 3">
            <div className="step-item active">
              <div className="step-circle">1</div>
            </div>
            <div className="step-line" />
            <div className="step-item">
              <div className="step-circle">2</div>
            </div>
            <div className="step-line" />
            <div className="step-item">
              <div className="step-circle">3</div>
            </div>
          </div>

          <div className="upload-form-content">
            <section className="upload-section">
              <h3 className="upload-section-title">1. Informasi Materi</h3>
              <p className="upload-section-desc">
                Lengkapi detail materi yang akan diunggah.
              </p>
              <div className="upload-box">
                <div className="upload-grid-2">
                  <div className="form-group">
                    <label htmlFor="semester">
                      Semester <span className="required">*</span>
                    </label>
                    <div
                      className={`filter-item${errors.semester ? " is-error" : ""}`}
                    >
                      <select
                        id="semester"
                        name="semester"
                        value={form.semester}
                        onChange={updateForm}
                        aria-invalid={Boolean(errors.semester)}
                      >
                        <option value="">Pilih semester</option>
                        {Array.from({ length: 8 }, (_, index) => index + 1).map(
                          (semester) => (
                            <option key={semester} value={semester}>
                              Semester {semester}
                            </option>
                          ),
                        )}
                      </select>
                    </div>
                    {errors.semester && (
                      <p className="upload-field-error" role="alert">
                        {errors.semester}
                      </p>
                    )}
                  </div>
                  <div className="form-group">
                    <label htmlFor="mataKuliah">
                      Mata Kuliah <span className="required">*</span>
                    </label>
                    <input
                      id="mataKuliah"
                      name="mataKuliah"
                      value={form.mataKuliah}
                      onChange={updateForm}
                      placeholder="Contoh: Struktur Data"
                      maxLength={100}
                      aria-invalid={Boolean(errors.mataKuliah)}
                      className={`input-text upload-input${errors.mataKuliah ? " is-error" : ""}`}
                    />
                    {errors.mataKuliah && (
                      <p className="upload-field-error" role="alert">
                        {errors.mataKuliah}
                      </p>
                    )}
                  </div>
                </div>
                <div className="form-group" style={{ marginTop: "1.5rem" }}>
                  <label htmlFor="judul">
                    Nama Materi <span className="required">*</span>
                  </label>
                  <input
                    id="judul"
                    name="judul"
                    value={form.judul}
                    onChange={updateForm}
                    placeholder="Contoh: Pengantar Manajemen Proyek"
                    maxLength={200}
                    aria-invalid={Boolean(errors.judul)}
                    className={`input-text upload-input${errors.judul ? " is-error" : ""}`}
                  />
                  {errors.judul && (
                    <p className="upload-field-error" role="alert">
                      {errors.judul}
                    </p>
                  )}
                </div>
                {/*
                <div className="form-group" style={{ marginTop: "1.5rem" }}>
                  <label htmlFor="deskripsi">Deskripsi</label>
                  <textarea
                    id="deskripsi"
                    name="deskripsi"
                    value={form.deskripsi}
                    onChange={updateForm}
                    placeholder="Keterangan singkat materi (opsional)"
                    maxLength={2000}
                    rows={4}
                    className="input-text upload-input"
                  />
                </div>
                */}
              </div>
            </section>

            <section className="upload-section" style={{ marginTop: "2rem" }}>
              <h3 className="upload-section-title">2. Upload File</h3>
              <p className="upload-section-desc">
                Pilih file materi yang akan diunggah.
              </p>
              <div className="upload-box">
                <div className="form-group">
                  <label htmlFor="file-upload">
                    File Materi <span className="required">*</span>
                  </label>
                  <div className="file-upload-wrapper">
                    <input
                      ref={fileInputRef}
                      type="file"
                      id="file-upload"
                      name="file"
                      accept=".pdf,.docx,.pptx"
                      onChange={handleFileChange}
                      style={{ display: "none" }}
                    />
                    <div
                      className={`file-input-display${errors.file ? " is-error" : ""}`}
                      aria-live="polite"
                    >
                      {file ? (
                        <span className="file-name">{file.name}</span>
                      ) : (
                        <span>Belum ada file yang dipilih...</span>
                      )}
                    </div>

                    {fileGagal && (
                      <button
                        type="button"
                        className={`btn-muat-ulang${isChecking ? " memuat" : ""}`}
                        onClick={cobaLagi}
                        disabled={isChecking}
                        aria-label="Periksa file lagi"
                      >
                        <svg
                          viewBox="0 0 24 24"
                          width="22"
                          height="22"
                          fill="none"
                          aria-hidden="true"
                        >
                          <path
                            d="M20 12a8 8 0 1 1-2.34-5.66M20 4v5h-5"
                            stroke="currentColor"
                            strokeWidth="2"
                            strokeLinecap="round"
                            strokeLinejoin="round"
                          />
                        </svg>
                      </button>
                    )}

                    <label htmlFor="file-upload" className="btn-pilih-file">
                      Pilih File
                    </label>
                  </div>
                  {errors.file && (
                    <p className="upload-field-error" role="alert">
                      {errors.file}
                    </p>
                  )}
                  <p className="file-hint">
                    Format: PDF, DOCX, PPTX | Maks. 10 MB
                  </p>
                </div>
              </div>
            </section>
          </div>

          <div className="upload-actions">
            <Link to="/dashboard/materi" className="btn-kembali">
              Batal
            </Link>
            <button
              type="submit"
              className="btn-lanjutkan"
              disabled={isChecking}
            >
              {isChecking ? "Memeriksa file..." : "Lanjutkan"}
            </button>
          </div>
        </form>
      </div>
    </DashboardLayout>
  );
}