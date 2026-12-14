"use client";

import { useState } from "react";
import Link from "next/link";
import { ArrowUpRight } from "lucide-react";
import {
  AnimatedMetricText,
  Reveal,
} from "@/components/sijak/motion-primitives";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import type { ChartBarPoint, GaugeSummary } from "@/lib/beranda-data";
import type { AppRoute } from "@/types/sijak";

interface BerandaBarChartProps {
  title: string;
  todayData: ChartBarPoint[];
  weekData: ChartBarPoint[];
}

const PERIOD_TABS = [
  { key: "today", label: "Hari Ini", defaultIdx: 5 },
  { key: "week", label: "7 Hari", defaultIdx: 4 },
] as const;

export function BerandaBarChart({
  title,
  todayData,
  weekData,
}: BerandaBarChartProps) {
  const [period, setPeriod] = useState<"today" | "week">("today");
  const [activeIndex, setActiveIndex] = useState<number>(5);

  const series = period === "today" ? todayData : weekData;
  const maxVal = Math.max(...series.map((d) => Math.max(d.current, d.target)), 10);
  const roundedMax = Math.ceil(maxVal / 10) * 10;
  const safeIndex = activeIndex < series.length ? activeIndex : 0;
  const activePoint = series[safeIndex];

  const yTicks = [
    roundedMax,
    Math.round(roundedMax * 0.66),
    Math.round(roundedMax * 0.33),
    0,
  ];

  return (
    <Reveal delay={180} className="h-full">
      <Card className="h-full gap-4 border border-line bg-surface py-5 shadow-xs ring-0">
        <CardHeader className="flex flex-row items-center justify-between gap-3 px-5">
          <CardTitle className="text-base font-bold text-foreground">
            {title}
          </CardTitle>

          {/* Toggle periode: indikator bergeser dengan transform CSS */}
          <div className="relative inline-grid grid-cols-2 rounded-full border border-line bg-surface-muted/70 p-0.5 text-xs">
            <span
              aria-hidden="true"
              className={`absolute inset-y-0.5 left-0.5 w-[calc(50%-2px)] rounded-full bg-surface shadow-xs transition-transform duration-300 ease-out ${
                period === "week" ? "translate-x-full" : "translate-x-0"
              }`}
            />
            {PERIOD_TABS.map((tab) => (
              <button
                key={tab.key}
                type="button"
                onClick={() => {
                  setPeriod(tab.key);
                  setActiveIndex(tab.defaultIdx);
                }}
                className={`relative z-10 min-w-[76px] rounded-full px-3 py-1 font-semibold transition-colors duration-200 ${
                  period === tab.key
                    ? "text-foreground"
                    : "text-muted-foreground hover:text-foreground"
                }`}
              >
                {tab.label}
              </button>
            ))}
          </div>
        </CardHeader>

        <CardContent className="px-5">
          <div className="relative pt-2">
            {/* Info batang aktif */}
            <div className="mb-4 overflow-hidden rounded-xl border border-line bg-surface-muted/50 px-3.5 py-2 text-xs">
              <div
                key={`${period}-${safeIndex}`}
                className="sj-swap flex items-center justify-between gap-2"
              >
                <span className="font-bold text-foreground">
                  {period === "today"
                    ? `Pukul ${activePoint.label}`
                    : `Hari ${activePoint.label}`}
                </span>
                <div className="flex items-center gap-4 tabular-nums">
                  <span className="inline-flex items-center gap-1.5 text-muted-foreground">
                    <span className="size-2 rounded-full bg-umb-navy" />
                    Armada:{" "}
                    <strong className="font-bold text-foreground">
                      {activePoint.current}
                    </strong>
                  </span>
                  <span className="inline-flex items-center gap-1.5 text-muted-foreground">
                    <span className="size-2 rounded-full bg-umb-cyan" />
                    {activePoint.secondaryLabel}:{" "}
                    <strong className="font-bold text-foreground">
                      {activePoint.secondaryValue}
                    </strong>
                  </span>
                </div>
              </div>
            </div>

            <div className="flex gap-3">
              {/* Skala Sumbu Y */}
              <div className="flex h-44 flex-col justify-between pb-6 text-right text-[11px] font-medium text-muted-foreground tabular-nums">
                {yTicks.map((tick) => (
                  <span key={tick}>{tick}</span>
                ))}
              </div>

              {/* Area Batang */}
              <div className="relative flex flex-1 flex-col">
                <div className="relative flex h-44 items-end gap-2 border-b border-line sm:gap-3">
                  <div
                    aria-hidden="true"
                    className="pointer-events-none absolute inset-0 flex flex-col justify-between"
                  >
                    <div className="border-t border-dashed border-line/80" />
                    <div className="border-t border-dashed border-line/80" />
                    <div className="border-t border-dashed border-line/80" />
                    <div />
                  </div>

                  {series.map((point, idx) => {
                    const isActive = idx === safeIndex;
                    const targetHeight = Math.max(
                      12,
                      Math.round((point.target / roundedMax) * 100)
                    );
                    const currentHeight = Math.max(
                      10,
                      Math.round((point.current / roundedMax) * 100)
                    );
                    const innerPercent = Math.min(
                      100,
                      Math.round((currentHeight / targetHeight) * 100)
                    );

                    return (
                      <button
                        key={`${period}-${point.label}`}
                        type="button"
                        onMouseEnter={() => setActiveIndex(idx)}
                        onFocus={() => setActiveIndex(idx)}
                        onClick={() => setActiveIndex(idx)}
                        aria-label={`${point.label}: ${point.current} armada`}
                        className="group relative flex h-full flex-1 items-end justify-center focus-visible:outline-none"
                      >
                        <div
                          style={{ height: `${targetHeight}%` }}
                          className="relative flex w-full max-w-10 items-end overflow-hidden rounded-t-xl bg-surface-muted"
                        >
                          <div
                            style={
                              {
                                height: `${innerPercent}%`,
                                "--d": `${idx * 40}ms`,
                              } as React.CSSProperties
                            }
                            className={`sj-grow w-full rounded-t-xl transition-colors duration-200 ${
                              isActive
                                ? "bg-gradient-to-t from-umb-navy to-umb-cyan"
                                : "bg-slate-200 group-hover:bg-slate-300"
                            }`}
                          />
                        </div>

                        <span
                          aria-hidden="true"
                          className={`absolute -top-1.5 size-2.5 rounded-full border-2 border-surface bg-umb-navy shadow-xs transition-[opacity,transform] duration-200 ${
                            isActive
                              ? "scale-100 opacity-100"
                              : "scale-50 opacity-0"
                          }`}
                        />
                      </button>
                    );
                  })}
                </div>

                {/* Label Sumbu X */}
                <div className="mt-2 flex gap-2 text-center text-[11px] font-medium text-muted-foreground sm:gap-3">
                  {series.map((point, idx) => (
                    <span
                      key={point.label}
                      className={`flex-1 tabular-nums transition-colors duration-200 ${
                        idx === safeIndex ? "font-bold text-umb-navy" : ""
                      }`}
                    >
                      {point.label}
                    </span>
                  ))}
                </div>
              </div>
            </div>
          </div>
        </CardContent>
      </Card>
    </Reveal>
  );
}

