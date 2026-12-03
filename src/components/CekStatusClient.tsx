"use client";

import { useActionState, useState } from "react";
import {
  COMPETITION_WA_GROUPS,
  FUNRUN_STATUS_LABEL,
  FUNRUN_WA_GROUP_URL,
  buildMedalWaMessage,
  buildTeamShareWaUrl,
  buildWaUrl,
  formatBibNumber,
  getMedalContactForStatus,
} from "@/lib/constants";
import { cekStatusAction, type CekStatusResult } from "@/app/cek/actions";

export function CekStatusClient() {
  const [state, formAction, pending] = useActionState<
    CekStatusResult | null,
    FormData
  >(cekStatusAction, null);
  const [copiedCode, setCopiedCode] = useState<string | null>(null);

  async function handleCopy(code: string, url: string) {
    try {
      await navigator.clipboard.writeText(url);
      setCopiedCode(code);
      setTimeout(() => setCopiedCode(null), 2000);
    } catch {
      // Abaikan jika clipboard diblokir
    }
  }

  const hasResults =
    state?.ok &&
    ((state.funrun && state.funrun.length > 0) ||
      (state.teams && state.teams.length > 0));

  return (
    <div className="space-y-6">
      <form
        action={formAction}
        className="flex flex-col gap-3 sm:flex-row"
      >
        <label htmlFor="cek-query" className="sr-only">
          Kode pendaftaran atau nama peserta
        </label>
        <input
          id="cek-query"
          name="query"
          type="text"
          required
          minLength={3}
          placeholder="Masukkan kode pendaftaran atau nama peserta Fun Run"
          className="min-h-12 flex-1 rounded-xl border border-border-warm bg-card px-4 text-base text-navy placeholder:text-ink-muted/60"
        />
        <button
          type="submit"
          disabled={pending}
          className="inline-flex min-h-12 shrink-0 items-center justify-center rounded-xl bg-navy px-6 text-base font-bold text-white transition-colors hover:bg-navy-soft disabled:opacity-60"
        >
          {pending ? "Mencari..." : "Cari Data"}
        </button>
      </form>

      {state?.error && (
        <div
          role="alert"
          className="rounded-xl border border-red-300 bg-red-50 p-4 text-sm font-medium text-red-900"
        >
          {state.error}
        </div>
      )}

      {state?.ok && !hasResults && (
        <div className="rounded-xl border border-border-warm bg-card p-6 text-center text-sm text-ink-muted">
          Data tidak ditemukan. Pastikan ejaan nama atau kode pendaftaran sudah
          sesuai.
        </div>
      )}

      {state?.funrun && state.funrun.length > 0 && (
        <section className="space-y-3">
          <h2 className="font-display text-2xl font-extrabold uppercase tracking-tight text-navy">
            Peserta Fun Run
          </h2>
          {state.funrun.map((item) => {
            const bib = formatBibNumber(item.bib_number);
            const medalContact = getMedalContactForStatus(item.status);
            return (
              <div
                key={item.code}
                className="flex flex-col gap-4 rounded-2xl border border-border-warm bg-card p-5 sm:flex-row sm:items-center sm:justify-between"
              >
                <div className="flex items-center gap-4">
                  <div className="flex h-16 w-20 shrink-0 flex-col items-center justify-center rounded-xl bg-navy text-white">
                    <span className="text-[10px] font-bold uppercase tracking-wider text-orange-300">
                      No Dada
                    </span>
                    <span className="font-display text-3xl font-extrabold leading-none">
                      {bib}
                    </span>
                  </div>
                  <div>
                    <p className="text-base font-bold text-navy">
                      {item.full_name}
                    </p>
                    <p className="text-sm text-ink-muted">
                      {FUNRUN_STATUS_LABEL[item.status]}
                      {item.class_name ? ` | ${item.class_name}` : ""}
                    </p>
                    <p className="mt-1 font-mono text-xs text-ink-muted">
                      Kode: {item.code}
                    </p>
                  </div>
                </div>

                <div className="flex flex-col items-start gap-2 sm:items-end">
                  <span
                    className={`rounded-lg px-3 py-1 text-xs font-bold ${
                      item.medal === "gratis" || item.payment_status === "lunas"
                        ? "bg-green-100 text-green-900"
                        : item.medal === "berbayar"
                          ? "bg-amber-100 text-amber-950"
                          : "bg-surface-alt text-ink-muted"
                    }`}
                  >
                    {item.medal === "gratis"
                      ? "Medali Gratis"
                      : item.medal === "berbayar"
                        ? item.payment_status === "lunas"
                          ? "Medali Lunas"
                          : "Medali Rp13.000 (Menunggu)"
                        : "Tanpa Medali"}
                  </span>
                  {item.medal === "berbayar" &&
                    item.payment_status === "menunggu" && (
                      <a
                        href={buildWaUrl(
                          medalContact.phone,
                          buildMedalWaMessage(
                            item.full_name,
                            item.class_name
                              ? `${FUNRUN_STATUS_LABEL[item.status]} ${item.class_name}`
                              : FUNRUN_STATUS_LABEL[item.status],
                            medalContact.name
                          )
                        )}
                        target="_blank"
                        rel="noreferrer"
                        className="text-xs font-bold text-brand underline"
                      >
                        Konfirmasi ke {medalContact.name}
                      </a>
                    )}
                  <a
                    href={FUNRUN_WA_GROUP_URL}
                    target="_blank"
                    rel="noreferrer"
                    className="inline-flex min-h-9 items-center rounded-lg bg-green-700 px-3 text-xs font-bold text-white transition-colors hover:bg-green-800"
                  >
                    Gabung Grup WA Fun Run
                  </a>
                </div>
              </div>
            );
          })}
        </section>
      )}

      {state?.teams && state.teams.length > 0 && (
        <section className="space-y-3">
          <h2 className="font-display text-2xl font-extrabold uppercase tracking-tight text-navy">
            Tim Lomba
          </h2>
          {state.teams.map((t) => {
            const waGroupUrl = COMPETITION_WA_GROUPS[t.competition_slug];
            return (
              <div
                key={t.code}
                className="flex flex-col gap-3 rounded-2xl border border-border-warm bg-card p-5 sm:flex-row sm:items-center sm:justify-between"
              >
                <div>
                  <p className="text-xs font-bold uppercase tracking-wider text-brand">
                    {t.competition_name}
                  </p>
                  <p className="mt-0.5 text-lg font-bold text-navy">
                    {t.grade} {t.jurusan}
                  </p>
                  <p className="text-xs text-ink-muted">
                    Kode: <span className="font-mono">{t.code}</span> |{" "}
                    {t.member_count} anggota
                  </p>
                </div>
                <div className="flex flex-col items-start gap-2 sm:items-end">
                  <span
                    className={`inline-flex rounded-lg px-3 py-1 text-xs font-bold uppercase ${
                      t.status === "diverifikasi"
                        ? "bg-green-100 text-green-900"
                        : t.status === "ditolak"
                          ? "bg-red-100 text-red-900"
                          : "bg-amber-100 text-amber-950"
                    }`}
                  >
                    {t.status}
                  </span>
                  {waGroupUrl && (
                    <div className="flex flex-wrap gap-2 sm:justify-end">
                      <a
                        href={waGroupUrl}
                        target="_blank"
                        rel="noreferrer"
                        className="inline-flex min-h-9 items-center rounded-lg bg-green-700 px-3 text-xs font-bold text-white transition-colors hover:bg-green-800"
                      >
                        Gabung Grup WA
                      </a>
                      <a
                        href={buildTeamShareWaUrl({
                          competitionName: t.competition_name,
                          teamLabel: `${t.grade} ${t.jurusan}`,
                          code: t.code,
                          groupUrl: waGroupUrl,
                        })}
                        target="_blank"
                        rel="noreferrer"
                        className="inline-flex min-h-9 items-center rounded-lg border border-green-700 bg-white px-3 text-xs font-bold text-green-800 transition-colors hover:bg-green-50"
                      >
                        Share ke Tim
                      </a>
                      <button
                        type="button"
                        onClick={() => handleCopy(t.code, waGroupUrl)}
                        className="inline-flex min-h-9 items-center rounded-lg border border-border-warm bg-surface px-3 text-xs font-semibold text-navy hover:bg-surface-alt"
                      >
                        {copiedCode === t.code ? "Tersalin" : "Salin Link"}
                      </button>
                    </div>
                  )}
                </div>
              </div>
            );
          })}
        </section>
      )}
    </div>
  );
}
