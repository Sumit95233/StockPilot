"use client";

import React from "react";
import Link from "next/link";

export default function GlobalError({
  error,
  reset,
}: {
  error: Error & { digest?: string };
  reset: () => void;
}) {
  return (
    <div className="mx-auto max-w-lg rounded-2xl border border-slate-200 bg-white p-8 text-center shadow-card">
      <p className="font-mono text-xs font-semibold uppercase tracking-wider text-loss-700">Runtime Error</p>
      <h2 className="mt-2 text-lg font-semibold text-slate-900">Something went wrong rendering this view</h2>
      <p className="mt-1 text-xs text-slate-500">{error.message || "Unexpected client error."}</p>
      <div className="mt-5 flex justify-center gap-2">
        <button onClick={() => reset()} className="rounded-lg bg-brand-600 px-4 py-2 text-xs font-semibold text-white hover:bg-brand-700">
          Try Again
        </button>
        <Link href="/overview" className="rounded-lg border border-slate-200 bg-white px-4 py-2 text-xs font-medium text-slate-700 hover:bg-slate-50">
          Back to Overview
        </Link>
      </div>
    </div>
  );
}
