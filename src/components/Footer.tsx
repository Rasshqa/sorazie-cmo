import Image from "next/image";
import Link from "next/link";
import {
  MEDAL_CONTACT,
  MEDAL_CONTACT_STAFF,
  OPERATOR_CONTACT,
  buildMedalWaMessage,
  buildOperatorWaMessage,
  buildWaUrl,
} from "@/lib/constants";

export function Footer() {
  return (
    <footer className="mt-16 border-t border-border-warm bg-navy text-white">
      <div className="mx-auto max-w-5xl px-4 py-10 sm:px-6">
        <div className="flex flex-col gap-6 sm:flex-row sm:items-end sm:justify-between">
          <div>
            <div className="flex items-center gap-3">
              <div className="inline-flex items-center gap-2 rounded-full bg-white px-3 py-1.5">
                <Image
                  src="/logos/smakzie.png"
                  alt="Logo SMK Negeri 1 Cianjur"
                  width={24}
                  height={30}
                  className="h-6 w-auto"
                />
                <Image
                  src="/logos/mpk.png"
                  alt="Logo MPK Smakzie"
                  width={24}
                  height={24}
                  className="h-6 w-auto"
                />
                <Image
                  src="/logos/ziebazoka.png"
                  alt="Logo Ziebazoka OSIS-MPK"
                  width={24}
                  height={30}
                  className="h-6 w-auto"
                />
              </div>
              <Image
                src="/logos/sorazie.png"
                alt="Sorazie"
                width={108}
                height={36}
                className="h-8 w-auto"
              />
            </div>
            <p className="mt-3 text-sm text-slate-300">
              SMK Negeri 1 Cianjur. Perpanjangan pendaftaran Fun Run Siswa/i:
              Selasa, 8 Desember pukul 12.00 - 15.00 WIB.
            </p>
          </div>

          <div className="flex flex-wrap gap-x-6 gap-y-2 text-sm font-medium text-slate-200">
            <Link href="/daftar/fun-run" className="underline-offset-4 hover:underline">
              Daftar Fun Run
            </Link>
            <Link href="/bagan" className="underline-offset-4 hover:underline">
              Bagan Lomba
            </Link>
            <Link href="/cek" className="underline-offset-4 hover:underline">
              Cek Status
            </Link>
            <a
              href={buildWaUrl(MEDAL_CONTACT.phone, buildMedalWaMessage())}
              target="_blank"
              rel="noreferrer"
              className="underline-offset-4 hover:underline"
            >
              Medali Siswa ({MEDAL_CONTACT.name})
            </a>
            <a
              href={buildWaUrl(
                MEDAL_CONTACT_STAFF.phone,
                buildMedalWaMessage(undefined, "Guru/TU", MEDAL_CONTACT_STAFF.name)
              )}
              target="_blank"
              rel="noreferrer"
              className="underline-offset-4 hover:underline"
            >
              Medali Guru &amp; TU ({MEDAL_CONTACT_STAFF.name})
            </a>
            <a
              href={buildWaUrl(OPERATOR_CONTACT.phone, buildOperatorWaMessage())}
              target="_blank"
              rel="noreferrer"
              className="underline-offset-4 hover:underline"
            >
              Kendala Teknis ({OPERATOR_CONTACT.displayPhone})
            </a>
          </div>
        </div>

        <div className="mt-8 flex flex-col gap-2 border-t border-slate-700/80 pt-5 text-xs text-slate-300 sm:flex-row sm:items-center sm:justify-between">
          <p>&copy; 2026 Rashqa Andrean Fitrah Sulaeman. All rights reserved.</p>
          <div className="flex items-center gap-3">
            <a
              href="https://instagram.com/rasshqa.tsx"
              target="_blank"
              rel="noreferrer"
              aria-label="Instagram @rasshqa.tsx"
              className="inline-flex min-h-10 items-center gap-1.5 rounded-lg border border-slate-700 px-3 py-1.5 font-medium text-slate-200 transition-colors hover:border-orange-300 hover:text-orange-300"
            >
              <svg
                width="16"
                height="16"
                viewBox="0 0 24 24"
                fill="none"
                stroke="currentColor"
                strokeWidth="2"
                strokeLinecap="round"
                strokeLinejoin="round"
                aria-hidden="true"
              >
                <rect width="20" height="20" x="2" y="2" rx="5" ry="5" />
                <path d="M16 11.37A4 4 0 1 1 12.63 8 4 4 0 0 1 16 11.37z" />
                <line x1="17.5" x2="17.51" y1="6.5" y2="6.5" />
              </svg>
              <span>@rasshqa.tsx</span>
            </a>
            <a
              href="https://github.com/rasshqa"
              target="_blank"
              rel="noreferrer"
              aria-label="GitHub @rasshqa"
              className="inline-flex min-h-10 items-center gap-1.5 rounded-lg border border-slate-700 px-3 py-1.5 font-medium text-slate-200 transition-colors hover:border-orange-300 hover:text-orange-300"
            >
              <svg
                width="16"
                height="16"
                viewBox="0 0 24 24"
                fill="currentColor"
                aria-hidden="true"
              >
                <path d="M12 2C6.477 2 2 6.484 2 12.017c0 4.425 2.865 8.18 6.839 9.504.5.092.682-.217.682-.483 0-.237-.008-.868-.013-1.703-2.782.605-3.369-1.343-3.369-1.343-.454-1.158-1.11-1.466-1.11-1.466-.908-.62.069-.608.069-.608 1.003.07 1.53 1.032 1.53 1.032.892 1.53 2.341 1.088 2.91.832.092-.647.35-1.088.636-1.338-2.22-.253-4.555-1.113-4.555-4.951 0-1.093.39-1.988 1.029-2.688-.103-.253-.446-1.272.098-2.65 0 0 .84-.27 2.75 1.026A9.564 9.564 0 0 1 12 6.844a9.59 9.59 0 0 1 2.504.337c1.909-1.296 2.747-1.027 2.747-1.027.546 1.379.202 2.398.1 2.651.64.7 1.028 1.595 1.028 2.688 0 3.848-2.339 4.695-4.566 4.943.359.309.678.92.678 1.855 0 1.338-.012 2.419-.012 2.747 0 .268.18.58.688.482A10.02 10.02 0 0 0 22 12.017C22 6.484 17.522 2 12 2Z" />
              </svg>
              <span>rasshqa</span>
            </a>
          </div>
        </div>
      </div>
    </footer>
  );
}
