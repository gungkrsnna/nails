import { useEffect, useState } from 'react';
import { api } from './api';
import Modal from './Modal';
import { CalendarLinkBox } from './CalendarSync';
import { confirmDialog } from './ConfirmDialog';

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
          <input value={form.name} onChange={set('name')} required placeholder="Contoh: Sinta" />
        </label>
        <label>
          Username (untuk login)
          <input
            value={form.username}
            onChange={set('username')}
            required
            disabled={editing}
            autoCapitalize="none"
            autoCorrect="off"
            spellCheck={false}
            placeholder="huruf kecil tanpa spasi"
          />
        </label>
        <label>
          {editing ? 'Password baru (kosongkan jika tidak diganti)' : 'Password'}
          <input
            type="text"
            value={form.password}
            onChange={set('password')}
            required={!editing}
            minLength={6}
            autoComplete="off"
            autoCapitalize="none"
            autoCorrect="off"
            spellCheck={false}
            placeholder="minimal 6 karakter"
          />
        </label>
        {editing && (
          <label className="check">
            <input type="checkbox" checked={form.active} onChange={set('active')} /> Aktif (bisa login & dijadwalkan)
          </label>
        )}
        <div className="form-actions sticky">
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
  const [calendarFor, setCalendarFor] = useState(null);
  const [error, setError] = useState('');

  const load = () => api('/artists').then(setArtists).catch((e) => setError(e.message));
  useEffect(() => {
    load();
  }, []);

  const remove = async (a) => {
    const ok = await confirmDialog({
      title: `Hapus ${a.name}?`,
      message: 'Semua jadwal miliknya juga akan terhapus. Jika ingin menyimpan riwayat, nonaktifkan saja lewat tombol Ubah.',
      confirmText: 'Ya, hapus',
      danger: true,
    });
    if (!ok) return;
    try {
      await api(`/artists/${a.id}`, { method: 'DELETE' });
      load();
    } catch (e) {
      setError(e.message);
    }
  };

  return (
    <div>
      <div className="page-head">
        <div>
          <h1>Nail Artist</h1>
          <p className="muted">{artists.length} orang terdaftar</p>
        </div>
        <button className="btn btn-primary" onClick={() => setEditing({})}>
          + Tambah
        </button>
      </div>
      {error && <div className="alert">{error}</div>}
      {artists.length === 0 ? (
        <div className="empty">Belum ada nail artist.</div>
      ) : (
        <div className="artist-list">
          {artists.map((a) => (
            <div key={a.id} className="artist-card">
              <span className="avatar">{a.name.charAt(0).toUpperCase()}</span>
              <div className="artist-info">
                <div className="artist-name">{a.name}</div>
                <div className="muted">@{a.username}</div>
              </div>
              <span className={a.active ? 'badge badge-selesai' : 'badge badge-batal'}>
                {a.active ? 'Aktif' : 'Nonaktif'}
              </span>
              <div className="artist-actions">
                <button className="btn btn-sm btn-ghost" onClick={() => setEditing(a)}>
                  Ubah
                </button>
                <button className="btn btn-sm btn-ghost" onClick={() => setCalendarFor(a)}>
                  Kalender
                </button>
                <button className="btn btn-sm btn-danger-ghost" onClick={() => remove(a)}>
                  Hapus
                </button>
              </div>
            </div>
          ))}
        </div>
      )}
      {calendarFor && (
        <Modal title={`Kalender HP – ${calendarFor.name}`} onClose={() => setCalendarFor(null)}>
          <p className="muted modal-intro">
            Buka halaman ini di HP {calendarFor.name}, atau ketuk <strong>Bagikan</strong> / <strong>Salin link</strong> lalu kirim
            lewat WhatsApp. Panduan lengkap ada di menu ☰ → Kalender HP.
          </p>
          <CalendarLinkBox endpoint={`/artists/${calendarFor.id}/calendar`} name={calendarFor.name} />
        </Modal>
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
