import { useCallback, useEffect, useMemo, useState } from 'react';
import {
  api,
  toISODate,
  parseISODate,
  addDays,
  formatRupiah,
  formatRupiahShort,
  formatDateShort,
  formatDateMedium,
  MONTHS,
} from './api';
import DatePicker from './DatePicker';
import { Select } from './TimePicker';
import { IconChevronLeft, IconChevronRight } from './Icons';

const monthRange = (y, m) => ({
  from: toISODate(new Date(y, m, 1)),
  to: toISODate(new Date(y, m + 1, 0)),
});
const daysBetween = (a, b) => Math.round((parseISODate(b) - parseISODate(a)) / 86400000);
const niceMax = (v) => {
  if (v <= 0) return 100000;
  const pow = 10 ** Math.floor(Math.log10(v));
  const n = v / pow;
  const step = n <= 1 ? 1 : n <= 2 ? 2 : n <= 2.5 ? 2.5 : n <= 5 ? 5 : 10;
  return step * pow;
};

// ---------- Grafik batang vertikal (pendapatan per hari / bulan) ----------
function BarChart({ data, emptyText }) {
  const [active, setActive] = useState(null);
  const max = niceMax(Math.max(0, ...data.map((d) => d.value)));
  const ticks = [max, max / 2, 0];
  const hasData = data.some((d) => d.value > 0);
  const shown = active != null ? data[active] : null;
  const labelEvery = data.length > 16 ? Math.ceil(data.length / 8) : 1;

  return (
    <div className="bar-chart">
      <div className="chart-readout" aria-live="polite">
        {shown ? (
          <>
            <span>{shown.long}</span>
            <strong>{formatRupiah(shown.value)}</strong>
            <span className="muted">{shown.count} customer</span>
          </>
        ) : (
          <span className="muted">{hasData ? 'Ketuk batang untuk melihat detail' : emptyText}</span>
        )}
      </div>
      <div className="chart-area">
        <div className="chart-grid">
          {ticks.map((t) => (
            <div key={t} className="grid-line">
              <span>{formatRupiahShort(t)}</span>
            </div>
          ))}
        </div>
        <div className="chart-bars" style={{ '--n': data.length }}>
          {data.map((d, i) => (
            <button
              type="button"
              key={d.key}
              className={`bar-slot${active === i ? ' active' : ''}`}
              onClick={() => setActive(i)}
              onPointerEnter={(e) => e.pointerType === 'mouse' && setActive(i)}
              aria-label={`${d.long}: ${formatRupiah(d.value)}`}
            >
              <span className="bar" style={{ height: `${(d.value / max) * 100}%` }} />
            </button>
          ))}
        </div>
      </div>
      <div className="chart-x" style={{ '--n': data.length }}>
        {data.map((d, i) => (
          <span key={d.key}>{i % labelEvery === 0 ? d.short : ''}</span>
        ))}
      </div>
    </div>
  );
}

// ---------- Daftar batang horizontal (per artist / treatment) ----------
function RankList({ rows, emptyText }) {
  if (!rows.length) return <div className="empty small">{emptyText}</div>;
  const max = Math.max(...rows.map((r) => r.value), 1);
  return (
    <ul className="rank-list">
      {rows.map((r) => (
        <li key={r.name}>
          <div className="rank-head">
            <span className="rank-name">{r.name}</span>
            <strong>{formatRupiah(r.value)}</strong>
          </div>
          <div className="rank-track">
            <span className="rank-bar" style={{ width: `${Math.max((r.value / max) * 100, r.value ? 2 : 0)}%` }} />
          </div>
          <div className="rank-meta muted">
            {r.count} {r.count === 1 ? 'orang' : 'orang'}{r.value ? ` · rata-rata ${formatRupiah(r.value / r.count)}` : ''}
          </div>
        </li>
      ))}
    </ul>
  );
}

