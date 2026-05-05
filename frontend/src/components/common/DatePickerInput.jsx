import React, { useRef } from 'react';
import { CalendarDays } from 'lucide-react';

export default function DatePickerInput({
  value,
  onChange,
  className = '',
  min,
  max,
  ...props
}) {
  const inputRef = useRef(null);

  const openPicker = () => {
    if (inputRef.current?.showPicker) {
      inputRef.current.showPicker();
    } else {
      inputRef.current?.focus();
    }
  };

  return (
    <div className="relative">
      <input
        ref={inputRef}
        type="date"
        value={value}
        onChange={onChange}
        onFocus={openPicker}
        min={min}
        max={max}
        className={`w-full cursor-pointer pr-11 ${className}`}
        {...props}
      />
      <button
        type="button"
        onClick={openPicker}
        className="absolute inset-y-0 right-0 flex w-11 items-center justify-center text-slate-400 hover:text-white"
        aria-label="Open calendar"
      >
        <CalendarDays size={18} />
      </button>
    </div>
  );
}
