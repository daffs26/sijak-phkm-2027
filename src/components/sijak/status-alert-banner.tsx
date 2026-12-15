"use client";

import type { ReactNode } from "react";
import { AlertCircle, CheckCircle2, Info } from "lucide-react";
import { Alert, AlertDescription, AlertTitle } from "@/components/ui/alert";

export type BannerTone = "success" | "error" | "warning" | "info";

interface StatusAlertBannerProps {
  tone: BannerTone;
  title?: string;
  message: string;
  className?: string;
  children?: ReactNode;
}

const TONE_CLASS_MAP: Record<BannerTone, string> = {
  success: "border-umb-cyan/40 bg-accent/60 text-foreground",
  info: "border-umb-cyan/40 bg-accent/60 text-foreground",
  warning: "border-amber-300 bg-amber-50 text-foreground",
  error: "border-destructive/30 bg-destructive/5",
};

export function StatusAlertBanner({
  tone,
  title,
  message,
  className = "",
  children,
}: StatusAlertBannerProps) {
  return (
    <Alert
      variant={tone === "error" ? "destructive" : "default"}
      className={`animate-in fade-in slide-in-from-top-1 duration-150 ${TONE_CLASS_MAP[tone]} ${className}`}
    >
      {tone === "success" ? (
        <CheckCircle2 className="size-4 text-umb-navy" />
      ) : tone === "info" ? (
        <Info className="size-4 text-umb-navy" />
      ) : (
        <AlertCircle className="size-4" />
      )}
      {title && <AlertTitle className="font-semibold">{title}</AlertTitle>}
      <AlertDescription className={children ? "space-y-1.5" : undefined}>
        <p>{message}</p>
        {children}
      </AlertDescription>
    </Alert>
  );
}
