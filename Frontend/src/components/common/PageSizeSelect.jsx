import { useEffect, useRef, useState } from 'react';

const OPSI_DEFAULT = [5, 10, 50, 100];

export default function PageSizeSelect({
  value,
  onChange,
  options = OPSI_DEFAULT,
  disabled = false,
}) {
  const [open, setOpen] = useState(false);
  const ref = useRef(null);

  // Tutup saat klik di luar atau menekan Escape
  useEffect(() => {
    if (!open) return undefined;

    const klikLuar = (e) => {
      if (ref.current && !ref.current.contains(e.target)) setOpen(false);
    };
    const tekanEsc = (e) => {
      if (e.key === 'Escape') setOpen(false);
    };

    document.addEventListener('mousedown', klikLuar);
    document.addEventListener('keydown', tekanEsc);
    return () => {
      document.removeEventListener('mousedown', klikLuar);
      document.removeEventListener('keydown', tekanEsc);
    };
  }, [open]);

  function pilih(n) {
    setOpen(false);
    if (n !== value) onChange(n);
  }

  return (
    <div className="page-size" ref={ref}>
      <span className="page-size-label">Baris per halaman</span>

      <div className="page-size-dropdown">
        <button
          type="button"
          className={`page-size-trigger${open ? ' terbuka' : ''}`}
          aria-haspopup="listbox"
          aria-expanded={open}
          aria-label="Jumlah baris per halaman"
          disabled={disabled}
          onClick={() => setOpen((v) => !v)}
        >
          <span>{value}</span>
          <svg
            className="page-size-chevron"
            width="16"
            height="16"
            viewBox="0 0 24 24"
            fill="none"
            stroke="currentColor"
            strokeWidth="2"
            strokeLinecap="round"
            strokeLinejoin="round"
            aria-hidden="true"
          >
            <path d="m6 9 6 6 6-6" />
          </svg>
        </button>

        {open && (
          <ul className="page-size-menu" role="listbox">
            {options.map((n) => (
              <li key={n}>
                <button
                  type="button"
                  role="option"
                  aria-selected={n === value}
                  className={`page-size-opsi${n === value ? ' aktif' : ''}`}
                  onClick={() => pilih(n)}
                >
                  {n}
                </button>
              </li>
            ))}
          </ul>
        )}
      </div>
    </div>
  );
}