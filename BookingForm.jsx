import { useState } from 'react';
import { api, endTime, formatDuration, formatRupiah } from './api';
import Modal from './Modal';
import { confirmDialog } from './ConfirmDialog';
import DatePicker from './DatePicker';
import TimePicker, { Select } from './TimePicker';
import MoneyInput from './MoneyInput';

// Daftar treatment untuk pilihan cepat. Silakan ubah sesuai menu salon Anda.
const TREATMENTS = [
  { name: 'Nailtip tangan', minutes: 90 },
  { name: 'Nailtip kaki', minutes: 75 },
  { name: 'Nailgel tangan', minutes: 60 },
  { name: 'Nailgel kaki', minutes: 60 },
  { name: 'Nailtip jempol + nailgel kaki', minutes: 75 },
  { name: 'Nailtip + nailgel tangan', minutes: 120 },
  { name: 'Press on', minutes: 45 },
];
const DURATIONS = [30, 45, 60, 90, 120, 150];
const STATUSES = [
  { id: 'terjadwal', label: 'Terjadwal' },
  { id: 'selesai', label: 'Selesai' },
  { id: 'batal', label: 'Batal' },
];

export default function BookingForm({ booking, artists, defaultDate, defaultArtistId, onClose, onSaved }) {
  const editing = !!booking?.id;
  const [form, setForm] = useState({
    customer_name: booking?.customer_name || '',
    artist_id: booking?.artist_id || defaultArtistId || artists.find((a) => a.active)?.id || artists[0]?.id || '',
    booking_date: booking?.booking_date || defaultDate,
    start_time: booking?.start_time?.slice(0, 5) || '10:00',
    treatment: booking?.treatment || '',
    duration_minutes: booking?.duration_minutes || 60,
    status: booking?.status || 'terjadwal',
    notes: booking?.notes || '',
    price: booking?.price || 0,
    dp_amount: booking?.dp_amount || 0,
    paid_full: booking?.paid_full || false,
  });
  const [error, setError] = useState('');
  const [saving, setSaving] = useState(false);

  const set = (k, v) => setForm((f) => ({ ...f, [k]: v }));

  const pickTreatment = (t) =>
    setForm((f) => ({ ...f, treatment: t.name, duration_minutes: t.minutes }));

  const submit = async (e) => {
    e.preventDefault();
    setError('');
    if (!form.artist_id) return setError('Pilih nail artist');
    if (form.price > 0 && form.dp_amount > form.price) return setError('DP tidak boleh lebih besar dari harga');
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
    const ok = await confirmDialog({
      title: 'Hapus jadwal ini?',
      message: `Jadwal ${booking.customer_name} (${booking.treatment}) akan dihapus permanen.`,
      confirmText: 'Ya, hapus',
      danger: true,
    });
    if (!ok) return;
    try {
      await api(`/bookings/${booking.id}`, { method: 'DELETE' });
      onSaved(null);
    } catch (err) {
      setError(err.message);
    }
  };

  const duration = Number(form.duration_minutes) || 0;
  const price = Number(form.price) || 0;
  const dp = Number(form.dp_amount) || 0;
  const remaining = form.paid_full ? 0 : Math.max(price - dp, 0);
  const dpChips = price
    ? [
        { label: 'Tanpa DP', value: 0 },
        { label: '30%', value: Math.round((price * 0.3) / 1000) * 1000 },
        { label: '50%', value: Math.round((price * 0.5) / 1000) * 1000 },
      ]
    : [];

  return (
    <Modal title={editing ? 'Ubah Jadwal' : 'Tambah Jadwal'} onClose={onClose}>
      <form onSubmit={submit} className="form">
        {error && <div className="alert">{error}</div>}

        <div className="field">
          <label htmlFor="bf-name">Nama customer</label>
          <input
            id="bf-name"
            value={form.customer_name}
            onChange={(e) => set('customer_name', e.target.value)}
            required
            autoComplete="off"
            placeholder="Contoh: Dewi"
          />
        </div>

        <div className="field">
          <label>Nail artist</label>
          <Select value={form.artist_id} onChange={(v) => set('artist_id', v)} required>
            {artists.length === 0 && <option value="">— Belum ada nail artist —</option>}
            {artists.map((a) => (
              <option key={a.id} value={a.id}>
                {a.name}
                {!a.active ? ' (nonaktif)' : ''}
              </option>
            ))}
          </Select>
        </div>

        <div className="field-row">
          <div className="field grow">
            <label>Tanggal</label>
            <DatePicker value={form.booking_date} onChange={(v) => set('booking_date', v)} />
          </div>
          <div className="field">
            <label>Jam mulai</label>
            <TimePicker value={form.start_time} onChange={(v) => set('start_time', v)} />
          </div>
        </div>

        <div className="field">
          <label htmlFor="bf-treatment">Treatment</label>
          <div className="chips">
            {TREATMENTS.map((t) => (
              <button
                type="button"
                key={t.name}
                className={form.treatment === t.name ? 'chip active' : 'chip'}
                onClick={() => pickTreatment(t)}
              >
                {t.name}
              </button>
            ))}
          </div>
          <input
            id="bf-treatment"
            value={form.treatment}
            onChange={(e) => set('treatment', e.target.value)}
            required
            autoComplete="off"
            placeholder="Pilih di atas atau ketik sendiri"
          />
        </div>

        <div className="field">
          <label>Estimasi pengerjaan</label>
          <div className="chips">
            {DURATIONS.map((d) => (
              <button
                type="button"
                key={d}
                className={duration === d ? 'chip active' : 'chip'}
                onClick={() => set('duration_minutes', d)}
              >
                {formatDuration(d)}
              </button>
            ))}
          </div>
          <div className="input-suffix">
            <input
              type="number"
              inputMode="numeric"
              min="5"
              max="720"
              step="5"
              value={form.duration_minutes}
              onChange={(e) => set('duration_minutes', e.target.value)}
              required
            />
            <span>menit</span>
          </div>
          {duration > 0 && (
            <p className="hint">
              Selesai sekitar jam <strong>{endTime(form.start_time, duration)}</strong>
            </p>
          )}
        </div>

        <fieldset className="pay-box">
          <legend>Pembayaran</legend>
          <div className="field">
            <label htmlFor="bf-price">Harga</label>
            <MoneyInput id="bf-price" value={form.price} onChange={(v) => set('price', v)} />
          </div>
          <div className="field">
            <label htmlFor="bf-dp">DP (uang muka)</label>
            {dpChips.length > 0 && (
              <div className="chips">
                {dpChips.map((c) => (
                  <button
                    type="button"
                    key={c.label}
                    className={dp === c.value ? 'chip active' : 'chip'}
                    onClick={() => set('dp_amount', c.value)}
                  >
                    {c.label}
                    {c.value ? ` · ${formatRupiah(c.value)}` : ''}
                  </button>
                ))}
              </div>
            )}
            <MoneyInput id="bf-dp" value={form.dp_amount} onChange={(v) => set('dp_amount', v)} />
          </div>
          <label className="switch-row">
            <span>
              <strong>Sudah lunas</strong>
              <small>Tandai jika sisa pembayaran sudah diterima</small>
            </span>
            <input
              type="checkbox"
              className="switch"
              checked={form.paid_full}
              onChange={(e) => set('paid_full', e.target.checked)}
            />
          </label>
          {price > 0 && (
            <div className={`pay-summary${form.paid_full ? ' lunas' : ''}`}>
              <span>{form.paid_full ? 'Status' : 'Sisa bayar'}</span>
              <strong>{form.paid_full ? 'LUNAS' : formatRupiah(remaining)}</strong>
            </div>
          )}
        </fieldset>

        <div className="field">
          <label>Status</label>
          <div className="segmented full">
            {STATUSES.map((s) => (
              <button
                type="button"
                key={s.id}
                className={form.status === s.id ? `active seg-${s.id}` : ''}
                onClick={() => set('status', s.id)}
              >
                {s.label}
              </button>
            ))}
          </div>
        </div>

        <div className="field">
          <label htmlFor="bf-notes">Catatan (opsional)</label>
          <textarea id="bf-notes" rows="2" value={form.notes} onChange={(e) => set('notes', e.target.value)} />
        </div>

        <div className="form-actions sticky">
          {editing && (
            <button type="button" className="btn btn-danger-ghost" onClick={remove}>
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
