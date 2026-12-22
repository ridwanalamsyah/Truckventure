"use client";

import React from "react";
import { useLocale } from "../LocaleProvider";
import { CopyButton } from "./CopyButton";
import { formatIDR } from "@/lib/i18n";
import type { SiteSettings } from "@/lib/types";

/** Amount and account to transfer to. Without an account in the panel it says so instead of showing blanks. */
export function BankDetails({ amount, settings }: { amount: number; settings: SiteSettings }) {
  const { t } = useLocale();
  const b = t.booking;
  const account = settings.bank_account_number;
  return (
    <>
      <dl className="tv-dl mt-5 border-y border-[var(--tv-border)]">
        <div>
          <dt>{b.dueNow}</dt>
          <dd className="flex items-center gap-1">
            <span className="tv-num text-[20px] font-medium text-[var(--tv-ink)]">{formatIDR(amount)}</span>
            <CopyButton value={String(amount)} message={b.copiedAmount} label={b.copy} />
          </dd>
        </div>
        {account && (
          <>
            <div>
              <dt>{b.bank}</dt>
              <dd>{settings.bank_name}</dd>
            </div>
            <div>
              <dt>{b.accountNumber}</dt>
              <dd className="flex items-center gap-1">
                <span className="tv-num text-[17px] font-medium tracking-[0.02em]">{account}</span>
                <CopyButton value={account.replace(/\D/g, "")} message={b.copied} label={b.copy} />
              </dd>
            </div>
            <div>
              <dt>{b.accountHolder}</dt>
              <dd>{settings.bank_account_holder}</dd>
            </div>
          </>
        )}
      </dl>
      {!account && <p className="mt-4 text-[14px] leading-relaxed text-[var(--tv-ink)]">{b.noAccount}</p>}
      {settings.qris_note && <p className="tv-meta mt-4">{settings.qris_note}</p>}
    </>
  );
}
