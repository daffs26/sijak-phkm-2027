"use client";

import type { ReactNode } from "react";
import { AnimatedMetricText, Reveal } from "@/components/sijak/motion-primitives";

export interface MobileSummaryStat {
  label: string;
  value: ReactNode;
  tone?: "default" | "navy" | "destructive";
}

interface MobileSummaryCardProps {
  headerTop?: ReactNode;
  eyebrow: string;
  metric: string;
  metricSuffix?: ReactNode;
  compareLabel?: string;
  gaugeLabel: string;
  gaugePercent: number;
  stats?: MobileSummaryStat[];
  footer?: ReactNode;
  decorativeCircles?: boolean;
  variant?: "drop" | "pop";
  className?: string;
}

const STAT_TONE_CLASSES: Record<
  NonNullable<MobileSummaryStat["tone"]>,
  string
> = {
  default: "text-foreground",
  navy: "text-umb-navy",
  destructive: "text-destructive",
};

export function MobileSummaryCard({
  headerTop,
  eyebrow,
  metric,
  metricSuffix,
  compareLabel,
  gaugeLabel,
  gaugePercent,
  stats,
  footer,
  decorativeCircles = false,
  variant = "pop",
  className = "md:hidden",
}: MobileSummaryCardProps) {
  return (
    <Reveal variant={variant} className={className}>
      <div className="overflow-hidden rounded-2xl border border-umb-navy/15 bg-surface shadow-[0_10px_26px_-14px_rgba(2,44,104,0.25)]">
        <div className="relative overflow-hidden bg-gradient-to-br from-[#022C68] via-[#03367D] to-[#0548A3] px-4 py-3.5 text-white shadow-[inset_0_1px_0_rgba(255,255,255,0.14)]">
          {decorativeCircles && (
            <>
              <div
                aria-hidden="true"
                className="pointer-events-none absolute -top-14 -right-14 size-44 rounded-full border border-white/10"
              />
              <div
                aria-hidden="true"
                className="pointer-events-none absolute -top-8 -right-8 size-32 rounded-full border border-white/10"
              />
            </>
          )}

          {headerTop && (
            <div className="relative mb-3.5 border-b border-white/10 pb-3">
              {headerTop}
            </div>
          )}

          <div className="relative flex items-end justify-between gap-3">
            <div className="min-w-0">
              <p className="text-[11px] font-medium text-white/75">{eyebrow}</p>
              <div className="mt-1 flex flex-wrap items-baseline gap-2">
                <span className="text-3xl leading-none font-extrabold tracking-tight tabular-nums">
                  <AnimatedMetricText value={metric} />
                </span>
                {metricSuffix}
              </div>
              {compareLabel && (
                <p className="mt-1.5 text-[11px] text-white/75">
                  {compareLabel}
                </p>
              )}
            </div>

            <div className="min-w-[104px] shrink-0 rounded-xl border border-white/15 bg-white/[0.08] px-3 py-2 text-right">
              <p className="text-[10px] font-medium text-white/75">
                {gaugeLabel}
              </p>
              <p className="mt-0.5 text-base font-extrabold text-white tabular-nums">
                {gaugePercent}%
              </p>
              <div className="mt-1 h-1.5 w-full overflow-hidden rounded-full bg-white/15">
                <div
                  style={{ width: `${gaugePercent}%` }}
                  className="h-full rounded-full bg-umb-cyan"
                />
              </div>
            </div>
          </div>
        </div>

        {stats && stats.length > 0 && (
          <div className="grid grid-cols-3 divide-x divide-line bg-surface">
            {stats.map((stat) => (
              <div key={stat.label} className="min-w-0 px-3 py-2.5">
                <p className="truncate text-[11px] font-medium text-muted-foreground">
                  {stat.label}
                </p>
                <p
                  className={`mt-0.5 text-base font-extrabold tabular-nums ${
                    STAT_TONE_CLASSES[stat.tone ?? "default"]
                  }`}
                >
                  {stat.value}
                </p>
              </div>
            ))}
          </div>
        )}

        {footer}
      </div>
    </Reveal>
  );
}