interface BerandaSegmentedGaugeProps {
  gauge: GaugeSummary;
  href: AppRoute;
}

export function BerandaSegmentedGauge({
  gauge,
  href,
}: BerandaSegmentedGaugeProps) {
  const totalSegments = 15;
  const activeSegments = Math.round((gauge.percent / 100) * totalSegments);

  return (
    <Reveal delay={240} variant="pop" className="h-full">
      <Card className="flex h-full flex-col justify-between gap-4 border border-line bg-surface py-5 shadow-xs ring-0">
        <CardHeader className="flex flex-row items-center justify-between gap-2 px-5">
          <CardTitle className="text-base font-bold text-foreground">
            {gauge.title}
          </CardTitle>
          <Link
            href={href}
            aria-label={`Buka detail ${gauge.title}`}
            className="flex size-9 items-center justify-center rounded-full border border-line bg-surface text-muted-foreground transition-[background-color,color,transform] duration-200 hover:scale-105 hover:bg-surface-muted hover:text-foreground active:scale-95 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
          >
            <ArrowUpRight className="size-4" />
          </Link>
        </CardHeader>

        <CardContent className="flex flex-1 flex-col justify-between gap-4 px-5">
          {/* Gauge setengah lingkaran: segmen menyala berurutan lewat CSS */}
          <div className="relative mx-auto w-full max-w-[260px]">
            <svg
              viewBox="0 0 260 142"
              className="w-full overflow-visible"
              aria-label={`${gauge.title}: ${gauge.percent}%`}
            >
              {Array.from({ length: totalSegments }).map((_, idx) => {
                const angle = -84 + idx * 12;
                const isFilled = idx < activeSegments;
                const isTail = idx >= activeSegments - 3 && isFilled;
                const targetFill = !isFilled
                  ? "#E2E8F0"
                  : isTail
                    ? "#09AFE3"
                    : "#022C68";

                return (
                  <rect
                    key={idx}
                    x="124.5"
                    y="16"
                    width="11"
                    height="30"
                    rx="4"
                    transform={`rotate(${angle} 130 128)`}
                    fill={targetFill}
                    className="sj-seg"
                    style={
                      {
                        "--seg-fill": targetFill,
                        "--d": `${140 + idx * 26}ms`,
                      } as React.CSSProperties
                    }
                  />
                );
              })}
            </svg>

            <div className="absolute inset-x-0 bottom-2 text-center">
              <p className="text-3xl font-extrabold tracking-tight text-foreground tabular-nums">
                <AnimatedMetricText
                  value={`${gauge.percent}%`}
                  delay={200}
                  duration={800}
                />
              </p>
              <p className="text-xs font-medium text-muted-foreground">
                {gauge.centerLabel}
              </p>
            </div>
          </div>

          {/* 2 Mini Kartu Status Bawah */}
          <div className="grid grid-cols-2 gap-3">
            <Reveal delay={420}>
              <div className="rounded-xl border border-line bg-surface-muted/50 p-3">
                <p className="text-[11px] font-medium text-muted-foreground">
                  {gauge.leftMetricLabel}
                </p>
                <div className="mt-1.5 flex items-center justify-between gap-1.5">
                  <span className="text-lg font-extrabold text-foreground tabular-nums">
                    {gauge.leftMetricValue}
                  </span>
                  <span className="rounded-full bg-accent px-2 py-0.5 text-[10px] font-bold text-umb-navy">
                    {gauge.leftMetricBadge}
                  </span>
                </div>
              </div>
            </Reveal>

            <Reveal delay={480}>
              <div className="rounded-xl border border-line bg-surface-muted/50 p-3">
                <p className="text-[11px] font-medium text-muted-foreground">
                  {gauge.rightMetricLabel}
                </p>
                <div className="mt-1.5 flex items-center justify-between gap-1.5">
                  <span className="text-lg font-extrabold text-foreground tabular-nums">
                    {gauge.rightMetricValue}
                  </span>
                  <span className="rounded-full bg-foreground px-2 py-0.5 text-[10px] font-bold text-white">
                    {gauge.rightMetricBadge}
                  </span>
                </div>
              </div>
            </Reveal>
          </div>
        </CardContent>
      </Card>
    </Reveal>
  );
}
