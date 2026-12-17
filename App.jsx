import { useEffect, useState } from 'react';
import logo from './logo.png';
import { api, getToken, setToken } from './api';
import Login from './Login';
import Schedule from './Schedule';
import Artists from './Artists';
import Account from './Account';
import CalendarSync from './CalendarSync';
import Reports from './Reports';
import { IconMenu, IconCalendar, IconUsers, IconUser, IconLogout, IconClose, IconBell, IconChart } from './Icons';

export default function App() {
  const [user, setUser] = useState(null);
  const [checking, setChecking] = useState(!!getToken());
  const [page, setPage] = useState('jadwal');
  const [menuOpen, setMenuOpen] = useState(false);

  useEffect(() => {
    if (getToken()) {
      api('/auth/me')
        .then((d) => setUser(d.user))
        .catch(() => setToken(null))
        .finally(() => setChecking(false));
    }
    const onExpired = () => setUser(null);
    window.addEventListener('auth-expired', onExpired);
    return () => window.removeEventListener('auth-expired', onExpired);
  }, []);

  useEffect(() => {
    document.body.style.overflow = menuOpen ? 'hidden' : '';
  }, [menuOpen]);

  useEffect(() => {
    window.scrollTo(0, 0);
  }, [user]);

  const logout = () => {
    setToken(null);
    setUser(null);
    setPage('jadwal');
    setMenuOpen(false);
  };

  if (checking) return <div className="center-screen">Memuat…</div>;
  if (!user)
    return (
      <Login
        onLogin={(u) => {
          setUser(u);
          setPage('jadwal');
          // kembali ke paling atas setelah login (keyboard HP sering menggeser posisi)
          requestAnimationFrame(() => window.scrollTo(0, 0));
        }}
      />
    );

  const isAdmin = user.role === 'admin';
  const pages = [
    { id: 'jadwal', label: isAdmin ? 'Jadwal' : 'Jadwal Saya', icon: IconCalendar },
    ...(user.can_view_reports ? [{ id: 'laporan', label: 'Laporan', icon: IconChart }] : []),
    ...(isAdmin ? [{ id: 'artist', label: 'Nail Artist', icon: IconUsers }] : []),
    { id: 'kalender', label: 'Kalender HP', icon: IconBell },
    { id: 'akun', label: 'Akun & Password', icon: IconUser },
  ];
  const current = pages.find((p) => p.id === page);

  const go = (id) => {
    setPage(id);
    setMenuOpen(false);
    window.scrollTo(0, 0);
  };

  return (
    <div className="app">
      <header className="topbar">
        <button className="icon-btn menu-btn" onClick={() => setMenuOpen(true)} aria-label="Buka menu">
          <IconMenu width="24" height="24" />
        </button>
        <div className="brand">
          <img className="brand-logo" src={logo} alt="" />
          <span className="brand-name">Zortea Studio</span>
        </div>
        <span className="page-title">{current?.label}</span>
      </header>

      {/* Menu samping (hamburger) */}
      <div className={menuOpen ? 'drawer-backdrop open' : 'drawer-backdrop'} onClick={() => setMenuOpen(false)} />
      <aside className={menuOpen ? 'drawer open' : 'drawer'} aria-hidden={!menuOpen}>
        <div className="drawer-head">
          <img className="drawer-logo" src={logo} alt="Zortea Studio" />
          <button className="icon-btn" onClick={() => setMenuOpen(false)} aria-label="Tutup menu">
            <IconClose width="22" height="22" />
          </button>
        </div>

        <div className="profile">
          <span className="avatar">{user.name.charAt(0).toUpperCase()}</span>
          <div>
            <div className="profile-name">{user.name}</div>
            <div className="profile-meta">
              @{user.username} · {isAdmin ? 'Admin' : 'Nail Artist'}
            </div>
          </div>
        </div>

        <nav className="drawer-nav">
          {pages.map((p) => {
            const Icon = p.icon;
            return (
              <button key={p.id} className={page === p.id ? 'nav-item active' : 'nav-item'} onClick={() => go(p.id)}>
                <Icon /> {p.label}
              </button>
            );
          })}
        </nav>

        <button className="nav-item logout" onClick={logout}>
          <IconLogout /> Keluar
        </button>
      </aside>

      <main className="content">
        {page === 'jadwal' && <Schedule user={user} />}
        {page === 'artist' && isAdmin && <Artists />}
        {page === 'laporan' && user.can_view_reports && <Reports />}
        {page === 'kalender' && <CalendarSync user={user} />}
        {page === 'akun' && <Account user={user} />}
      </main>
    </div>
  );
}
