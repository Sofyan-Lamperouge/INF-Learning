
// Komponen reusable untuk fitur yang belum dirilis.

import './ComingSoon.css';

export default function ComingSoon({
  judul = 'Coming Soon',
  pesan = 'Fitur ini sedang dalam tahap pengembangan dan akan segera tersedia.',
  compact = false,
  className = '',
}) {
  return (
    <div
      className={[
        'coming-soon',
        compact ? 'coming-soon--compact' : '',
        className,
      ].filter(Boolean).join(' ')}
    >
      <div className="coming-soon-icon" aria-hidden="true">
        <svg
          xmlns="http://www.w3.org/2000/svg"
          width="32"
          height="32"
          viewBox="0 0 24 24"
          fill="none"
          stroke="currentColor"
          strokeWidth="1.7"
          strokeLinecap="round"
          strokeLinejoin="round"
        >
          <circle cx="12" cy="12" r="9" />
          <path d="M12 7v5l3 2" />
        </svg>
      </div>

      <span className="coming-soon-badge">
        Segera Hadir
      </span>

      <h3 className="coming-soon-title">
        {judul}
      </h3>

      <p className="coming-soon-message">
        {pesan}
      </p>
    </div>
  );
}
