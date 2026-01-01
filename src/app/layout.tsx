import type { Metadata } from "next";
import "./globals.css";
import "mapbox-gl/dist/mapbox-gl.css";
import { MainNav } from "@/components/navigation/main-nav";

process.env.TZ = process.env.TZ ?? "Australia/Melbourne";

export const metadata: Metadata = {
  title: "SunStay Partner Intelligence Hub",
  description: "Investor-grade partner dashboards, outreach kits, and reply intelligence.",
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html lang="en">
      <body className="bg-slate-50 antialiased">
        <div className="min-h-screen">
          <header className="sticky top-0 z-20 border-b bg-white/80 backdrop-blur">
            <div className="container flex items-center justify-between py-4">
              <div className="flex items-center gap-3">
                <div className="h-10 w-10 rounded-xl bg-gradient-to-br from-orange-400 to-blue-500 text-white grid place-items-center font-bold">
                  SS
                </div>
                <div>
                  <p className="text-sm text-muted-foreground">SunStay</p>
                  <p className="text-base font-semibold">Partner Intelligence Hub</p>
                </div>
              </div>
              <MainNav />
            </div>
          </header>
          <main className="container py-8">{children}</main>
        </div>
      </body>
    </html>
  );
}
