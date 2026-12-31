"use client";

import React, { useEffect, useState } from "react";
import Link from "next/link";
import { ArrowLeft, ArrowRight, CheckCircle2, Languages, TrendingUp, UploadCloud, Wallet, X } from "lucide-react";
import { useLanguage } from "@/components/providers/LanguageProvider";

const SLIDES = [
  {
    icon: TrendingUp,
    color: "bg-brand-600",
    titleEn: "See Real Profit — Not Just Big Sales",
    titleHi: "Sirf Badi Bikri Nahi — Asli Munafa Dekho",
    bodyEn: "Selling ₹1,000 doesn't mean you earned ₹1,000. StockPilot subtracts product cost, shipping, marketplace fees, RTO losses, and ads to show what actually stays in your pocket (CM3).",
    bodyHi: "₹1,000 ki bikri matlab ₹1,000 ki kamai nahi hoti. StockPilot kharid, delivery, commission, RTO nuksan aur ads kaat ke asli bachat (CM3) dikhata hai.",
    exampleEn: "₹1,000 sale − ₹360 cost − ₹220 fees − ₹180 ads = ₹240 Real Profit",
    exampleHi: "₹1,000 bikri − ₹360 kharid − ₹220 fee − ₹180 ads = ₹240 Asli Munafa",
  },
  {
    icon: Languages,
    color: "bg-emerald-700",
    titleEn: "Switch Between English & Hinglish Anytime",
    titleHi: "Jab Chahe English ya Hinglish Chuno",
    bodyEn: "Tap the 'EN / Hi' button in the top bar anytime to read every menu and KPI in friendly Hinglish. Tap any small (?) icon beside a number for a quick rupee example.",
    bodyHi: "Upar bar mein 'EN / Hi' button dabake pura app aasaan Hinglish mein padho. Kisi bhi number ke bagal (?) dabao aur seedha ₹ example samjho.",
    exampleEn: "Tip: Use 'Simple View' on Home Summary for a clean 3-card snapshot.",
    exampleHi: "Tip: Home pe 'Simple View' chuno — bas 3 card mein pura hisaab!",
  },
  {
    icon: UploadCloud,
    color: "bg-slate-900",
    titleEn: "Drop Excel (.xlsx) or CSV Directly",
    titleHi: "Seedha Excel (.xlsx) ya CSV Upload Karo",
    bodyEn: "No complicated setup! Download reports from Amazon, Flipkart, Myntra, Shopify or Tally and drop them in Upload Files. Duplicate files are skipped automatically.",
    bodyHi: "Koi mushkil kaam nahi! Amazon, Flipkart, Myntra, Shopify ya Tally se file download karke seedha daal do. Same file dobara daalne pe double count nahi hoga.",
    exampleEn: "Bad rows never disappear — download a clear Fix List CSV anytime.",
    exampleHi: "Galat rows chhupti nahi — seedha Fix List CSV download karo.",
  },
  {
    icon: Wallet,
    color: "bg-amber-800",
    titleEn: "Claim Back Overcharged Fees in 1 Click",
    titleHi: "Zyada Kati Fee 1 Click Mein Wapas Maango",
    bodyEn: "Go to Fees & Payouts, spot red Overcharged orders, and tap 'Claim Ticket' to copy a ready-to-send seller support email with exact Order ID and ₹ amount.",
    bodyHi: "Fees & Payout page pe jao, lal Overcharged order dekho aur 'Claim Ticket' dabake support ko bhejne wala ready message copy kar lo.",
    exampleEn: "Then share a 1-click WhatsApp Brief with your partner or team!",
    exampleHi: "Saath hi 1 click mein partner ya team ko WhatsApp brief bhej do!",
  },
];

export function QuickTourModal({ open, onClose }: { open: boolean; onClose: () => void }) {
  const { t } = useLanguage();
  const [idx, setIdx] = useState(0);

  useEffect(() => {
    if (!open) return;
    setIdx(0);
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") onClose();
      else if (e.key === "ArrowRight") setIdx((i) => Math.min(SLIDES.length - 1, i + 1));
      else if (e.key === "ArrowLeft") setIdx((i) => Math.max(0, i - 1));
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [open, onClose]);

  if (!open) return null;
  const s = SLIDES[idx];
  const Icon = s.icon;
  const isLast = idx === SLIDES.length - 1;

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/60 p-4 backdrop-blur-sm" onClick={onClose}>
      <div
        role="dialog"
        aria-modal="true"
        aria-label={t("StockPilot 30-second tour", "StockPilot 30-second guide")}
        className="w-full max-w-md overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-2xl"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="flex items-center justify-between border-b border-slate-100 px-5 py-3.5">
          <span className="text-[11px] font-semibold uppercase tracking-wider text-brand-600">
            {t(`Quick Tour • Step ${idx + 1} of ${SLIDES.length}`, `Aasaan Tour • Step ${idx + 1} / ${SLIDES.length}`)}
          </span>
          <button type="button" onClick={onClose} aria-label="Close tour" className="rounded-lg p-1 text-slate-400 hover:bg-slate-100 hover:text-slate-700">
            <X className="h-4 w-4" />
          </button>
        </div>

        <div className="p-6">
          <div className={`flex h-11 w-11 items-center justify-center rounded-xl text-white ${s.color}`}>
            <Icon className="h-5 w-5" />
          </div>
          <h3 className="mt-4 text-lg font-bold tracking-tight text-slate-900">{t(s.titleEn, s.titleHi)}</h3>
          <p className="mt-2 text-sm leading-relaxed text-slate-600">{t(s.bodyEn, s.bodyHi)}</p>
          <div className="mt-4 rounded-xl border border-brand-100 bg-brand-50 px-3.5 py-2.5 text-xs font-medium text-brand-900">
            {t(s.exampleEn, s.exampleHi)}
          </div>
        </div>

        <div className="flex items-center justify-between border-t border-slate-100 bg-slate-50 px-5 py-3.5">
          <div className="flex items-center gap-1.5">
            {SLIDES.map((_, i) => (
              <button
                key={i}
                type="button"
                aria-label={`Go to step ${i + 1}`}
                onClick={() => setIdx(i)}
                className={`h-2 rounded-full transition-all ${i === idx ? "w-6 bg-brand-600" : "w-2 bg-slate-300 hover:bg-slate-400"}`}
              />
            ))}
          </div>
          <div className="flex items-center gap-2">
            {idx > 0 && (
              <button type="button" onClick={() => setIdx((i) => i - 1)} className="inline-flex items-center gap-1 rounded-lg border border-slate-200 bg-white px-3 py-1.5 text-xs font-medium text-slate-700 hover:bg-slate-100">
                <ArrowLeft className="h-3.5 w-3.5" /> {t("Back", "Peeche")}
              </button>
            )}
            {!isLast ? (
              <button type="button" onClick={() => setIdx((i) => i + 1)} className="inline-flex items-center gap-1 rounded-lg bg-brand-600 px-3.5 py-1.5 text-xs font-semibold text-white hover:bg-brand-700">
                {t("Next", "Aage")} <ArrowRight className="h-3.5 w-3.5" />
              </button>
            ) : (
              <Link href="/uploads" onClick={onClose} className="inline-flex items-center gap-1 rounded-lg bg-emerald-700 px-3.5 py-1.5 text-xs font-semibold text-white hover:bg-emerald-800">
                <CheckCircle2 className="h-3.5 w-3.5" /> {t("Let's Start!", "Chalo Shuru Karein")}
              </Link>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}
