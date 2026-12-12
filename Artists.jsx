import { useEffect, useState } from 'react';
import { api } from './api';
import Modal from './Modal';

function ArtistForm({ artist, onClose, onSaved }) {
  const editing = !!artist?.id;
  const [form, setForm] = useState({
    name: artist?.name || '',
    username: artist?.username || '',
    password: '',
    active: artist?.active ?? true,
  });
  const [error, setError] = useState('');
  const [saving, setSaving] = useState(false);
  const set = (k) => (e) => setForm((f) => ({ ...f, [k]: e.target.type === 'checkbox' ? e.target.checked : e.target.value }));

  const submit = async (e) => {
    e.preventDefault();
    setError('');
    setSaving(true);
    try {
      if (editing) {
        const body = { name: form.name, active: form.active };
        if (form.password) body.password = form.password;
        await api(`/artists/${artist.id}`, { method: 'PUT', body });
      } else {
        await api('/artists', { method: 'POST', body: form });
      }
      onSaved();
    } catch (err) {
      setError(err.message);
    } finally {
      setSaving(false);
    }
  };

  return (
    <Modal title={editing ? 'Ubah Nail Artist' : 'Tambah Nail Artist'} onClose={onClose}>
      <form className="form" onSubmit={submit}>
        {error && <div className="alert">{error}</div>}
        <label>
          Nama
          <input value={form.name} onChange={set('name')} required autoFocus />
        </label>
        <label>
          Username (untuk login)
          <input value={form.username} onChange={set('username')} required disabled={editing} />
        </label>
        <label>
          {editing ? 'Password baru (kosongkan jika tidak diganti)' : 'Password'}
          <input type="text" value={form.password} onChange={set('password')} required={!editing} minLength={6} />
        </label>
        {editing && (
          <label className="check">
            <input type="checkbox" checked={form.active} onChange={set('active')} /> Aktif (bisa login & dijadwalkan)
          </label>
        )}
        <div className="form-actions">
          <span className="spacer" />
          <button type="button" className="btn btn-ghost" onClick={onClose}>
            Batal
          </button>
          <button className="btn btn-primary" disabled={saving}>
            {saving ? 'Menyimpan…' : 'Simpan'}
          </button>
        </div>
      </form>
    </Modal>
  );
}

export default function Artists() {
  const [artists, setArtists] = useState([]);
  const [editing, setEditing] = useState(null);
  const [error, setError] = useState('');

  const load = () => api('/artists').then(setArtists).catch((e) => setError(e.message));
  useEffect(() => {
    load();
  }, []);

  const remove = async (a) => {
    if (!window.confirm(`Hapus ${a.name}? Semua jadwal miliknya juga akan terhapus.\nTip: nonaktifkan saja jika ingin menyimpan riwayat.`)) return;
    try {
      await api(`/artists/${a.id}`, { method: 'DELETE' });
      load();
    } catch (e) {
      setError(e.message);
    }
  };

  return (
    <div>
      <div className="toolbar">
        <h2>Nail Artist</h2>
        <span className="spacer" />
        <button className="btn btn-primary" onClick={() => setEditing({})}>
          + Tambah Nail Artist
        </button>
      </div>
      {error && <div className="alert">{error}</div>}
      {artists.length === 0 ? (
        <div className="empty">Belum ada nail artist.</div>
      ) : (
        <div className="table-wrap">
          <table className="table">
            <thead>
              <tr>
                <th>Nama</th>
                <th>Username</th>
                <th>Status</th>
                <th />
              </tr>
            </thead>
            <tbody>
              {artists.map((a) => (
                <tr key={a.id}>
                  <td>{a.name}</td>
                  <td className="muted">{a.username}</td>
                  <td>
                    <span className={a.active ? 'badge badge-selesai' : 'badge badge-batal'}>
                      {a.active ? 'Aktif' : 'Nonaktif'}
                    </span>
                  </td>
                  <td className="actions">
                    <div className="actions-inner">
                    <button className="btn btn-sm btn-ghost" onClick={() => setEditing(a)}>
                      Ubah
                    </button>
                    <button className="btn btn-sm btn-danger-ghost" onClick={() => remove(a)}>
                      Hapus
                    </button>
                    </div>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
      {editing && (
        <ArtistForm
          artist={editing}
          onClose={() => setEditing(null)}
          onSaved={() => {
            setEditing(null);
            load();
          }}
        />
      )}
    </div>
  );
}
