"use client";

import { useEffect, useId, useRef, useState } from "react";
import { Check, ChevronDown } from "lucide-react";

export interface DropdownOption<T extends string = string> {
  value: T;
  label: string;
  hint?: string;
}

interface SijakDropdownProps<T extends string = string> {
  value: T | "";
  onChange: (value: T) => void;
  options: DropdownOption<T>[];
  placeholder?: string;
  ariaLabel?: string;
  id?: string;
  size?: "sm" | "md";
  align?: "left" | "right";
  hasError?: boolean;
  disabled?: boolean;
  className?: string;
  menuClassName?: string;
}

export function SijakDropdown<T extends string = string>({
  value,
  onChange,
  options,
  placeholder = "Pilih salah satu",
  ariaLabel,
  id,
  size = "md",
  align = "left",
  hasError = false,
  disabled = false,
  className = "",
  menuClassName = "",
}: SijakDropdownProps<T>) {
  const [open, setOpen] = useState(false);
  const containerRef = useRef<HTMLDivElement>(null);
  const generatedId = useId();
  const listboxId = `${id ?? generatedId}-listbox`;

  const selectedOption = options.find((opt) => opt.value === value);

  useEffect(() => {
    if (!open) return;

    function handleClickOutside(event: MouseEvent) {
      if (
        containerRef.current &&
        !containerRef.current.contains(event.target as Node)
      ) {
        setOpen(false);
      }
    }

    function handleEscape(event: KeyboardEvent) {
      if (event.key === "Escape") setOpen(false);
    }

    document.addEventListener("mousedown", handleClickOutside);
    document.addEventListener("keydown", handleEscape);
    return () => {
      document.removeEventListener("mousedown", handleClickOutside);
      document.removeEventListener("keydown", handleEscape);
    };
  }, [open]);

  const triggerSizing =
    size === "sm"
      ? "h-9 px-3 text-xs rounded-xl"
      : "min-h-11 px-3.5 text-sm rounded-xl";

  return (
    <div ref={containerRef} className={`relative ${className}`}>
      <button
        id={id}
        type="button"
        disabled={disabled}
        aria-label={ariaLabel}
        aria-haspopup="listbox"
        aria-expanded={open}
        aria-controls={listboxId}
        onClick={() => setOpen((prev) => !prev)}
        className={`flex w-full items-center justify-between gap-2 border bg-surface text-left shadow-xs transition-colors duration-150 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring disabled:cursor-not-allowed disabled:opacity-50 ${triggerSizing} ${
          hasError
            ? "border-destructive ring-2 ring-destructive/20"
            : open
              ? "border-umb-cyan ring-2 ring-umb-cyan/20"
              : "border-line hover:border-slate-300"
        }`}
      >
        <span
          className={`truncate ${
            selectedOption
              ? "font-medium text-foreground"
              : "text-muted-foreground/75"
          }`}
        >
          {selectedOption ? selectedOption.label : placeholder}
        </span>

        <ChevronDown
          className={`size-4 shrink-0 transition-transform duration-200 ${
            open ? "rotate-180 text-umb-navy" : "text-muted-foreground"
          }`}
        />
      </button>

      {open && (
        <div
          id={listboxId}
          role="listbox"
          className={`animate-in fade-in zoom-in-95 slide-in-from-top-1 absolute z-40 mt-2 max-h-64 min-w-full overflow-y-auto rounded-2xl border border-line bg-surface p-1.5 shadow-xl duration-150 ${
            align === "right"
              ? "right-0 origin-top-right"
              : "left-0 origin-top-left"
          } ${menuClassName}`}
        >
          <div className="space-y-0.5">
            {options.map((opt) => {
              const isSelected = opt.value === value;
              return (
                <button
                  key={opt.value}
                  type="button"
                  role="option"
                  aria-selected={isSelected}
                  onClick={() => {
                    onChange(opt.value);
                    setOpen(false);
                  }}
                  className={`flex min-h-10 w-full items-center justify-between gap-3 rounded-xl px-3.5 py-2 text-left transition-colors duration-150 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring ${
                    size === "sm" ? "text-xs" : "text-sm"
                  } ${
                    isSelected
                      ? "bg-accent font-semibold text-umb-navy"
                      : "font-medium text-foreground hover:bg-surface-muted"
                  }`}
                >
                  <span className="min-w-0 truncate">
                    {opt.label}
                    {opt.hint && (
                      <span className="ml-1.5 text-xs font-normal text-muted-foreground">
                        {opt.hint}
                      </span>
                    )}
                  </span>

                  {isSelected && (
                    <Check className="size-3.5 shrink-0 text-umb-navy" />
                  )}
                </button>
              );
            })}
          </div>
        </div>
      )}
    </div>
  );
}
