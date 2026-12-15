"use client";

import { useEffect, useId, useRef, useState } from "react";
import { createPortal } from "react-dom";
import { Check, ChevronDown, X } from "lucide-react";

export interface DropdownOption<T extends string = string> {
  value: T;
  label: string;
  hint?: string;
}

interface AnchorPos {
  top: number;
  left: number;
  width: number;
  openUpward: boolean;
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
  const [anchor, setAnchor] = useState<AnchorPos | null>(null);
  const containerRef = useRef<HTMLDivElement>(null);
  const desktopMenuRef = useRef<HTMLDivElement>(null);
  const mobileSheetRef = useRef<HTMLDivElement>(null);
  const generatedId = useId();
  const listboxId = `${id ?? generatedId}-listbox`;

  const selectedOption = options.find((opt) => opt.value === value);

  useEffect(() => {
    if (!open) return;

    function handleClickOutside(event: MouseEvent) {
      const target = event.target as Node;
      if (
        containerRef.current?.contains(target) ||
        desktopMenuRef.current?.contains(target) ||
        mobileSheetRef.current?.contains(target)
      ) {
        return;
      }
      setOpen(false);
    }

    function handleEscape(event: KeyboardEvent) {
      if (event.key === "Escape") setOpen(false);
    }

    function handleViewportChange() {
      if (window.innerWidth >= 640 && containerRef.current) {
        const rect = containerRef.current.getBoundingClientRect();
        const menuWidth = Math.max(rect.width, 220);
        const rawLeft =
          align === "right" ? rect.right - menuWidth : rect.left;
        const clampedLeft = Math.max(
          12,
          Math.min(rawLeft, window.innerWidth - menuWidth - 12)
        );
        const spaceBelow = window.innerHeight - rect.bottom;
        const openUpward = spaceBelow < 240 && rect.top > 240;
        setAnchor({
          top: openUpward ? rect.top - 8 : rect.bottom + 8,
          left: clampedLeft,
          width: menuWidth,
          openUpward,
        });
      }
    }

    document.addEventListener("mousedown", handleClickOutside);
    document.addEventListener("keydown", handleEscape);
    window.addEventListener("resize", handleViewportChange);
    window.addEventListener("scroll", handleViewportChange, true);
    return () => {
      document.removeEventListener("mousedown", handleClickOutside);
      document.removeEventListener("keydown", handleEscape);
      window.removeEventListener("resize", handleViewportChange);
      window.removeEventListener("scroll", handleViewportChange, true);
    };
  }, [open, align]);

  function handleToggle() {
    if (open) {
      setOpen(false);
      return;
    }

    if (containerRef.current && typeof window !== "undefined") {
      const rect = containerRef.current.getBoundingClientRect();
      const menuWidth = Math.max(rect.width, 220);
      const rawLeft = align === "right" ? rect.right - menuWidth : rect.left;
      const clampedLeft = Math.max(
        12,
        Math.min(rawLeft, window.innerWidth - menuWidth - 12)
      );
      const spaceBelow = window.innerHeight - rect.bottom;
      const openUpward = spaceBelow < 240 && rect.top > 240;
      setAnchor({
        top: openUpward ? rect.top - 8 : rect.bottom + 8,
        left: clampedLeft,
        width: menuWidth,
        openUpward,
      });
    }
    setOpen(true);
  }

  const triggerSizing =
    size === "sm"
      ? "h-9 px-3 text-xs rounded-xl"
      : "min-h-11 px-3.5 text-sm rounded-xl";

  const optionItems = (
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
            className={`flex min-h-11 w-full items-center justify-between gap-3 rounded-xl px-3.5 py-2 text-left transition-colors duration-150 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring sm:min-h-10 ${
              size === "sm" ? "text-sm sm:text-xs" : "text-sm"
            } ${
              isSelected
                ? "bg-accent font-semibold text-umb-navy"
                : "font-medium text-foreground hover:bg-surface-muted"
            }`}
          >
            <span className="min-w-0">
              <span className="block truncate">{opt.label}</span>
              {opt.hint && (
                <span className="block truncate text-xs font-normal text-muted-foreground">
                  {opt.hint}
                </span>
              )}
            </span>

            {isSelected && <Check className="size-4 shrink-0 text-umb-navy" />}
          </button>
        );
      })}
    </div>
  );

  return (
    <div ref={containerRef} className={`relative min-w-0 ${className}`}>
      <button
        id={id}
        type="button"
        disabled={disabled}
        aria-label={ariaLabel}
        aria-haspopup="listbox"
        aria-expanded={open}
        aria-controls={listboxId}
        onClick={handleToggle}
        className={`flex w-full min-w-0 items-center justify-between gap-2 border bg-surface text-left shadow-xs transition-colors duration-150 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring disabled:cursor-not-allowed disabled:opacity-50 ${triggerSizing} ${
          hasError
            ? "border-destructive ring-2 ring-destructive/20"
            : open
              ? "border-umb-cyan ring-2 ring-umb-cyan/20"
              : "border-line hover:border-slate-300"
        }`}
      >
        <span
          className={`min-w-0 truncate ${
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

      {open &&
        typeof document !== "undefined" &&
        createPortal(
          <>
            {/* Popover Desktop (terpasang di body agar tidak pernah terpotong frame Card) */}
            {anchor && (
              <div
                ref={desktopMenuRef}
                id={listboxId}
                role="listbox"
                style={{
                  top: anchor.top,
                  left: anchor.left,
                  width: anchor.width,
                  transform: anchor.openUpward ? "translateY(-100%)" : undefined,
                }}
                className={`animate-in fade-in zoom-in-95 fixed z-50 hidden max-h-64 overflow-y-auto rounded-2xl border border-line bg-surface p-1.5 shadow-xl duration-150 sm:block ${menuClassName}`}
              >
                {optionItems}
              </div>
            )}

            {/* Bottom Sheet Mobile (lebar penuh aman di semua ukuran ponsel) */}
            <div
              className="fixed inset-0 z-50 flex items-end justify-center bg-foreground/40 backdrop-blur-[1px] sm:hidden"
              onClick={() => setOpen(false)}
            >
              <div
                ref={mobileSheetRef}
                role="listbox"
                aria-label={ariaLabel ?? placeholder}
                onClick={(e) => e.stopPropagation()}
                className="animate-in slide-in-from-bottom-4 fade-in max-h-[68dvh] w-full overflow-y-auto rounded-t-3xl border-t border-line bg-surface px-4 pt-3 pb-[max(1rem,env(safe-area-inset-bottom))] shadow-2xl duration-150"
              >
                <div className="mx-auto mb-2.5 h-1.5 w-10 rounded-full bg-line" />
                <div className="mb-2.5 flex items-center justify-between gap-2 border-b border-line pb-2.5">
                  <span className="text-sm font-bold text-foreground">
                    {ariaLabel ?? placeholder}
                  </span>
                  <button
                    type="button"
                    onClick={() => setOpen(false)}
                    aria-label="Tutup pilihan"
                    className="flex size-9 items-center justify-center rounded-full border border-line bg-surface text-muted-foreground"
                  >
                    <X className="size-4" />
                  </button>
                </div>
                {optionItems}
              </div>
            </div>
          </>,
          document.body
        )}
    </div>
  );
}
