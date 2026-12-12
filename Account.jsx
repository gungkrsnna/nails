import { useState } from 'react';
import { api } from './api';

export default function Account({ user }) {
  const [oldPassword, setOld] = useState('');
  const [newPassword, setNew] = useState('');
  const [confirm, setConfirm] = useState('');
  const [msg, setMsg] = useState(null);
  const [saving, setSaving] = useState(false);

  const submit = async (e) => {
    e.preventDefault();
    setMsg(null);
    if (newPassword !== confirm) return setMsg({ err: true, text: 'Konfirmasi password tidak sama' });
    setSaving(true);
    try {
      await api('/auth/password', { method: 'PUT', body: { oldPassword, newPassword } });
      setMsg({ err: false, text: 'Password berhasil diganti' });
      setOld('');
      setNew('');
      setConfirm('');
    } catch (err) {
      setMsg({ err: true, text: err.message });
    } finally {
      setSaving(false);
    }
  };

  return (
    <div className="card narrow">
      <div className="profile flat">
        <span className="avatar">{user.name.charAt(0).toUpperCase()}</span>
        <div>
          <div className="profile-name">{user.name}</div>
          <div className="profile-meta">
            @{user.username} · {user.role === 'admin' ? 'Admin' : 'Nail Artist'}
          </div>
        </div>
      </div>
      <form className="form" onSubmit={submit}>
        <h3>Ganti password</h3>
        {msg && <div className={msg.err ? 'alert' : 'alert alert-ok'}>{msg.text}</div>}
        <label>
          Password lama
          <input type="password" value={oldPassword} onChange={(e) => setOld(e.target.value)} required />
        </label>
        <label>
          Password baru
          <input type="password" value={newPassword} onChange={(e) => setNew(e.target.value)} required minLength={6} />
        </label>
        <label>
          Ulangi password baru
          <input type="password" value={confirm} onChange={(e) => setConfirm(e.target.value)} required />
        </label>
        <div className="form-actions">
          <span className="spacer" />
          <button className="btn btn-primary" disabled={saving}>
            {saving ? 'Menyimpan…' : 'Simpan password'}
          </button>
        </div>
      </form>
    </div>
  );
}
