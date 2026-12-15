import { Badge } from "@/components/ui/badge";
import type { DepartureStatus, StatusSanksi } from "@/types/sijak";

export function DepartureStatusBadge({ status }: { status: DepartureStatus }) {
  switch (status) {
    case "Cek Ulang":
      return (
        <Badge variant="destructive" className="font-semibold">
          {status}
        </Badge>
      );
    case "Terkirim":
      return (
        <Badge className="bg-umb-navy font-semibold text-white">{status}</Badge>
      );
    case "Diperiksa":
      return (
        <Badge className="bg-accent font-semibold text-umb-navy">
          {status}
        </Badge>
      );
    case "Siap Diperiksa":
      return (
        <Badge
          variant="outline"
          className="border-umb-navy/40 bg-surface font-semibold text-umb-navy"
        >
          {status}
        </Badge>
      );
    default:
      return (
        <Badge variant="secondary" className="font-semibold text-foreground">
          {status}
        </Badge>
      );
  }
}

export function SanctionStatusBadge({ status }: { status: StatusSanksi }) {
  if (status === "Sanksi Aktif") {
    return (
      <Badge variant="destructive" className="font-semibold">
        {status}
      </Badge>
    );
  }
  if (status === "Sanksi Selesai") {
    return (
      <Badge className="bg-accent font-semibold text-umb-navy">{status}</Badge>
    );
  }
  return (
    <Badge variant="secondary" className="font-semibold text-foreground">
      {status}
    </Badge>
  );
}
