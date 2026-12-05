import { useEffect, useRef, useState } from 'react';

export default function FilterSelect({
  value,          // nilai terpilih ('' = belum memilih)
  onChange,       // dipanggil dengan nilai baru
  options,        // [{ value, label }]
  placeholder,    // teks saat belum memilih, mis. "Semester"
  semuaLabel,     // teks opsi pertama untuk mengosongkan filter
}) {
  const [open, setOpen] = useState(false);
  const ref = useRef(null);

  // Opsi yang sedang terpilih (dibandingkan sebagai teks agar "3" dan 3 dianggap sama)
  const terpilih = options.find((o) => String(o.value) === String(value));

  // Tutup menu saat klik di luar atau menekan Escape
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

  function pilih(nilai) {
    setOpen(false);
    if (String(nilai) !== String(value)) onChange(nilai);
  }

  return (
    <div className="fs" ref={ref}>
      <button
        type="button"
        className={`fs-trigger${open ? ' terbuka' : ''}`}
        aria-haspopup="listbox"
        aria-expanded={open}
        onClick={() => setOpen((v) => !v)}
      >
        {/* Nama panjang dipotong "..." dan nama lengkap muncul sebagai tooltip */}
        <span className="fs-teks" title={terpilih?.label}>
          {terpilih ? terpilih.label : placeholder}
        </span>
        <svg
          className="fs-chevron"
          width="20"
          height="20"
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
        <ul className="fs-menu" role="listbox">
          <li>
            <button
              type="button"
              role="option"
              aria-selected={!terpilih}
              className={`fs-opsi${!terpilih ? ' aktif' : ''}`}
              onClick={() => pilih('')}
            >
              {semuaLabel || placeholder}
            </button>
          </li>
          {options.map((o) => (
            <li key={o.value}>
              <button
                type="button"
                role="option"
                aria-selected={String(o.value) === String(value)}
                className={`fs-opsi${String(o.value) === String(value) ? ' aktif' : ''}`}
                title={o.label}
                onClick={() => pilih(o.value)}
              >
                {o.label}
              </button>
            </li>
          ))}
        </ul>
      )}
    </div>
  );
}