import { useState } from 'react';
import { parseISODate, toISODate, formatDateMedium, MONTHS, DAYS_SHORT } from './api';
import Modal from './Modal';
import { IconCalendar, IconChevronLeft, IconChevronRight, IconChevronDown } from './Icons';

// Kalender bulanan custom (dipakai di DatePicker dan di halaman Jadwal)
export function Calendar({ value, onChange, marks = {} }) {
  const selected = parseISODate(value);
  const [view, setView] = useState({ y: selected.getFullYear(), m: selected.getMonth() });
  const today = toISODate(new Date());

  const first = new Date(view.y, view.m, 1);
  const offset = (first.getDay() + 6) % 7; // Senin = 0
  const daysInMonth = new Date(view.y, view.m + 1, 0).getDate();
  const cells = [];
  for (let i = 0; i < offset; i++) cells.push(null);
  for (let d = 1; d <= daysInMonth; d++) cells.push(toISODate(new Date(view.y, view.m, d)));

  const shift = (n) =>
    setView((v) => {
      const d = new Date(v.y, v.m + n, 1);
      return { y: d.getFullYear(), m: d.getMonth() };
    });

  return (
    <div className="calendar">
      <div className="cal-head">
        <button type="button" className="icon-btn round" onClick={() => shift(-1)} aria-label="Bulan sebelumnya">
          <IconChevronLeft />
        </button>
        <strong>
          {MONTHS[view.m]} {view.y}
        </strong>
        <button type="button" className="icon-btn round" onClick={() => shift(1)} aria-label="Bulan berikutnya">
          <IconChevronRight />
        </button>
      </div>
      <div className="cal-grid cal-dow">
        {DAYS_SHORT.map((d) => (
          <span key={d}>{d}</span>
        ))}
      </div>
      <div className="cal-grid">
        {cells.map((iso, i) =>
          iso ? (
            <button
              type="button"
              key={iso}
              className={['cal-day', iso === value && 'selected', iso === today && 'today'].filter(Boolean).join(' ')}
              onClick={() => onChange(iso)}
            >
              {Number(iso.slice(8))}
              {marks[iso] ? <i className="cal-dot" /> : null}
            </button>
          ) : (
            <span key={`e${i}`} />
          )
        )}
      </div>
      <div className="cal-foot">
        <button type="button" className="btn btn-ghost btn-sm" onClick={() => onChange(today)}>
          Hari ini
        </button>
      </div>
    </div>
  );
}

// Field tanggal: tombol yang membuka kalender dalam bottom sheet
export default function DatePicker({ value, onChange, compact = false }) {
  const [open, setOpen] = useState(false);
  return (
    <>
      <button type="button" className="field-btn" onClick={() => setOpen(true)}>
        <IconCalendar className="field-icon" />
        <span>
          {compact
            ? parseISODate(value).toLocaleDateString('id-ID', { day: 'numeric', month: 'short', year: 'numeric' })
            : formatDateMedium(value)}
        </span>
        <IconChevronDown className="field-chevron" />
      </button>
      {open && (
        <Modal title="Pilih tanggal" size="small" onClose={() => setOpen(false)}>
          <Calendar
            value={value}
            onChange={(v) => {
              onChange(v);
              setOpen(false);
            }}
          />
        </Modal>
      )}
    </>
  );
}
