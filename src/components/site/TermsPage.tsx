"use client";

import React from "react";
import { useLocale } from "../LocaleProvider";
import { WaLink } from "../ContactProvider";
import { PageIntro } from "./Sections";

type Block = { title: string; lines: string[] };

const id = (dp: number, meet: string, tracking: boolean): Block[] => [
  {
    title: "Pembayaran",
    lines: [
      `Jadwal terkunci setelah DP ${dp}% atau pelunasan kami terima. Sebelum itu, tanggal ditahan 2 jam sejak Anda mengisi data.`,
      "Sisa pembayaran dilunasi paling lambat H-2.",
      "Pembayaran hanya lewat transfer ke rekening yang tertera di halaman booking. Simpan bukti transfernya.",
    ],
  },
  {
    title: "Ganti tanggal",
    lines: [
      "Gratis satu kali kalau diajukan paling lambat H-3. Tanggal penggantinya dalam 60 hari.",
      "Pengajuan dari H-2 sampai hari keberangkatan dikenai biaya penyesuaian 25%.",
    ],
  },
  {
    title: "Pembatalan",
    lines: [
      "Paling lambat H-7: 50% dari DP dikembalikan, atau tempatnya dialihkan ke orang lain.",
      "Kurang dari H-7: DP tidak dikembalikan, tapi tempatnya masih bisa dialihkan ke peserta lain.",
    ],
  },
  {
    title: "Cuaca dan kondisi jalan",
    lines: [
      "Hujan ringan tidak membatalkan trip.",
      "Kalau ada cuaca ekstrem atau longsor sebelum berangkat, tanggal bisa diganti gratis atau rutenya dipindah ke jalur yang aman.",
      "Saat trip berjalan, kru boleh mengubah rute atau menghentikan trip demi keselamatan.",
    ],
  },
  {
    title: "Hari keberangkatan",
    lines: [
      `Titik kumpul: ${meet}. Jam kumpul tertulis di pesan H-1 dari kami.`,
      "Kami menunggu peserta yang terlambat paling lama 30 menit.",
      "Pakai sabuk pengaman, tunggu mobil berhenti sebelum turun, dan ikuti arahan kru, terutama di dekat air dan api.",
      "Beri tahu kami sebelum berangkat kalau ada peserta yang sakit, hamil, atau punya alergi.",
      "Sampah dibawa turun lagi.",
    ],
  },
  {
    title: "Data Anda",
    lines: [
      "Yang kami simpan: nama, nomor WhatsApp, email kalau diisi, kontak darurat, data peserta, catatan alergi, tanda tangan persetujuan, dan bukti transfer.",
      "Data itu dipakai untuk mengurus booking dan keselamatan trip. Yang bisa melihatnya hanya admin dan kru Truckventure. Kami tidak menjual data Anda.",
      "Data disimpan di server Cloudflare.",
      tracking
        ? "Situs ini memakai cookie untuk mengingat pilihan bahasa, dan alat statistik untuk mengukur kunjungan dan iklan."
        : "Situs ini memakai cookie untuk mengingat pilihan bahasa.",
      "Mau melihat, memperbaiki, atau menghapus data Anda? Hubungi kami lewat WhatsApp.",
    ],
  },
];

const en = (dp: number, meet: string, tracking: boolean): Block[] => [
  {
    title: "Payment",
    lines: [
      `Your date is confirmed once we receive the ${dp}% deposit or the full amount. Before that, we hold it for 2 hours after you enter your details.`,
      "The balance is due at least 2 days before the trip.",
      "Pay only by transfer to the account shown on the booking page, and keep your receipt.",
    ],
  },
  {
    title: "Changing the date",
    lines: [
      "Free once if you ask at least 3 days before the trip. The new date must be within 60 days.",
      "From 2 days before until the day itself, a 25% adjustment fee applies.",
    ],
  },
  {
    title: "Cancelling",
    lines: [
      "At least 7 days before: we refund 50% of the deposit, or move your place to someone else.",
      "Less than 7 days before: the deposit is not refunded, but another person can still take your place.",
    ],
  },
  {
    title: "Weather and road conditions",
    lines: [
      "Light rain does not cancel a trip.",
      "If there is extreme weather or a landslide before departure, you can change the date for free or we take a safer route.",
      "During the trip, the crew may change the route or stop the trip for safety.",
    ],
  },
  {
    title: "On the day",
    lines: [
      `Meeting point: ${meet}. The meeting time is in the message we send the day before.`,
      "We wait up to 30 minutes for late guests.",
      "Wear your seat belt, wait until the vehicle has stopped before getting out, and follow the crew, especially near water and fire.",
      "Tell us before departure if anyone is unwell, pregnant or has an allergy.",
      "We take our rubbish back down.",
    ],
  },
  {
    title: "Your data",
    lines: [
      "We store: name, WhatsApp number, email if given, emergency contact, guest details, allergy notes, your signed agreement and transfer receipts.",
      "We use it to run your booking and keep the trip safe. Only Truckventure's admins and crew can see it. We do not sell your data.",
      "The data is stored on Cloudflare servers.",
      tracking
        ? "This site uses a cookie to remember your language, and analytics tools to measure visits and ads."
        : "This site uses a cookie to remember your language.",
      "Want to see, correct or delete your data? Message us on WhatsApp.",
    ],
  },
];

export function TermsPage({ dp, meetingPoint, tracking }: { dp: number; meetingPoint: string; tracking: boolean }) {
  const { locale } = useLocale();
  const isEn = locale === "en";
  const blocks = (isEn ? en : id)(dp, meetingPoint, tracking);
  return (
    <div>
      <PageIntro narrow title={isEn ? "Terms & privacy" : "Syarat & privasi"} />
      <div className="tv-container max-w-[44rem] pb-16 md:pb-24">
        {blocks.map((b) => (
          <section key={b.title} className="border-t border-[var(--tv-border)] py-7">
            <h2 className="text-[19px] font-medium text-[var(--tv-ink)]">{b.title}</h2>
            <ul className="mt-3 list-disc space-y-2 pl-5 text-[15px] leading-relaxed text-[var(--tv-ink-muted)]">
              {b.lines.map((l) => (
                <li key={l}>{l}</li>
              ))}
            </ul>
          </section>
        ))}
        <WaLink
          text={isEn ? "Hi Truckventure, I have a question about the terms." : "Halo Truckventure, saya mau tanya soal syarat dan ketentuan."}
          className="tv-link inline-flex min-h-[44px] items-center text-[15px]"
        >
          {isEn ? "Ask on WhatsApp" : "Tanya lewat WhatsApp"}
        </WaLink>
      </div>
    </div>
  );
}
