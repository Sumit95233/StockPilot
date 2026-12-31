import React from "react";
import Link from "next/link";

export default function NotFound() {
  return (
    <div className="mx-auto max-w-lg rounded-2xl border border-slate-200 bg-white p-8 text-center shadow-card">
      <p className="font-mono text-xs font-semibold uppercase tracking-wider text-brand-600">404</p>
      <h2 className="mt-2 text-lg font-semibold text-slate-900">Page not found</h2>
      <p className="mt-1 text-xs text-slate-500">That StockPilot route does not exist yet or moved.</p>
      <div className="mt-5 flex justify-center gap-2">
        <Link href="/overview" className="rounded-lg bg-slate-900 px-4 py-2 text-xs font-semibold text-white hover:bg-slate-800">
          Open Dashboard
        </Link>
        <Link href="/welcome" className="rounded-lg border border-slate-200 bg-white px-4 py-2 text-xs font-medium text-slate-700 hover:bg-slate-50">
          Product Tour
        </Link>
      </div>
    </div>
  );
}
