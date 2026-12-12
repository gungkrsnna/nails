import { useEffect, useState } from 'react';
import { api } from './api';
import { IconCalendar, IconCopy, IconShare, IconBell } from './Icons';
import { confirmDialog } from './ConfirmDialog';

const isIOS = () => /iPad|iPhone|iPod/.test(navigator.userAgent) || (navigator.platform === 'MacIntel' && navigator.maxTouchPoints > 1);

// Kotak berisi tombol langganan kalender.
// endpoint: '/me/calendar' (akun sendiri) atau '/artists/:id/calendar' (admin untuk artist)
export function CalendarLinkBox({ endpoint, name }) {
  const [links, setLinks] = useState(null);
  const [error, setError] = useState('');
  const [msg, setMsg] = useState('');
  const [manualCopy, setManualCopy] = useState(false);

  useEffect(() => {
    api(endpoint)
      .then(setLinks)
      .catch((e) => setError(e.message));
  }, [endpoint]);

  const flash = (t) => {
    setMsg(t);
    setTimeout(() => setMsg(''), 2500);
  };

  const copy = async () => {
    try {
      await navigator.clipboard.writeText(links.url);
      flash('Link disalin');
    } catch {
      setManualCopy(true);
    }
  };

  const share = async () => {
    try {
      await navigator.share({ title: `Kalender Zortea Studio${name ? ` – ${name}` : ''}`, url: links.webcal });
    } catch {
      /* dibatalkan */
    }
  };

  const reset = async () => {
    const ok = await confirmDialog({
      title: 'Buat link baru?',
      message: 'Link lama akan berhenti bekerja, dan kalender di HP harus dilanggan ulang dengan link baru.',
      confirmText: 'Buat link baru',
      danger: true,
    });
    if (!ok) return;
    try {
      setLinks(await api(`${endpoint}/reset`, { method: 'POST' }));
      flash('Link baru dibuat');
    } catch (e) {
      setError(e.message);
    }
  };

  if (error) return <div className="alert">{error}</div>;
  if (!links) return <div className="muted">Memuat link…</div>;

  const reminders = links.reminders?.length ? links.reminders.map((m) => `${m} menit`).join(' & ') : null;

  return (
    <div className="cal-sync">
      {reminders && (
        <div className="cal-sync-note">
          <IconBell width="18" height="18" /> Alarm berbunyi {reminders} sebelum jadwal dimulai.
        </div>
      )}

      <a className="btn btn-primary btn-block btn-lg" href={links.webcal}>
        <IconCalendar /> {isIOS() ? 'Tambahkan ke Kalender iPhone' : 'Buka di aplikasi Kalender'}
      </a>
      <a className="btn btn-ghost btn-block" href={links.google} target="_blank" rel="noreferrer">
        Tambahkan ke Google Calendar
      </a>

      <div className="cal-sync-actions">
        <button type="button" className="btn btn-ghost btn-sm" onClick={copy}>
          <IconCopy width="16" height="16" /> Salin link
        </button>
        {typeof navigator !== 'undefined' && navigator.share && (
          <button type="button" className="btn btn-ghost btn-sm" onClick={share}>
            <IconShare width="16" height="16" /> Bagikan
          </button>
        )}
        <button type="button" className="btn btn-danger-ghost btn-sm" onClick={reset}>
          Buat link baru
        </button>
      </div>
      {manualCopy && (
        <div className="field">
          <label htmlFor="cal-link">Tekan lama lalu pilih Salin:</label>
          <input id="cal-link" readOnly value={links.url} onFocus={(e) => e.target.select()} />
        </div>
      )}
      {msg && <div className="alert alert-ok">{msg}</div>}
    </div>
  );
}

export default function CalendarSync({ user }) {
  const isAdmin = user.role === 'admin';
  return (
    <div className="calendar-page">
      <div className="page-head">
        <div>
          <h1>Kalender HP</h1>
          <p className="muted">
            {isAdmin
              ? 'Semua jadwal salon otomatis masuk ke kalender HP Anda, lengkap dengan alarm.'
              : 'Jadwal Anda otomatis masuk ke kalender HP, lengkap dengan alarm.'}
          </p>
        </div>
      </div>

      <section className="card">
        <CalendarLinkBox endpoint="/me/calendar" />
      </section>

      <section className="card guide">
        <h3>iPhone</h3>
        <ol>
          <li>
            Ketuk <strong>Tambahkan ke Kalender iPhone</strong>, lalu pilih <strong>Berlangganan</strong> (Subscribe).
          </li>
          <li>
            Di halaman berikutnya, <strong>matikan “Hapus Peringatan”</strong> (Remove Alerts) agar alarm tetap berbunyi.
          </li>
          <li>
            Ketuk <strong>Tambah</strong>. Jadwal muncul di aplikasi Kalender.
          </li>
          <li>
            Agar cepat ter-update: <em>Pengaturan → Kalender → Akun → Ambil Data Baru</em>, pilih <strong>Setiap 15 menit</strong>.
          </li>
        </ol>

        <h3>Android</h3>
        <ol>
          <li>
            Paling andal: pasang aplikasi gratis <strong>ICSx⁵</strong> dari Play Store, lalu ketuk <strong>Salin link</strong> dan tempel di ICSx⁵
            (atur sinkron tiap 15 menit, aktifkan alarm).
          </li>
          <li>
            Atau ketuk <strong>Tambahkan ke Google Calendar</strong>. Catatan: Google hanya memperbarui beberapa jam sekali dan memakai
            notifikasi bawaan Google Calendar.
          </li>
        </ol>

        <p className="muted small-note">
          Link ini bersifat pribadi. Jangan dibagikan ke orang lain. Jika tersebar, ketuk <strong>Buat link baru</strong>.
        </p>
      </section>
    </div>
  );
}