export default function Reports() {
  const now = new Date();
  const [mode, setMode] = useState('bulan');
  const [month, setMonth] = useState({ y: now.getFullYear(), m: now.getMonth() });
  const [custom, setCustom] = useState(() => {
    const t = toISODate(now);
    return { from: addDays(t, -29), to: t };
  });
  const [artistId, setArtistId] = useState('');
  const [artists, setArtists] = useState([]);
  const [bookings, setBookings] = useState([]);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');
  const [showList, setShowList] = useState(false);

  const range = mode === 'bulan' ? monthRange(month.y, month.m) : custom;
  const rangeOk = range.from <= range.to && daysBetween(range.from, range.to) <= 366;

  const load = useCallback(async () => {
    if (!rangeOk) return;
    setLoading(true);
    setError('');
    try {
      const qs = new URLSearchParams({ from: range.from, to: range.to });
      if (artistId) qs.set('artist_id', artistId);
      setBookings(await api(`/bookings?${qs}`));
    } catch (e) {
      setError(e.message);
    } finally {
      setLoading(false);
    }
  }, [range.from, range.to, artistId, rangeOk]);

  useEffect(() => {
    load();
  }, [load]);
  useEffect(() => {
    api('/artists').then(setArtists).catch(() => {});
  }, []);

  // Jumlah orang dalam satu booking
  const heads = (b) => (Array.isArray(b.items) && b.items.length ? b.items.length : 1);

  const stats = useMemo(() => {
    const done = bookings.filter((b) => b.status === 'selesai');
    const upcoming = bookings.filter((b) => b.status === 'terjadwal');
    const revenue = done.reduce((s, b) => s + (b.price || 0), 0);
    const paidDone = done.filter((b) => b.price > 0);
    const unpaid = done
      .filter((b) => b.price > 0 && !b.paid_full)
      .reduce((s, b) => s + Math.max(b.price - (b.dp_amount || 0), 0), 0);
    const dpIn = upcoming.reduce((s, b) => s + (b.dp_amount || 0), 0);
    const pipeline = upcoming.reduce((s, b) => s + (b.price || 0), 0);
    const cancelled = bookings.filter((b) => b.status === 'batal').length;
    return {
      done,
      revenue,
      count: done.reduce((s, b) => s + heads(b), 0),
      avg: paidDone.length ? revenue / paidDone.reduce((s, b) => s + heads(b), 0) : 0,
      unpaid,
      dpIn,
      pipeline,
      upcomingCount: upcoming.length,
      cancelled,
    };
  }, [bookings]);

  // Data grafik: per hari (<= 62 hari) atau per bulan
  const chartData = useMemo(() => {
    if (!rangeOk) return [];
    const days = daysBetween(range.from, range.to) + 1;
    if (days <= 62) {
      const rows = Array.from({ length: days }, (_, i) => {
        const d = addDays(range.from, i);
        return { key: d, short: String(Number(d.slice(8))), long: formatDateMedium(d), value: 0, count: 0 };
      });
      const idx = Object.fromEntries(rows.map((r, i) => [r.key, i]));
      for (const b of stats.done) {
        const i = idx[b.booking_date];
        if (i != null) {
          rows[i].value += b.price || 0;
          rows[i].count += heads(b);
        }
      }
      return rows;
    }
    const rows = [];
    let d = parseISODate(range.from);
    d = new Date(d.getFullYear(), d.getMonth(), 1);
    const end = parseISODate(range.to);
    while (d <= end) {
      const key = `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}`;
      rows.push({ key, short: MONTHS[d.getMonth()].slice(0, 3), long: `${MONTHS[d.getMonth()]} ${d.getFullYear()}`, value: 0, count: 0 });
      d = new Date(d.getFullYear(), d.getMonth() + 1, 1);
    }
    const idx = Object.fromEntries(rows.map((r, i) => [r.key, i]));
    for (const b of stats.done) {
      const i = idx[b.booking_date.slice(0, 7)];
      if (i != null) {
        rows[i].value += b.price || 0;
        rows[i].count += heads(b);
      }
    }
    return rows;
  }, [stats.done, range.from, range.to, rangeOk]);

  const sortRows = (m) => [...m.values()].sort((a, b) => b.value - a.value || b.count - a.count);
  const add = (m, k, value, count) => {
    const r = m.get(k) || { name: k, value: 0, count: 0 };
    r.value += value;
    r.count += count;
    m.set(k, r);
  };
  const byArtist = (() => {
    const m = new Map();
    for (const b of stats.done) add(m, b.artist?.name || 'Tanpa nama', b.price || 0, heads(b));
    return sortRows(m);
  })();
  // Per treatment: dihitung per orang. Harga orang dengan beberapa treatment dibagi rata ke treatment-nya.
  const byTreatment = (() => {
    const m = new Map();
    for (const b of stats.done) {
      const people = Array.isArray(b.items) && b.items.length ? b.items : [{ treatments: [b.treatment || 'Lainnya'], price: b.price || 0 }];
      for (const p of people) {
        const list = p.treatments?.length ? p.treatments : ['Lainnya'];
        for (const t of list) add(m, t, (p.price || 0) / list.length, 1);
      }
    }
    return sortRows(m);
  })();

  const shiftMonth = (n) =>
    setMonth((v) => {
      const d = new Date(v.y, v.m + n, 1);
      return { y: d.getFullYear(), m: d.getMonth() };
    });

  return (
    <div className="reports">
      <div className="page-head">
        <div>
          <h1>Laporan</h1>
          <p className="muted">Pendapatan dihitung dari jadwal berstatus Selesai.</p>
        </div>
      </div>

      {/* Filter */}
      <section className="card report-filters">
        <div className="segmented full">
          <button className={mode === 'bulan' ? 'active' : ''} onClick={() => setMode('bulan')}>
            Per bulan
          </button>
          <button className={mode === 'rentang' ? 'active' : ''} onClick={() => setMode('rentang')}>
            Rentang tanggal
          </button>
        </div>

        {mode === 'bulan' ? (
          <div className="month-nav">
            <button className="icon-btn round" onClick={() => shiftMonth(-1)} aria-label="Bulan sebelumnya">
              <IconChevronLeft />
            </button>
            <strong>
              {MONTHS[month.m]} {month.y}
            </strong>
            <button className="icon-btn round" onClick={() => shiftMonth(1)} aria-label="Bulan berikutnya">
              <IconChevronRight />
            </button>
          </div>
        ) : (
          <div className="range-fields">
            <div className="field">
              <label>Dari</label>
              <DatePicker compact value={custom.from} onChange={(v) => setCustom((c) => ({ ...c, from: v }))} />
            </div>
            <div className="field">
              <label>Sampai</label>
              <DatePicker compact value={custom.to} onChange={(v) => setCustom((c) => ({ ...c, to: v }))} />
            </div>
          </div>
        )}
        {!rangeOk && <div className="alert">Rentang tidak valid (tanggal awal harus sebelum akhir, maksimal 1 tahun).</div>}

        <Select value={artistId} onChange={setArtistId} aria-label="Filter nail artist">
          <option value="">Semua nail artist</option>
          {artists.map((a) => (
            <option key={a.id} value={a.id}>
              {a.name}
            </option>
          ))}
        </Select>
      </section>

      {error && <div className="alert">{error}</div>}

      {/* Ringkasan */}
      <section className="hero-stat">
        <span className="hero-label">Pendapatan {loading ? '· memuat…' : ''}</span>
        <strong className="hero-value">{formatRupiah(stats.revenue)}</strong>
        <span className="hero-sub">
          {formatDateShort(range.from)} – {formatDateShort(range.to)}
        </span>
      </section>

      <div className="stat-grid">
        <div className="stat">
          <span>Customer selesai</span>
          <strong>{stats.count}</strong>
        </div>
        <div className="stat">
          <span>Rata-rata / customer</span>
          <strong>{formatRupiah(stats.avg)}</strong>
        </div>
        <div className="stat">
          <span>Belum lunas</span>
          <strong>{formatRupiah(stats.unpaid)}</strong>
          <small>sisa tagihan jadwal selesai</small>
        </div>
        <div className="stat">
          <span>DP masuk</span>
          <strong>{formatRupiah(stats.dpIn)}</strong>
          <small>dari {stats.upcomingCount} jadwal mendatang</small>
        </div>
      </div>
      {stats.pipeline > 0 && (
        <p className="pipeline-note">
          Perkiraan tambahan <strong>{formatRupiah(stats.pipeline)}</strong> dari {stats.upcomingCount} jadwal yang belum selesai
          {stats.cancelled ? ` · ${stats.cancelled} jadwal batal` : ''}.
        </p>
      )}

      {/* Grafik */}
      <section className="card">
        <h2 className="card-title">
          Pendapatan per {chartData.length && chartData[0].key.length === 7 ? 'bulan' : 'hari'}
        </h2>
        <BarChart key={`${range.from}_${range.to}_${artistId}`} data={chartData} emptyText="Belum ada pendapatan di rentang ini" />
      </section>

      <section className="card">
        <h2 className="card-title">Per nail artist</h2>
        <RankList rows={byArtist} emptyText="Belum ada data" />
      </section>

      <section className="card">
        <h2 className="card-title">Per treatment</h2>
        <RankList rows={byTreatment} emptyText="Belum ada data" />
      </section>

      {/* Rincian transaksi (tampilan tabel) */}
      <section className="card">
        <button className="list-toggle" onClick={() => setShowList((s) => !s)} aria-expanded={showList}>
          <h2 className="card-title">Rincian transaksi ({stats.done.length})</h2>
          <IconChevronRight className={showList ? 'rot90' : ''} />
        </button>
        {showList && (
          <div className="tx-list">
            {stats.done.length === 0 && <div className="empty small">Belum ada transaksi</div>}
            {stats.done.map((b) => (
              <div key={b.id} className="tx">
                <div className="tx-main">
                  <strong>
                    {b.customer_name}
                    {heads(b) > 1 ? ` (${heads(b)} orang)` : ''}
                  </strong>
                  <span className="muted">
                    {formatDateShort(b.booking_date)} · {b.treatment}
                    {b.artist?.name ? ` · ${b.artist.name}` : ''}
                  </span>
                </div>
                <div className="tx-amount">
                  <strong>{formatRupiah(b.price)}</strong>
                  <span className={`pay-badge pay-${b.price ? (b.paid_full ? 'lunas' : b.dp_amount ? 'dp' : 'belum') : 'none'}`}>
                    {b.price ? (b.paid_full ? 'Lunas' : 'Belum lunas') : 'Tanpa harga'}
                  </span>
                </div>
              </div>
            ))}
          </div>
        )}
      </section>
    </div>
  );
}
