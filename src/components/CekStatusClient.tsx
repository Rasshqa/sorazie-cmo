"use client";

import { useActionState, useState, useTransition } from "react";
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
import {
  cekStatusAction,
  updateFunrunConfirmationAction,
  type CekFunrunItem,
  type CekStatusResult,
} from "@/app/cek/actions";

function FunrunResultCard({ initialItem }: { initialItem: CekFunrunItem }) {
  const [item, setItem] = useState<CekFunrunItem>(initialItem);
  const [openEdit, setOpenEdit] = useState(false);
  const [hasMedical, setHasMedical] = useState<"no" | "yes">(
    initialItem.has_medical_history ? "yes" : "no"
  );
  const [medalChoice, setMedalChoice] = useState<string>(
    initialItem.medal === "berbayar"
      ? "berbayar"
      : initialItem.medal === "tanpa"
        ? "tanpa"
        : "keep"
  );
  const [saveMsg, setSaveMsg] = useState<{
    ok: boolean;
    text: string;
  } | null>(null);
  const [saving, startSaving] = useTransition();

  const bib = formatBibNumber(item.bib_number);
  const medalContact = getMedalContactForStatus(item.status);
  const isConfirmed = Boolean(item.terms_confirmed_at);

  function handleSave(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();
    setSaveMsg(null);
    const fd = new FormData(e.currentTarget);
    startSaving(async () => {
      const res = await updateFunrunConfirmationAction(fd);
      if (!res.ok || !res.updated) {
        setSaveMsg({ ok: false, text: res.error ?? "Gagal menyimpan data." });
        return;
      }
      setItem((prev) => ({
        ...prev,
        medal: res.updated!.medal,
        payment_status: res.updated!.payment_status,
        has_medical_history: res.updated!.has_medical_history,
        medical_history_note: res.updated!.medical_history_note,
        terms_confirmed_at: res.updated!.terms_confirmed_at,
      }));
      setSaveMsg({
        ok: true,
        text: "Konfirmasi berhasil disimpan. Nomor dada kamu tetap sama.",
      });
      setOpenEdit(false);
    });
  }

  return (
    <div className="rounded-2xl border border-border-warm bg-card p-5">
      <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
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
            <p className="text-base font-bold text-navy">{item.full_name}</p>
            <p className="text-sm text-ink-muted">
              {FUNRUN_STATUS_LABEL[item.status]}
              {item.class_name ? ` | ${item.class_name}` : ""}
            </p>
            <p className="mt-1 font-mono text-xs text-ink-muted">
              Kode: {item.code}
            </p>
            <div className="mt-1.5 flex flex-wrap gap-1.5">
              {isConfirmed ? (
                <span className="inline-flex rounded bg-green-100 px-2 py-0.5 text-[11px] font-semibold text-green-900">
                  Syarat 5 km terkonfirmasi
                </span>
              ) : (
                <span className="inline-flex rounded bg-amber-100 px-2 py-0.5 text-[11px] font-semibold text-amber-950">
                  Belum konfirmasi syarat 5 km
                </span>
              )}
              {item.has_medical_history && (
                <span className="inline-flex rounded bg-red-100 px-2 py-0.5 text-[11px] font-semibold text-red-900">
                  Riwayat: {item.medical_history_note || "Ada"}
                </span>
              )}
            </div>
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
              ? "Perwakilan Lama (Medali via Wali Kelas)"
              : item.medal === "berbayar"
                ? item.payment_status === "lunas"
                  ? "Medali Lunas"
                  : "Medali Rp13.000 (Menunggu)"
                : "Tanpa Medali"}
          </span>

          {item.medal === "berbayar" && item.payment_status === "menunggu" && (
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

          <div className="flex flex-wrap gap-2 sm:justify-end">
            <a
              href={FUNRUN_WA_GROUP_URL}
              target="_blank"
              rel="noreferrer"
              className="inline-flex min-h-9 items-center rounded-lg bg-green-700 px-3 text-xs font-bold text-white transition-colors hover:bg-green-800"
            >
              Gabung Grup WA Fun Run
            </a>
            <button
              type="button"
              onClick={() => {
                setSaveMsg(null);
                setOpenEdit((v) => !v);
              }}
              className="inline-flex min-h-9 items-center rounded-lg border border-navy bg-white px-3 text-xs font-bold text-navy transition-colors hover:bg-surface-alt"
            >
              {openEdit
                ? "Tutup Form"
                : isConfirmed
                  ? "Ubah Konfirmasi / Medali"
                  : "Lengkapi Konfirmasi 5 km"}
            </button>
          </div>
        </div>
      </div>

      {saveMsg && (
        <div
          role={saveMsg.ok ? "status" : "alert"}
          className={`mt-4 rounded-xl border p-3 text-xs font-medium ${
            saveMsg.ok
              ? "border-green-300 bg-green-50 text-green-900"
              : "border-red-300 bg-red-50 text-red-900"
          }`}
        >
          {saveMsg.text}
        </div>
      )}

      {openEdit && (
        <form
          onSubmit={handleSave}
          className="mt-4 space-y-4 border-t border-border-warm pt-4"
        >
          <input type="hidden" name="code" value={item.code} />

          <p className="text-xs leading-relaxed text-ink-muted">
            Lengkapi 4 syarat &amp; ketentuan Fun Run 5 km di bawah ini tanpa
            perlu mendaftar ulang. Nomor dada <strong>{bib}</strong> kamu tidak
            berubah.
          </p>

          <div className="space-y-2.5">
            <label className="flex cursor-pointer items-start gap-2.5 rounded-lg border border-border-warm bg-surface p-3 text-sm text-navy">
              <input
                type="checkbox"
                name="ready_5km"
                required
                defaultChecked={isConfirmed}
                className="mt-0.5 h-4 w-4 shrink-0 accent-brand"
              />
              <span>
                <strong>1.</strong> Siap mengikuti Fun Run 5 km.
              </span>
            </label>

            <label className="flex cursor-pointer items-start gap-2.5 rounded-lg border border-border-warm bg-surface p-3 text-sm text-navy">
              <input
                type="checkbox"
                name="ready_pace9"
                required
                defaultChecked={isConfirmed}
                className="mt-0.5 h-4 w-4 shrink-0 accent-brand"
              />
              <span>
                <strong>2.</strong> Siap mengikuti dengan kecepatan{" "}
                <strong>pace 9 per kilometer</strong>.
              </span>
            </label>

            <div className="rounded-lg border border-border-warm bg-surface p-3">
              <p className="text-sm font-medium text-navy">
                <strong>3.</strong> Apakah memiliki riwayat penyakit?
              </p>
              <div className="mt-2 flex flex-wrap gap-4">
                <label className="inline-flex cursor-pointer items-center gap-2 text-sm text-navy">
                  <input
                    type="radio"
                    name="has_medical_history"
                    value="no"
                    checked={hasMedical === "no"}
                    onChange={() => setHasMedical("no")}
                    className="h-4 w-4 accent-brand"
                  />
                  <span>Tidak ada</span>
                </label>
                <label className="inline-flex cursor-pointer items-center gap-2 text-sm text-navy">
                  <input
                    type="radio"
                    name="has_medical_history"
                    value="yes"
                    checked={hasMedical === "yes"}
                    onChange={() => setHasMedical("yes")}
                    className="h-4 w-4 accent-brand"
                  />
                  <span>Ada</span>
                </label>
              </div>
              {hasMedical === "yes" && (
                <input
                  name="medical_history_note"
                  type="text"
                  required
                  minLength={2}
                  maxLength={150}
                  defaultValue={item.medical_history_note ?? ""}
                  placeholder="Sebutkan riwayat penyakit (contoh: Asma, maag, dll.)"
                  className="mt-2 block min-h-10 w-full rounded-lg border border-border-warm bg-card px-3 text-sm text-navy placeholder:text-ink-muted/60"
                />
              )}
            </div>

            <label className="flex cursor-pointer items-start gap-2.5 rounded-lg border border-border-warm bg-surface p-3 text-sm text-navy">
              <input
                type="checkbox"
                name="ready_schedule"
                required
                defaultChecked={isConfirmed}
                className="mt-0.5 h-4 w-4 shrink-0 accent-brand"
              />
              <span>
                <strong>4.</strong> Siap hadir &amp; kumpul pukul{" "}
                <strong>06.00</strong> (start pukul <strong>06.00</strong>{" "}
                untuk briefing &amp; pemanasan; lari mulai sekitar 06.15).{" "}
                <span className="mt-1 block text-xs font-medium text-red-800">
                  Terlambat akan ditinggal dan harus menyusul. Lewat pukul{" "}
                  <strong>06.45</strong> dianggap <strong>DNS</strong> (nomor
                  dada dicoret, tidak berhak medali &amp; doorprize).
                </span>
              </span>
            </label>
          </div>

          {item.payment_status !== "lunas" && (
            <div className="rounded-lg border border-border-warm bg-surface p-3">
              <p className="text-xs font-bold uppercase tracking-wider text-navy">
                Opsi Medali (Opsional Ubah)
              </p>
              {item.medal === "gratis" && (
                <p className="mt-1 text-xs leading-relaxed text-ink-muted">
                  Jatah 4 medali gratis per kelas kini dibagikan langsung oleh
                  Wali Kelas. Jika ingin membeli medali sendiri (Rp13.000),
                  pilih opsi di bawah.
                </p>
              )}
              <div className="mt-2 flex flex-wrap gap-3 text-sm text-navy">
                {item.medal === "gratis" && (
                  <label className="inline-flex cursor-pointer items-center gap-2">
                    <input
                      type="radio"
                      name="medal_choice"
                      value="keep"
                      checked={medalChoice === "keep"}
                      onChange={() => setMedalChoice("keep")}
                      className="h-4 w-4 accent-brand"
                    />
                    <span>Tetap (atur via Wali Kelas)</span>
                  </label>
                )}
                <label className="inline-flex cursor-pointer items-center gap-2">
                  <input
                    type="radio"
                    name="medal_choice"
                    value="tanpa"
                    checked={medalChoice === "tanpa"}
                    onChange={() => setMedalChoice("tanpa")}
                    className="h-4 w-4 accent-brand"
                  />
                  <span>Tanpa medali (Gratis)</span>
                </label>
                <label className="inline-flex cursor-pointer items-center gap-2">
                  <input
                    type="radio"
                    name="medal_choice"
                    value="berbayar"
                    checked={medalChoice === "berbayar"}
                    onChange={() => setMedalChoice("berbayar")}
                    className="h-4 w-4 accent-brand"
                  />
                  <span>Beli medali (Rp13.000)</span>
                </label>
              </div>
            </div>
          )}

          <button
            type="submit"
            disabled={saving}
            className="inline-flex min-h-11 items-center justify-center rounded-xl bg-brand px-5 text-sm font-bold text-white transition-colors hover:bg-brand-bright disabled:opacity-60"
          >
            {saving ? "Menyimpan..." : "Simpan Konfirmasi"}
          </button>
        </form>
      )}
    </div>
  );
}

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
      <form action={formAction} className="flex flex-col gap-3 sm:flex-row">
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
          {state.funrun.map((item) => (
            <FunrunResultCard key={item.code} initialItem={item} />
          ))}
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
