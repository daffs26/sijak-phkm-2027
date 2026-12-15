"use client";

import { useEffect, useId, useRef, useState } from "react";
import { createPortal } from "react-dom";
import { ChevronDown, Clock, Keyboard } from "lucide-react";

interface SijakTimePickerProps {
  id?: string;
  value: string;
  onChange: (nextTime: string) => void;
  hasError?: boolean;
  ariaLabel?: string;
}

interface AnchorPos {
  top: number;
  left: number;
  openUpward: boolean;
}

const ITEM_HEIGHT = 40;
const HOURS = Array.from({ length: 24 }, (_, i) => String(i).padStart(2, "0"));
const MINUTES = Array.from({ length: 60 }, (_, i) =>
  String(i).padStart(2, "0")
);

function parseTime(value: string): { hour: string; minute: string } {
  const [h = "08", m = "00"] = value.includes(":") ? value.split(":") : [];
  const hSafe = HOURS.includes(h.padStart(2, "0")) ? h.padStart(2, "0") : "08";
  const mSafe = MINUTES.includes(m.padStart(2, "0"))
    ? m.padStart(2, "0")
    : "00";
  return { hour: hSafe, minute: mSafe };
}

function getNowTime(): { hour: string; minute: string } {
  const now = new Date();
  return {
    hour: String(now.getHours()).padStart(2, "0"),
    minute: String(now.getMinutes()).padStart(2, "0"),
  };
}

interface WheelColumnProps {
  items: string[];
  selectedValue: string;
  syncValue: string;
  syncNonce: number;
  onSelect: (val: string) => void;
  label: string;
}

function WheelColumn({
  items,
  selectedValue,
  syncValue,
  syncNonce,
  onSelect,
  label,
}: WheelColumnProps) {
  const listRef = useRef<HTMLDivElement>(null);
  const selectedIdx = Math.max(0, items.indexOf(selectedValue));

  useEffect(() => {
    const el = listRef.current;
    if (!el) return;
    const targetIdx = Math.max(0, items.indexOf(syncValue));
    el.scrollTo({ top: targetIdx * ITEM_HEIGHT, behavior: "instant" });
  }, [syncNonce, syncValue, items]);

  function handleScroll() {
    const el = listRef.current;
    if (!el) return;
    const idx = Math.round(el.scrollTop / ITEM_HEIGHT);
    const clamped = Math.max(0, Math.min(items.length - 1, idx));
    const nextVal = items[clamped];
    if (nextVal && nextVal !== selectedValue) {
      onSelect(nextVal);
    }
  }

  function scrollToIndex(idx: number) {
    const el = listRef.current;
    onSelect(items[idx]);
    if (el) {
      el.scrollTo({ top: idx * ITEM_HEIGHT, behavior: "smooth" });
    }
  }

  return (
    <div
      ref={listRef}
      onScroll={handleScroll}
      aria-label={label}
      className="relative z-10 h-[200px] w-16 snap-y snap-mandatory overflow-y-auto py-[80px] [scrollbar-width:none] [&::-webkit-scrollbar]:hidden"
    >
      {items.map((item, idx) => {
        const distance = Math.abs(idx - selectedIdx);
        const visualClass =
          distance === 0
            ? "text-xl font-bold text-foreground scale-100"
            : distance === 1
              ? "text-base font-medium text-muted-foreground scale-95"
              : distance === 2
                ? "text-xs font-normal text-slate-400 scale-90"
                : "text-[11px] font-normal text-slate-300 scale-90";

        return (
          <button
            key={item}
            type="button"
            onClick={() => scrollToIndex(idx)}
            className={`flex h-[40px] w-full snap-center items-center justify-center tabular-nums transition-[color,transform] duration-150 motion-reduce:transition-none focus-visible:outline-none ${visualClass}`}
          >
            {item}
          </button>
        );
      })}
    </div>
  );
}

const FIXED_PRESETS = [
  { label: "06:00", hour: "06", minute: "00" },
  { label: "14:00", hour: "14", minute: "00" },
  { label: "18:00", hour: "18", minute: "00" },
] as const;

