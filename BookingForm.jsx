import { useEffect, useRef, useState } from 'react';
import { api, endTime, formatDuration, formatRupiah } from './api';
import Modal from './Modal';
import { confirmDialog } from './ConfirmDialog';
import DatePicker from './DatePicker';
import TimePicker, { Select } from './TimePicker';
import MoneyInput from './MoneyInput';
import { IconPlus, IconClose } from './Icons';

// Daftar treatment + estimasi waktunya (menit). Silakan ubah sesuai menu salon.
export const TREATMENTS = [
  { name: 'Nailtip tangan', minutes: 90 },
  { name: 'Nailtip kaki', minutes: 75 },
  { name: 'Nailgel tangan', minutes: 60 },
  { name: 'Nailgel kaki', minutes: 60 },
  { name: 'Nailtip jempol + nailgel kaki', minutes: 75 },
  { name: 'Nailtip + nailgel tangan', minutes: 120 },
  { name: 'Press on', minutes: 45 },
  { name: 'Remove tangan', minutes: 20 },
  { name: 'Remove kaki', minutes: 20 },
];
const PRESET_MIN = Object.fromEntries(TREATMENTS.map((t) => [t.name, t.minutes]));
const STATUSES = [
  { id: 'terjadwal', label: 'Terjadwal' },
  { id: 'selesai', label: 'Selesai' },
  { id: 'batal', label: 'Batal' },
];
const MAX_PEOPLE = 10;

const autoMinutes = (treatments) => treatments.reduce((s, t) => s + (PRESET_MIN[t] || 0), 0);
const newPerson = () => ({ name: '', treatments: [], minutes: 0, price: 0, touched: false, custom: '' });

// Ubah data booking (lama maupun baru) menjadi daftar orang untuk form
function toPeople(booking) {
  if (Array.isArray(booking?.items) && booking.items.length) {
    return booking.items.map((it) => ({ ...newPerson(), ...it, touched: true }));
  }
  if (booking?.id) {
    return [
      {
        ...newPerson(),
        name: booking.customer_name || '',
        treatments: booking.treatment ? [booking.treatment] : [],
        minutes: booking.duration_minutes || 0,
        price: booking.price || 0,
        touched: true,
      },
    ];
  }
  return [newPerson()];
}

function PersonCard({ index, person, total, onChange, onRemove, bookerName }) {
  const set = (patch) => onChange({ ...person, ...patch });

  const toggle = (name) => {
    const treatments = person.treatments.includes(name)
      ? person.treatments.filter((t) => t !== name)
      : [...person.treatments, name];
    set({ treatments, ...(person.touched ? {} : { minutes: autoMinutes(treatments) }) });
  };

  const addCustom = () => {
    const name = person.custom.trim();
    if (!name || person.treatments.includes(name)) return set({ custom: '' });
    set({ treatments: [...person.treatments, name], custom: '' });
  };

  const extra = person.treatments.filter((t) => !(t in PRESET_MIN));

  return (
    <section className="person-card">
      <div className="person-head">
        <span className="person-num">{index + 1}</span>
        <strong>{total > 1 ? `Orang ${index + 1}` : 'Customer'}</strong>
        {total > 1 && (
          <button type="button" className="icon-btn person-remove" onClick={onRemove} aria-label={`Hapus orang ${index + 1}`}>
            <IconClose width="18" height="18" />
          </button>
        )}
      </div>

      {total > 1 && (
        <div className="field">
          <label htmlFor={`p-name-${index}`}>Nama</label>
          <input
            id={`p-name-${index}`}
            value={person.name}
            onChange={(e) => set({ name: e.target.value })}
            placeholder={index === 0 && bookerName ? bookerName : `Orang ${index + 1}`}
            autoComplete="off"
          />
        </div>
      )}

      <div className="field">
        <label>
          Treatment <small className="label-hint">bisa pilih lebih dari satu</small>
        </label>
        <div className="chips">
          {TREATMENTS.map((t) => {
            const on = person.treatments.includes(t.name);
            return (
              <button
                type="button"
                key={t.name}
                className={on ? 'chip active' : 'chip'}
                aria-pressed={on}
                onClick={() => toggle(t.name)}
              >
                {on ? '✓ ' : ''}
                {t.name}
              </button>
            );
          })}
          {extra.map((t) => (
            <button type="button" key={t} className="chip active" aria-pressed="true" onClick={() => toggle(t)}>
              ✓ {t}
            </button>
          ))}
        </div>
        <div className="inline-add">
          <input
            value={person.custom}
            onChange={(e) => set({ custom: e.target.value })}
            onKeyDown={(e) => {
              if (e.key === 'Enter') {
                e.preventDefault();
                addCustom();
              }
            }}
            placeholder="Treatment lain (ketik lalu Tambah)"
            autoComplete="off"
          />
          <button type="button" className="btn btn-ghost" onClick={addCustom} disabled={!person.custom.trim()}>
            Tambah
          </button>
        </div>
      </div>

      <div className="person-row">
        <div className="field">
          <label htmlFor={`p-min-${index}`}>Estimasi</label>
          <div className="input-suffix">
            <input
              id={`p-min-${index}`}
              type="number"
              inputMode="numeric"
              min="0"
              max="720"
              step="5"
              value={person.minutes || ''}
              placeholder="0"
              onChange={(e) => set({ minutes: Number(e.target.value) || 0, touched: true })}
            />
            <span>menit</span>
          </div>
        </div>
        <div className="field">
          <label htmlFor={`p-price-${index}`}>Harga</label>
          <MoneyInput id={`p-price-${index}`} value={person.price} onChange={(v) => set({ price: v })} />
        </div>
      </div>
      {person.touched && autoMinutes(person.treatments) > 0 && person.minutes !== autoMinutes(person.treatments) && (
        <button type="button" className="link-btn" onClick={() => set({ minutes: autoMinutes(person.treatments), touched: false })}>
          Pakai estimasi otomatis ({formatDuration(autoMinutes(person.treatments))})
        </button>
      )}
    </section>
  );
}

