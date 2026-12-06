"use client";

import Image from "next/image";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { useEffect, useState } from "react";
import { SiteAnnouncementAndGuide } from "@/components/SiteAnnouncementAndGuide";
import { SorazieMascotBuddy } from "@/components/SorazieMascot";

const NAV_LINKS = [
  { href: "/", label: "Beranda" },
  { href: "/daftar/fun-run", label: "Fun Run" },
  { href: "/bagan", label: "Bagan" },
  { href: "/cek", label: "Cek Status" },
];

export function Navbar() {
  const pathname = usePathname();
  const [open, setOpen] = useState(false);

  useEffect(() => {
    if (!open) return;
    function onKeyDown(e: KeyboardEvent) {
      if (e.key === "Escape") setOpen(false);
    }
    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, [open]);

  return (
    <>
      <header className="sticky top-0 z-40 border-b border-border-warm bg-surface/95 backdrop-blur-sm">
      <div className="mx-auto flex h-16 max-w-5xl items-center justify-between px-4 sm:px-6">
        <Link
          href="/"
          className="flex items-center gap-2.5 py-1 text-navy"
          aria-label="Sorazie Class Meeting SMKN 1 Cianjur"
        >
          <Image
            src="/logos/sorazie.png"
            alt="Sorazie"
            width={114}
            height={38}
            priority
            className="h-8 w-auto"
          />
          <span className="hidden border-l border-border-warm pl-2.5 text-xs font-semibold leading-tight text-ink-muted sm:inline-block">
            SMKN 1 Cianjur
          </span>
        </Link>

        {/* Desktop nav + tombol panduan (?) */}
        <div className="flex items-center gap-2">
          <nav
            aria-label="Navigasi utama"
            className="hidden items-center gap-1 md:flex"
          >
            {NAV_LINKS.map((item) => {
              const active =
                item.href === "/"
                  ? pathname === "/"
                  : pathname.startsWith(item.href);
              return (
                <Link
                  key={item.href}
                  href={item.href}
                  className={`rounded-lg px-3.5 py-2 text-sm font-semibold transition-colors ${
                    active
                      ? "bg-navy text-white"
                      : "text-ink hover:bg-surface-alt"
                  }`}
                >
                  {item.label}
                </Link>
              );
            })}
          </nav>

          <SiteAnnouncementAndGuide />

          {/* Mobile menu button */}
          <button
            type="button"
            onClick={() => setOpen((v) => !v)}
            aria-expanded={open}
            aria-controls="mobile-nav"
            aria-label={open ? "Tutup menu navigasi" : "Buka menu navigasi"}
            className="inline-flex h-11 w-11 items-center justify-center rounded-lg border border-border-warm bg-card text-navy md:hidden"
          >
            {open ? (
              <svg
                width="20"
                height="20"
                viewBox="0 0 20 20"
                fill="none"
                aria-hidden="true"
              >
                <path
                  d="M5 5L15 15M15 5L5 15"
                  stroke="currentColor"
                  strokeWidth="2"
                  strokeLinecap="round"
                />
              </svg>
            ) : (
              <svg
                width="20"
                height="20"
                viewBox="0 0 20 20"
                fill="none"
                aria-hidden="true"
              >
                <path
                  d="M3 6H17M3 10H17M3 14H17"
                  stroke="currentColor"
                  strokeWidth="2"
                  strokeLinecap="round"
                />
              </svg>
            )}
          </button>
        </div>
      </div>

      {/* Mobile menu panel */}
      {open && (
        <nav
          id="mobile-nav"
          aria-label="Navigasi mobile"
          className="border-t border-border-warm bg-surface px-4 pb-4 pt-2 md:hidden"
        >
          <div className="flex flex-col gap-1">
            {NAV_LINKS.map((item) => {
              const active =
                item.href === "/"
                  ? pathname === "/"
                  : pathname.startsWith(item.href);
              return (
                <Link
                  key={item.href}
                  href={item.href}
                  onClick={() => setOpen(false)}
                  className={`flex min-h-11 items-center rounded-lg px-3.5 text-base font-semibold ${
                    active
                      ? "bg-navy text-white"
                      : "text-ink hover:bg-surface-alt"
                  }`}
                >
                  {item.label}
                </Link>
              );
            })}
          </div>
        </nav>
      )}
      </header>
      <SorazieMascotBuddy />
    </>
  );
}
