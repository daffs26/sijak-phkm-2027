import type { Metadata } from "next";
import { Plus_Jakarta_Sans } from "next/font/google";
import "./globals.css";
import { cn } from "@/lib/utils";

const plusJakartaSans = Plus_Jakarta_Sans({
  variable: "--font-jakarta",
  subsets: ["latin"],
  display: "swap",
});

export const metadata: Metadata = {
  title: {
    default: "SIJAK | Terminal Pulogadung",
    template: "%s | SIJAK",
  },
  description:
    "Aplikasi pencatatan keberangkatan armada, serah terima shift, dan laporan UPTAJ Terminal Pulogadung, Dishub DKI Jakarta.",
};

export default function RootLayout({ children }: LayoutProps<"/">) {
  return (
    <html
      lang="id"
      className={cn("h-full antialiased", plusJakartaSans.variable)}
    >
      <body className="min-h-full flex flex-col font-sans bg-background text-foreground">
        {children}
      </body>
    </html>
  );
}