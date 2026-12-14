"use client";

import { useState } from "react";
import Link from "next/link";
import {
  AlertCircle,
  ArrowUpRight,
  Bus,
  Clock,
  Plus,
  Search,
  TrendingDown,
  TrendingUp,
  Users,
} from "lucide-react";
import { AppShell } from "@/components/sijak/app-shell";
import {
  BerandaBarChart,
  BerandaSegmentedGauge,
} from "@/components/sijak/beranda-charts";
import {
  AnimatedMetricText,
  Reveal,
} from "@/components/sijak/motion-primitives";
import { Badge } from "@/components/ui/badge";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import {
  BERANDA_BY_ROLE,
  type CompactDataRow,
  type RoleKpiCard,
} from "@/lib/beranda-data";
import { ROLE_LABELS } from "@/lib/session";

function KpiIcon({
  icon,
  featured,
}: {
  icon: RoleKpiCard["icon"];
  featured?: boolean;
}) {
  const iconClass = "size-4";
  const glyph =
    icon === "bus" ? (
      <Bus className={iconClass} />
    ) : icon === "users" ? (
      <Users className={iconClass} />
    ) : icon === "alert" ? (
      <AlertCircle className={iconClass} />
    ) : (
      <Clock className={iconClass} />
    );

  if (featured) {
    return (
      <div className="flex size-10 shrink-0 items-center justify-center rounded-full bg-surface text-umb-navy shadow-xs">
        {glyph}
      </div>
    );
  }

  const circleStyle =
    icon === "users"
      ? "bg-foreground text-white"
      : icon === "alert"
        ? "bg-umb-cyan text-white"
        : "bg-accent text-umb-navy";

  return (
    <div
      className={`flex size-10 shrink-0 items-center justify-center rounded-full ${circleStyle}`}
    >
      {glyph}
    </div>
  );
}

function StatusPill({ status }: { status: CompactDataRow["status"] }) {
  if (status === "Cek Ulang") {
    return (
      <Badge variant="destructive" className="font-semibold">
        {status}
      </Badge>
    );
  }
  if (status === "Terkirim") {
    return (
      <Badge className="bg-umb-navy font-semibold text-white">{status}</Badge>
    );
  }
  if (status === "Diperiksa") {
    return (
      <Badge className="bg-accent font-semibold text-umb-navy">{status}</Badge>
    );
  }
  return (
    <Badge variant="secondary" className="font-semibold">
      {status}
    </Badge>
  );
}

