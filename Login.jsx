import { useState } from 'react';
import logo from './logo.png';
import { api, setToken } from './api';
import { IconUser, IconLock, IconEye, IconEyeOff } from './Icons';

export default function Login({ onLogin }) {
  const [username, setUsername] = useState('');
  const [password, setPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(false);

  const submit = async (e) => {
    e.preventDefault();
    setError('');
    setLoading(true);
    try {
      const d = await api('/auth/login', {
        method: 'POST',
        body: { username: username.trim(), password },
      });
      setToken(d.token);
      onLogin(d.user);
    } catch (err) {
      setError(err.message);
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="login-page">
      <div className="login-hero">
        <img className="login-logo" src={logo} alt="Zortea Studio" />
      </div>

      <form className="login-card" onSubmit={submit} noValidate>
        <div className="login-title">
          <h1>Selamat datang</h1>
          <p className="muted">Masuk untuk melihat dan mengatur jadwal</p>
        </div>

        {error && (
          <div className="alert" role="alert">
            {error}
          </div>
        )}

        <div className="field">
          <label htmlFor="login-username">Username</label>
          <div className="input-icon">
            <IconUser className="input-icon-left" />
            <input
              id="login-username"
              value={username}
              onChange={(e) => setUsername(e.target.value)}
              autoComplete="username"
              autoCapitalize="none"
              autoCorrect="off"
              spellCheck={false}
              enterKeyHint="next"
              placeholder="Masukkan username"
              required
            />
          </div>
        </div>

        <div className="field">
          <label htmlFor="login-password">Password</label>
          <div className="input-icon">
            <IconLock className="input-icon-left" />
            <input
              id="login-password"
              type={showPassword ? 'text' : 'password'}
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              autoComplete="current-password"
              autoCapitalize="none"
              autoCorrect="off"
              spellCheck={false}
              enterKeyHint="go"
              placeholder="Masukkan password"
              required
            />
            <button
              type="button"
              className="input-icon-right"
              onClick={() => setShowPassword((s) => !s)}
              aria-label={showPassword ? 'Sembunyikan password' : 'Tampilkan password'}
              aria-pressed={showPassword}
            >
              {showPassword ? <IconEyeOff /> : <IconEye />}
            </button>
          </div>
        </div>

        <button className="btn btn-primary btn-block btn-lg" disabled={loading || !username || !password}>
          {loading ? <span className="spinner" aria-hidden="true" /> : null}
          {loading ? 'Memproses…' : 'Masuk'}
        </button>

        <p className="login-help">Lupa password? Hubungi admin Zortea Studio.</p>
      </form>

      <p className="login-footer">© {new Date().getFullYear()} Zortea Studio · Nail Salon</p>
    </div>
  );
}
