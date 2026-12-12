import { IconChevronDown } from './Icons';

const HOURS = Array.from({ length: 17 }, (_, i) => String(i + 6).padStart(2, '0')); // 06–22
const MINUTES = ['00', '15', '30', '45'];

// Dropdown sederhana bergaya custom (native select agar nyaman di HP)
export function Select({ value, onChange, children, className = '', ...rest }) {
  return (
    <div className={`select ${className}`}>
      <select value={value} onChange={(e) => onChange(e.target.value)} {...rest}>
        {children}
      </select>
      <IconChevronDown className="select-chevron" />
    </div>
  );
}

// Pilih jam: dua dropdown (jam & menit)
export default function TimePicker({ value, onChange }) {
  const [h, m] = (value || '10:00').split(':');
  const hours = HOURS.includes(h) ? HOURS : [...HOURS, h].sort();
  const minutes = MINUTES.includes(m) ? MINUTES : [...MINUTES, m].sort();
  return (
    <div className="time-picker">
      <Select value={h} onChange={(v) => onChange(`${v}:${m}`)} aria-label="Jam">
        {hours.map((x) => (
          <option key={x} value={x}>
            {x}
          </option>
        ))}
      </Select>
      <span className="time-sep">:</span>
      <Select value={m} onChange={(v) => onChange(`${h}:${v}`)} aria-label="Menit">
        {minutes.map((x) => (
          <option key={x} value={x}>
            {x}
          </option>
        ))}
      </Select>
    </div>
  );
}
