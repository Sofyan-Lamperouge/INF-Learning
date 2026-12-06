// src/components/mahasiswa/AngkatanSelect.jsx
// Dropdown angkatan kustom (menggantikan <select> bawaan browser) supaya tampilannya
// sama dengan dropdown Status: kartu putih membulat, item terpilih disorot, daftar bisa digulir.
// Memakai kelas CSS .mahasiswa-status-trigger / -menu / -option yang sudah ada di global.css.

import { useEffect, useRef, useState } from 'react';

function PanahBawah() {
  return (
    <svg viewBox="0 0 24 24" fill="none" aria-hidden="true">
      <path d="M6 9l6 6 6-6" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" />
    </svg>
  );
}

export default function AngkatanSelect({
  id,
  value,
  options,
  onChange,
  placeholder = 'Pilih angkatan',
  invalid = false,
}) {
  const [open, setOpen] = useState(false);
  const wrapRef = useRef(null);
  const menuRef = useRef(null);

  // Tutup saat klik di luar atau tekan Escape
  useEffect(() => {
    if (!open) return undefined;
    function klikLuar(e) {
      if (wrapRef.current && !wrapRef.current.contains(e.target)) setOpen(false);
    }
    function tombol(e) {
      if (e.key === 'Escape') {
        e.stopPropagation();
        setOpen(false);
      }
    }
    document.addEventListener('mousedown', klikLuar);
    document.addEventListener('keydown', tombol, true);
    return () => {
      document.removeEventListener('mousedown', klikLuar);
      document.removeEventListener('keydown', tombol, true);
    };
  }, [open]);

  // Saat dibuka, gulirkan ke item yang terpilih
  useEffect(() => {
    if (!open || !menuRef.current) return;
    const aktif = menuRef.current.querySelector('[aria-selected="true"]');
    if (aktif) aktif.scrollIntoView({ block: 'nearest' });
  }, [open]);

  function pilih(tahun) {
    onChange(String(tahun));
    setOpen(false);
  }

  return (
    <div className="mahasiswa-status-select" ref={wrapRef}>
      <button
        type="button"
        id={id}
        className={`mahasiswa-status-trigger${value ? '' : ' is-placeholder'}`}
        aria-haspopup="listbox"
        aria-expanded={open}
        aria-invalid={invalid}
        onClick={() => setOpen((o) => !o)}
      >
        <span className="angkatan-nilai">{value || placeholder}</span>
        <PanahBawah />
      </button>

      {open && (
        <ul className="mahasiswa-status-menu angkatan-menu" role="listbox" ref={menuRef}>
          {options.map((tahun) => (
            <li key={tahun} role="presentation">
              <button
                type="button"
                role="option"
                aria-selected={String(tahun) === String(value)}
                className="mahasiswa-status-option"
                onClick={() => pilih(tahun)}
              >
                {tahun}
              </button>
            </li>
          ))}
        </ul>
      )}
    </div>
  );
}