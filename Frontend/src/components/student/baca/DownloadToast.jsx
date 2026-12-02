// src/components/student/baca/DownloadToast.jsx
import { CheckIcon, CrossIcon, CloseIcon } from './BacaIcons.jsx';

export default function DownloadToast({ status, info, pesan, onTutup }) {
  const memuat = status === 'downloading';
  const ok = status === 'success';
  if (!memuat && !ok && status !== 'error') return null;

  const kelas = memuat ? 'bm-toast-loading' : ok ? 'bm-toast-ok' : 'bm-toast-gagal';

  return (
    <div
      className={`bm-toast ${kelas}`}
      role={memuat || ok ? 'status' : 'alert'}
      aria-live={memuat ? 'polite' : undefined}
    >
      <span className="bm-toast-bar" />
      <span className="bm-toast-ikon">
        {memuat ? (
          <span className="bm-toast-spin" aria-hidden="true" />
        ) : ok ? (
          <CheckIcon />
        ) : (
          <CrossIcon />
        )}
      </span>

      <div className="bm-toast-teks">
        <strong>
          {memuat ? 'Sedang Mengunduh...' : ok ? 'File Berhasil Diunduh!' : 'Unduh Gagal'}
        </strong>
        <span>
          {memuat
            ? 'Mohon tunggu, jangan tutup halaman ini.'
            : ok
              ? `${info?.nama || ''}${info?.ukuran ? ` (${info.ukuran})` : ''}`
              : pesan || 'Terjadi kesalahan. Silakan coba lagi.'}
        </span>
      </div>

      {!memuat && (
        <button type="button" className="bm-toast-tutup" onClick={onTutup} aria-label="Tutup">
          <CloseIcon />
        </button>
      )}
    </div>
  );
}