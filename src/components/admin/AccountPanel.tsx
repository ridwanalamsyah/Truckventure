"use client";

import React, { useState } from "react";
import type { AdminActions, OverviewData } from "./useAdmin";
import { Block, Field, inputCls, smallBtn } from "./ui";

/** Change your own PIN; the owner can also reset a teammate's PIN. */
export function AccountPanel({ data, actions }: { data: OverviewData; actions: AdminActions }) {
  const isOwner = data.user.role === "owner";
  const team = (data.crew_members ?? []).filter((m) => m.id !== data.user.id);

  return (
    <div className="space-y-6">
      {data.user.needs_pin_change && (
        <p role="alert" className="rounded-[var(--tv-radius)] bg-[#F6E9DF] px-4 py-3 text-[14px] leading-relaxed text-[var(--tv-ink)]">
          Akun ini masih memakai PIN bawaan. Ganti dengan PIN baru 6–8 angka yang hanya Anda tahu.
        </p>
      )}
      <PinForm
        title="Ganti PIN saya"
        currentLabel="PIN saat ini"
        onSubmit={(current_pin, new_pin) => actions.changePin({ current_pin, new_pin })}
      />
      {isOwner && team.length > 0 && <ResetTeamPin team={team} actions={actions} />}
    </div>
  );
}

function PinForm({
  title,
  sub,
  currentLabel,
  children,
  onSubmit,
}: {
  title: string;
  sub?: string;
  currentLabel: string;
  children?: React.ReactNode;
  onSubmit: (current: string, next: string) => Promise<string | null>;
}) {
  const [current, setCurrent] = useState("");
  const [next, setNext] = useState("");
  const [confirm, setConfirm] = useState("");
  const [error, setError] = useState("");
  const [busy, setBusy] = useState(false);

  const submit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError("");
    if (!/^\d{6,8}$/.test(next)) return setError("PIN baru harus 6–8 angka.");
    if (next !== confirm) return setError("Konfirmasi PIN tidak sama.");
    setBusy(true);
    const err = await onSubmit(current, next);
    setBusy(false);
    if (err) setError(err);
    else {
      setCurrent("");
      setNext("");
      setConfirm("");
    }
  };

  const pinInput = (value: string, set: (v: string) => void, autoComplete: string) => (
    <input
      type="password"
      inputMode="numeric"
      autoComplete={autoComplete}
      required
      maxLength={8}
      value={value}
      onChange={(e) => set(e.target.value.replace(/\D/g, ""))}
      className={`${inputCls} tv-num tracking-[0.3em]`}
    />
  );

  return (
    <Block title={title} sub={sub}>
      <form onSubmit={submit} className="grid gap-4 sm:grid-cols-3">
        {children}
        <Field label={currentLabel}>{pinInput(current, setCurrent, "current-password")}</Field>
        <Field label="PIN baru (6–8 angka)">{pinInput(next, setNext, "new-password")}</Field>
        <Field label="Ulangi PIN baru">{pinInput(confirm, setConfirm, "new-password")}</Field>
        {error && (
          <p role="alert" className="text-[14px] text-[var(--tv-danger)] sm:col-span-3">
            {error}
          </p>
        )}
        <button
          type="submit"
          disabled={busy}
          className={`${smallBtn} justify-self-start bg-[var(--tv-ink)] text-[var(--tv-canvas)] sm:col-span-3`}
        >
          {busy ? "Menyimpan…" : "Simpan PIN"}
        </button>
      </form>
    </Block>
  );
}

function ResetTeamPin({
  team,
  actions,
}: {
  team: NonNullable<OverviewData["crew_members"]>;
  actions: AdminActions;
}) {
  const [userId, setUserId] = useState(team[0].id);
  return (
    <PinForm
      title="Reset PIN tim"
      sub="Kalau ada yang lupa PIN. Konfirmasi dengan PIN owner Anda."
      currentLabel="PIN owner"
      onSubmit={(current_pin, new_pin) => actions.changePin({ current_pin, new_pin, user_id: userId })}
    >
      <Field label="Akun" className="sm:col-span-3">
        <select value={userId} onChange={(e) => setUserId(e.target.value)} className={inputCls}>
          {team.map((m) => (
            <option key={m.id} value={m.id}>
              {m.full_name}
              {m.email ? ` · ${m.email}` : ""}
              {m.needs_pin_change ? " · PIN bawaan" : ""}
            </option>
          ))}
        </select>
      </Field>
    </PinForm>
  );
}
