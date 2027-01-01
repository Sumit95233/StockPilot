"use client";

import React, { useMemo, useState } from "react";
import Link from "next/link";
import { ArrowRight, BookOpen, HelpCircle, PlayCircle, Search, UploadCloud, ShieldAlert, FileSpreadsheet } from "lucide-react";
import { GLOSSARY_LIST, type GlossaryEntry } from "@/lib/glossary";
import { useLanguage } from "@/components/providers/LanguageProvider";
import { QuickTourModal } from "@/components/onboarding/QuickTourModal";
import { PageHeader, SectionCard } from "@/components/ui/primitives";

const CATEGORIES: ("All" | GlossaryEntry["category"])[] = ["All", "Sales", "Profit", "Fees & Payouts", "Marketing", "Stock"];

const QUICK_START = [
  { step: "1", titleEn: "Explore Demo or Sign Up", titleHi: "Demo Dekho ya Account Banao", descEn: "Test every chart right now with sample Kaveri Craft D2C data — or create your private workspace in 20 seconds.", descHi: "Abhi bina login kiye demo data se sab kuch samjho — ya 20 second mein apna alag private account banao.", href: "/login", ctaEn: "Account / Demo", ctaHi: "Account / Demo" },
  { step: "2", titleEn: "Upload Excel (.xlsx) or CSV", titleHi: "Excel (.xlsx) ya CSV Daalo", descEn: "Download files directly from Amazon, Flipkart, Myntra, Shopify or Tally. Columns auto-detect & duplicates skip safely.", descHi: "Amazon, Flipkart, Myntra, Shopify ya Tally ki file seedha daalo. Column naam apne aap pehchan lega — duplicate ka dar nahi.", href: "/uploads", ctaEn: "Upload Data", ctaHi: "File Upload Karo" },
  { step: "3", titleEn: "Check True Profit & Health Score", titleHi: "Asli Munafa aur Health Score Dekho", descEn: "Open Home Summary to see CM1 → CM2 → CM3 after product cost, fees, RTO returns, and ads.", descHi: "Home Summary pe dekho sab kharcha aur ads kaat ke asli munafa (CM3) kitna bacha — sirf badi sales dekh kar dhoka mat khao.", href: "/overview", ctaEn: "Open Summary", ctaHi: "Summary Dekho" },
  { step: "4", titleEn: "Recover Cash & Share Brief", titleHi: "Paisa Wapas Lao & WhatsApp Bhejo", descEn: "Click 'Claim Ticket' on overcharged orders to copy seller support emails, and share the 1-click WhatsApp Brief.", descHi: "Zyada kati fee pe 'Claim Ticket' dabao aur support ko bhejo, aur 1 click mein team ko WhatsApp summary bhejo.", href: "/reconciliation", ctaEn: "Check Fees", ctaHi: "Fees Check Karo" },
];

const FAQS = [
  { qEn: "Can I upload Excel files directly without converting to CSV?", qHi: "Kya main seedha Excel (.xlsx) file upload kar sakta hoon?", aEn: "Yes! Both .xlsx and .csv work directly in Upload Center. Only legacy .xls files need to be saved as .xlsx or CSV UTF-8.", aHi: "Haan bilkul! Upload Center mein .xlsx aur .csv dono seedha chalenge. Sirf purani .xls file ko Save As .xlsx kar lena." },
  { qEn: "What if I upload the same file twice by mistake?", qHi: "Galti se wahi file dobara upload kar di to kya double count hoga?", aEn: "No! StockPilot checks every file's SHA-256 fingerprint and skips duplicates automatically.", aHi: "Bilkul nahi! StockPilot file ka fingerprint check karke duplicate apne aap skip kar deta hai — hisaab double nahi hoga." },
  { qEn: "Why does one product show 'COGS missing'?", qHi: "Kisi product ke aage 'COGS missing' kyun likha aa raha hai?", aEn: "That SKU appeared in Orders, but its buying cost isn't in SKU Costs yet. StockPilot never drops orders silently — upload sku_costs to see real profit.", aHi: "Us product ki kharid cost abhi SKU Costs file mein nahi daali hai. Hum koi order chhupate nahi — cost daalte hi asli profit dikh jayega." },
  { qEn: "What if I don't understand CM1, CM2, CM3, or RTO?", qHi: "Agar mujhe CM1, CM2, CM3 ya RTO samajh na aaye to?", aEn: "Toggle 'EN / Hi' in the top bar for Hinglish Easy Mode and tap any (?) icon next to a number for a ₹ example.", aHi: "Upar bar mein 'Hinglish' chalu rakho aur kisi bhi number ke bagal wale (?) button pe click karo — seedhe ₹ example ke saath matlab mil jayega!" },
  { qEn: "Can my staff view dashboards without deleting data?", qHi: "Kya mera staff sirf report dekh sakta hai bina data delete kiye?", aEn: "Yes! Viewer is read-only, Analyst can upload files, and only Owner can edit settings or clear workspace data.", aHi: "Haan! Viewer sirf dekh sakta hai, Analyst file upload kar sakta hai, aur Owner hi settings change ya data clear kar sakta hai." },
];

