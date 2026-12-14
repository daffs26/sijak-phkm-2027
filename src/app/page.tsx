"use client";

import { useEffect } from "react";
import { useRouter } from "next/navigation";
import { Bus } from "lucide-react";
import { getSession } from "@/lib/session";

export default function EntryGatePage() {
  const router = useRouter();

  useEffect(() => {
    const session = getSession();
    if (session) {
      router.replace("/beranda");
    } else {
      router.replace("/login");
    }
  }, [router]);

  return (
    <main className="flex min-h-screen flex-col items-center justify-center bg-background px-4">
      <div className="flex flex-col items-center gap-3 text-center">
        <div className="flex size-12 items-center justify-center rounded-xl bg-umb-navy text-white shadow-sm">
          <Bus className="size-6" />
        </div>
        <h1 className="text-lg font-bold text-foreground">SIJAK</h1>
        <p className="text-sm text-muted-foreground">
          Mengecek sesi masuk...
        </p>
      </div>
    </main>
  );
}