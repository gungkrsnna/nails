import { useState } from 'react';
import { api } from './api';
import Modal from './Modal';

// Daftar treatment untuk saran isian. Silakan ubah sesuai menu salon Anda.
const TREATMENTS = [
  { name: 'Manicure', minutes: 45 },
  { name: 'Pedicure', minutes: 60 },
  { name: 'Gel Polish', minutes: 60 },
  { name: 'Nail Art', minutes: 90 },
  { name: 'Nail Extension', minutes: 120 },
  { name: 'Remove Gel', minutes: 30 },
];

export default function BookingForm({ booking, artists, defaultDate, defaultArtistId, onClose, onSaved }) {
  const editing = !!booking?.id;
  const [form, setForm] = useState({
    customer_name: booking?.customer_name || '',
    artist_id: booking?.artist_id || defaultArtistId || artists[0]?.id || '',
    booking_date: booking?.booking_date || defaultDate,
    start_time: booking?.start_time?.slice(0, 5) || '10:00',
    treatment: booking?.treatment || '',
    duration_minutes: booking?.duration_minutes || 60,
    status: booking?.status || 'terjadwal',
    notes: booking?.notes || '',
  });
  const [error, setError] = useState('');
  const [saving, setSaving] = useState(false);

  const set = (k) => (e) => setForm((f) => ({ ...f, [k]: e.target.value }));

  const onTreatment = (e) => {
    const value = e.target.value;
    const preset = TREATMENTS.find((t) => t.name.toLowerCase() === value.toLowerCase());
    setForm((f) => ({ ...f, treatment: value, ...(preset && !editing ? { duration_minutes: preset.minutes } : {}) }));
  };

  const submit = async (e) => {
    e.preventDefault();
    setError('');
    setSaving(true);
    try {
      const body = { ...form, duration_minutes: Number(form.duration_minutes) };
      const saved = editing
        ? await api(`/bookings/${booking.id}`, { method: 'PUT', body })
        : await api('/bookings', { method: 'POST', body });
      onSaved(saved);
    } catch (err) {
      setError(err.message);
    } finally {
      setSaving(false);
    }
  };

  const remove = async () => {
    if (!window.confirm(`Hapus jadwal ${booking.customer_name}?`)) return;
    try {
      await api(`/bookings/${booking.id}`, { method: 'DELETE' });
      onSaved(null);
    } catch (err) {
      setError(err.message);
    }
  };

  return (
    <Modal title={editing ? 'Ubah Jadwal' : 'Tambah Jadwal'} onClose={onClose}>
      <form onSubmit={submit} className="form">
        {error && <div className="alert">{error}</div>}
        <label>
          Nama customer
          <input value={form.customer_name} onChange={set('customer_name')} required autoFocus />
        </label>
        <label>
          Nail artist
          <select value={form.artist_id} onChange={set('artist_id')} required>
            {artists.length === 0 && <option value="">— Belum ada nail artist —</option>}
            {artists.map((a) => (
              <option key={a.id} value={a.id}>
                {a.name}
                {!a.active ? ' (nonaktif)' : ''}
              </option>
            ))}
          </select>
        </label>
        <div className="row">
          <label>
            Tanggal
            <input type="date" value={form.booking_date} onChange={set('booking_date')} required />
          </label>
          <label>
            Jam mulai
            <input type="time" value={form.start_time} onChange={set('start_time')} required />
          </label>
        </div>
        <label>
          Treatment
          <input list="treatment-list" value={form.treatment} onChange={onTreatment} required placeholder="Ketik atau pilih" />
          <datalist id="treatment-list">
            {TREATMENTS.map((t) => (
              <option key={t.name} value={t.name} />
            ))}
          </datalist>
        </label>
        <div className="row">
          <label>
            Estimasi pengerjaan (menit)
            <input type="number" min="5" max="720" step="5" value={form.duration_minutes} onChange={set('duration_minutes')} required />
          </label>
          <label>
            Status
            <select value={form.status} onChange={set('status')}>
              <option value="terjadwal">Terjadwal</option>
              <option value="selesai">Selesai</option>
              <option value="batal">Batal</option>
            </select>
          </label>
        </div>
        <label>
          Catatan (opsional)
          <textarea rows="2" value={form.notes} onChange={set('notes')} />
        </label>
        <div className="form-actions">
          {editing && (
            <button type="button" className="btn btn-danger" onClick={remove}>
              Hapus
            </button>
          )}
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