export function SijakTimePicker({
  id,
  value,
  onChange,
  hasError = false,
  ariaLabel = "Pilih jam keberangkatan",
}: SijakTimePickerProps) {
  const [open, setOpen] = useState(false);
  const [anchor, setAnchor] = useState<AnchorPos | null>(null);
  const [syncNonce, setSyncNonce] = useState(0);
  const [syncHour, setSyncHour] = useState("08");
  const [syncMinute, setSyncMinute] = useState("00");
  const [draftHour, setDraftHour] = useState("08");
  const [draftMinute, setDraftMinute] = useState("00");
  const [manualMode, setManualMode] = useState(false);
  const [manualText, setManualText] = useState("");
  const containerRef = useRef<HTMLDivElement>(null);
  const desktopPanelRef = useRef<HTMLDivElement>(null);
  const mobilePanelRef = useRef<HTMLDivElement>(null);
  const generatedId = useId();
  const panelId = `${id ?? generatedId}-panel`;

  useEffect(() => {
    if (!open) return;

    function handleClickOutside(event: MouseEvent) {
      const target = event.target as Node;
      if (
        containerRef.current?.contains(target) ||
        desktopPanelRef.current?.contains(target) ||
        mobilePanelRef.current?.contains(target)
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
        const panelWidth = 312;
        const clampedLeft = Math.max(
          12,
          Math.min(rect.left, window.innerWidth - panelWidth - 12)
        );
        const spaceBelow = window.innerHeight - rect.bottom;
        const openUpward = spaceBelow < 360 && rect.top > 360;
        setAnchor({
          top: openUpward ? rect.top - 8 : rect.bottom + 8,
          left: clampedLeft,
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
  }, [open]);

  function syncWheelTo(hour: string, minute: string) {
    setSyncHour(hour);
    setSyncMinute(minute);
    setDraftHour(hour);
    setDraftMinute(minute);
    setManualText(`${hour}:${minute}`);
    setManualMode(false);
    setSyncNonce((n) => n + 1);
  }

  function openPicker() {
    const parsed = parseTime(value);
    syncWheelTo(parsed.hour, parsed.minute);

    if (containerRef.current && typeof window !== "undefined") {
      const rect = containerRef.current.getBoundingClientRect();
      const panelWidth = 312;
      const clampedLeft = Math.max(
        12,
        Math.min(rect.left, window.innerWidth - panelWidth - 12)
      );
      const spaceBelow = window.innerHeight - rect.bottom;
      const openUpward = spaceBelow < 360 && rect.top > 360;
      setAnchor({
        top: openUpward ? rect.top - 8 : rect.bottom + 8,
        left: clampedLeft,
        openUpward,
      });
    }
    setOpen(true);
  }

  function handlePresetNow() {
    const now = getNowTime();
    syncWheelTo(now.hour, now.minute);
  }

  function handleApply() {
    if (manualMode) {
      const parsed = parseTime(manualText);
      onChange(`${parsed.hour}:${parsed.minute}`);
    } else {
      onChange(`${draftHour}:${draftMinute}`);
    }
    setOpen(false);
  }

  const pickerBody = (
    <>
      <p className="text-center text-sm font-bold text-foreground">
        Waktu (WIB)
      </p>

      {!manualMode ? (
        <div className="relative my-3 flex items-center justify-center">
          <div
            aria-hidden="true"
            className="pointer-events-none absolute inset-x-4 top-1/2 h-11 -translate-y-1/2 rounded-2xl bg-surface-muted"
          />

          <div
            aria-hidden="true"
            className="pointer-events-none absolute inset-x-0 top-0 z-20 h-14 bg-gradient-to-b from-surface via-surface/80 to-transparent"
          />
          <div
            aria-hidden="true"
            className="pointer-events-none absolute inset-x-0 bottom-0 z-20 h-14 bg-gradient-to-t from-surface via-surface/80 to-transparent"
          />

          <WheelColumn
            items={HOURS}
            selectedValue={draftHour}
            syncValue={syncHour}
            syncNonce={syncNonce}
            onSelect={setDraftHour}
            label="Pilih jam"
          />

          <span
            aria-hidden="true"
            className="relative z-10 px-1 pb-0.5 text-xl font-bold text-foreground"
          >
            :
          </span>

          <WheelColumn
            items={MINUTES}
            selectedValue={draftMinute}
            syncValue={syncMinute}
            syncNonce={syncNonce}
            onSelect={setDraftMinute}
            label="Pilih menit"
          />
        </div>
      ) : (
        <div className="my-8 flex flex-col items-center gap-2">
          <label
            htmlFor={`${panelId}-manual`}
            className="text-xs font-medium text-muted-foreground"
          >
            Ketik format 24 jam (contoh: 08:15)
          </label>
          <input
            id={`${panelId}-manual`}
            type="text"
            maxLength={5}
            value={manualText}
            onChange={(e) => setManualText(e.target.value)}
            placeholder="08:00"
            className="h-12 w-36 rounded-2xl border border-umb-cyan bg-surface-muted/60 text-center text-2xl font-bold text-foreground tabular-nums outline-none"
          />
        </div>
      )}

      <div className="mb-4">
        <p className="mb-2 text-xs font-medium text-muted-foreground">
          Waktu cepat
        </p>
        <div className="grid grid-cols-4 gap-1.5">
          <button
            type="button"
            onClick={handlePresetNow}
            className="min-h-9 rounded-xl border border-umb-navy bg-accent/60 px-1.5 text-xs font-semibold text-umb-navy transition-colors hover:bg-accent"
          >
            Sekarang
          </button>
          {FIXED_PRESETS.map((preset) => {
            const isActive =
              draftHour === preset.hour && draftMinute === preset.minute;
            return (
              <button
                key={preset.label}
                type="button"
                onClick={() => syncWheelTo(preset.hour, preset.minute)}
                className={`min-h-9 rounded-xl border px-1.5 text-xs font-semibold tabular-nums transition-colors ${
                  isActive
                    ? "border-umb-navy bg-accent/60 text-umb-navy"
                    : "border-line bg-surface text-foreground hover:bg-surface-muted"
                }`}
              >
                {preset.label}
              </button>
            );
          })}
        </div>
      </div>

      <div className="flex items-center gap-2">
        <button
          type="button"
          onClick={() => {
            setManualText(`${draftHour}:${draftMinute}`);
            setManualMode((prev) => !prev);
          }}
          aria-label={manualMode ? "Kembali ke roda waktu" : "Ketik jam manual"}
          className={`flex size-10 shrink-0 items-center justify-center rounded-xl border transition-colors ${
            manualMode
              ? "border-umb-navy bg-accent text-umb-navy"
              : "border-line bg-surface text-muted-foreground hover:bg-surface-muted hover:text-foreground"
          }`}
        >
          <Keyboard className="size-4" />
        </button>

        <button
          type="button"
          onClick={() => setOpen(false)}
          className="h-10 flex-1 rounded-xl bg-surface-muted text-xs font-semibold text-foreground transition-colors hover:bg-slate-200"
        >
          Batal
        </button>

        <button
          type="button"
          onClick={handleApply}
          className="h-10 flex-1 rounded-xl bg-umb-navy text-xs font-semibold text-white shadow-xs transition-colors hover:bg-umb-navy-hover"
        >
          Terapkan
        </button>
      </div>
    </>
  );

  return (
    <div ref={containerRef} className="relative min-w-0 flex-1">
      <button
        id={id}
        type="button"
        aria-label={ariaLabel}
        aria-expanded={open}
        aria-controls={panelId}
        onClick={() => (open ? setOpen(false) : openPicker())}
        className={`flex min-h-11 w-full min-w-0 items-center justify-between gap-2 rounded-xl border bg-surface px-3.5 text-left text-sm shadow-xs transition-colors duration-150 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring ${
          hasError
            ? "border-destructive ring-2 ring-destructive/20"
            : open
              ? "border-umb-cyan ring-2 ring-umb-cyan/20"
              : "border-line hover:border-slate-300"
        }`}
      >
        <span className="inline-flex min-w-0 items-center gap-2 font-semibold text-foreground tabular-nums">
          <Clock
            className={`size-4 shrink-0 ${
              open ? "text-umb-navy" : "text-muted-foreground"
            }`}
          />
          <span className="truncate">{value || "--:--"}</span>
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
            {/* Popover Desktop terpasang ke body & terjaga di dalam batas viewport */}
            {anchor && (
              <div
                ref={desktopPanelRef}
                id={panelId}
                role="dialog"
                aria-label="Pemilih waktu keberangkatan"
                style={{
                  top: anchor.top,
                  left: anchor.left,
                  transform: anchor.openUpward ? "translateY(-100%)" : undefined,
                }}
                className="animate-in fade-in zoom-in-95 fixed z-50 hidden w-[312px] rounded-3xl border border-line bg-surface p-4 shadow-2xl duration-150 sm:block"
              >
                {pickerBody}
              </div>
            )}

            {/* Sheet Mobile aman dari tepi layar maupun frame Card */}
            <div
              className="fixed inset-0 z-50 flex items-end justify-center bg-foreground/40 p-3 pb-[max(0.75rem,env(safe-area-inset-bottom))] backdrop-blur-[1px] sm:hidden"
              onClick={() => setOpen(false)}
            >
              <div
                ref={mobilePanelRef}
                role="dialog"
                aria-label="Pemilih waktu keberangkatan"
                onClick={(e) => e.stopPropagation()}
                className="animate-in slide-in-from-bottom-4 fade-in w-full max-w-sm rounded-3xl border border-line bg-surface p-4 shadow-2xl duration-150"
              >
                {pickerBody}
              </div>
            </div>
          </>,
          document.body
        )}
    </div>
  );
}
