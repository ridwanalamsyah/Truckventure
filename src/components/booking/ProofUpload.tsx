"use client";

import React, { useEffect, useRef, useState } from "react";
import { Check, FileText, ImageUp } from "lucide-react";
import { useLocale } from "../LocaleProvider";

/**
 * Manual-transfer receipt picker with local preview (image thumbnail or PDF filename)
 * before upload, and the same preview kept after a successful upload.
 */
export function ProofUpload({
  bookingCode,
  last4,
  amount,
  onUploaded,
  submitLabel,
}: {
  bookingCode: string;
  /** Last 4 digits of the WhatsApp number on the booking */
  last4: string;
  amount: number;
  onUploaded: (payload: unknown) => void;
  submitLabel: string;
}) {
  const { t } = useLocale();
  const inputRef = useRef<HTMLInputElement | null>(null);
  const [file, setFile] = useState<File | null>(null);
  const [preview, setPreview] = useState<string | null>(null);
  const [uploading, setUploading] = useState(false);
  const [done, setDone] = useState(false);
  const [error, setError] = useState("");

  useEffect(() => {
    if (!file || !file.type.startsWith("image/")) {
      setPreview(null);
      return;
    }
    const url = URL.createObjectURL(file);
    setPreview(url);
    return () => URL.revokeObjectURL(url);
  }, [file]);

  async function submit(e: React.FormEvent) {
    e.preventDefault();
    if (!file) return;
    setUploading(true);
    setError("");
    try {
      const fd = new FormData();
      fd.append("booking_code", bookingCode);
      fd.append("last4", last4);
      fd.append("amount", String(amount));
      fd.append("proof", file);
      const res = await fetch("/api/bookings/proof", { method: "POST", body: fd });
      const data = await res.json();
      if (!res.ok) {
        setError(data.error || t.booking.errUpload);
      } else {
        setDone(true);
        onUploaded(data);
      }
    } catch {
      setError(t.booking.errUpload);
    } finally {
      setUploading(false);
    }
  }

  return (
    <form onSubmit={submit}>
      <input
        ref={inputRef}
        type="file"
        accept="image/*,.pdf"
        className="sr-only"
        id={`proof-${bookingCode}`}
        onChange={(e) => {
          setFile(e.target.files?.[0] ?? null);
          setDone(false);
          setError("");
        }}
        disabled={done}
      />

      {file ? (
        <div className="flex items-center gap-4 rounded-[var(--tv-radius)] border border-[var(--tv-border)] bg-[var(--tv-surface)] p-3">
          <div className="flex h-20 w-16 shrink-0 items-center justify-center overflow-hidden rounded-[var(--tv-radius-sm)] bg-[var(--tv-surface-warm)]">
            {preview ? (
              <img src={preview} alt="" className="h-full w-full object-cover" />
            ) : (
              <FileText className="h-6 w-6 text-[var(--tv-ink-muted)]" />
            )}
          </div>
          <div className="min-w-0 flex-1">
            <p className="truncate text-[14px] font-medium text-[var(--tv-ink)]">{file.name}</p>
            <p className="tv-num text-[13px] text-[var(--tv-ink-muted)]">
              {(file.size / 1024).toFixed(0)} KB
            </p>
            {done ? (
              <p className="mt-1 inline-flex items-center gap-1.5 text-[13px] text-[var(--tv-success)]">
                <Check className="h-3.5 w-3.5" /> {t.booking.uploadDone}
              </p>
            ) : (
              <label
                htmlFor={`proof-${bookingCode}`}
                className="mt-1 inline-flex min-h-[44px] cursor-pointer items-center text-[13px] font-medium text-[var(--tv-ink)] underline decoration-[var(--tv-border-strong)] underline-offset-4"
              >
                {t.booking.uploadChange}
              </label>
            )}
          </div>
        </div>
      ) : (
        <label
          htmlFor={`proof-${bookingCode}`}
          className="flex min-h-[136px] cursor-pointer flex-col items-center justify-center gap-2 rounded-[var(--tv-radius)] border border-dashed border-[var(--tv-border-strong)] bg-[var(--tv-surface)] px-6 py-6 text-center transition-colors hover:border-[var(--tv-ink)]"
        >
          <ImageUp className="h-5 w-5 text-[var(--tv-ink-muted)]" />
          <span className="text-[15px] font-medium text-[var(--tv-ink)]">{t.booking.uploadPick}</span>
          <span className="text-[13px] text-[var(--tv-ink-muted)]">{t.booking.uploadHint}</span>
        </label>
      )}

      {error && <p className="mt-3 text-[14px] text-[var(--tv-danger)]">{error}</p>}

      {!done && (
        <button
          type="submit"
          disabled={!file || uploading}
          className="tv-btn tv-btn-primary tv-btn-block mt-4"
        >
          {uploading ? "…" : submitLabel}
        </button>
      )}
    </form>
  );
}
