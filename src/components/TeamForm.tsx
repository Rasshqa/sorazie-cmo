"use client";

import Link from "next/link";
import { useActionState, useMemo, useState } from "react";
import {
  COMPETITION_WA_GROUPS,
  GRADES,
  JURUSAN_LIST,
  OPERATOR_CONTACT,
  buildOperatorWaMessage,
  buildTeamShareWaUrl,
  buildWaUrl,
} from "@/lib/constants";
import type {
  ClassItem,
  Competition,
  Grade,
  TeamMember,
} from "@/lib/supabase/types";
import {
  registerTeamAction,
  type TeamActionResult,
} from "@/app/daftar/[slug]/actions";

interface Props {
  competition: Competition;
  classes: ClassItem[];
  connected: boolean;
  formToken: string;
}

function buildInitialMembers(comp: Competition): TeamMember[] {
  const count = comp.min_members ?? 2;
  if (comp.gender_rule === "campuran" && count === 2) {
    return [
      { name: "", class: "", gender: "L" },
      { name: "", class: "", gender: "P" },
    ];
  }
  const defaultGender = comp.gender_rule === "putri" ? "P" : "L";
  return Array.from({ length: count }, () => ({
    name: "",
    class: "",
    gender: defaultGender,
  }));
}

export function TeamForm({ competition, classes, connected, formToken }: Props) {
  const [state, formAction, pending] = useActionState<
    TeamActionResult | null,
    FormData
  >(registerTeamAction, null);

  const [grade, setGrade] = useState<Grade>("X");
  const [jurusan, setJurusan] = useState<string>("PPLG");
  const [members, setMembers] = useState<TeamMember[]>(() =>
    buildInitialMembers(competition)
  );
  const [copied, setCopied] = useState(false);

  async function handleCopyGroupUrl(url: string) {
    try {
      await navigator.clipboard.writeText(url);
      setCopied(true);
      setTimeout(() => setCopied(false), 2000);
    } catch {
      // Fallback jika clipboard diblokir browser
    }
  }

  const filteredClasses = useMemo(() => {
    const match = classes.filter(
      (c) => c.grade === grade && c.jurusan === jurusan
    );
    return match.length > 0 ? match : classes.filter((c) => c.grade === grade);
  }, [classes, grade, jurusan]);

  const isFixedCount =
    competition.min_members !== null &&
    competition.min_members === competition.max_members;

  const canAddMember = !isFixedCount && members.length < (competition.max_members ?? 12);
  const canRemoveMember = !isFixedCount && members.length > (competition.min_members ?? 1);

  function updateMember(index: number, patch: Partial<TeamMember>) {
    setMembers((prev) =>
      prev.map((m, idx) => (idx === index ? { ...m, ...patch } : m))
    );
  }

  function addMember() {
    if (!canAddMember) return;
    setMembers((prev) => [
      ...prev,
      {
        name: "",
        class: "",
        gender: competition.gender_rule === "putri" ? "P" : "L",
      },
    ]);
  }

  function removeMember(index: number) {
    if (!canRemoveMember) return;
    setMembers((prev) => prev.filter((_, idx) => idx !== index));
  }

  if (state?.ok && state.data) {
    const waGroupUrl = COMPETITION_WA_GROUPS[competition.slug];
    return (
      <div className="space-y-6">
        <div
          role="status"
          className="rounded-xl border border-green-300 bg-green-50 p-4 text-sm font-medium text-green-900"
        >
          Pendaftaran tim berhasil tercatat. Simpan kode pendaftaran di bawah
          ini untuk mengecek status verifikasi.
        </div>

        <div className="rounded-2xl bg-navy p-6 text-white">
          <p className="text-xs font-bold uppercase tracking-wider text-orange-300">
            {state.data.competition_name}
          </p>
          <p className="font-display mt-1 text-4xl font-extrabold uppercase tracking-tight">
            {state.data.grade} {state.data.jurusan}
          </p>
          <div className="mt-4 grid grid-cols-2 gap-3 border-t border-slate-700 pt-4 text-sm">
            <div>
              <p className="text-xs text-slate-400">Kode Pendaftaran</p>
              <p className="mt-0.5 font-mono text-lg font-bold text-orange-300">
                {state.data.code}
              </p>
            </div>
            <div>
              <p className="text-xs text-slate-400">Jumlah Anggota</p>
              <p className="mt-0.5 text-lg font-bold">
                {state.data.member_count} orang
              </p>
            </div>
          </div>
        </div>

        {waGroupUrl && (
          <div className="rounded-xl border border-green-300 bg-green-50 p-5 text-sm text-green-950">
            <p className="font-bold">
              Langkah Terakhir: Gabung Grup WhatsApp {state.data.competition_name}
            </p>
            <p className="mt-1 leading-relaxed">
              Perwakilan tim wajib bergabung ke grup WhatsApp resmi cabang ini
              untuk info jadwal tanding, technical meeting, dan pengumuman
              panitia.
            </p>
            <div className="mt-4 flex flex-wrap gap-2.5">
              <a
                href={waGroupUrl}
                target="_blank"
                rel="noreferrer"
                className="inline-flex min-h-11 items-center justify-center rounded-lg bg-green-700 px-5 text-sm font-bold text-white transition-colors hover:bg-green-800"
              >
                Gabung Grup WhatsApp {state.data.competition_name}
              </a>
              <a
                href={buildTeamShareWaUrl({
                  competitionName: state.data.competition_name,
                  teamLabel: `${state.data.grade} ${state.data.jurusan}`,
                  code: state.data.code,
                  groupUrl: waGroupUrl,
                })}
                target="_blank"
                rel="noreferrer"
                className="inline-flex min-h-11 items-center justify-center rounded-lg border border-green-700 bg-white px-4 text-sm font-bold text-green-800 transition-colors hover:bg-green-100"
              >
                Bagikan ke Rekan Tim (WA)
              </a>
              <button
                type="button"
                onClick={() => handleCopyGroupUrl(waGroupUrl)}
                className="inline-flex min-h-11 items-center justify-center rounded-lg border border-green-300 bg-white px-4 text-sm font-semibold text-green-900 transition-colors hover:bg-green-100"
              >
                {copied ? "Link Tersalin" : "Salin Link Grup"}
              </button>
            </div>
          </div>
        )}

        <div className="flex flex-wrap gap-3">
          <Link
            href={`/bagan/${competition.slug}`}
            className="inline-flex min-h-11 items-center justify-center rounded-lg bg-brand px-5 text-sm font-bold text-white hover:bg-brand-bright"
          >
            Lihat Bagan {competition.name}
          </Link>
          <Link
            href="/cek"
            className="inline-flex min-h-11 items-center justify-center rounded-lg border border-border-warm bg-card px-5 text-sm font-semibold text-navy hover:bg-surface-alt"
          >
            Cek Status
          </Link>
        </div>
      </div>
    );
  }

  return (
    <form action={formAction} className="space-y-6">
      <input type="hidden" name="_ft" value={formToken} />
      <input
        type="text"
        name="website"
        tabIndex={-1}
        autoComplete="off"
        aria-hidden="true"
        className="pointer-events-none fixed -left-[9999px] h-0 w-0 opacity-0"
      />
      <input type="hidden" name="slug" value={competition.slug} />
      <input type="hidden" name="members_json" value={JSON.stringify(members)} />

      {!connected && (
        <div
          role="alert"
          className="rounded-xl border border-amber-300 bg-amber-50 p-4 text-sm text-amber-950"
        >
          Mode pratinjau lokal: Supabase belum terhubung di <code>.env.local</code>,
          sehingga form belum bisa menyimpan data ke database.
        </div>
      )}

      {!competition.is_open && (
        <div
          role="alert"
          className="rounded-xl border border-red-300 bg-red-50 p-4 text-sm font-medium text-red-900"
        >
          Pendaftaran {competition.name} sedang ditutup oleh panitia.
        </div>
      )}

      {competition.min_members === null && (
        <div className="rounded-xl border border-border-warm bg-surface-alt p-4 text-sm text-ink">
          Jumlah anggota resmi untuk {competition.name} belum dikunci oleh
          panitia. Kamu bisa menambah atau mengurangi baris anggota di bawah
          sesuai kebutuhan sementara.
        </div>
      )}

      {state?.error && (
        <div
          role="alert"
          className="rounded-xl border border-red-300 bg-red-50 p-4 text-sm font-medium text-red-900"
        >
          {state.error}
        </div>
      )}

      {/* Info cakupan tim */}
      <div className="rounded-xl border border-border-warm bg-surface-alt px-4 py-3 text-xs leading-relaxed text-ink">
        Pendaftaran tim berlaku <strong>per angkatan per jurusan</strong> (bukan
        per kelas). Anggota tim boleh berasal dari rombel berbeda selama masih
        satu angkatan dan jurusan yang sama.
      </div>

      {/* Angkatan & Jurusan */}
      <div className="grid gap-4 sm:grid-cols-2">
        <div>
          <label htmlFor="grade" className="block text-sm font-bold text-navy">
            Angkatan <span className="text-brand">*</span>
          </label>
          <select
            id="grade"
            name="grade"
            value={grade}
            onChange={(e) => setGrade(e.target.value as Grade)}
            disabled={!competition.is_open || pending}
            className="mt-1.5 block min-h-12 w-full rounded-xl border border-border-warm bg-surface px-4 text-base text-navy"
          >
            {GRADES.map((g) => (
              <option key={g} value={g}>
                Kelas {g}
              </option>
            ))}
          </select>
        </div>

        <div>
          <label htmlFor="jurusan" className="block text-sm font-bold text-navy">
            Jurusan <span className="text-brand">*</span>
          </label>
          <select
            id="jurusan"
            name="jurusan"
            value={jurusan}
            onChange={(e) => setJurusan(e.target.value)}
            disabled={!competition.is_open || pending}
            className="mt-1.5 block min-h-12 w-full rounded-xl border border-border-warm bg-surface px-4 text-base text-navy"
          >
            {JURUSAN_LIST.map((j) => (
              <option key={j.code} value={j.code}>
                {j.label}
              </option>
            ))}
          </select>
        </div>
      </div>

      {/* Data Perwakilan */}
      <div className="grid gap-4 sm:grid-cols-2">
        <div>
          <label htmlFor="rep_name" className="block text-sm font-bold text-navy">
            Nama Perwakilan Pendaftar <span className="text-brand">*</span>
          </label>
          <input
            id="rep_name"
            name="rep_name"
            type="text"
            required
            minLength={2}
            maxLength={80}
            placeholder="Nama ketua tim / perwakilan"
            disabled={!competition.is_open || pending}
            className="mt-1.5 block min-h-12 w-full rounded-xl border border-border-warm bg-surface px-4 text-base text-navy placeholder:text-ink-muted/60"
          />
        </div>
        <div>
          <label htmlFor="rep_phone" className="block text-sm font-bold text-navy">
            No. WhatsApp Perwakilan <span className="text-brand">*</span>
          </label>
          <input
            id="rep_phone"
            name="rep_phone"
            type="tel"
            required
            inputMode="tel"
            placeholder="08xxxxxxxxxx"
            disabled={!competition.is_open || pending}
            className="mt-1.5 block min-h-12 w-full rounded-xl border border-border-warm bg-surface px-4 text-base text-navy placeholder:text-ink-muted/60"
          />
        </div>
      </div>

      {/* Daftar Anggota Tim */}
      <div>
        <div className="flex items-center justify-between gap-2">
          <h2 className="text-sm font-bold text-navy">
            Daftar Anggota Tim ({members.length} orang)
          </h2>
          {canAddMember && (
            <button
              type="button"
              onClick={addMember}
              className="inline-flex min-h-10 items-center rounded-lg border border-navy px-3 text-xs font-bold text-navy hover:bg-navy hover:text-white"
            >
              + Tambah Anggota
            </button>
          )}
        </div>

        <div className="mt-3 space-y-3">
          {members.map((member, idx) => {
            const roleLabel =
              competition.gender_rule === "campuran" && members.length === 2
                ? idx === 0
                  ? "Pemain 1 (Putra)"
                  : "Pemain 2 (Putri)"
                : `Anggota ${idx + 1}`;

            const lockGender =
              competition.gender_rule === "putra" ||
              competition.gender_rule === "putri" ||
              (competition.gender_rule === "campuran" && members.length === 2);

            return (
              <div
                key={idx}
                className="rounded-xl border border-border-warm bg-surface p-4"
              >
                <div className="mb-2.5 flex items-center justify-between">
                  <span className="text-xs font-bold uppercase tracking-wider text-brand">
                    {roleLabel}
                  </span>
                  {canRemoveMember && (
                    <button
                      type="button"
                      onClick={() => removeMember(idx)}
                      className="text-xs font-semibold text-red-700 hover:underline"
                    >
                      Hapus
                    </button>
                  )}
                </div>

                <div className="grid gap-3 sm:grid-cols-12">
                  <div className="sm:col-span-5">
                    <label
                      htmlFor={`member-name-${idx}`}
                      className="block text-xs font-semibold text-ink-muted"
                    >
                      Nama Lengkap
                    </label>
                    <input
                      id={`member-name-${idx}`}
                      type="text"
                      required
                      value={member.name}
                      onChange={(e) =>
                        updateMember(idx, { name: e.target.value })
                      }
                      placeholder="Nama pemain"
                      disabled={!competition.is_open || pending}
                      className="mt-1 block min-h-11 w-full rounded-lg border border-border-warm bg-card px-3 text-sm text-navy"
                    />
                  </div>

                  <div className="sm:col-span-4">
                    <label
                      htmlFor={`member-class-${idx}`}
                      className="block text-xs font-semibold text-ink-muted"
                    >
                      Kelas
                    </label>
                    <select
                      id={`member-class-${idx}`}
                      required
                      value={member.class}
                      onChange={(e) =>
                        updateMember(idx, { class: e.target.value })
                      }
                      disabled={!competition.is_open || pending}
                      className="mt-1 block min-h-11 w-full rounded-lg border border-border-warm bg-card px-3 text-sm text-navy"
                    >
                      <option value="" disabled>
                        Pilih kelas
                      </option>
                      {filteredClasses.map((cls) => (
                        <option key={cls.id} value={cls.name}>
                          {cls.name}
                        </option>
                      ))}
                    </select>
                  </div>

                  <div className="sm:col-span-3">
                    <label
                      htmlFor={`member-gender-${idx}`}
                      className="block text-xs font-semibold text-ink-muted"
                    >
                      Putra/Putri
                    </label>
                    <select
                      id={`member-gender-${idx}`}
                      value={member.gender}
                      disabled={lockGender || !competition.is_open || pending}
                      onChange={(e) =>
                        updateMember(idx, {
                          gender: e.target.value === "P" ? "P" : "L",
                        })
                      }
                      className="mt-1 block min-h-11 w-full rounded-lg border border-border-warm bg-card px-3 text-sm text-navy disabled:bg-surface-alt"
                    >
                      <option value="L">Putra</option>
                      <option value="P">Putri</option>
                    </select>
                  </div>
                </div>
              </div>
            );
          })}
        </div>
      </div>

      {/* Persetujuan Syarat & Ketentuan */}
      <label className="flex cursor-pointer items-start gap-3 rounded-xl border border-orange-200 bg-brand-soft/60 p-4">
        <input
          type="checkbox"
          name="agree_terms"
          required
          disabled={!competition.is_open || pending}
          className="mt-0.5 h-4 w-4 shrink-0 accent-brand"
        />
        <span className="text-xs font-semibold leading-relaxed text-navy">
          Saya menyatakan seluruh anggota tim adalah siswa/siswi aktif SMKN 1
          Cianjur (tidak sedang PKL), berasal dari satu angkatan dan jurusan
          yang sama, serta menyetujui seluruh syarat &amp; ketentuan{" "}
          {competition.name}. <span className="text-brand">*</span>
        </span>
      </label>

      <button
        type="submit"
        disabled={!competition.is_open || pending}
        className="inline-flex min-h-12 w-full items-center justify-center rounded-xl bg-brand px-6 text-base font-bold text-white transition-colors hover:bg-brand-bright disabled:cursor-not-allowed disabled:opacity-60"
      >
        {pending ? "Mengirim Pendaftaran..." : `Daftarkan Tim ${grade} ${jurusan}`}
      </button>

      <p className="text-center text-xs text-ink-muted">
        Ada kendala teknis saat mendaftar? Hubungi{" "}
        <a
          href={buildWaUrl(
            OPERATOR_CONTACT.phone,
            buildOperatorWaMessage(`pendaftaran ${competition.name}`)
          )}
          target="_blank"
          rel="noreferrer"
          className="font-semibold text-navy underline underline-offset-2 hover:text-brand"
        >
          Operator ({OPERATOR_CONTACT.displayPhone})
        </a>
        .
      </p>
    </form>
  );
}