export default function BerandaPage() {
  const [searchQuery, setSearchQuery] = useState("");

  return (
    <AppShell title="Beranda" currentRoute="/beranda">
      {(user) => {
        const content = BERANDA_BY_ROLE[user.role];
        const query = searchQuery.trim().toLowerCase();
        const filteredRows = query
          ? content.rows.filter(
              (r) =>
                r.kode.toLowerCase().includes(query) ||
                r.trayek.toLowerCase().includes(query) ||
                r.shelter.toLowerCase().includes(query) ||
                r.status.toLowerCase().includes(query)
            )
          : content.rows;

        return (
          <div className="space-y-5">
            {/* Header Ringkas */}
            <Reveal variant="drop">
              <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
                <div>
                  <h2 className="text-xl font-extrabold tracking-tight text-foreground sm:text-2xl">
                    Ringkasan {ROLE_LABELS[user.role]}
                  </h2>
                  <p className="mt-0.5 text-xs text-muted-foreground sm:text-sm">
                    {content.summaryLine}
                  </p>
                </div>

                <div className="flex flex-wrap items-center gap-2">
                  <Link
                    href={content.secondaryCtaHref}
                    className="inline-flex min-h-10 items-center gap-1.5 rounded-full border border-line bg-surface px-4 text-xs font-semibold text-foreground shadow-2xs transition-[background-color,transform] duration-150 hover:-translate-y-px hover:bg-surface-muted active:scale-[0.97] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
                  >
                    <span>{content.secondaryCtaLabel}</span>
                  </Link>

                  <Link
                    href={content.primaryCtaHref}
                    className="inline-flex min-h-10 items-center gap-1.5 rounded-full bg-umb-navy px-4 text-xs font-semibold text-white shadow-xs transition-[background-color,transform] duration-150 hover:-translate-y-px hover:bg-umb-navy-hover active:scale-[0.97] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
                  >
                    <Plus className="size-3.5" />
                    <span>{content.primaryCtaLabel}</span>
                  </Link>
                </div>
              </div>
            </Reveal>

            {/* 4 Kartu KPI: muncul berurutan, angka hitung naik */}
            <section aria-label="Indikator kinerja utama">
              <div className="grid grid-cols-2 gap-3 sm:gap-4 lg:grid-cols-4">
                {content.kpis.map((kpi, idx) => (
                  <Reveal
                    key={kpi.id}
                    variant="pop"
                    delay={60 + idx * 70}
                    className="h-full"
                  >
                    <Card
                      className={`h-full gap-3 py-4 shadow-xs ring-0 transition-[transform,box-shadow] duration-200 hover:-translate-y-0.5 hover:shadow-md ${
                        kpi.featured
                          ? "border-transparent bg-gradient-to-br from-umb-navy to-[#0652A8] text-white"
                          : "border border-line bg-surface text-foreground"
                      }`}
                    >
                      <CardContent className="flex flex-col justify-between gap-3 px-4 sm:px-5">
                        <div className="flex items-start justify-between gap-2">
                          <div className="min-w-0">
                            <p
                              className={`truncate text-xs font-semibold ${
                                kpi.featured
                                  ? "text-white/85"
                                  : "text-muted-foreground"
                              }`}
                            >
                              {kpi.label}
                            </p>

                            <div className="mt-2 flex flex-wrap items-baseline gap-2">
                              <span className="text-2xl font-extrabold tracking-tight tabular-nums sm:text-3xl">
                                <AnimatedMetricText
                                  value={kpi.value}
                                  delay={120 + idx * 70}
                                />
                              </span>

                              <span
                                className={`inline-flex items-center gap-0.5 rounded-full px-2 py-0.5 text-[10px] font-bold ${
                                  kpi.featured
                                    ? "bg-white/15 text-white"
                                    : kpi.deltaDirection === "up"
                                      ? "bg-accent text-umb-navy"
                                      : kpi.deltaDirection === "down"
                                        ? "bg-destructive/10 text-destructive"
                                        : "bg-surface-muted text-muted-foreground"
                                }`}
                              >
                                {kpi.deltaDirection === "up" && (
                                  <TrendingUp className="size-2.5" />
                                )}
                                {kpi.deltaDirection === "down" && (
                                  <TrendingDown className="size-2.5" />
                                )}
                                {kpi.delta}
                              </span>
                            </div>
                          </div>

                          <KpiIcon icon={kpi.icon} featured={kpi.featured} />
                        </div>

                        <p
                          className={`text-[11px] font-medium ${
                            kpi.featured
                              ? "text-white/75"
                              : "text-muted-foreground"
                          }`}
                        >
                          {kpi.compareLabel}
                        </p>
                      </CardContent>
                    </Card>
                  </Reveal>
                ))}
              </div>
            </section>

            {/* Grafik Batang + Segmented Gauge */}
            <section className="grid gap-4 lg:grid-cols-12">
              <div className="lg:col-span-7">
                <BerandaBarChart
                  title={content.chartTitle}
                  todayData={content.chartSeriesToday}
                  weekData={content.chartSeriesWeek}
                />
              </div>

              <div className="lg:col-span-5">
                <BerandaSegmentedGauge
                  gauge={content.gauge}
                  href={content.primaryCtaHref}
                />
              </div>
            </section>

            {/* Tabel Data Ringkas */}
            <Reveal delay={300}>
              <Card className="gap-3 border border-line bg-surface py-5 shadow-xs ring-0">
                <CardHeader className="flex flex-col gap-3 px-5 sm:flex-row sm:items-center sm:justify-between">
                  <CardTitle className="text-base font-bold text-foreground">
                    {content.tableTitle}
                  </CardTitle>

                  <div className="flex flex-wrap items-center gap-2">
                    <div className="relative w-full sm:w-56">
                      <Search className="pointer-events-none absolute top-1/2 left-3 size-3.5 -translate-y-1/2 text-muted-foreground" />
                      <Input
                        type="search"
                        value={searchQuery}
                        onChange={(e) => setSearchQuery(e.target.value)}
                        placeholder="Cari nopol, trayek, atau shelter..."
                        aria-label="Cari catatan terbaru"
                        className="h-9 rounded-full border-line bg-surface-muted/60 pl-8 text-xs transition-colors focus-visible:bg-surface"
                      />
                    </div>

                    <Link
                      href={content.tableHref}
                      className="inline-flex h-9 items-center gap-1 rounded-full border border-line bg-surface px-3.5 text-xs font-semibold text-foreground transition-[background-color,transform] duration-150 hover:-translate-y-px hover:bg-surface-muted active:scale-[0.97] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
                    >
                      <span>Lihat semua</span>
                      <ArrowUpRight className="size-3.5" />
                    </Link>
                  </div>
                </CardHeader>

                <CardContent className="px-5">
                  <div className="overflow-x-auto">
                    <table className="w-full min-w-[540px] border-collapse text-left text-xs">
                      <thead>
                        <tr className="border-b border-line text-[11px] font-semibold tracking-wide text-muted-foreground uppercase">
                          <th className="py-2.5 pr-3">Armada</th>
                          <th className="px-3 py-2.5">Trayek</th>
                          <th className="px-3 py-2.5">Shelter</th>
                          <th className="px-3 py-2.5">Jam</th>
                          <th className="px-3 py-2.5 text-right">Penumpang</th>
                          <th className="py-2.5 pl-3 text-right">Status</th>
                        </tr>
                      </thead>
                      <tbody className="divide-y divide-line">
                        {filteredRows.map((row, idx) => (
                          <tr
                            key={row.id}
                            style={
                              { "--d": `${360 + idx * 50}ms` } as React.CSSProperties
                            }
                            className="sj-fade transition-colors hover:bg-surface-muted/40"
                          >
                            <td className="py-3 pr-3 font-bold text-foreground tabular-nums">
                              {row.kode}
                            </td>
                            <td className="px-3 py-3 font-semibold text-umb-navy">
                              {row.trayek}
                            </td>
                            <td className="px-3 py-3 text-muted-foreground">
                              {row.shelter}
                            </td>
                            <td className="px-3 py-3 text-muted-foreground tabular-nums">
                              {row.jam}
                            </td>
                            <td className="px-3 py-3 text-right font-bold text-foreground tabular-nums">
                              {row.penumpang}
                            </td>
                            <td className="py-3 pl-3 text-right">
                              <StatusPill status={row.status} />
                            </td>
                          </tr>
                        ))}

                        {filteredRows.length === 0 && (
                          <tr>
                            <td
                              colSpan={6}
                              className="py-6 text-center text-xs text-muted-foreground"
                            >
                              Belum ada catatan yang cocok dengan pencarian Anda.
                            </td>
                          </tr>
                        )}
                      </tbody>
                    </table>
                  </div>
                </CardContent>
              </Card>
            </Reveal>
          </div>
        );
      }}
    </AppShell>
  );
}
