"use client";

import React, { useEffect, useRef, useState } from "react";
import { HelpCircle, X } from "lucide-react";
import { GLOSSARY } from "@/lib/glossary";
import { useLanguage } from "@/components/providers/LanguageProvider";

export function HelpTip({
  termKey,
  customEn,
  customHi,
  preferTop = false,
}: {
  termKey?: string;
  customEn?: string;
  customHi?: string;
  preferTop?: boolean;
}) {
  const { isHinglish } = useLanguage();
  const [open, setOpen] = useState(false);
  const wrapRef = useRef<HTMLSpanElement>(null);

  useEffect(() => {
    if (!open) return;
    const onDown = (e: MouseEvent) => {
      if (wrapRef.current && !wrapRef.current.contains(e.target as Node)) setOpen(false);
    };
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") setOpen(false);
    };
    document.addEventListener("mousedown", onDown);
    document.addEventListener("keydown", onKey);
    return () => {
      document.removeEventListener("mousedown", onDown);
      document.removeEventListener("keydown", onKey);
    };
  }, [open]);

  const entry = termKey ? GLOSSARY[termKey] : undefined;
  const title = entry?.term ?? "Quick Help";
  const body = entry ? (isHinglish ? entry.shortHi : entry.shortEn) : (isHinglish ? (customHi ?? customEn ?? "") : (customEn ?? ""));
  const example = entry ? (isHinglish ? entry.exampleHi : entry.exampleEn) : "";
  if (!body) return null;

  return (
    <span ref={wrapRef} className="relative inline-flex items-center align-middle">
      <button
        type="button"
        onClick={(e) => { e.stopPropagation(); setOpen((v) => !v); }}
        aria-label={`Explain ${title}`}
        title={body}
        className="inline-flex h-4 w-4 shrink-0 items-center justify-center rounded-full text-slate-400 transition hover:bg-brand-50 hover:text-brand-600 focus:outline-none focus:ring-2 focus:ring-brand-500/40"
      >
        <HelpCircle className="h-3.5 w-3.5" />
      </button>
      {open && (
        <div
          role="dialog"
          aria-label={title}
          onClick={(e) => e.stopPropagation()}
          className={`fixed inset-x-4 bottom-20 z-50 rounded-xl border border-slate-200 bg-white p-3.5 text-left text-xs shadow-2xl sm:absolute sm:inset-x-auto sm:left-0 sm:w-64 ${preferTop ? "sm:bottom-6 sm:top-auto" : "sm:bottom-auto sm:top-6"}`}
        >
          <div className="flex items-start justify-between gap-2">
            <span className="font-semibold text-slate-900">{title}</span>
            <button
              type="button"
              onClick={() => setOpen(false)}
              aria-label="Close help tip"
              className="rounded p-0.5 text-slate-400 hover:bg-slate-100 hover:text-slate-700"
            >
              <X className="h-3 w-3" />
            </button>
          </div>
          <p className="mt-1 leading-relaxed text-slate-600">{body}</p>
          {example && (
            <div className="mt-2 rounded-lg bg-brand-50 px-2.5 py-1.5 text-[11px] font-medium text-brand-900">
              {isHinglish ? "Example: " : "Example: "}{example}
            </div>
          )}
        </div>
      )}
    </span>
  );
}
