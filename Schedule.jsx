import { useCallback, useEffect, useMemo, useState } from 'react';
import {
  api,
  toISODate,
  addDays,
  startOfWeek,
  formatDateLong,
  formatDateShort,
  formatMonthYear,
  endTime,
  formatDuration,
  DAYS_SHORT,
  formatRupiah,
  paymentInfo,
} from './api';
import BookingForm from './BookingForm';
import Modal from './Modal';
import { Calendar } from './DatePicker';
import { Select } from './TimePicker';
import { IconChevronLeft, IconChevronRight, IconChevronDown, IconPlus, IconClock, IconCheck } from './Icons';

const STATUS_LABEL = { terjadwal: 'Terjadwal', selesai: 'Selesai', batal: 'Batal' };

function BookingCard({ b, showArtist, onClick, onStatus }) {
  const start = b.start_time.slice(0, 5);
  const pay = paymentInfo(b);
  return (
    <div className={`booking status-${b.status}`} onClick={onClick} role={onClick ? 'button' : undefined}>
      <div className="booking-time">
        <span className="booking-start">{start}</span>
        <span className="booking-end">{endTime(start, b.duration_minutes)}</span>
      </div>
      <div className="booking-main">
        <div className="booking-name">{b.customer_name}</div>
        <div className="booking-meta">
          {b.treatment} · {formatDuration(b.duration_minutes)}
        </div>
        {showArtist && b.artist && <div className="booking-meta">Artist: {b.artist.name}</div>}
        {pay.state !== 'none' && (
          <div className="booking-pay">
            <strong>{formatRupiah(b.price)}</strong>
            <span className={`pay-badge pay-${pay.state}`}>{pay.label}</span>
            {pay.remaining > 0 && pay.state === 'dp' && <span className="muted">sisa {formatRupiah(pay.remaining)}</span>}
          </div>
        )}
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
              <IconCheck width="16" height="16" /> Selesai
            </button>
          )}
        </div>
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
  const [calendarOpen, setCalendarOpen] = useState(false);

  // Selalu ambil data satu minggu, agar strip minggu bisa menampilkan jumlah jadwal per hari
  const weekStart = startOfWeek(date);
  const weekDays = useMemo(() => Array.from({ length: 7 }, (_, i) => addDays(weekStart, i)), [weekStart]);
  const weekEnd = weekDays[6];

  const load = useCallback(async () => {
    setLoading(true);
    setError('');
    try {
      const qs = new URLSearchParams({ from: weekStart, to: weekEnd });
      if (isAdmin && filterArtist) qs.set('artist_id', filterArtist);
      setBookings(await api(`/bookings?${qs}`));
    } catch (err) {
      setError(err.message);
    } finally {
      setLoading(false);
    }
  }, [weekStart, weekEnd, filterArtist, isAdmin]);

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

  const active = (list) => list.filter((b) => b.status !== 'batal');
  const countByDay = useMemo(() => {
    const m = {};
    for (const b of bookings) if (b.status !== 'batal') m[b.booking_date] = (m[b.booking_date] || 0) + 1;
    return m;
  }, [bookings]);

  const dayBookings = bookings.filter((b) => b.booking_date === date);
  const shown = view === 'hari' ? dayBookings : bookings;
  const totalMinutes = active(shown).reduce((s, b) => s + b.duration_minutes, 0);

  const artistList = artists.filter((a) => a.active || dayBookings.some((b) => b.artist_id === a.id));
  const shownArtists = filterArtist ? artistList.filter((a) => a.id === filterArtist) : artistList;
  const openBooking = isAdmin ? (b) => setEditing(b) : undefined;

  return (
    <div className="schedule">
      {/* Kartu tanggal */}
      <section className="date-card">
        <div className="date-card-head">
          <button className="month-btn" onClick={() => setCalendarOpen(true)}>
            {formatMonthYear(date)} <IconChevronDown width="18" height="18" />
          </button>
          <div className="date-card-actions">
            {date !== today && (
              <button className="btn btn-sm btn-soft" onClick={() => setDate(today)}>
                Hari ini
              </button>
            )}
            <button className="icon-btn round" onClick={() => setDate(addDays(date, -7))} aria-label="Minggu sebelumnya">
              <IconChevronLeft />
            </button>
            <button className="icon-btn round" onClick={() => setDate(addDays(date, 7))} aria-label="Minggu berikutnya">
              <IconChevronRight />
            </button>
          </div>
        </div>
        <div className="week-strip">
          {weekDays.map((d, i) => (
            <button
              key={d}
              className={['day-chip', d === date && 'selected', d === today && 'today'].filter(Boolean).join(' ')}
              onClick={() => {
                setDate(d);
                setView('hari');
              }}
            >
              <span className="day-name">{DAYS_SHORT[i]}</span>
              <span className="day-num">{Number(d.slice(8))}</span>
              <span className="day-count">{countByDay[d] ? countByDay[d] : ''}</span>
            </button>
          ))}
        </div>
      </section>

      {/* Pengaturan tampilan */}
      <div className="view-bar">
        <div className="segmented">
          <button className={view === 'hari' ? 'active' : ''} onClick={() => setView('hari')}>
            Harian
          </button>
          <button className={view === 'minggu' ? 'active' : ''} onClick={() => setView('minggu')}>
            Mingguan
          </button>
        </div>
        {isAdmin && (
          <Select value={filterArtist} onChange={setFilterArtist} className="artist-filter" aria-label="Filter nail artist">
            <option value="">Semua artist</option>
            {artists.map((a) => (
              <option key={a.id} value={a.id}>
                {a.name}
              </option>
            ))}
          </Select>
        )}
        {isAdmin && (
          <button className="btn btn-primary desktop-only" onClick={() => setEditing({})} disabled={artists.length === 0}>
            <IconPlus width="18" height="18" /> Tambah Jadwal
          </button>
        )}
      </div>

      <div className="summary">
        <h2>{view === 'hari' ? formatDateLong(date) : `${formatDateShort(weekStart)} – ${formatDateShort(weekEnd)}`}</h2>
        <span className="muted">
          <IconClock width="15" height="15" /> {active(shown).length} customer · {formatDuration(totalMinutes)}
          {loading && ' · memuat…'}
        </span>
      </div>

      {error && <div className="alert">{error}</div>}
      {isAdmin && artists.length === 0 && !loading && (
        <div className="empty">Belum ada nail artist. Tambahkan dulu lewat menu ☰ → Nail Artist.</div>
      )}

      {/* Harian – admin: dikelompokkan per artist */}
      {view === 'hari' && isAdmin && shownArtists.length > 0 && (
        <div className="columns">
          {shownArtists.map((a) => {
            const list = dayBookings.filter((b) => b.artist_id === a.id);
            return (
              <section key={a.id} className="column">
                <div className="column-head">
                  <span className="avatar sm">{a.name.charAt(0).toUpperCase()}</span>
                  <strong>{a.name}</strong>
                  <span className="count-pill">{active(list).length}</span>
                </div>
                {list.length === 0 && <div className="empty small">Belum ada jadwal</div>}
                {list.map((b) => (
                  <BookingCard key={b.id} b={b} onClick={() => setEditing(b)} />
                ))}
              </section>
            );
          })}
        </div>
      )}

      {/* Harian – nail artist */}
      {view === 'hari' && !isAdmin && (
        <div className="list">
          {dayBookings.length === 0 && !loading && <div className="empty">Tidak ada jadwal di hari ini 🎉</div>}
          {dayBookings.map((b) => (
            <BookingCard key={b.id} b={b} onStatus={updateStatus} />
          ))}
        </div>
      )}

      {/* Mingguan */}
      {view === 'minggu' && (
        <div className="week">
          {weekDays.map((d) => {
            const list = bookings.filter((b) => b.booking_date === d);
            return (
              <section key={d} className={d === today ? 'week-day today' : 'week-day'}>
                <button
                  className="week-day-head"
                  onClick={() => {
                    setDate(d);
                    setView('hari');
                  }}
                >
                  <strong>{formatDateShort(d)}</strong>
                  <span className="count-pill">{active(list).length}</span>
                  <IconChevronRight width="16" height="16" />
                </button>
                {list.length === 0 && <div className="empty small">—</div>}
                {list.map((b) => (
                  <BookingCard
                    key={b.id}
                    b={b}
                    showArtist={isAdmin}
                    onClick={openBooking && (() => openBooking(b))}
                    onStatus={!isAdmin ? updateStatus : undefined}
                  />
                ))}
              </section>
            );
          })}
        </div>
      )}

      {/* Tombol tambah mengambang (HP) */}
      {isAdmin && artists.length > 0 && (
        <button className="fab" onClick={() => setEditing({})} aria-label="Tambah jadwal">
          <IconPlus width="26" height="26" />
        </button>
      )}

      {calendarOpen && (
        <Modal title="Pilih tanggal" size="small" onClose={() => setCalendarOpen(false)}>
          <Calendar
            value={date}
            onChange={(v) => {
              setDate(v);
              setView('hari');
              setCalendarOpen(false);
            }}
          />
        </Modal>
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
