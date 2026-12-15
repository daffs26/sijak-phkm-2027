"use client";

import { useEffect, useRef } from "react";

type RevealVariant = "rise" | "drop" | "pop" | "fade";

interface RevealProps {
  children: React.ReactNode;
  className?: string;
  /** Jeda sebelum animasi mulai, dalam milidetik. */
  delay?: number;
  variant?: RevealVariant;
}

/**
 * Pembungkus animasi masuk berbasis CSS (opacity + transform).
 * Tidak memakai JavaScript animasi, sehingga ringan dan tidak memicu render ulang.
 */
export function Reveal({
  children,
  className = "",
  delay = 0,
  variant = "rise",
}: RevealProps) {
  return (
    <div
      className={`sj-${variant} ${className}`}
      style={{ "--d": `${delay}ms` } as React.CSSProperties}
    >
      {children}
    </div>
  );
}

interface ParsedMetric {
  animatable: boolean;
  prefix: string;
  target: number;
  decimals: number;
  hasThousandsDot: boolean;
  suffix: string;
}

const NOT_ANIMATABLE: ParsedMetric = {
  animatable: false,
  prefix: "",
  target: 0,
  decimals: 0,
  hasThousandsDot: false,
  suffix: "",
};

function parseIndonesianMetric(raw: string): ParsedMetric {
  const trimmed = raw.trim();
  if (trimmed.includes(":") || trimmed.includes("/")) return NOT_ANIMATABLE;

  const match = trimmed.match(/^([+-]?)\s*([\d.]+(?:,\d+)?)\s*(.*)$/);
  if (!match) return NOT_ANIMATABLE;

  const numPart = match[2];
  const [, decimalPart] = numPart.split(",");
  const target = Number(numPart.replace(/\./g, "").replace(",", "."));
  if (Number.isNaN(target)) return NOT_ANIMATABLE;

  return {
    animatable: true,
    prefix: match[1] ?? "",
    target,
    decimals: decimalPart ? decimalPart.length : 0,
    hasThousandsDot: numPart.includes("."),
    suffix: match[3] ?? "",
  };
}

function formatMetricValue(val: number, parsed: ParsedMetric): string {
  const [intRaw, decRaw] = val.toFixed(parsed.decimals).split(".");
  const intText = parsed.hasThousandsDot
    ? Number(intRaw).toLocaleString("id-ID")
    : intRaw;
  const numText = decRaw ? `${intText},${decRaw}` : intText;
  return `${parsed.prefix}${numText}${parsed.suffix}`;
}

interface AnimatedMetricTextProps {
  value: string;
  /** Jeda sebelum hitungan mulai, dalam milidetik. */
  delay?: number;
  /** Lama hitungan, dalam milidetik. */
  duration?: number;
}

/**
 * Angka hitung naik. Teks diperbarui langsung pada elemen DOM lewat
 * requestAnimationFrame, jadi React tidak dirender ulang di setiap frame.
 */
export function AnimatedMetricText({
  value,
  delay = 0,
  duration = 320,
}: AnimatedMetricTextProps) {
  const ref = useRef<HTMLSpanElement>(null);

  useEffect(() => {
    const el = ref.current;
    const parsed = parseIndonesianMetric(value);
    if (!el || !parsed.animatable) return;
    if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;

    let frame = 0;
    let startTime = 0;
    el.textContent = formatMetricValue(0, parsed);

    const tick = (now: number) => {
      if (!startTime) startTime = now;
      const progress = Math.min((now - startTime) / duration, 1);
      const eased = 1 - Math.pow(1 - progress, 3);
      el.textContent = formatMetricValue(parsed.target * eased, parsed);
      if (progress < 1) {
        frame = requestAnimationFrame(tick);
      } else {
        el.textContent = value;
      }
    };

    const timer = window.setTimeout(() => {
      frame = requestAnimationFrame(tick);
    }, delay);

    return () => {
      window.clearTimeout(timer);
      cancelAnimationFrame(frame);
      el.textContent = value;
    };
  }, [value, delay, duration]);

  return <span ref={ref}>{value}</span>;
}
