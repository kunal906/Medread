"use client";

import { useState } from "react";
import { ChevronDown, Info, Lightbulb, Stethoscope } from "lucide-react";
import type { ParsedBiomarker } from "@/lib/parser";
import type { Lang } from "@/data/biomarkers";
import { UI_TEXT } from "@/data/biomarkers";
import { RangeGauge } from "./RangeGauge";

interface Props {
  marker: ParsedBiomarker;
  lang: Lang;
  defaultOpen?: boolean;
}

const statusStyles: Record<string, { badge: string; border: string; dot: string; label: Record<Lang, string> }> = {
  LOW: {
    badge: "bg-amber-100 text-amber-800 dark:bg-amber-900/40 dark:text-amber-300",
    border: "border-l-amber-400",
    dot: "bg-amber-500",
    label: { en: "Low", hi: "Kam", bn: "কম" },
  },
  NORMAL: {
    badge: "bg-emerald-100 text-emerald-800 dark:bg-emerald-900/40 dark:text-emerald-300",
    border: "border-l-emerald-400",
    dot: "bg-emerald-500",
    label: { en: "Normal", hi: "Normal", bn: "স্বাভাবিক" },
  },
  BORDERLINE: {
    badge: "bg-amber-100 text-amber-800 dark:bg-amber-900/40 dark:text-amber-300",
    border: "border-l-amber-400",
    dot: "bg-amber-500",
    label: { en: "Borderline", hi: "Borderline", bn: "সীমান্ত" },
  },
  HIGH: {
    badge: "bg-rose-100 text-rose-800 dark:bg-rose-900/40 dark:text-rose-300",
    border: "border-l-rose-400",
    dot: "bg-rose-500",
    label: { en: "High", hi: "Zyada", bn: "বেশি" },
  },
};

export function BiomarkerCard({ marker, lang, defaultOpen = false }: Props) {
  const [open, setOpen] = useState(defaultOpen);
  const { def, value, status } = marker;
  const st = statusStyles[status];
  const meaning =
    status === "LOW"
      ? def.lowMeaning[lang]
      : status === "HIGH"
        ? def.highMeaning[lang]
        : status === "BORDERLINE"
          ? (value < def.min ? def.lowMeaning[lang] : value > def.max ? def.highMeaning[lang] : def.normalMeaning[lang]) + " "
          : def.normalMeaning[lang];

  const borderClass =
    status === "NORMAL" ? "border-l-emerald-400" : status === "BORDERLINE" ? "border-l-amber-400" : status === "LOW" ? "border-l-amber-400" : "border-l-rose-400";

  return (
    <div className={`rounded-xl border border-slate-200 dark:border-slate-700 border-l-4 ${borderClass} bg-white dark:bg-slate-800/80 shadow-sm transition-all`}>
      <button
        onClick={() => setOpen((o) => !o)}
        className="w-full text-left p-4 sm:p-5 flex items-start gap-4"
        aria-expanded={open}
      >
        <div className="flex-1 min-w-0">
          <div className="flex flex-wrap items-center gap-2 mb-1">
            <h3 className="font-semibold text-slate-900 dark:text-slate-100 text-base">{def.name}</h3>
            <span className={`inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-xs font-semibold ${st.badge}`}>
              <span className={`w-1.5 h-1.5 rounded-full ${st.dot}`} />
              {st.label[lang]}
            </span>
          </div>
          <p className="text-sm text-slate-600 dark:text-slate-400 mb-3">
            <span className="font-medium text-slate-800 dark:text-slate-200">{UI_TEXT.yourValue[lang]}: </span>
            <span className="font-semibold text-slate-900 dark:text-white tabular-nums">{value}</span>{" "}
            <span className="text-slate-500">{def.unit}</span>
            <span className="mx-2 text-slate-300 dark:text-slate-600">|</span>
            <span className="text-slate-500">{UI_TEXT.refRange[lang]}: {def.min} – {def.max} {def.unit}</span>
          </p>
          <RangeGauge value={value} min={def.min} max={def.max} status={status} unit={def.unit} />
        </div>
        <ChevronDown
          className={`w-5 h-5 text-slate-400 shrink-0 mt-1 transition-transform duration-200 ${open ? "rotate-180" : ""}`}
        />
      </button>

      {open && (
        <div className="px-4 sm:px-5 pb-5 pt-0 space-y-4 border-t border-slate-100 dark:border-slate-700/60 mt-1">
          <div className="pt-4 grid sm:grid-cols-1 gap-4">
            <div className="flex gap-3">
              <div className="mt-0.5 shrink-0 w-8 h-8 rounded-lg bg-teal-50 dark:bg-teal-900/30 flex items-center justify-center">
                <Info className="w-4 h-4 text-teal-700 dark:text-teal-400" />
              </div>
              <div>
                <p className="text-xs font-semibold uppercase tracking-wide text-teal-700 dark:text-teal-400 mb-1">{UI_TEXT.whatItMeans[lang]}</p>
                <p className="text-sm text-slate-700 dark:text-slate-300 leading-relaxed">{def.plainExplanation[lang]}</p>
                <p className="text-sm text-slate-800 dark:text-slate-200 mt-2 leading-relaxed">
                  <span className="font-medium">{meaning}</span>
                </p>
              </div>
            </div>

            <div className="flex gap-3">
              <div className="mt-0.5 shrink-0 w-8 h-8 rounded-lg bg-sky-50 dark:bg-sky-900/30 flex items-center justify-center">
                <Lightbulb className="w-4 h-4 text-sky-700 dark:text-sky-400" />
              </div>
              <div>
                <p className="text-xs font-semibold uppercase tracking-wide text-sky-700 dark:text-sky-400 mb-1">{UI_TEXT.tips[lang]}</p>
                <p className="text-sm text-slate-700 dark:text-slate-300 leading-relaxed">{def.lifestyleTips[lang]}</p>
              </div>
            </div>

            <div className="flex gap-3">
              <div className="mt-0.5 shrink-0 w-8 h-8 rounded-lg bg-violet-50 dark:bg-violet-900/30 flex items-center justify-center">
                <Stethoscope className="w-4 h-4 text-violet-700 dark:text-violet-400" />
              </div>
              <div>
                <p className="text-xs font-semibold uppercase tracking-wide text-violet-700 dark:text-violet-400 mb-1">{UI_TEXT.askDoctor[lang]}</p>
                <p className="text-sm text-slate-700 dark:text-slate-300 leading-relaxed">{def.questionsToAskDoctor[lang]}</p>
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
