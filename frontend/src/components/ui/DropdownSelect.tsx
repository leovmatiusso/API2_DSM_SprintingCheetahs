import { useId, useRef, useState, type KeyboardEvent } from "react";
import { Check, ChevronDown } from "lucide-react";

import FecharSelectAoClicarFora from "@/templates/compartilhadas/FecharSelectAoClicarFora";

export interface DropdownOption {
  value: string;
  label: string;
}

interface DropdownSelectProps {
  id?: string;
  label?: string;
  value: string;
  options: DropdownOption[];
  placeholder: string;
  required?: boolean;
  disabled?: boolean;
  onChange: (value: string) => void;
}

/** Seletor compartilhado com menu consistente e adaptável à largura da tela. */
export default function DropdownSelect({
  id,
  label,
  value,
  options,
  placeholder,
  required = false,
  disabled = false,
  onChange,
}: DropdownSelectProps) {
  const generatedId = useId();
  const triggerId = id ?? generatedId;
  const listId = `${triggerId}-options`;
  const containerRef = useRef<HTMLDivElement>(null);
  const [open, setOpen] = useState(false);
  const selected = options.find((option) => option.value === value);

  FecharSelectAoClicarFora(containerRef, open, () => setOpen(false));

  function selectOption(option: DropdownOption) {
    onChange(option.value);
    setOpen(false);
  }

  function handleKeyDown(event: KeyboardEvent<HTMLButtonElement>) {
    if (event.key === "Escape") {
      setOpen(false);
      return;
    }

    if (event.key === "ArrowDown" || event.key === "ArrowUp") {
      event.preventDefault();
      if (!open) {
        setOpen(true);
        return;
      }

      const currentIndex = options.findIndex((option) => option.value === value);
      const direction = event.key === "ArrowDown" ? 1 : -1;
      const nextIndex = currentIndex < 0
        ? (direction > 0 ? 0 : options.length - 1)
        : (currentIndex + direction + options.length) % options.length;
      const nextOption = options[nextIndex];
      if (nextOption) onChange(nextOption.value);
    }
  }

  return (
    <div ref={containerRef} className="relative w-full min-w-0 self-start">
      {label && (
        <label htmlFor={triggerId} className="text-text-muted mb-2 block text-sm font-semibold">
          {label}
          {required && <span className="text-danger ml-0.5 font-light" aria-hidden="true">*</span>}
        </label>
      )}

      <button
        id={triggerId}
        type="button"
        aria-haspopup="listbox"
        aria-expanded={open}
        aria-controls={open ? listId : undefined}
        aria-required={required || undefined}
        disabled={disabled}
        onKeyDown={handleKeyDown}
        onClick={() => setOpen((current) => !current)}
        className="bg-bg border-border hover:border-border-hover focus:border-primary focus:ring-primary flex h-11 w-full min-w-0 cursor-pointer items-center justify-between gap-3 rounded-lg border px-3 text-left text-sm outline-none transition focus:ring-2 disabled:cursor-not-allowed disabled:opacity-50"
      >
        <span className={`min-w-0 truncate ${selected ? "text-text" : "text-text-muted"}`}>
          {selected?.label ?? placeholder}
        </span>
        <ChevronDown size={18} className="text-text-muted shrink-0 transition-transform" aria-hidden="true" />
      </button>

      {open && (
        <div
          id={listId}
          role="listbox"
          aria-labelledby={label ? triggerId : undefined}
          className="bg-bg border-border absolute inset-x-0 top-full z-50 mt-1 max-h-[min(15rem,40dvh)] overflow-y-auto overscroll-contain rounded-lg border p-1 shadow-lg"
        >
          {options.map((option) => (
            <button
              key={option.value}
              type="button"
              role="option"
              aria-selected={option.value === value}
              onClick={() => selectOption(option)}
              className="text-text hover:bg-bg-tertiary flex min-h-7 w-full min-w-0 cursor-pointer items-center justify-between gap-2 rounded-md px-2 py-0.5 text-left text-[13px] leading-5 transition"
            >
              <span className="min-w-0 break-words">{option.label}</span>
              {option.value === value && <Check size={16} className="text-primary shrink-0" aria-hidden="true" />}
            </button>
          ))}
        </div>
      )}
    </div>
  );
}
