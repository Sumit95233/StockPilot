"use client";

import React, { useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import { AlertCircle, CheckCircle2, Database, LogOut, ShieldCheck, UserPlus, KeyRound } from "lucide-react";
import { emitDataChanged } from "@/lib/events";
import { PageHeader, SectionCard } from "@/components/ui/primitives";

type AuthTab = "signin" | "signup" | "demo";

const ROLES = [
  { key: "owner", label: "Owner", desc: "Full access: settings, uploads, exports, alert acks, data reset." },
  { key: "analyst", label: "Analyst / Ops", desc: "Upload CSVs, inspect error reports, acknowledge alerts, export." },
  { key: "viewer", label: "Viewer", desc: "Read-only dashboards and published report downloads." },
] as const;

interface SessionState {
  authenticated: boolean;
  user_id?: string;
  email?: string;
  workspace_id?: string;
  workspace_name?: string;
  role: string;
  is_demo?: boolean;
  auth_backend?: string;
  permissions: string[];
}

export default function LoginPage() {
  const router = useRouter();
  const [tab, setTab] = useState<AuthTab>("signin");
  const [current, setCurrent] = useState<SessionState | null>(null);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [notice, setNotice] = useState<string | null>(null);

  // Sign In fields
  const [signInEmail, setSignInEmail] = useState("");
  const [signInPassword, setSignInPassword] = useState("");

  // Sign Up fields
  const [fullName, setFullName] = useState("");
  const [workspaceName, setWorkspaceName] = useState("");
  const [signUpEmail, setSignUpEmail] = useState("");
  const [signUpPassword, setSignUpPassword] = useState("");

  // Demo role fields
  const [demoRole, setDemoRole] = useState<(typeof ROLES)[number]["key"]>("owner");
  const [demoEmail, setDemoEmail] = useState("founder@kavericraft.example");

  async function refreshSession() {
    const res = await fetch("/api/auth/session", { cache: "no-store" });
    if (res.ok) {
      const data = (await res.json()) as SessionState;
      setCurrent(data);
    }
  }

  useEffect(() => {
    refreshSession().catch(() => undefined);
  }, []);

  async function handleSignIn(e: React.FormEvent) {
    e.preventDefault();
    setBusy(true);
    setError(null);
    setNotice(null);
    try {
      const res = await fetch("/api/auth/session", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ mode: "credentials", email: signInEmail, password: signInPassword }),
      });
      const data = await res.json();
      if (!res.ok) {
        setError(data?.error?.message ?? "Unable to sign in. Check your email and password.");
        return;
      }
      setCurrent(data);
      emitDataChanged();
      setNotice(`Signed in to ${data.workspace_name ?? "your workspace"}.`);
      router.push("/overview");
      router.refresh();
    } catch {
      setError("Network error while signing in. Please retry.");
    } finally {
      setBusy(false);
    }
  }

  async function handleSignUp(e: React.FormEvent) {
    e.preventDefault();
    setBusy(true);
    setError(null);
    setNotice(null);
    try {
      const res = await fetch("/api/auth/register", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          full_name: fullName,
          workspace_name: workspaceName,
          email: signUpEmail,
          password: signUpPassword,
        }),
      });
      const data = await res.json();
      if (!res.ok) {
        setError(data?.error?.message ?? "Could not create account.");
        return;
      }
      setCurrent(data);
      emitDataChanged();
      setNotice(`Workspace "${data.workspace_name}" created. Redirecting...`);
      router.push("/overview");
      router.refresh();
    } catch {
      setError("Network error while creating your account. Please retry.");
    } finally {
      setBusy(false);
    }
  }

  async function handleDemoRole(e: React.FormEvent) {
    e.preventDefault();
    setBusy(true);
    setError(null);
    setNotice(null);
    try {
      const res = await fetch("/api/auth/session", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ mode: "demo_role", email: demoEmail, role: demoRole }),
      });
      const data = await res.json();
      if (!res.ok) {
        setError(data?.error?.message ?? "Could not switch demo role.");
        return;
      }
      setCurrent(data);
      emitDataChanged();
      router.push("/overview");
      router.refresh();
    } catch {
      setError("Network error while switching demo role.");
    } finally {
      setBusy(false);
    }
  }

  async function handleSignOut() {
    setBusy(true);
    setError(null);
    setNotice(null);
    try {
      await fetch("/api/auth/session", { method: "DELETE" });
      await refreshSession();
      emitDataChanged();
      setNotice("Signed out. Returned to public Kaveri Craft D2C (Demo) preview.");
      router.refresh();
    } finally {
      setBusy(false);
    }
  }

  const pgReady = current?.auth_backend === "neon_postgres";

  return (
    <div className="mx-auto max-w-2xl space-y-6">
      <PageHeader
        eyebrow="Workspace Access & Multi-Tenant Auth"
        title="Sign In to StockPilot"
        description="Access your isolated PostgreSQL workspace with scrypt-hashed credentials, or preview RBAC roles inside the public Kaveri Craft demo."
      />

      <div className="rounded-xl border border-brand-100 bg-brand-50/70 px-4 py-2.5 text-xs text-brand-900"><strong>Just exploring?</strong> Click <strong>Demo Role Preview</strong> to try everything instantly — no password needed! Or pick <strong>Create Account</strong> for your own private business workspace.</div>

      <div className="flex flex-wrap gap-2 rounded-xl border border-slate-200 bg-white p-1.5 shadow-sm">
        {(
          [
            { key: "signin", label: "Sign In", icon: KeyRound },
            { key: "signup", label: "Create Account", icon: UserPlus },
            { key: "demo", label: "Demo Role Preview", icon: ShieldCheck },
          ] as const
        ).map((item) => {
          const Icon = item.icon;
          const active = tab === item.key;
          return (
            <button
              key={item.key}
              type="button"
              onClick={() => {
                setTab(item.key);
                setError(null);
                setNotice(null);
              }}
              className={`flex flex-1 items-center justify-center gap-1.5 rounded-lg px-3 py-2 text-xs font-semibold transition ${
                active ? "bg-brand-600 text-white shadow-sm" : "text-slate-600 hover:bg-slate-50 hover:text-slate-900"
              }`}
            >
              <Icon className="h-3.5 w-3.5 shrink-0" />
              <span className="whitespace-nowrap">{item.label}</span>
            </button>
          );
        })}
      </div>

      {error && (
        <div className="flex items-start gap-2 rounded-xl border border-loss-200 bg-loss-50 px-4 py-3 text-xs text-loss-700">
          <AlertCircle className="mt-0.5 h-4 w-4 shrink-0" />
          <span>{error}</span>
        </div>
      )}

      {notice && (
        <div className="flex items-start gap-2 rounded-xl border border-emerald-200 bg-emerald-50 px-4 py-3 text-xs text-emerald-800">
          <CheckCircle2 className="mt-0.5 h-4 w-4 shrink-0" />
          <span>{notice}</span>
        </div>
      )}

      {tab === "signin" && (
        <SectionCard
          title="Sign In with Email & Password"
          subtitle={pgReady ? "Authenticated against Neon PostgreSQL (salted scrypt)" : "Requires DATABASE_URL; use Demo Role Preview offline"}
        >
          <form onSubmit={handleSignIn} className="space-y-4">
            <div>
              <label htmlFor="signin-email" className="mb-1 block text-xs font-medium text-slate-700">Work Email</label>
              <input
                id="signin-email"
                name="email"
                type="email"
                autoComplete="email"
                value={signInEmail}
                onChange={(e) => setSignInEmail(e.target.value)}
                required
                placeholder="you@yourbrand.in"
                className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm focus:border-brand-500 focus:outline-none focus:ring-1 focus:ring-brand-500"
              />
            </div>
            <div>
              <label htmlFor="signin-password" className="mb-1 block text-xs font-medium text-slate-700">Password</label>
              <input
                id="signin-password"
                name="password"
                type="password"
                autoComplete="current-password"
                value={signInPassword}
                onChange={(e) => setSignInPassword(e.target.value)}
                required
                placeholder="Minimum 8 characters"
                className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm focus:border-brand-500 focus:outline-none focus:ring-1 focus:ring-brand-500"
              />
            </div>
            <button
              type="submit"
              disabled={busy}
              className="inline-flex items-center gap-2 rounded-lg bg-brand-600 px-4 py-2 text-xs font-semibold text-white hover:bg-brand-700 disabled:opacity-50"
            >
              <KeyRound className="h-4 w-4" />
              {busy ? "Signing In..." : "Sign In"}
            </button>
          </form>
        </SectionCard>
      )}

      {tab === "signup" && (
        <SectionCard
          title="Create Isolated Business Workspace"
          subtitle="Provisions your own empty tenant workspace in Neon PostgreSQL with Owner role"
        >
          <form onSubmit={handleSignUp} className="space-y-4">
            <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
              <div>
                <label htmlFor="signup-name" className="mb-1 block text-xs font-medium text-slate-700">Full Name</label>
                <input
                  id="signup-name"
                  name="full_name"
                  type="text"
                  autoComplete="name"
                  value={fullName}
                  onChange={(e) => setFullName(e.target.value)}
                  required
                  placeholder="Aarav Sharma"
                  className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm focus:border-brand-500 focus:outline-none focus:ring-1 focus:ring-brand-500"
                />
              </div>
              <div>
                <label htmlFor="signup-workspace" className="mb-1 block text-xs font-medium text-slate-700">Business / Store Name</label>
                <input
                  id="signup-workspace"
                  name="workspace_name"
                  type="text"
                  value={workspaceName}
                  onChange={(e) => setWorkspaceName(e.target.value)}
                  required
                  placeholder="Jaipur Loom Co."
                  className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm focus:border-brand-500 focus:outline-none focus:ring-1 focus:ring-brand-500"
                />
              </div>
            </div>
            <div>
              <label htmlFor="signup-email" className="mb-1 block text-xs font-medium text-slate-700">Work Email</label>
              <input
                id="signup-email"
                name="signup_email"
                type="email"
                autoComplete="email"
                value={signUpEmail}
                onChange={(e) => setSignUpEmail(e.target.value)}
                required
                placeholder="owner@jaipurloom.in"
                className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm focus:border-brand-500 focus:outline-none focus:ring-1 focus:ring-brand-500"
              />
            </div>
            <div>
              <label htmlFor="signup-password" className="mb-1 block text-xs font-medium text-slate-700">Password</label>
              <input
                id="signup-password"
                name="signup_password"
                type="password"
                autoComplete="new-password"
                minLength={8}
                value={signUpPassword}
                onChange={(e) => setSignUpPassword(e.target.value)}
                required
                placeholder="At least 8 characters"
                className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm focus:border-brand-500 focus:outline-none focus:ring-1 focus:ring-brand-500"
              />
            </div>
            <button
              type="submit"
              disabled={busy}
              className="inline-flex items-center gap-2 rounded-lg bg-brand-600 px-4 py-2 text-xs font-semibold text-white hover:bg-brand-700 disabled:opacity-50"
            >
              <UserPlus className="h-4 w-4" />
              {busy ? "Creating Workspace..." : "Create Account & Workspace"}
            </button>
          </form>
        </SectionCard>
      )}

      {tab === "demo" && (
        <SectionCard
          title="Demo Role Preview (Kaveri Craft D2C)"
          subtitle="Locked strictly to the synthetic demo workspace — never accesses real tenant data"
        >
          <form onSubmit={handleDemoRole} className="space-y-4">
            <div>
              <label htmlFor="demo-email" className="mb-1 block text-xs font-medium text-slate-700">Preview Email</label>
              <input
                id="demo-email"
                name="demo_email"
                type="email"
                value={demoEmail}
                onChange={(e) => setDemoEmail(e.target.value)}
                required
                className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm"
              />
            </div>
            <div className="grid grid-cols-1 gap-2.5 sm:grid-cols-3">
              {ROLES.map((r) => (
                <button
                  type="button"
                  key={r.key}
                  onClick={() => setDemoRole(r.key)}
                  className={`rounded-xl border p-3 text-left transition ${
                    demoRole === r.key ? "border-brand-600 bg-brand-50 ring-1 ring-brand-600" : "border-slate-200 bg-white hover:bg-slate-50"
                  }`}
                >
                  <div className="text-xs font-semibold text-slate-900">{r.label}</div>
                  <div className="mt-1 text-[11px] leading-snug text-slate-500">{r.desc}</div>
                </button>
              ))}
            </div>
            <button
              type="submit"
              disabled={busy}
              className="inline-flex items-center gap-2 rounded-lg bg-brand-600 px-4 py-2 text-xs font-semibold text-white hover:bg-brand-700 disabled:opacity-50"
            >
              <ShieldCheck className="h-4 w-4" />
              {busy ? "Switching Role..." : `Preview Demo as ${demoRole.toUpperCase()}`}
            </button>
          </form>
        </SectionCard>
      )}

      {current && (
        <SectionCard
          title={`Active Workspace: ${current.workspace_name ?? "Kaveri Craft D2C (Demo)"}`}
          subtitle={`Signed cookie: ${current.authenticated ? "Active" : "Public demo default"} • Role: ${current.role.toUpperCase()}`}
        >
          <div className="space-y-3">
            <div className="flex flex-wrap items-center justify-between gap-3 text-xs text-slate-600">
              <div className="flex flex-wrap items-center gap-2">
                <span className="inline-flex items-center gap-1 rounded-md bg-slate-100 px-2 py-0.5 font-mono text-[11px] text-slate-700">
                  <Database className="h-3 w-3" />
                  {pgReady ? "Neon PostgreSQL" : "Local Demo Store"}
                </span>
                {current.is_demo ? (
                  <span className="rounded-md bg-warn-50 px-2 py-0.5 text-[10px] font-semibold uppercase tracking-wide text-warn-700 ring-1 ring-inset ring-warn-600/20">
                    Demo Workspace
                  </span>
                ) : (
                  <span className="rounded-md bg-emerald-50 px-2 py-0.5 text-[10px] font-semibold uppercase tracking-wide text-emerald-700 ring-1 ring-inset ring-emerald-600/20">
                    Live Tenant
                  </span>
                )}
                {current.email && <span className="font-mono text-[11px] text-slate-500">{current.email}</span>}
              </div>
              {current.authenticated && (
                <button
                  type="button"
                  onClick={handleSignOut}
                  disabled={busy}
                  className="inline-flex items-center gap-1.5 rounded-lg border border-slate-300 bg-white px-3 py-1.5 text-xs font-medium text-slate-700 hover:bg-slate-50 disabled:opacity-50"
                >
                  <LogOut className="h-3.5 w-3.5" />
                  Sign Out
                </button>
              )}
            </div>
            <div className="flex flex-wrap gap-1.5">
              {current.permissions.map((p) => (
                <span key={p} className="rounded-md bg-slate-100 px-2 py-0.5 font-mono text-[11px] text-slate-700">
                  {p}
                </span>
              ))}
            </div>
          </div>
        </SectionCard>
      )}
    </div>
  );
}
