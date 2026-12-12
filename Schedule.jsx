import { useCallback, useEffect, useMemo, useState } from 'react';
import {
  api,
  toISODate,
  addDays,
  startOfWeek,
  formatDateLong,
  formatDateShort,
  endTime,
  formatDuration,
} from './api';
import BookingForm from './BookingForm';

const STATUS_LABEL = { terjadwal: 'Terjadwal', selesai: 'Selesai', batal: 'Batal' };

function BookingCard({ b, showArtist, onClick, onStatus }) {
  const start = b.start_time.slice(0, 5);
  return (
    <div className={`booking status-${b.status}`} onClick={onClick} role={onClick ? 'button' : undefined}>
      <div className="booking-time">
        {start} – {endTime(start, b.duration_minutes)}
      </div>
      <div className="booking-name">{b.customer_name}</div>
      <div className="booking-meta">
        {b.treatment} · {formatDuration(b.duration_minutes)}
      </div>
      {showArtist && b.artist && <div className="booking-meta">👩‍🎨 {b.artist.name}</div>}
      {b.notes && <div className="booking-notes">{b.notes}</div>}
      <div className="booking-foot">
        <span className={`badge badge-${b.status}`}>{STATUS_LABEL[b.status]}</span>
        {onStatus && b.status === 'terjadwal' && (
          <button
            className="btn btn-sm btn-ghost"
            onClick={(e) => {
              e.stopPropagation();
              onStatus(b, 'selesai');
            }}
          >
            ✓ Tandai selesai
          </button>
        )}
      </div>
    </div>
  );
}

export default function Schedule({ user }) {
  const isAdmin = user.role === 'admin';
  const today = toISODate(new Date());
  const [date, setDate] = useState(today);
  const [view, setView] = useState('hari');
  const [artists, setArtists] = useState([]);
  const [filterArtist, setFilterArtist] = useState('');
  const [bookings, setBookings] = useState([]);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');
  const [editing, setEditing] = useState(null); // null | {} (baru) | booking

  const range = useMemo(() => {
    if (view === 'hari') return { from: date, to: date };
    const from = startOfWeek(date);
    return { from, to: addDays(from, 6) };
  }, [date, view]);

  const load = useCallback(async () => {
    setLoading(true);
    setError('');
    try {
      const qs = new URLSearchParams({ from: range.from, to: range.to });
      if (isAdmin && filterArtist) qs.set('artist_id', filterArtist);
      setBookings(await api(`/bookings?${qs}`));
    } catch (err) {
      setError(err.message);
    } finally {
      setLoading(false);
    }
  }, [range, filterArtist, isAdmin]);

  useEffect(() => {
    load();
  }, [load]);

  useEffect(() => {
    if (isAdmin) api('/artists').then(setArtists).catch(() => {});
  }, [isAdmin]);

  const updateStatus = async (b, status) => {
    try {
      await api(`/bookings/${b.id}`, { method: 'PUT', body: { status } });
      load();
    } catch (err) {
      setError(err.message);
    }
  };

  const shift = (n) => setDate((d) => addDays(d, view === 'hari' ? n : n * 7));

  const activeArtists = artists.filter((a) => a.active || bookings.some((b) => b.artist_id === a.id));
  const shownArtists = filterArtist ? activeArtists.filter((a) => a.id === filterArtist) : activeArtists;
  const counted = bookings.filter((b) => b.status !== 'batal');
  const totalMinutes = counted.reduce((s, b) => s + b.duration_minutes, 0);

  const days = view === 'minggu' ? Array.from({ length: 7 }, (_, i) => addDays(range.from, i)) : [];

  return (
    <div>
      <div className="toolbar">
        <div className="date-nav">
          <button className="btn btn-ghost" onClick={() => shift(-1)} aria-label="Sebelumnya">
            ‹
          </button>
          <input type="date" value={date} onChange={(e) => e.target.value && setDate(e.target.value)} />
          <button className="btn btn-ghost" onClick={() => shift(1)} aria-label="Berikutnya">
            ›
          </button>
          <button className="btn btn-ghost" onClick={() => setDate(today)}>
            Hari ini
          </button>
        </div>
        <div className="segmented">
          <button className={view === 'hari' ? 'active' : ''} onClick={() => setView('hari')}>
            Harian
          </button>
          <button className={view === 'minggu' ? 'active' : ''} onClick={() => setView('minggu')}>
            Mingguan
          </button>
        </div>
        {isAdmin && (
          <select value={filterArtist} onChange={(e) => setFilterArtist(e.target.value)} className="artist-filter">
            <option value="">Semua nail artist</option>
            {artists.map((a) => (
              <option key={a.id} value={a.id}>
                {a.name}
              </option>
            ))}
          </select>
        )}
        <span className="spacer" />
        {isAdmin && (
          <button className="btn btn-primary" onClick={() => setEditing({})} disabled={artists.length === 0}>
            + Tambah Jadwal
          </button>
        )}
      </div>

      <div className="summary">
        <h2>
          {view === 'hari'
            ? formatDateLong(date)
            : `${formatDateShort(range.from)} – ${formatDateShort(range.to)}`}
        </h2>
        <span className="muted">
          {counted.length} customer · total {formatDuration(totalMinutes)}
          {loading && ' · memuat…'}
        </span>
      </div>

      {error && <div className="alert">{error}</div>}
      {isAdmin && artists.length === 0 && (
        <div className="empty">Belum ada nail artist. Tambahkan dulu di menu “Nail Artist”.</div>
      )}

      {/* Tampilan harian */}
      {view === 'hari' && isAdmin && shownArtists.length > 0 && (
        <div className="columns">
          {shownArtists.map((a) => {
            const list = bookings.filter((b) => b.artist_id === a.id);
            return (
              <section key={a.id} className="column">
                <div className="column-head">
                  <strong>{a.name}</strong>
                  <span className="muted">{list.filter((b) => b.status !== 'batal').length} jadwal</span>
                </div>
                {list.length === 0 && <div className="empty small">Kosong</div>}
                {list.map((b) => (
                  <BookingCard key={b.id} b={b} onClick={() => setEditing(b)} />
                ))}
              </section>
            );
          })}
        </div>
      )}

      {view === 'hari' && !isAdmin && (
        <div className="list">
          {bookings.length === 0 && !loading && <div className="empty">Tidak ada jadwal di hari ini 🎉</div>}
          {bookings.map((b) => (
            <BookingCard key={b.id} b={b} onStatus={updateStatus} />
          ))}
        </div>
      )}

      {/* Tampilan mingguan */}
      {view === 'minggu' && (
        <div className="week">
          {days.map((d) => {
            const list = bookings.filter((b) => b.booking_date === d);
            return (
              <section key={d} className={d === today ? 'week-day today' : 'week-day'}>
                <div className="column-head">
                  <button className="link" onClick={() => { setDate(d); setView('hari'); }}>
                    {formatDateShort(d)}
                  </button>
                  <span className="muted">{list.filter((b) => b.status !== 'batal').length}</span>
                </div>
                {list.length === 0 && <div className="empty small">—</div>}
                {list.map((b) => (
                  <BookingCard
                    key={b.id}
                    b={b}
                    showArtist={isAdmin}
                    onClick={isAdmin ? () => setEditing(b) : undefined}
                    onStatus={!isAdmin ? updateStatus : undefined}
                  />
                ))}
              </section>
            );
          })}
        </div>
      )}

      {editing && (
        <BookingForm
          booking={editing}
          artists={artists}
          defaultDate={date}
          defaultArtistId={filterArtist}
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
