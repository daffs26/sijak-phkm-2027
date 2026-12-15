"use client";

import {
  AlertCircle,
  Bus,
  Clock,
  TrendingDown,
  TrendingUp,
  Users,
} from "lucide-react";
import {
  AnimatedMetricText,
  Reveal,
} from "@/components/sijak/motion-primitives";
import { Card, CardContent } from "@/components/ui/card";
import type { RoleKpiCard } from "@/lib/beranda-data";

export function PortalKpiIcon({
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
      ? "bg-umb-navy text-white"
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

export function PortalKpiGrid({
  items,
  ariaLabel = "Indikator kinerja utama",
}: {
  items: RoleKpiCard[];
  ariaLabel?: string;
}) {
  return (
    <section aria-label={ariaLabel} className="hidden md:block">
      <div className="grid grid-cols-2 gap-4 lg:grid-cols-4">
        {items.map((kpi, idx) => (
          <Reveal
            key={kpi.id}
            variant="pop"
            delay={idx * 30}
            className="h-full"
          >
            <Card
              className={`h-full gap-2 py-4 shadow-2xs ring-0 transition-colors duration-150 ${
                kpi.featured
                  ? "border-umb-navy bg-umb-navy text-white"
                  : "border border-line bg-surface text-foreground hover:border-slate-300"
              }`}
            >
              <CardContent className="flex flex-col justify-between gap-3 px-5">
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
                          delay={idx * 30}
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

                  <PortalKpiIcon icon={kpi.icon} featured={kpi.featured} />
                </div>

                <p
                  className={`text-[11px] font-medium ${
                    kpi.featured ? "text-white/75" : "text-muted-foreground"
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
  );
}
