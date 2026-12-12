import { useEffect, useState } from 'react';
import logo from './logo.png';
import { api, getToken, setToken } from './api';
import Login from './Login';
import Schedule from './Schedule';
import Artists from './Artists';
import Account from './Account';

export default function App() {
  const [user, setUser] = useState(null);
  const [checking, setChecking] = useState(!!getToken());
  const [tab, setTab] = useState('jadwal');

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

  const logout = () => {
    setToken(null);
    setUser(null);
    setTab('jadwal');
  };

  if (checking) return <div className="center-screen">Memuat…</div>;
  if (!user) return <Login onLogin={(u) => setUser(u)} />;

  const isAdmin = user.role === 'admin';
  const tabs = [
    { id: 'jadwal', label: isAdmin ? 'Jadwal' : 'Jadwal Saya' },
    ...(isAdmin ? [{ id: 'artist', label: 'Nail Artist' }] : []),
    { id: 'akun', label: 'Akun' },
  ];

  return (
    <div className="app">
      <header className="topbar">
        <div className="brand">
          <img className="brand-logo" src={logo} alt="" /> Zortea Studio
        </div>
        <nav className="tabs">
          {tabs.map((t) => (
            <button key={t.id} className={tab === t.id ? 'tab active' : 'tab'} onClick={() => setTab(t.id)}>
              {t.label}
            </button>
          ))}
        </nav>
        <div className="user-box">
          <span className="user-name">
            {user.name} <small>({isAdmin ? 'Admin' : 'Nail Artist'})</small>
          </span>
          <button className="btn btn-ghost btn-sm" onClick={logout}>
            Keluar
          </button>
        </div>
      </header>

      <main className="content">
        {tab === 'jadwal' && <Schedule user={user} />}
        {tab === 'artist' && isAdmin && <Artists />}
        {tab === 'akun' && <Account user={user} />}
      </main>
    </div>
  );
}
