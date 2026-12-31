"use client";

import { useState } from "react";
import { CheckCircle2, Copy, Printer, MessageSquareQuote } from "lucide-react";
import type { ParsedBiomarker } from "@/lib/parser";
import type { Lang } from "@/data/biomarkers";
import { UI_TEXT } from "@/data/biomarkers";

interface Props {
  markers: ParsedBiomarker[];
  lang: Lang;
}

export function DoctorChecklist({ markers, lang }: Props) {
  const [copied, setCopied] = useState(false);

  // Prioritize out-of-range markers, then borderline, then a general question
  const outOfRange = markers.filter((m) => m.status === "HIGH" || m.status === "LOW");
  const borderline = markers.filter((m) => m.status === "BORDERLINE");
  const ordered = [...outOfRange, ...borderline, ...markers.filter((m) => m.status === "NORMAL")];

  const questions: string[] = [];
  for (const m of ordered) {
    if (questions.length >= 5) break;
    const q = m.def.questionsToAskDoctor[lang];
    if (!questions.includes(q)) questions.push(q);
  }

  // Add a general wrap-up question
  const general: Record<Lang, string> = {
    en: "Overall, which of these results should I prioritize first, and when should I retest?",
    hi: "Overall, mujhe in results mein se sabse pehle kis par focus karna chahiye, aur retest kab karna chahiye?",
    bn: "সামগ্রিকভাবে, কোন ফলাফলে আগে নজর দেব এবং কখন আবার পরীক্ষা করব?",
  };
  if (questions.length < 5) questions.push(general[lang]);
  const finalQuestions = questions.slice(0, 5);

  const handleCopy = async () => {
    const text = finalQuestions.map((q, i) => `${i + 1}. ${q}`).join("\n");
    try {
      await navigator.clipboard.writeText(text);
      setCopied(true);
      setTimeout(() => setCopied(false), 2000);
    } catch {
      // fallback
      const ta = document.createElement("textarea");
      ta.value = text;
      document.body.appendChild(ta);
      ta.select();
      document.execCommand("copy");
      document.body.removeChild(ta);
      setCopied(true);
      setTimeout(() => setCopied(false), 2000);
    }
  };

  const handlePrint = () => {
    window.print();
  };

  if (markers.length === 0) return null;

  return (
    <div className="rounded-2xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800/80 p-5 sm:p-6 shadow-sm print-card" id="doctor-checklist">
      <div className="flex items-start justify-between gap-4 flex-wrap mb-4">
        <div className="flex items-center gap-3">
          <div className="w-10 h-10 rounded-xl bg-violet-100 dark:bg-violet-900/40 flex items-center justify-center shrink-0">
            <MessageSquareQuote className="w-5 h-5 text-violet-700 dark:text-violet-400" />
          </div>
          <div>
            <h2 className="text-lg font-semibold text-slate-900 dark:text-white">{UI_TEXT.askDoctor[lang]}</h2>
            <p className="text-sm text-slate-500 dark:text-slate-400">
              {lang === "en" && "Personalized based on your report. Bring this to your appointment."}
              {lang === "hi" && "Aapki report ke hisaab se personalized. Appointment par ye saath le jaayein."}
              {lang === "bn" && "আপনার রিপোর্ট অনুযায়ী ব্যক্তিগতকৃত। অ্যাপয়েন্টমেন্টে এটি নিয়ে যান।"}
            </p>
          </div>
        </div>
        <div className="flex items-center gap-2 print:hidden">
          <button
            onClick={handleCopy}
            className="inline-flex items-center gap-2 px-3 py-2 rounded-lg text-sm font-medium bg-slate-100 hover:bg-slate-200 dark:bg-slate-700 dark:hover:bg-slate-600 text-slate-700 dark:text-slate-200 transition-colors"
          >
            {copied ? <CheckCircle2 className="w-4 h-4 text-emerald-600" /> : <Copy className="w-4 h-4" />}
            {copied ? (lang === "en" ? "Copied!" : lang === "hi" ? "Copy ho gaya!" : "কপি হয়েছে!") : UI_TEXT.copyQuestions[lang]}
          </button>
          <button
            onClick={handlePrint}
            className="inline-flex items-center gap-2 px-3 py-2 rounded-lg text-sm font-medium bg-teal-700 hover:bg-teal-800 text-white transition-colors"
          >
            <Printer className="w-4 h-4" />
            {UI_TEXT.print[lang]}
          </button>
        </div>
      </div>

      <ol className="space-y-3">
        {finalQuestions.map((q, i) => (
          <li key={i} className="flex gap-3 text-sm text-slate-700 dark:text-slate-300">
            <span className="flex-shrink-0 w-6 h-6 rounded-full bg-teal-50 dark:bg-teal-900/40 text-teal-700 dark:text-teal-400 flex items-center justify-center text-xs font-bold">
              {i + 1}
            </span>
            <span className="leading-relaxed pt-0.5">{q}</span>
          </li>
        ))}
      </ol>
    </div>
  );
}
