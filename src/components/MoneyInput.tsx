import { thousands } from '../lib/format';

interface MoneyInputProps {
  value: number;
  onChange: (value: number) => void;
  placeholder?: string;
  autoFocus?: boolean;
  ariaLabel?: string;
  id?: string;
}

/** Input nominal Rupiah: hanya angka, tampil dengan pemisah ribuan. */
export function MoneyInput({ value, onChange, placeholder = '0', autoFocus, ariaLabel, id }: MoneyInputProps) {
  return (
    <div className="money-input">
      <span className="money-prefix" aria-hidden="true">
        Rp
      </span>
      <input
        id={id}
        type="text"
        inputMode="numeric"
        autoComplete="off"
        aria-label={ariaLabel}
        placeholder={placeholder}
        autoFocus={autoFocus}
        value={thousands(value)}
        onChange={(e) => {
          const digits = e.target.value.replace(/\D/g, '').slice(0, 12);
          onChange(digits ? Number(digits) : 0);
        }}
      />
    </div>
  );
}