export default function BookingForm({ booking, artists, defaultDate, defaultArtistId, onClose, onSaved }) {
  const editing = !!booking?.id;
  const [form, setForm] = useState({
    customer_name: booking?.customer_name || '',
    artist_id: booking?.artist_id || defaultArtistId || artists.find((a) => a.active)?.id || artists[0]?.id || '',
    booking_date: booking?.booking_date || defaultDate,
    start_time: booking?.start_time?.slice(0, 5) || '10:00',
    status: booking?.status || 'terjadwal',
    notes: booking?.notes || '',
    dp_amount: booking?.dp_amount || 0,
    paid_full: booking?.paid_full || false,
  });
  const [people, setPeople] = useState(() => toPeople(booking));
  const [closedNote, setClosedNote] = useState(null); // null = buka, string = tutup
  const [error, setError] = useState('');
  const [saving, setSaving] = useState(false);
  const errorRef = useRef(null);

  useEffect(() => {
    if (error) errorRef.current?.scrollIntoView({ behavior: 'smooth', block: 'center' });
  }, [error]);

  const set = (k, v) => setForm((f) => ({ ...f, [k]: v }));

  // Cek apakah tanggal yang dipilih ditandai tutup/libur
  useEffect(() => {
    let alive = true;
    api(`/closed-days?from=${form.booking_date}&to=${form.booking_date}`)
      .then((rows) => alive && setClosedNote(rows.length ? rows[0].note || '' : null))
      .catch(() => alive && setClosedNote(null));
    return () => {
      alive = false;
    };
  }, [form.booking_date]);

  const setCount = (n) => {
    const count = Math.max(1, Math.min(MAX_PEOPLE, n));
    setPeople((p) => (count > p.length ? [...p, ...Array.from({ length: count - p.length }, newPerson)] : p.slice(0, count)));
  };
  const updatePerson = (i, value) => setPeople((p) => p.map((x, j) => (j === i ? value : x)));
  const removePerson = (i) => setPeople((p) => p.filter((_, j) => j !== i));

  const totalMinutes = people.reduce((s, p) => s + (Number(p.minutes) || 0), 0);
  const totalPrice = people.reduce((s, p) => s + (Number(p.price) || 0), 0);
  const dp = Number(form.dp_amount) || 0;
  const remaining = form.paid_full ? 0 : Math.max(totalPrice - dp, 0);
  const dpChips = [
    { label: 'Belum DP', value: 0 },
    ...(totalPrice
      ? [
          { label: '30%', value: Math.round((totalPrice * 0.3) / 1000) * 1000 },
          { label: '50%', value: Math.round((totalPrice * 0.5) / 1000) * 1000 },
        ]
      : []),
  ];

  const submit = async (e) => {
    e.preventDefault();
    setError('');
    if (!form.customer_name.trim()) return setError('Nama pemesan wajib diisi');
    if (!form.artist_id) return setError('Pilih nail artist');
    for (let i = 0; i < people.length; i++) {
      const who = people.length > 1 ? `orang ${i + 1}` : 'customer';
      if (!people[i].treatments.length) return setError(`Pilih treatment untuk ${who}`);
      if (!(people[i].minutes > 0)) return setError(`Isi estimasi waktu untuk ${who}`);
    }
    if (totalMinutes > 720) return setError('Total estimasi maksimal 12 jam');
    if (totalPrice > 0 && dp > totalPrice) return setError('DP tidak boleh lebih besar dari total harga');

    setSaving(true);
    try {
      const body = {
        ...form,
        duration_minutes: totalMinutes,
        price: totalPrice,
        items: people.map((p, i) => ({
          name: p.name.trim() || (i === 0 ? form.customer_name.trim() : `Orang ${i + 1}`),
          treatments: p.treatments,
          minutes: Number(p.minutes) || 0,
          price: Number(p.price) || 0,
        })),
      };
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
      message: `Jadwal ${booking.customer_name} akan dihapus permanen.`,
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

  return (
    <Modal title={editing ? 'Ubah Jadwal' : 'Tambah Jadwal'} onClose={onClose}>
      <form onSubmit={submit} className="form" noValidate>
        {closedNote !== null && (
          <div className="closed-banner">
            <strong>Tanggal ini ditandai TUTUP / LIBUR{closedNote ? ` – ${closedNote}` : ''}</strong>
            <span>Jadwal tetap bisa disimpan.</span>
          </div>
        )}

        <div className="field">
          <label htmlFor="bf-name">Nama pemesan</label>
          <input
            id="bf-name"
            value={form.customer_name}
            onChange={(e) => set('customer_name', e.target.value)}
            autoComplete="off"
            placeholder="Contoh: Rai Trisna"
          />
        </div>

        <div className="field">
          <label>Nail artist</label>
          <Select value={form.artist_id} onChange={(v) => set('artist_id', v)}>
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
          <label>Jumlah orang</label>
          <div className="stepper">
            <button type="button" onClick={() => setCount(people.length - 1)} disabled={people.length <= 1} aria-label="Kurangi">
              −
            </button>
            <span aria-live="polite">{people.length} orang</span>
            <button type="button" onClick={() => setCount(people.length + 1)} disabled={people.length >= MAX_PEOPLE} aria-label="Tambah">
              +
            </button>
          </div>
        </div>

        {people.map((p, i) => (
          <PersonCard
            key={i}
            index={i}
            person={p}
            total={people.length}
            bookerName={form.customer_name}
            onChange={(v) => updatePerson(i, v)}
            onRemove={() => removePerson(i)}
          />
        ))}
        {people.length < MAX_PEOPLE && (
          <button type="button" className="btn btn-ghost add-person" onClick={() => setCount(people.length + 1)}>
            <IconPlus width="18" height="18" /> Tambah orang
          </button>
        )}

        <div className="total-box">
          <div>
            <span>Total waktu</span>
            <strong>{totalMinutes ? formatDuration(totalMinutes) : '—'}</strong>
          </div>
          <div>
            <span>Selesai sekitar</span>
            <strong>{totalMinutes ? endTime(form.start_time, totalMinutes) : '—'}</strong>
          </div>
        </div>

        <fieldset className="pay-box">
          <legend>Pembayaran</legend>
          <div className="pay-total">
            <span>Total harga{people.length > 1 ? ` (${people.length} orang)` : ''}</span>
            <strong>{formatRupiah(totalPrice)}</strong>
          </div>
          <div className="field">
            <label htmlFor="bf-dp">DP (uang muka)</label>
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
            <MoneyInput id="bf-dp" value={form.dp_amount} onChange={(v) => set('dp_amount', v)} />
          </div>
          <label className="switch-row">
            <span>
              <strong>Sudah lunas</strong>
              <small>Tandai jika sisa pembayaran sudah diterima</small>
            </span>
            <input type="checkbox" className="switch" checked={form.paid_full} onChange={(e) => set('paid_full', e.target.checked)} />
          </label>
          {totalPrice > 0 && (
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

        {error && (
          <div className="alert" ref={errorRef} role="alert">
            {error}
          </div>
        )}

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
