import { useEffect, useId } from 'react';
import { createPortal } from 'react-dom';

// Pop up dasar untuk halaman auth: latar blur, kartu putih, tombol X.
// Ditutup lewat tombol X, tombol Esc, atau klik di luar kartu.
export default function AuthModal({
  onClose,
  title,
  children,
  closable = true,
}) {
  const titleId = useId();

  useEffect(() => {
    function handleKeyDown(event) {
      if (event.key === 'Escape' && closable) onClose?.();
    }

    document.addEventListener('keydown', handleKeyDown);

    // Kunci scroll halaman selama pop up terbuka.
    const overflowAwal = document.body.style.overflow;
    document.body.style.overflow = 'hidden';

    return () => {
      document.removeEventListener('keydown', handleKeyDown);
      document.body.style.overflow = overflowAwal;
    };
  }, [onClose, closable]);

  return createPortal(
    <div
      className="auth-modal-overlay"
      onMouseDown={(event) => {
        if (closable && event.target === event.currentTarget) onClose?.();
      }}
    >
      <div
        className="auth-modal"
        role="dialog"
        aria-modal="true"
        aria-labelledby={titleId}
      >
        {closable && (
          <button
            type="button"
            className="auth-modal-close"
            onClick={onClose}
            aria-label="Tutup"
          >
            <svg viewBox="0 0 24 24" width="24" height="24" aria-hidden="true">
              <path
                d="M5 5l14 14M19 5L5 19"
                fill="none"
                stroke="currentColor"
                strokeWidth="2.4"
                strokeLinecap="round"
              />
            </svg>
          </button>
        )}

        <h2 id={titleId} className="auth-modal-title">
          {title}
        </h2>

        {children}
      </div>
    </div>,
    document.body,
  );
}

// Gambar maskot. Jika file belum ada di public/assets/forgot/, gambar
// disembunyikan supaya tata letak pop up tetap rapi.
export function Maskot({ file }) {
  return (
    <img
      className="auth-modal-maskot"
      src={`/assets/forgot/${file}`}
      alt=""
      onError={(event) => {
        event.currentTarget.style.display = 'none';
      }}
    />
  );
}
