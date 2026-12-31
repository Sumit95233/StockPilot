"use client";

import React, { useEffect, useState } from "react";
import Link from "next/link";
import { Check, Copy, Download, Lightbulb, MessageSquare, Send, Sparkles, Trash2 } from "lucide-react";
import type { AnalyticsSnapshot, LeakageException, ReconciliationSummary } from "@/types/stockpilot";
import { formatWhatsAppBrief } from "@/lib/engine/digest";
import { formatINR, formatPct } from "@/lib/format";
import { useLanguage } from "@/components/providers/LanguageProvider";
import { ErrorState, LoadingState, PageHeader, SectionCard, SeverityBadge } from "@/components/ui/primitives";

interface AskResp {
  question: string;
  headline: string;
  detail: string;
  grounding: string;
  metrics: { label: string; value: string }[];
  suggested_link: { href: string; label: string };
}

const SAMPLE_PROMPTS = [
  "Kaunsa SKU loss mein hai?",
  "Best profitable SKU kaunsa hai?",
  "Compare Amazon vs Flipkart vs Myntra",
  "Break-even ROAS kitna hona chahiye?",
  "Which channel has highest RTO?",
  "Fee mismatch kitna hai?",
  "GST TCS/TDS cash flow kitna hai?",
];

export default function InsightsPage() {
  const { t } = useLanguage();
  const [data, setData] = useState<{
    summary: AnalyticsSnapshot["summary"];
    reconciliation_summary: ReconciliationSummary;
    period_start: string;
    period_end: string;
    metric_version: string;
    top_leakage: LeakageException[];
  } | null>(null);
  const [workspaceName, setWorkspaceName] = useState("StockPilot Workspace");
  const [q, setQ] = useState("");
  const [history, setHistory] = useState<AskResp[]>([]);
  const [asking, setAsking] = useState(false);
  const [copiedWa, setCopiedWa] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [retryKey, setRetryKey] = useState(0);

  useEffect(() => {
    const ctrl = new AbortController();
    setError(null);
    Promise.all([
      fetch("/api/analytics/overview", { signal: ctrl.signal }).then((r) => {
        if (!r.ok) throw new Error(`Failed to load insights (${r.status})`);
        return r.json();
      }),
      fetch("/api/workspaces", { signal: ctrl.signal }).then((r) => (r.ok ? r.json() : null)).catch(() => null),
    ])
      .then(([ov, ws]) => {
        if (ctrl.signal.aborted) return;
        setData(ov);
        if (ws?.config?.name) setWorkspaceName(String(ws.config.name));
      })
      .catch((err) => {
        if (err?.name === "AbortError") return;
        setError(err instanceof Error ? err.message : "Could not load insights data");
      });
    return () => ctrl.abort();
  }, [retryKey]);

  async function ask(question: string) {
    if (!question.trim()) return;
    setAsking(true);
    setQ("");
    try {
      const res = await fetch("/api/insights/ask", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ question }),
      });
      if (res.ok) {
        const resp = (await res.json()) as AskResp;
        setHistory((prev) => [resp, ...prev].slice(0, 8));
      }
    } finally {
      setAsking(false);
    }
  }

  async function copyWhatsApp() {
    if (!data) return;
    const text = formatWhatsAppBrief(
      {
        metric_version: data.metric_version ?? "1.0",
        computed_at: "",
        period_start: data.period_start,
        period_end: data.period_end,
        summary: data.summary,
        sku_profitability: [],
        channel_profitability: [],
        daily_trend: [],
        reconciliation_summary: data.reconciliation_summary,
        reconciliation_rows: [],
        leakage_exceptions: data.top_leakage,
        cac_metrics: { total_ad_spend: 0, attributed_revenue: 0, attributed_orders: 0, acquired_customers: 0, roas: null, cac: null, cm2_payback_ratio: null },
      },
      workspaceName,
    );
    await navigator.clipboard.writeText(text);
    setCopiedWa(true);
    setTimeout(() => setCopiedWa(false), 1800);
  }

  if (error) return <ErrorState message={error} onRetry={() => setRetryKey((k) => k + 1)} />;
  if (!data) return <LoadingState />;

  const s = data.summary;
  const top = data.top_leakage.slice(0, 5);

  return (
    <div className="space-y-6">
      <PageHeader
        eyebrow="Area 5 • Business Intelligence & AI"
        title={t("Ask AI & Smart Business Actions", "AI Se Puchho & Sahi Action Lo")}
        description="Every insight is grounded strictly in reconciled Analytics Zone calculations — zero hallucinated numbers."
        actions={
          <>
            <button onClick={copyWhatsApp} className="inline-flex shrink-0 whitespace-nowrap items-center gap-1.5 rounded-lg bg-emerald-700 px-3 py-1.5 text-xs font-semibold text-white hover:bg-emerald-800">
              {copiedWa ? <Check className="h-3.5 w-3.5" /> : <Copy className="h-3.5 w-3.5" />}
              {copiedWa ? "Copied for WhatsApp!" : "Copy WhatsApp Brief"}
            </button>
            <a href="/api/reports/export?type=digest" className="inline-flex shrink-0 whitespace-nowrap items-center gap-1.5 rounded-lg border border-slate-200 bg-white px-3 py-1.5 text-xs font-medium text-slate-700 hover:bg-slate-50">
              <Download className="h-3.5 w-3.5" /> Digest .TXT
            </a>
            <Link href="/settings" className="inline-flex shrink-0 whitespace-nowrap items-center rounded-lg border border-slate-200 bg-white px-3 py-1.5 text-xs font-medium text-slate-700 hover:bg-slate-50">
              Tune Thresholds
            </Link>
          </>
        }
      />

      <SectionCard
        title={t("Ask StockPilot in Simple English or Hinglish", "Apni Bhasha Mein Sawal Puchho (100% Sahi Data)")}
        subtitle={t("Tap any starter question below or type your own — zero made-up numbers", "Neeche kisi bhi sawal pe click karo ya apna sawal likho — bilkul sahi ₹ jawab")}
        action={
          history.length > 0 ? (
            <button onClick={() => setHistory([])} className="inline-flex items-center gap-1 text-[11px] font-medium text-slate-500 hover:text-loss-700">
              <Trash2 className="h-3 w-3" /> Clear ({history.length})
            </button>
          ) : undefined
        }
      >
        <form onSubmit={(e) => { e.preventDefault(); void ask(q); }} className="flex gap-2">
          <input
            id="insights-ask-input"
            name="insights_question"
            value={q}
            onChange={(e) => setQ(e.target.value)}
            aria-label="Ask StockPilot a business question"
            placeholder="e.g., Best profitable SKU kaunsa hai? or Compare Amazon vs Flipkart"
            className="flex-1 rounded-lg border border-slate-300 bg-slate-50 px-3 py-2 text-xs outline-none focus:border-brand-600 focus:bg-white"
          />
          <button type="submit" disabled={asking} className="inline-flex shrink-0 items-center gap-1.5 rounded-lg bg-brand-600 px-3.5 py-2 text-xs font-semibold text-white hover:bg-brand-700 disabled:opacity-50">
            <Send className="h-3.5 w-3.5" /> {asking ? "Checking..." : "Ask"}
          </button>
        </form>
        <div className="mt-2.5 flex flex-wrap gap-1.5">
          {SAMPLE_PROMPTS.map((p) => (
            <button key={p} onClick={() => void ask(p)} className="rounded-md bg-slate-100 px-2.5 py-1 text-[11px] font-medium text-slate-700 hover:bg-brand-50 hover:text-brand-700">
              {p}
            </button>
          ))}
        </div>
        {history.length > 0 && (
          <div className="mt-4 space-y-3">
            {history.map((answer, idx) => (
              <div key={`${answer.question}-${idx}`} className={`rounded-xl border p-4 text-xs ${idx === 0 ? "border-brand-200 bg-brand-50/70" : "border-slate-200 bg-slate-50/60"}`}>
                <div className="mb-1.5 flex items-center gap-1.5 text-[11px] font-medium text-slate-500">
                  <MessageSquare className="h-3 w-3" /> {answer.question}
                </div>
                <div className="text-sm font-semibold text-slate-900">{answer.headline}</div>
                <p className="mt-1 leading-relaxed text-slate-700">{answer.detail}</p>
                <div className="mt-3 flex flex-wrap gap-2">
                  {answer.metrics.map((m) => (
                    <div key={m.label} className="rounded-lg bg-white px-3 py-1.5 ring-1 ring-slate-200">
                      <div className="text-[10px] text-slate-500">{m.label}</div>
                      <div className="font-mono text-xs font-semibold text-slate-900">{m.value}</div>
                    </div>
                  ))}
                </div>
                <div className="mt-3 flex flex-wrap items-center justify-between gap-2 text-[10px] text-slate-500">
                  <span>{answer.grounding}</span>
                  <Link href={answer.suggested_link.href} className="font-semibold text-brand-700 hover:underline">{answer.suggested_link.label} →</Link>
                </div>
              </div>
            ))}
          </div>
        )}
      </SectionCard>

      <SectionCard
        title="Weekly Profitability Digest Preview"
        subtitle={`Period ${data.period_start} to ${data.period_end} • Ready for WhatsApp or automated email dispatch`}
        action={<span className="inline-flex items-center gap-1 rounded-md bg-brand-50 px-2 py-0.5 text-[11px] font-medium text-brand-700"><Sparkles className="h-3 w-3" /> Rule-Engine v1.0</span>}
      >
        <div className="rounded-lg bg-slate-950 p-5 font-mono text-xs leading-relaxed text-slate-200">
          <div className="text-slate-400">StockPilot Weekly Profitability Digest ({data.period_start} → {data.period_end})</div>
          <div className="my-2 border-b border-slate-800" />
          <div>Orders: {s.total_orders} | Gross: {formatINR(s.gross_sales)} | Net: {formatINR(s.net_sales)}</div>
          <div>CM1: {formatINR(s.cm1)} ({formatPct(s.cm1_pct)}) | CM2: {formatINR(s.cm2)} ({formatPct(s.cm2_pct)}) | CM3: <span className={s.cm3 >= 0 ? "text-emerald-400" : "text-rose-400"}>{formatINR(s.cm3)} ({formatPct(s.cm3_pct)})</span></div>
          <div>RTO/COD Impact: {formatINR(s.rto_cod_impact)} ({formatPct(s.rto_rate_pct)}) | Fee Variance: {formatINR(s.fee_variance)}</div>
          <div className="mt-3 text-slate-400">Top 3 Actions This Week:</div>
          {top.slice(0, 3).map((t, i) => (
            <div key={t.id} className="mt-1">
              {i + 1}. [{t.severity.toUpperCase()}] {t.what_happened} → <span className="text-sky-300">{t.recommended_action}</span>
            </div>
          ))}
        </div>
      </SectionCard>

      <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
        {top.map((ex) => (
          <SectionCard key={ex.id}>
            <div className="mb-2 flex items-center justify-between gap-2">
              <div className="flex items-center gap-2">
                <Lightbulb className="h-4 w-4 text-brand-600" />
                <SeverityBadge severity={ex.severity} />
              </div>
              <span className="font-mono text-xs font-semibold text-loss-700">Impact {formatINR(ex.estimated_impact)}</span>
            </div>
            <div className="space-y-2 text-xs">
              <p><span className="font-semibold text-slate-900">What:</span> <span className="text-slate-700">{ex.what_happened}</span></p>
              <p><span className="font-semibold text-slate-900">Why:</span> <span className="text-slate-600">{ex.why_it_happened}</span></p>
              <div className="rounded-lg bg-brand-50 px-3 py-2 text-brand-900">
                <strong>Recommended Action:</strong> {ex.recommended_action}
              </div>
            </div>
          </SectionCard>
        ))}
      </div>
    </div>
  );
}
