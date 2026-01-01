"use client";
import Link from "next/link";
import { usePathname } from "next/navigation";
import type { Route } from "next";
import { cn } from "@/lib/utils";

const routes = [
  { href: "/partners", label: "Partners" },
  { href: "/reply-analyzer", label: "Reply Analyzer" },
  { href: "/settings", label: "Settings" },
] satisfies Array<{ href: Route; label: string }>;

export function MainNav() {
  const pathname = usePathname();
  return (
    <nav className="flex items-center gap-4 text-sm font-medium">
      {routes.map((route) => (
        <Link
          key={route.href}
          href={route.href}
          className={cn(
            "rounded-md px-3 py-2 transition hover:bg-secondary",
            pathname === route.href ||
              (route.href === "/partners" && pathname?.startsWith("/partner"))
              ? "bg-primary/10 text-primary"
              : "text-muted-foreground",
          )}
        >
          {route.label}
        </Link>
      ))}
    </nav>
  );
}
