"use client";

import React from "react";
import { Copy } from "lucide-react";
import { copyText, useToast } from "../ui/Toast";

/** Copy icon for amounts and account numbers, with its own confirmation toast. */
export function CopyButton({ value, message, label }: { value: string; message: string; label: string }) {
  const toast = useToast();
  return (
    <>
      <button
        type="button"
        onClick={async () => {
          if (await copyText(value)) toast.show(message);
        }}
        aria-label={label}
        className="-mr-3 inline-flex h-11 w-11 items-center justify-center rounded-full text-[var(--tv-ink-muted)] transition-colors hover:bg-[var(--tv-surface-warm)] hover:text-[var(--tv-ink)]"
      >
        <Copy className="h-4 w-4" />
      </button>
      {toast.node}
    </>
  );
}
