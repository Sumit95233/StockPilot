"use client";

import React, { useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import { ShieldCheck } from "lucide-react";
import { PageHeader, SectionCard } from "@/components/ui/primitives";

const ROLES = [
  { key: "owner", label: "Owner", desc: "Full access: settings, uploads, exports, alert acks, data reset." },
  { key: "analyst", label: "Analyst / Ops", desc: "Upload CSVs, inspect error reports, acknowledge alerts, export." },
  { key: "viewer", label: "Viewer", desc: "Read-only dashboards and published report downloads." },
] as const;

export default function LoginPage() {
  const router = useRouter();
  const [role, setRole] = useState<(typeof ROLES)[number]["key"]>("owner");
  const [email, setEmail] = useState("founder@kavericraft.example");
  const [current, setCurrent] = useState<{ role: string; permissions: string[]; authenticated: boolean } | null>(null);
  const [busy, setBusy] = useState(false);

  useEffect(() => {
    fetch("/api/auth/session").then((r) => r.json()).then(setCurrent);
  }, []);

  async function signIn(e: React.FormEvent) {
    e.preventDefault();
    setBusy(true);
    try {
      const res = await fetch("/api/auth/session", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ email, role }),
      });
      if (res.ok) {
        setCurrent(await res.json());
        router.push("/overview");
      }
    } finally {
      setBusy(false);
    }
  }

  return (
    <div className="mx-auto max-w-2xl space-y-6">
      <PageHeader
        eyebrow="Workspace Access & RBAC"
        title="Sign In / Preview Workspace Role"
        description="Issues a signed HttpOnly HMAC-SHA256 session cookie to preview multi-role security across StockPilot."
      />
      <SectionCard title="Choose Demo Role" subtitle="Production deployments pair this with managed auth + PostgreSQL RLS">
        <form onSubmit={signIn} className="space-y-4">
          <div>
            <label className="mb-1 block text-xs font-medium text-slate-700">Work Email</label>
            <input type="email" value={email} onChange={(e) => setEmail(e.target.value)} required className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm" />
          </div>
          <div className="grid grid-cols-1 gap-2.5 sm:grid-cols-3">
            {ROLES.map((r) => (
              <button
                type="button"
                key={r.key}
                onClick={() => setRole(r.key)}
                className={`rounded-xl border p-3 text-left transition ${role === r.key ? "border-brand-600 bg-brand-50 ring-1 ring-brand-600" : "border-slate-200 bg-white hover:bg-slate-50"}`}
              >
                <div className="text-xs font-semibold text-slate-900">{r.label}</div>
                <div className="mt-1 text-[11px] leading-snug text-slate-500">{r.desc}</div>
              </button>
            ))}
          </div>
          <button type="submit" disabled={busy} className="inline-flex items-center gap-2 rounded-lg bg-brand-600 px-4 py-2 text-xs font-semibold text-white hover:bg-brand-700 disabled:opacity-50">
            <ShieldCheck className="h-4 w-4" />
            {busy ? "Signing In..." : `Continue as ${role.toUpperCase()}`}
          </button>
        </form>
      </SectionCard>

      {current && (
        <SectionCard title={`Active Session Role: ${current.role.toUpperCase()}`} subtitle={`Signed cookie: ${current.authenticated ? "Active" : "Default demo owner"}`}>
          <div className="flex flex-wrap gap-1.5">
            {current.permissions.map((p) => (
              <span key={p} className="rounded-md bg-slate-100 px-2 py-0.5 font-mono text-[11px] text-slate-700">{p}</span>
            ))}
          </div>
        </SectionCard>
      )}
    </div>
  );
}
