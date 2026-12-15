"use client";

import { Button } from "@/components/ui/button";

export interface AdminBannerState {
  tone: "success" | "error";
  title: string;
  message: string;
}

export function MobileFormToggleButton({
  open,
  addLabel,
  onToggle,
}: {
  open: boolean;
  addLabel: string;
  onToggle: () => void;
}) {
  return (
    <Button
      type="button"
      size="sm"
      variant={open ? "outline" : "default"}
      onClick={onToggle}
      className={`min-h-10 shrink-0 rounded-full px-4 text-xs font-semibold lg:hidden ${
        open
          ? "border-line bg-surface text-foreground"
          : "bg-umb-navy text-white hover:bg-umb-navy-hover"
      }`}
    >
      {open ? "Tutup Form" : addLabel}
    </Button>
  );
}
