// src/components/student/StudentTopBar.jsx
// Top bar mahasiswa: logo | menu (Beranda, Materi, Kuis) | kartu pengguna.
// Layar <= 1000px (termasuk saat browser di-zoom besar): menu jadi dropdown lewat tombol garis tiga.

import { useEffect, useRef, useState } from 'react';
import { Link, NavLink, useLocation, useNavigate } from 'react-router-dom';
import { useAuth } from '../../hooks/useAuth.js';
import { ChevronDownIcon } from './StudentIcons.jsx';
import BantuanModal from './bantuan/BantuanModal.jsx';
import { InfoIcon, UsersIcon, LogoutDoorIcon } from './bantuan/BantuanIcons.jsx';

const NAV_ITEMS = [
  { to: '/beranda', label: 'Beranda' },
  { to: '/materi', label: 'Materi' },
  { to: '/kuis', label: 'Kuis' },
];

// Ikon garis tiga / silang (inline SVG)
function BurgerIcon({ terbuka }) {
  return (
    <svg width="24" height="24" viewBox="0 0 24 24" fill="none" aria-hidden="true">
      {terbuka ? (
        <path d="M6 6l12 12M18 6L6 18" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" />
      ) : (
        <path d="M4 7h16M4 12h16M4 17h16" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" />
      )}
    </svg>
  );
}

export default function StudentTopBar() {
  const navigate = useNavigate();
  const { pathname } = useLocation();
  const [fotoRusak, setFotoRusak] = useState(false);
  const { user, logout } = useAuth();
  const [menuOpen, setMenuOpen] = useState(false);
  const [navOpen, setNavOpen] = useState(false);
  const [bantuanOpen, setBantuanOpen] = useState(false);
  const userRef = useRef(null);
  const navRef = useRef(null);
  const burgerRef = useRef(null);

  // Pindah halaman -> dropdown menu ditutup.
  useEffect(() => {
    setNavOpen(false);
  }, [pathname]);

  // Tutup dropdown saat klik di luar atau tekan Escape.
  useEffect(() => {
    function handleClickOutside(event) {
      if (userRef.current && !userRef.current.contains(event.target)) {
        setMenuOpen(false);
      }
      if (
        navRef.current &&
        !navRef.current.contains(event.target) &&
        burgerRef.current &&
        !burgerRef.current.contains(event.target)
      ) {
        setNavOpen(false);
      }
    }
    function handleKeyDown(event) {
      if (event.key === 'Escape') {
        setMenuOpen(false);
        setNavOpen(false);
      }
    }

    document.addEventListener('mousedown', handleClickOutside);
    document.addEventListener('keydown', handleKeyDown);
    return () => {
      document.removeEventListener('mousedown', handleClickOutside);
      document.removeEventListener('keydown', handleKeyDown);
    };
  }, []);

  function handleLogout() {
    logout();
    navigate('/', { replace: true });
  }

  const nama = user?.nama || 'Mahasiswa';
  const inisial = nama.trim().charAt(0).toUpperCase();

  return (
    <header className="sd-topbar">
      <Link to="/beranda" className="sd-logo">
        INF<span>orm</span>
      </Link>

      <nav
        id="sd-nav-menu"
        ref={navRef}
        className={`sd-nav${navOpen ? ' is-open' : ''}`}
        aria-label="Menu utama"
      >
        {NAV_ITEMS.map((item) => (
          <NavLink
            key={item.to}
            to={item.to}
            end
            className={({ isActive }) =>
              isActive || (item.to === '/beranda' && pathname === '/profil') ? 'active' : undefined
            }
          >
            {item.label}
          </NavLink>
        ))}
      </nav>

      <div className="sd-user" ref={userRef}>
        <button
          type="button"
          className="sd-user-button"
          aria-haspopup="menu"
          aria-expanded={menuOpen}
          onClick={() => {
            setMenuOpen((open) => !open);
            setNavOpen(false);
          }}
        >
          <span className="sd-avatar" aria-hidden="true">
            {user?.foto_url && !fotoRusak ? (
              <img src={user.foto_url} alt="" onError={() => setFotoRusak(true)} />
            ) : (
              inisial
            )}
          </span>

          <span className="sd-user-info">
            <span className="sd-user-name">{nama}</span>
            <span className="sd-user-role">Mahasiswa</span>
          </span>

          <ChevronDownIcon
            className={`sd-user-chevron${menuOpen ? ' is-open' : ''}`}
          />
        </button>

        {menuOpen && (
          <div className="sd-user-menu" role="menu">
            <Link
              to="/profil"
              role="menuitem"
              className="sd-user-menu-item netral"
              onClick={() => setMenuOpen(false)}
            >
              <UsersIcon />
              Profil
            </Link>
            <button
              type="button"
              role="menuitem"
              className="sd-user-menu-item netral"
              onClick={() => {
                setMenuOpen(false);
                setBantuanOpen(true);
              }}
            >
              <InfoIcon />
              Bantuan
            </button>
            <button
              type="button"
              role="menuitem"
              className="sd-user-menu-item"
              onClick={handleLogout}
            >
              <LogoutDoorIcon />
              Keluar
            </button>
          </div>
        )}
      </div>

      {/* Tombol garis tiga: hanya tampil di layar <= 1000px (diatur di CSS) */}
      <button
        type="button"
        ref={burgerRef}
        className="sd-burger"
        aria-label={navOpen ? 'Tutup menu' : 'Buka menu'}
        aria-expanded={navOpen}
        aria-controls="sd-nav-menu"
        onClick={() => {
          setNavOpen((open) => !open);
          setMenuOpen(false);
        }}
      >
        <BurgerIcon terbuka={navOpen} />
      </button>

      {bantuanOpen && <BantuanModal onTutup={() => setBantuanOpen(false)} />}
    </header>
  );
}