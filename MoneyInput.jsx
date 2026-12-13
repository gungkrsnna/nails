// Input nominal Rupiah dengan pemisah ribuan otomatis (150.000)
export default function MoneyInput({ value, onChange, id, placeholder = '0', ...rest }) {
  const display = value ? Number(value).toLocaleString('id-ID') : '';
  return (
    <div className="money-input">
      <span className="money-prefix">Rp</span>
      <input
        id={id}
        type="text"
        inputMode="numeric"
        autoComplete="off"
        value={display}
        placeholder={placeholder}
        onChange={(e) => {
          const digits = e.target.value.replace(/[^0-9]/g, '').slice(0, 10);
          onChange(digits ? Number(digits) : 0);
        }}
        {...rest}
      />
    </div>
  );
}