export default function HelpPage() {
  const { isHinglish, t, toggleMode } = useLanguage();
  const [query, setQuery] = useState("");
  const [tourOpen, setTourOpen] = useState(false);
  const [cat, setCat] = useState<"All" | GlossaryEntry["category"]>("All");

  const filtered = useMemo(() => {
    const q = query.trim().toLowerCase();
    return GLOSSARY_LIST.filter((e) => {
      if (cat !== "All" && e.category !== cat) return false;
      if (!q) return true;
      return `${e.term} ${e.shortEn} ${e.shortHi} ${e.exampleEn} ${e.exampleHi} ${e.category}`.toLowerCase().includes(q);
    });
  }, [query, cat]);

  return (
    <div className="space-y-6">
      <PageHeader
        eyebrow={t("Help & Beginner Guide", "Help Hub — Aasaan Guide")}
        title={t("How to Use StockPilot (In Plain Language)", "StockPilot Kaise Use Karein — Aasaan Bhasha Mein")}
        description={t("No finance degree needed! Follow 4 simple steps, search any business term with rupee examples, or solve upload doubts fast.", "Koi finance degree zaroori nahi! 4 aasaan steps dekho, kisi bhi word ka simple ₹ example padho, aur har sawal ka jawab pao.")}
        actions={
          <>
            <button type="button" onClick={() => setTourOpen(true)} className="inline-flex shrink-0 items-center gap-1.5 whitespace-nowrap rounded-lg border border-brand-200 bg-brand-50 px-3 py-1.5 text-xs font-semibold text-brand-700 hover:bg-brand-100"><PlayCircle className="h-3.5 w-3.5" /> {t("Take 30s Tour", "30s Tour Dekho")}</button>
            <button type="button" onClick={toggleMode} className="inline-flex shrink-0 items-center gap-1.5 whitespace-nowrap rounded-lg bg-brand-600 px-3 py-1.5 text-xs font-semibold text-white hover:bg-brand-700">
            {isHinglish ? "Switch to English" : "Switch to Hinglish Easy"}
            </button>
          </>
        }
      />

      <SectionCard title={t("4-Step Quick Start Guide", "Sirf 4 Step Mein Shuru Karo")} subtitle={t("Everything takes under 3 minutes", "Pura setup 3 minute se kam mein")}>
        <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-4">
          {QUICK_START.map((item) => (
            <div key={item.step} className="flex flex-col justify-between rounded-xl border border-slate-200 bg-slate-50 p-4">
              <div>
                <span className="inline-flex h-6 w-6 items-center justify-center rounded-full bg-brand-600 font-mono text-xs font-bold text-white">{item.step}</span>
                <h3 className="mt-2.5 text-sm font-semibold text-slate-900">{t(item.titleEn, item.titleHi)}</h3>
                <p className="mt-1 text-xs leading-relaxed text-slate-600">{t(item.descEn, item.descHi)}</p>
              </div>
              <Link href={item.href} className="mt-3 inline-flex items-center gap-1 text-xs font-semibold text-brand-700 hover:underline">
                {t(item.ctaEn, item.ctaHi)} <ArrowRight className="h-3.5 w-3.5" />
              </Link>
            </div>
          ))}
        </div>
      </SectionCard>

      <SectionCard
        title={t("Simple Business Dictionary (Search Any Term)", "Aasaan Glossary — Koi Bhi Term Samjho")}
        subtitle={t("Every KPI explained with a simple ₹ example", "Har word ka seedha ₹ example")}
        action={
          <label className="relative">
            <Search className="pointer-events-none absolute left-2.5 top-2 h-3.5 w-3.5 text-slate-400" />
            <input id="help-glossary-search" name="glossary_search" aria-label="Search business dictionary terms" value={query} onChange={(e) => setQuery(e.target.value)} placeholder={t("Search CM3, RTO, ROAS...", "Search: CM3, RTO, fee...")} className="w-48 rounded-lg border border-slate-200 bg-slate-50 py-1.5 pl-8 pr-3 text-xs outline-none focus:border-brand-600 focus:bg-white" />
          </label>
        }
      >
        <div className="mb-4 flex flex-wrap gap-1.5">
          {CATEGORIES.map((c) => (
            <button key={c} type="button" onClick={() => setCat(c)} className={`rounded-md px-2.5 py-1 text-[11px] font-medium transition ${cat === c ? "bg-slate-900 text-white" : "bg-slate-100 text-slate-600 hover:bg-slate-200"}`}>
              {c}
            </button>
          ))}
        </div>
        <div className="grid grid-cols-1 gap-3 md:grid-cols-2 lg:grid-cols-3">
          {filtered.map((entry) => (
            <div key={entry.key} className="rounded-xl border border-slate-200 bg-white p-4 shadow-sm">
              <div className="flex items-center justify-between gap-2">
                <span className="flex items-center gap-1.5 text-xs font-semibold text-slate-900"><BookOpen className="h-3.5 w-3.5 text-brand-600" />{entry.term}</span>
                <span className="rounded bg-slate-100 px-1.5 py-0.5 text-[10px] font-medium text-slate-600">{entry.category}</span>
              </div>
              <p className="mt-1.5 text-xs leading-relaxed text-slate-600">{t(entry.shortEn, entry.shortHi)}</p>
              <div className="mt-2.5 rounded-lg bg-brand-50 px-2.5 py-1.5 text-[11px] font-medium text-brand-900">{t(entry.exampleEn, entry.exampleHi)}</div>
            </div>
          ))}
          {filtered.length === 0 && <div className="col-span-full py-8 text-center text-xs text-slate-500">{t("No matching terms found.", "Koi term nahi mila — dusra word try karo.")}</div>}
        </div>
      </SectionCard>

      <div className="grid grid-cols-1 gap-6 lg:grid-cols-3">
        <SectionCard className="lg:col-span-2" title={t("Common Questions (FAQ)", "Aam Sawal-Jawab (FAQ)")}>
          <div className="divide-y divide-slate-100">
            {FAQS.map((f) => (
              <div key={f.qEn} className="py-3 first:pt-0 last:pb-0">
                <div className="flex items-start gap-2 text-xs font-semibold text-slate-900"><HelpCircle className="mt-0.5 h-4 w-4 shrink-0 text-brand-600" /><span>{t(f.qEn, f.qHi)}</span></div>
                <p className="mt-1 pl-6 text-xs leading-relaxed text-slate-600">{t(f.aEn, f.aHi)}</p>
              </div>
            ))}
          </div>
        </SectionCard>
        <SectionCard title={t("Quick Shortcuts", "Seedha Yahan Jao")}>
          <div className="space-y-2 text-xs">
            <Link href="/uploads" className="flex items-center gap-2.5 rounded-lg border border-slate-200 p-3 hover:bg-slate-50"><UploadCloud className="h-4 w-4 text-brand-600" /><div><div className="font-semibold text-slate-900">{t("Upload Excel / CSV", "Excel / CSV Upload")}</div><div className="text-[11px] text-slate-500">{t("Auto-maps columns", "Apne aap set hoga")}</div></div></Link>
            <Link href="/leakage" className="flex items-center gap-2.5 rounded-lg border border-slate-200 p-3 hover:bg-slate-50"><ShieldAlert className="h-4 w-4 text-loss-600" /><div><div className="font-semibold text-slate-900">{t("Loss Alerts", "Nuksan Alerts")}</div><div className="text-[11px] text-slate-500">{t("Ranked biggest ₹ first", "Sabse bada loss upar")}</div></div></Link>
            <Link href="/reports/print" className="flex items-center gap-2.5 rounded-lg border border-slate-200 p-3 hover:bg-slate-50"><FileSpreadsheet className="h-4 w-4 text-profit-600" /><div><div className="font-semibold text-slate-900">{t("CA / Board PDF Report", "CA ke liye PDF")}</div><div className="text-[11px] text-slate-600">{t("1-click print ready", "Seedha print karo")}</div></div></Link>
            <Link href="/welcome" className="flex items-center gap-2.5 rounded-lg border border-slate-200 p-3 hover:bg-slate-50"><PlayCircle className="h-4 w-4 text-brand-600" /><div><div className="font-semibold text-slate-900">{t("Platform Overview Tour", "Product Overview Tour")}</div><div className="text-[11px] text-slate-600">{t("5 areas & security stack", "5 areas aur security details")}</div></div></Link>
          </div>
        </SectionCard>
      </div>
      <QuickTourModal open={tourOpen} onClose={() => setTourOpen(false)} />
    </div>
  );
}
