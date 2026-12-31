"use client";

import { useEffect, useMemo, useRef, useState } from "react";
import {
  Activity,
  AlertTriangle,
  Beaker,
  ChevronDown,
  ClipboardPaste,
  FileText,
  FlaskConical,
  HeartPulse,
  KeyRound,
  Languages,
  Lock,
  Moon,
  Pill,
  ShieldCheck,
  Sparkles,
  Sun,
  Upload,
  X,
} from "lucide-react";
import { BIOMARKERS, UI_TEXT, type Lang } from "@/data/biomarkers";
import { SAMPLE_REPORTS, type SampleReport } from "@/data/sampleReports";
import { parseReport, buildSummaryText, type ParseResult } from "@/lib/parser";
import { BiomarkerCard } from "@/components/BiomarkerCard";
import { DoctorChecklist } from "@/components/DoctorChecklist";
import { VoiceReader } from "@/components/VoiceReader";

type InputMode = "sample" | "paste" | "upload";
type Theme = "light" | "dark";

const LANG_LABELS: { id: Lang; label: string }[] = [
  { id: "en", label: "English" },
  { id: "hi", label: "Hinglish" },
  { id: "bn", label: "বাংলা" },
];

function getInitialTheme(): Theme {
  if (typeof window === "undefined") return "light";
  const saved = window.localStorage.getItem("medread-theme");
  if (saved === "dark" || saved === "light") return saved;
  return window.matchMedia("(prefers-color-scheme: dark)").matches ? "dark" : "light";
}

function sampleIcon(icon: SampleReport["icon"]) {
  if (icon === "cbc") return <FlaskConical className="w-5 h-5" />;
  if (icon === "lipid") return <HeartPulse className="w-5 h-5" />;
  return <Pill className="w-5 h-5" />;
}

export default function Home() {
  const [lang, setLang] = useState<Lang>("en");
  const [theme, setTheme] = useState<Theme>("light");
  const [mounted, setMounted] = useState(false);
  const [mode, setMode] = useState<InputMode>("sample");
  const [selectedSample, setSelectedSample] = useState<string>(SAMPLE_REPORTS[0].id);
  const [pastedText, setPastedText] = useState("");
  const [uploadedName, setUploadedName] = useState<string | null>(null);
  const [uploadNote, setUploadNote] = useState<string | null>(null);
  const [reportText, setReportText] = useState(SAMPLE_REPORTS[0].text);
  const [showByok, setShowByok] = useState(false);
  const [apiKey, setApiKey] = useState("");
  const [aiStatus, setAiStatus] = useState<"idle" | "loading" | "done" | "error">("idle");
  const [aiOutput, setAiOutput] = useState<string | null>(null);
  const inputRef = useRef<HTMLDivElement | null>(null);
  const resultsRef = useRef<HTMLDivElement | null>(null);

  useEffect(() => {
    setMounted(true);
    setTheme(getInitialTheme());
  }, []);

  useEffect(() => {
    if (!mounted) return;
    const root = document.documentElement;
    if (theme === "dark") root.classList.add("dark");
    else root.classList.remove("dark");
    window.localStorage.setItem("medread-theme", theme);
  }, [theme, mounted]);

  const activeSample = useMemo(
    () => SAMPLE_REPORTS.find((s) => s.id === selectedSample) || SAMPLE_REPORTS[0],
    [selectedSample]
  );

  // Determine the text to analyze based on mode
  const effectiveText = useMemo(() => {
    if (mode === "sample") return activeSample.text;
    if (mode === "paste") return pastedText;
    return reportText; // upload mode stores extracted/placeholder in reportText
  }, [mode, activeSample, pastedText, reportText]);

  const result: ParseResult = useMemo(() => parseReport(effectiveText), [effectiveText]);
  const summary = useMemo(() => buildSummaryText(result, lang), [result, lang]);

  const handleAnalyzePasted = () => {
    if (!pastedText.trim()) return;
    setMode("paste");
    // effectiveText already reflects pastedText
    resultsRef.current?.scrollIntoView({ behavior: "smooth", block: "start" });
  };

  const handleTrySample = () => {
    setMode("sample");
    setSelectedSample(SAMPLE_REPORTS[0].id);
    setTimeout(() => resultsRef.current?.scrollIntoView({ behavior: "smooth", block: "start" }), 50);
  };

  const handleGoToInput = () => {
    setMode("paste");
    inputRef.current?.scrollIntoView({ behavior: "smooth", block: "start" });
  };

  const handleFile = async (file: File) => {
    setUploadedName(file.name);
    setUploadNote(null);
    setMode("upload");
    const name = file.name.toLowerCase();

    if (file.type.startsWith("text/") || name.endsWith(".txt") || name.endsWith(".csv")) {
      const text = await file.text();
      setReportText(text);
      setUploadNote("Text extracted locally from your file.");
      return;
    }

    // For PDFs/images: try to read as text (works for some text-based PDFs) then fall back to a helpful notice.
    if (name.endsWith(".pdf") || file.type === "application/pdf") {
      try {
        const buf = await file.arrayBuffer();
        const bytes = new Uint8Array(buf);
        // crude text extraction: pull printable ASCII runs (good enough for many simple text PDFs)
        let text = "";
        let run = "";
        for (let i = 0; i < bytes.length; i++) {
          const c = bytes[i];
          if (c >= 32 && c <= 126) {
            run += String.fromCharCode(c);
          } else {
            if (run.length >= 4) text += run + " ";
            run = "";
          }
        }
        if (run.length >= 4) text += run;
        // Heuristic: keep lines that look like they contain a biomarker keyword or a number
        const keywords = ["hemoglobin", "hb", "wbc", "rbc", "platelet", "glucose", "cholesterol", "tsh", "creatinine", "urea", "sgot", "sgpt", "bilirubin", "sodium", "potassium", "calcium", "vitamin", "hba1c", "ldl", "hdl", "triglycer", "mcv", "uric"];
        const lines = text
          .split(/\s{2,}|\n|\r/)
          .map((l) => l.trim())
          .filter((l) => l.length > 2 && l.length < 120);
        const picked = lines.filter((l) => {
          const lower = l.toLowerCase();
          return /\d/.test(l) && keywords.some((k) => lower.includes(k));
        });
        if (picked.length >= 2) {
          const extracted = picked.join("\n");
          setReportText(extracted);
          setUploadNote("We extracted some text from your PDF locally. Review it below and edit if needed (offline extraction can miss formatting).");
          return;
        }
      } catch {
        // fall through
      }
      setReportText(activeSample.text);
      setUploadNote(`"${file.name}" was loaded locally. Automatic PDF reading is limited offline, so we loaded a sample for you to replace. For best results, paste the report text.`);
      return;
    }

    // Images: no OCR bundled (to keep it zero-dependency/offline). Show helpful fallback.
    if (file.type.startsWith("image/")) {
      setReportText(activeSample.text);
      setUploadNote(`"${file.name}" image loaded locally for preview. Offline OCR isn't bundled in this demo — please paste the report text for accurate decoding, or use the sample report.`);
      return;
    }

    // Generic fallback
    try {
      const text = await file.text();
      setReportText(text || activeSample.text);
      setUploadNote(text ? "Text extracted locally." : "Couldn't read text from this file. Showing a sample instead.");
    } catch {
      setReportText(activeSample.text);
      setUploadNote("Couldn't read this file locally. Showing a sample instead — paste your report text for best results.");
    }
  };

  const onFileInput = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const f = e.target.files?.[0];
    if (f) await handleFile(f);
  };

  const onDrop = async (e: React.DragEvent<HTMLDivElement>) => {
    e.preventDefault();
    const f = e.dataTransfer.files?.[0];
    if (f) await handleFile(f);
  };

  const runAiDecode = async () => {
    if (!apiKey.trim()) return;
    setAiStatus("loading");
    setAiOutput(null);
    try {
      const prompt = `You are a careful medical report explainer. Translate the following lab report or prescription into plain language for a patient. Do NOT diagnose. Do NOT prescribe. Be calm, clear, and factual. Highlight any values that look outside common reference ranges and suggest questions to ask a doctor. Keep it under 220 words.\n\nReport:\n${effectiveText}`;
      const res = await fetch(
        `https://generativelanguage.googleapis.com/v1beta/models/gemini-1.5-flash:generateContent?key=${encodeURIComponent(apiKey.trim())}`,
        {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ contents: [{ parts: [{ text: prompt }] }] }),
        }
      );
      if (!res.ok) {
        const errText = await res.text();
        throw new Error(errText || `HTTP ${res.status}`);
      }
      const data = await res.json();
      const text =
        data?.candidates?.[0]?.content?.parts?.map((p: { text?: string }) => p.text || "").join("\n") ||
        "No response returned.";
      setAiOutput(text.trim());
      setAiStatus("done");
    } catch (err) {
      setAiStatus("error");
      setAiOutput(
        `AI request failed. Check your API key, model access, or network. (${err instanceof Error ? err.message.slice(0, 140) : "unknown error"})`
      );
    }
  };

  const outOfRangeCount = result.summary.outOfRange;
  const borderlineCount = result.summary.borderline;
  const normalCount = result.summary.normal;

  return (
    <div className="min-h-screen flex flex-col text-slate-900 dark:text-slate-100">
      {/* Header */}
      <header className="sticky top-0 z-40 backdrop-blur-md bg-white/80 dark:bg-slate-950/75 border-b border-slate-200/70 dark:border-slate-800 print:hidden">
        <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8 h-16 flex items-center justify-between gap-4">
          <div className="flex items-center gap-2.5">
            <div className="w-9 h-9 rounded-xl bg-teal-700 text-white flex items-center justify-center shadow-sm">
              <Activity className="w-5 h-5" />
            </div>
            <div className="leading-none">
              <span className="font-bold text-lg tracking-tight text-slate-900 dark:text-white">Med<span className="text-teal-700 dark:text-teal-400">Read</span></span>
              <p className="text-[10px] text-slate-500 dark:text-slate-400 mt-0.5 hidden sm:block">Plain-language report decoder</p>
            </div>
          </div>

          <div className="flex items-center gap-2 sm:gap-3">
            <div className="hidden md:flex items-center gap-1.5 px-3 py-1.5 rounded-full bg-emerald-50 dark:bg-emerald-950/40 border border-emerald-200 dark:border-emerald-800 text-emerald-800 dark:text-emerald-300 text-xs font-medium">
              <ShieldCheck className="w-3.5 h-3.5" />
              <span>{UI_TEXT.privacyBadge[lang]}</span>
            </div>

            <div className="flex items-center bg-slate-100 dark:bg-slate-800 rounded-lg p-0.5 border border-slate-200 dark:border-slate-700">
              <Languages className="w-4 h-4 text-slate-500 ml-2 mr-1 hidden sm:block" />
              {LANG_LABELS.map((l) => (
                <button
                  key={l.id}
                  onClick={() => setLang(l.id)}
                  className={`px-2 sm:px-2.5 py-1.5 rounded-md text-xs font-medium transition-colors ${lang === l.id ? "bg-white dark:bg-slate-700 text-teal-800 dark:text-teal-300 shadow-sm" : "text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-slate-200"}`}
                  aria-pressed={lang === l.id}
                >
                  {l.label}
                </button>
              ))}
            </div>

            <button
              onClick={() => setTheme((t) => (t === "dark" ? "light" : "dark"))}
              className="w-9 h-9 inline-flex items-center justify-center rounded-lg bg-slate-100 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 text-slate-700 dark:text-slate-200 hover:bg-slate-200 dark:hover:bg-slate-700 transition-colors"
              aria-label="Toggle theme"
              title="Toggle dark mode"
            >
              {mounted && theme === "dark" ? <Sun className="w-4 h-4" /> : <Moon className="w-4 h-4" />}
            </button>
          </div>
        </div>
      </header>

      {/* Disclaimer banner */}
      <div className="bg-amber-50 dark:bg-amber-950/30 border-b border-amber-200 dark:border-amber-900/60 print:hidden">
        <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8 py-2.5 flex items-start gap-3">
          <AlertTriangle className="w-4 h-4 text-amber-700 dark:text-amber-400 mt-0.5 shrink-0" />
          <p className="text-xs sm:text-sm text-amber-900 dark:text-amber-200">
            <span className="font-semibold">{UI_TEXT.disclaimerTitle[lang]}</span>{" "}
            <span className="text-amber-800 dark:text-amber-300/90">{UI_TEXT.disclaimerBody[lang]}</span>
          </p>
        </div>
      </div>

      <main className="flex-1">
        {/* Hero */}
        <section className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8 pt-10 sm:pt-14 pb-8">
          <div className="grid lg:grid-cols-2 gap-10 items-center">
            <div className="animate-fade-slide-up">
              <div className="inline-flex items-center gap-2 px-3 py-1.5 rounded-full bg-teal-50 dark:bg-teal-950/40 border border-teal-200 dark:border-teal-800 text-teal-800 dark:text-teal-300 text-xs font-semibold mb-5">
                <Lock className="w-3.5 h-3.5" />
                <span>Privacy-first • No account • No upload to server</span>
              </div>
              <h1 className="text-3xl sm:text-4xl lg:text-5xl font-bold tracking-tight text-slate-900 dark:text-white leading-tight">
                {UI_TEXT.heroTitle[lang]}
              </h1>
              <p className="mt-5 text-base sm:text-lg text-slate-600 dark:text-slate-300 leading-relaxed max-w-2xl">
                {UI_TEXT.heroSub[lang]}
              </p>
              <div className="mt-7 flex flex-wrap items-center gap-3">
                <button
                  onClick={handleTrySample}
                  className="inline-flex items-center gap-2 px-5 py-3 rounded-xl bg-teal-700 hover:bg-teal-800 text-white font-semibold shadow-sm transition-colors"
                >
                  <Sparkles className="w-4 h-4" />
                  {UI_TEXT.trySample[lang]}
                </button>
                <button
                  onClick={handleGoToInput}
                  className="inline-flex items-center gap-2 px-5 py-3 rounded-xl bg-white dark:bg-slate-800 hover:bg-slate-50 dark:hover:bg-slate-700 text-slate-800 dark:text-slate-100 font-semibold border border-slate-300 dark:border-slate-600 shadow-sm transition-colors"
                >
                  <ClipboardPaste className="w-4 h-4" />
                  {UI_TEXT.pasteUpload[lang]}
                </button>
              </div>
              <div className="mt-6 flex flex-wrap gap-x-5 gap-y-2 text-sm text-slate-500 dark:text-slate-400">
                <span className="inline-flex items-center gap-1.5"><ShieldCheck className="w-4 h-4 text-emerald-600" />Client-side only</span>
                <span className="inline-flex items-center gap-1.5"><Beaker className="w-4 h-4 text-teal-600" />25+ biomarkers</span>
                <span className="inline-flex items-center gap-1.5"><Languages className="w-4 h-4 text-sky-600" />EN / Hinglish / বাংলা</span>
              </div>
            </div>

            {/* Hero visual card */}
            <div className="relative animate-fade-slide-up" style={{ animationDelay: "80ms" }}>
              <div className="absolute -inset-4 bg-gradient-to-tr from-teal-100/60 via-sky-100/40 to-transparent dark:from-teal-900/20 dark:via-sky-900/10 rounded-3xl blur-2xl pointer-events-none" />
              <div className="relative rounded-2xl border border-slate-200 dark:border-slate-700 bg-white/90 dark:bg-slate-800/80 shadow-xl p-5 sm:p-6">
                <div className="flex items-center justify-between mb-4">
                  <div>
                    <p className="text-xs font-semibold uppercase tracking-wider text-teal-700 dark:text-teal-400">Live preview</p>
                    <p className="text-sm text-slate-500 dark:text-slate-400">How MedRead explains a value</p>
                  </div>
                  <span className="px-2.5 py-1 rounded-full bg-amber-100 dark:bg-amber-900/40 text-amber-800 dark:text-amber-300 text-xs font-semibold">Low</span>
                </div>
                <div className="space-y-4">
                  <div>
                    <div className="flex items-baseline justify-between mb-2">
                      <p className="font-semibold text-slate-900 dark:text-white">Hemoglobin</p>
                      <p className="text-sm"><span className="font-bold text-amber-700 dark:text-amber-400">10.2</span> <span className="text-slate-500">g/dL</span></p>
                    </div>
                    <div className="relative h-3 w-full rounded-full bg-slate-200 dark:bg-slate-700 overflow-hidden">
                      <div className="absolute inset-y-0 left-0 bg-amber-200/80 dark:bg-amber-900/50" style={{ width: "35%" }} />
                      <div className="absolute inset-y-0 bg-emerald-200/90 dark:bg-emerald-900/50" style={{ left: "35%", width: "35%" }} />
                      <div className="absolute inset-y-0 right-0 bg-rose-200/80 dark:bg-rose-900/50" style={{ left: "70%" }} />
                      <div className="absolute top-1/2 -translate-y-1/2 -translate-x-1/2" style={{ left: "28%" }}>
                        <div className="h-5 w-5 rounded-full bg-amber-500 ring-2 ring-white dark:ring-slate-900 shadow-md" />
                      </div>
                    </div>
                    <div className="mt-2 flex justify-between text-[11px] text-slate-500"><span>12</span><span className="text-slate-400">ref range</span><span>16</span></div>
                  </div>
                  <div className="rounded-xl bg-slate-50 dark:bg-slate-900/60 border border-slate-200 dark:border-slate-700 p-4">
                    <p className="text-xs font-semibold uppercase tracking-wide text-teal-700 dark:text-teal-400 mb-1">What this means</p>
                    <p className="text-sm text-slate-700 dark:text-slate-300 leading-relaxed">
                      {lang === "hi"
                        ? "Hemoglobin red blood cells ka protein hai jo oxygen pahunchata hai. Low hemoglobin ka matlab anemia ho sakta hai, jisse thakaan feel ho sakti hai."
                        : lang === "bn"
                          ? "হিমোগ্লোবিন লাল রক্তকণিকার প্রোটিন যা অক্সিজেন বহন করে। কম হিমোগ্লোবিন মানে রক্তস্বল্পতা হতে পারে, যাতে ক্লান্তি লাগতে পারে।"
                          : "Hemoglobin carries oxygen in your blood. A low value can mean anemia, which may cause tiredness and weakness."}
                    </p>
                  </div>
                  <div className="flex items-center gap-2 text-xs text-slate-500 dark:text-slate-400">
                    <ShieldCheck className="w-4 h-4 text-emerald-600" />
                    <span>Analyzed locally in your browser. Nothing uploaded.</span>
                  </div>
                </div>
              </div>
            </div>
          </div>
        </section>

        {/* Input + Results */}
        <section className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8 pb-16" ref={inputRef} id="input-panel">
          <div className="grid lg:grid-cols-5 gap-6 items-start">
            {/* Input panel */}
            <div className="lg:col-span-2 rounded-2xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800/80 shadow-sm overflow-hidden">
              <div className="p-5 border-b border-slate-200 dark:border-slate-700">
                <h2 className="text-lg font-semibold text-slate-900 dark:text-white flex items-center gap-2">
                  <FileText className="w-5 h-5 text-teal-700 dark:text-teal-400" />
                  {lang === "en" ? "Add your report" : lang === "hi" ? "Apni report add karein" : "আপনার রিপোর্ট দিন"}
                </h2>
                <p className="text-sm text-slate-500 dark:text-slate-400 mt-1">
                  {lang === "en" ? "Pick a sample, paste text, or upload a file. Everything stays on your device." : lang === "hi" ? "Sample choose karein, text paste karein, ya file upload karein. Sab aapke device par hi rahega." : "একটি স্যাম্পল বেছে নিন, টেক্সট পেস্ট করুন, বা ফাইল আপলোড করুন। সব আপনার ডিভাইসেই থাকবে।"}
                </p>
              </div>

              {/* Tabs */}
              <div className="px-5 pt-4">
                <div className="grid grid-cols-3 gap-1 p-1 rounded-xl bg-slate-100 dark:bg-slate-900/60 border border-slate-200 dark:border-slate-700">
                  {([
                    { id: "sample" as InputMode, label: lang === "en" ? "Samples" : lang === "hi" ? "Samples" : "স্যাম্পল", icon: <Beaker className="w-4 h-4" /> },
                    { id: "paste" as InputMode, label: lang === "en" ? "Paste text" : lang === "hi" ? "Paste" : "পেস্ট", icon: <ClipboardPaste className="w-4 h-4" /> },
                    { id: "upload" as InputMode, label: lang === "en" ? "Upload" : lang === "hi" ? "Upload" : "আপলোড", icon: <Upload className="w-4 h-4" /> },
                  ]).map((t) => (
                    <button
                      key={t.id}
                      onClick={() => setMode(t.id)}
                      className={`flex items-center justify-center gap-1.5 px-2 py-2.5 rounded-lg text-sm font-medium transition-colors ${mode === t.id ? "bg-white dark:bg-slate-700 text-teal-800 dark:text-teal-300 shadow-sm" : "text-slate-600 dark:text-slate-400 hover:text-slate-900"}`}
                    >
                      {t.icon}
                      <span className="hidden sm:inline">{t.label}</span>
                    </button>
                  ))}
                </div>
              </div>

              <div className="p-5">
                {mode === "sample" && (
                  <div className="space-y-3">
                    <p className="text-xs font-medium text-slate-500 dark:text-slate-400 uppercase tracking-wide">
                      {lang === "en" ? "Choose a demo report" : lang === "hi" ? "Demo report choose karein" : "একটি ডেমো রিপোর্ট বেছে নিন"}
                    </p>
                    {SAMPLE_REPORTS.map((s) => (
                      <button
                        key={s.id}
                        onClick={() => { setSelectedSample(s.id); setMode("sample"); }}
                        className={`w-full text-left p-4 rounded-xl border transition-all ${selectedSample === s.id && mode === "sample" ? "border-teal-500 bg-teal-50 dark:bg-teal-950/30 dark:border-teal-700 ring-1 ring-teal-500/30" : "border-slate-200 dark:border-slate-700 hover:border-slate-300 dark:hover:border-slate-600 bg-white dark:bg-slate-800/40"}`}
                      >
                        <div className="flex items-start gap-3">
                          <div className={`w-10 h-10 rounded-lg flex items-center justify-center shrink-0 ${selectedSample === s.id ? "bg-teal-700 text-white" : "bg-slate-100 dark:bg-slate-700 text-slate-600 dark:text-slate-300"}`}>
                            {sampleIcon(s.icon)}
                          </div>
                          <div>
                            <p className="font-semibold text-slate-900 dark:text-slate-100 text-sm">{s.title}</p>
                            <p className="text-xs text-slate-500 dark:text-slate-400 mt-0.5">{s.subtitle}</p>
                          </div>
                        </div>
                      </button>
                    ))}
                  </div>
                )}

                {mode === "paste" && (
                  <div>
                    <label className="block text-xs font-medium text-slate-500 dark:text-slate-400 uppercase tracking-wide mb-2">
                      {lang === "en" ? "Paste report text" : lang === "hi" ? "Report text paste karein" : "রিপোর্ট টেক্সট পেস্ট করুন"}
                    </label>
                    <textarea
                      value={pastedText}
                      onChange={(e) => setPastedText(e.target.value)}
                      placeholder={"Hemoglobin: 10.2 g/dL\nWBC: 12500 /uL\nPlatelets: 240000 /uL\nHbA1c: 6.1 %\nLDL Cholesterol: 148 mg/dL"}
                      className="w-full h-56 rounded-xl border border-slate-300 dark:border-slate-600 bg-white dark:bg-slate-900/60 px-4 py-3 text-sm text-slate-900 dark:text-slate-100 placeholder:text-slate-400 focus:outline-none focus:ring-2 focus:ring-teal-500/40 focus:border-teal-500 resize-y font-mono"
                    />
                    <div className="mt-3 flex items-center justify-between gap-3">
                      <p className="text-xs text-slate-500 dark:text-slate-400">
                        {lang === "en" ? "Tip: include the marker name and value (e.g. \"TSH: 5.8 mIU/L\")." : lang === "hi" ? "Tip: marker naam aur value likhein (jaise \"TSH: 5.8 mIU/L\")." : "টিপ: মার্কারের নাম ও মান লিখুন (যেমন \"TSH: 5.8 mIU/L\")।"}
                      </p>
                      <button
                        onClick={handleAnalyzePasted}
                        className="inline-flex items-center gap-2 px-4 py-2 rounded-lg bg-teal-700 hover:bg-teal-800 text-white text-sm font-semibold transition-colors shrink-0"
                      >
                        <Sparkles className="w-4 h-4" />
                        {lang === "en" ? "Analyze" : lang === "hi" ? "Analyze karein" : "বিশ্লেষণ করুন"}
                      </button>
                    </div>
                  </div>
                )}

                {mode === "upload" && (
                  <div>
                    <div
                      onDragOver={(e) => e.preventDefault()}
                      onDrop={onDrop}
                      className="rounded-xl border-2 border-dashed border-slate-300 dark:border-slate-600 bg-slate-50 dark:bg-slate-900/40 p-6 text-center hover:border-teal-400 dark:hover:border-teal-700 transition-colors"
                    >
                      <Upload className="w-8 h-8 text-slate-400 mx-auto mb-3" />
                      <p className="text-sm font-medium text-slate-700 dark:text-slate-200">
                        {lang === "en" ? "Drop a file here, or browse" : lang === "hi" ? "File yahan drop karein, ya browse karein" : "এখানে ফাইল ছাড়ুন, বা ব্রাউজ করুন"}
                      </p>
                      <p className="text-xs text-slate-500 dark:text-slate-400 mt-1">.txt, .csv, .pdf, or image (local preview)</p>
                      <label className="mt-4 inline-flex items-center gap-2 px-4 py-2 rounded-lg bg-white dark:bg-slate-800 border border-slate-300 dark:border-slate-600 text-sm font-medium text-slate-700 dark:text-slate-200 hover:bg-slate-50 dark:hover:bg-slate-700 cursor-pointer transition-colors">
                        <input type="file" className="hidden" accept=".txt,.csv,.pdf,image/*,text/plain" onChange={onFileInput} />
                        {lang === "en" ? "Choose file" : lang === "hi" ? "File choose karein" : "ফাইল বেছে নিন"}
                      </label>
                      {uploadedName && (
                        <p className="mt-3 text-xs text-teal-700 dark:text-teal-400 font-medium">Loaded: {uploadedName}</p>
                      )}
                    </div>
                    {uploadNote && (
                      <div className="mt-3 rounded-lg bg-sky-50 dark:bg-sky-950/30 border border-sky-200 dark:border-sky-900 text-sky-800 dark:text-sky-300 text-xs p-3 leading-relaxed">
                        {uploadNote}
                      </div>
                    )}
                    <div className="mt-4">
                      <label className="block text-xs font-medium text-slate-500 dark:text-slate-400 uppercase tracking-wide mb-2">
                        {lang === "en" ? "Extracted / editable text" : lang === "hi" ? "Extracted / editable text" : "এক্সট্রাক্টেড / এডিটযোগ্য টেক্সট"}
                      </label>
                      <textarea
                        value={reportText}
                        onChange={(e) => setReportText(e.target.value)}
                        className="w-full h-40 rounded-xl border border-slate-300 dark:border-slate-600 bg-white dark:bg-slate-900/60 px-4 py-3 text-sm text-slate-900 dark:text-slate-100 placeholder:text-slate-400 focus:outline-none focus:ring-2 focus:ring-teal-500/40 focus:border-teal-500 resize-y font-mono"
                      />
                      <p className="mt-2 text-xs text-slate-500 dark:text-slate-400">
                        {lang === "en" ? "For best accuracy, paste the exact values from your report." : lang === "hi" ? "Best accuracy ke liye report ki exact values paste karein." : "সেরা নির্ভুলতার জন্য রিপোর্টের সঠিক মানগুলো পেস্ট করুন।"}
                      </p>
                    </div>
                  </div>
                )}
              </div>

              <div className="px-5 pb-5">
                <div className="rounded-xl bg-slate-50 dark:bg-slate-900/50 border border-slate-200 dark:border-slate-700 p-3 flex items-start gap-2.5">
                  <Lock className="w-4 h-4 text-emerald-600 mt-0.5 shrink-0" />
                  <p className="text-xs text-slate-600 dark:text-slate-400 leading-relaxed">
                    <span className="font-semibold text-slate-700 dark:text-slate-300">{lang === "en" ? "Private by design." : lang === "hi" ? "Privacy by design." : "ডিজাইনেই ব্যক্তিগত।"}</span>{" "}
                    {lang === "en" ? "Parsing happens in your browser. Your report is never sent to our servers." : lang === "hi" ? "Parsing aapke browser mein hoti hai. Aapki report hamare server par nahi jaati." : "পার্সিং আপনার ব্রাউজারেই হয়। আপনার রিপোর্ট আমাদের সার্ভারে যায় না।"}
                  </p>
                </div>
              </div>
            </div>

            {/* Results panel */}
            <div className="lg:col-span-3 space-y-5" ref={resultsRef} id="results-panel">
              {/* Summary card */}
              <div className="rounded-2xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800/80 p-5 sm:p-6 shadow-sm">
                <div className="flex flex-wrap items-start justify-between gap-4 mb-5">
                  <div>
                    <p className="text-xs font-semibold uppercase tracking-wider text-teal-700 dark:text-teal-400 mb-1">
                      {lang === "en" ? "Your report, decoded" : lang === "hi" ? "Aapki report, simplified" : "আপনার রিপোর্ট, সহজভাবে"}
                    </p>
                    <h2 className="text-xl sm:text-2xl font-bold text-slate-900 dark:text-white">{UI_TEXT.summary[lang]}</h2>
                  </div>
                  <VoiceReader text={summary} lang={lang} />
                </div>

                <div className="grid grid-cols-2 sm:grid-cols-4 gap-3 mb-5">
                  <div className="rounded-xl bg-slate-50 dark:bg-slate-900/50 border border-slate-200 dark:border-slate-700 p-4">
                    <p className="text-xs text-slate-500 dark:text-slate-400 font-medium">{UI_TEXT.analyzed[lang]}</p>
                    <p className="mt-1 text-2xl font-bold text-slate-900 dark:text-white tabular-nums">{result.summary.total}</p>
                  </div>
                  <div className="rounded-xl bg-emerald-50 dark:bg-emerald-950/30 border border-emerald-200 dark:border-emerald-900/60 p-4">
                    <p className="text-xs text-emerald-700 dark:text-emerald-400 font-medium">{UI_TEXT.normal[lang]}</p>
                    <p className="mt-1 text-2xl font-bold text-emerald-700 dark:text-emerald-300 tabular-nums">{normalCount}</p>
                  </div>
                  <div className="rounded-xl bg-amber-50 dark:bg-amber-950/30 border border-amber-200 dark:border-amber-900/60 p-4">
                    <p className="text-xs text-amber-700 dark:text-amber-400 font-medium">{UI_TEXT.borderline[lang]}</p>
                    <p className="mt-1 text-2xl font-bold text-amber-700 dark:text-amber-300 tabular-nums">{borderlineCount}</p>
                  </div>
                  <div className="rounded-xl bg-rose-50 dark:bg-rose-950/30 border border-rose-200 dark:border-rose-900/60 p-4">
                    <p className="text-xs text-rose-700 dark:text-rose-400 font-medium">{UI_TEXT.outOfRange[lang]}</p>
                    <p className="mt-1 text-2xl font-bold text-rose-700 dark:text-rose-300 tabular-nums">{outOfRangeCount}</p>
                  </div>
                </div>

                <div className="rounded-xl bg-teal-50/70 dark:bg-teal-950/20 border border-teal-100 dark:border-teal-900/50 p-4">
                  <p className="text-sm text-slate-700 dark:text-slate-300 leading-relaxed">{summary}</p>
                </div>
              </div>

              {/* Biomarker cards */}
              <div className="space-y-4">
                <div className="flex items-center justify-between gap-3">
                  <h3 className="text-base font-semibold text-slate-900 dark:text-white flex items-center gap-2">
                    <Beaker className="w-4 h-4 text-teal-700 dark:text-teal-400" />
                    {lang === "en" ? "Biomarker breakdown" : lang === "hi" ? "Biomarker breakdown" : "বায়োমার্কার বিশ্লেষণ"}
                  </h3>
                  <span className="text-xs text-slate-500 dark:text-slate-400">{result.markers.length} {lang === "en" ? "found" : lang === "hi" ? "mile" : "পাওয়া গেছে"}</span>
                </div>

                {result.markers.length === 0 ? (
                  <div className="rounded-2xl border border-dashed border-slate-300 dark:border-slate-700 bg-white/60 dark:bg-slate-800/40 p-10 text-center">
                    <FileText className="w-10 h-10 text-slate-300 dark:text-slate-600 mx-auto mb-3" />
                    <p className="text-sm text-slate-600 dark:text-slate-400 max-w-md mx-auto leading-relaxed">
                      {UI_TEXT.noMarkers[lang]}
                    </p>
                    <button onClick={handleTrySample} className="mt-4 inline-flex items-center gap-2 px-4 py-2 rounded-lg bg-teal-700 hover:bg-teal-800 text-white text-sm font-medium transition-colors">
                      <Sparkles className="w-4 h-4" />
                      {UI_TEXT.trySample[lang]}
                    </button>
                  </div>
                ) : (
                  <div className="space-y-3">
                    {result.markers.map((m, i) => (
                      <BiomarkerCard key={m.id} marker={m} lang={lang} defaultOpen={i < 2 || m.status !== "NORMAL"} />
                    ))}
                  </div>
                )}
              </div>

              {/* Doctor checklist */}
              {result.markers.length > 0 && <DoctorChecklist markers={result.markers} lang={lang} />}

              {/* BYOK AI drawer */}
              <div className="rounded-2xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800/80 shadow-sm overflow-hidden print:hidden" id="byok-drawer">
                <button
                  onClick={() => setShowByok((v) => !v)}
                  className="w-full p-5 flex items-center justify-between gap-4 text-left hover:bg-slate-50 dark:hover:bg-slate-800/60 transition-colors"
                >
                  <div className="flex items-center gap-3">
                    <div className="w-10 h-10 rounded-xl bg-sky-100 dark:bg-sky-900/40 flex items-center justify-center">
                      <Sparkles className="w-5 h-5 text-sky-700 dark:text-sky-400" />
                    </div>
                    <div>
                      <div className="flex items-center gap-2">
                        <h3 className="font-semibold text-slate-900 dark:text-white">Advanced AI Mode (optional)</h3>
                        <span className="text-[10px] font-semibold uppercase tracking-wide px-2 py-0.5 rounded-full bg-slate-100 dark:bg-slate-700 text-slate-600 dark:text-slate-300">BYOK</span>
                      </div>
                      <p className="text-sm text-slate-500 dark:text-slate-400">Use your own free Gemini API key to decode unstructured notes. Key stays in memory only.</p>
                    </div>
                  </div>
                  <ChevronDown className={`w-5 h-5 text-slate-400 transition-transform ${showByok ? "rotate-180" : ""}`} />
                </button>
                {showByok && (
                  <div className="px-5 pb-5 border-t border-slate-200 dark:border-slate-700 pt-4 space-y-4">
                    <div className="rounded-lg bg-amber-50 dark:bg-amber-950/30 border border-amber-200 dark:border-amber-900/60 p-3 text-xs text-amber-900 dark:text-amber-200 leading-relaxed">
                      <span className="font-semibold">Privacy note:</span> In AI mode, your report text is sent to Google&apos;s Gemini API using <em>your</em> key. The key is never stored by MedRead (memory only). For full privacy, use the default local mode.
                    </div>
                    <div className="flex flex-col sm:flex-row gap-3">
                      <div className="relative flex-1">
                        <KeyRound className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
                        <input
                          type="password"
                          value={apiKey}
                          onChange={(e) => setApiKey(e.target.value)}
                          placeholder="Paste your Gemini API key (optional)"
                          className="w-full pl-9 pr-3 py-2.5 rounded-lg border border-slate-300 dark:border-slate-600 bg-white dark:bg-slate-900/60 text-sm text-slate-900 dark:text-slate-100 placeholder:text-slate-400 focus:outline-none focus:ring-2 focus:ring-teal-500/40 focus:border-teal-500"
                        />
                      </div>
                      <button
                        onClick={runAiDecode}
                        disabled={!apiKey.trim() || aiStatus === "loading" || !effectiveText.trim()}
                        className="inline-flex items-center justify-center gap-2 px-4 py-2.5 rounded-lg bg-sky-700 hover:bg-sky-800 disabled:opacity-50 disabled:cursor-not-allowed text-white text-sm font-semibold transition-colors"
                      >
                        <Sparkles className="w-4 h-4" />
                        {aiStatus === "loading" ? "Decoding..." : "Decode with AI"}
                      </button>
                      {apiKey && (
                        <button
                          onClick={() => { setApiKey(""); setAiOutput(null); setAiStatus("idle"); }}
                          className="inline-flex items-center justify-center gap-2 px-3 py-2.5 rounded-lg border border-slate-300 dark:border-slate-600 text-slate-600 dark:text-slate-300 text-sm hover:bg-slate-50 dark:hover:bg-slate-700"
                        >
                          <X className="w-4 h-4" /> Clear key
                        </button>
                      )}
                    </div>
                    {aiOutput && (
                      <div className={`rounded-xl border p-4 text-sm leading-relaxed whitespace-pre-wrap ${aiStatus === "error" ? "bg-rose-50 dark:bg-rose-950/20 border-rose-200 dark:border-rose-900 text-rose-800 dark:text-rose-200" : "bg-sky-50 dark:bg-sky-950/20 border-sky-200 dark:border-sky-900 text-slate-700 dark:text-slate-200"}`}>
                        <p className="text-xs font-semibold uppercase tracking-wide mb-2 text-sky-700 dark:text-sky-400">AI explanation (from your Gemini key)</p>
                        {aiOutput}
                      </div>
                    )}
                    <p className="text-xs text-slate-500 dark:text-slate-400">
                      No key? No problem — the local decoder above works fully without any API.
                    </p>
                  </div>
                )}
              </div>
            </div>
          </div>
        </section>

        {/* Trust / how it works */}
        <section className="border-t border-slate-200 dark:border-slate-800 bg-white/60 dark:bg-slate-900/30 print:hidden">
          <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8 py-12">
            <div className="text-center max-w-2xl mx-auto mb-10">
              <p className="text-xs font-semibold uppercase tracking-wider text-teal-700 dark:text-teal-400 mb-2">How it works</p>
              <h2 className="text-2xl sm:text-3xl font-bold text-slate-900 dark:text-white">Private, clear, and built for real people</h2>
              <p className="mt-3 text-slate-600 dark:text-slate-400">MedRead turns confusing numbers into calm, plain-language guidance — without your data ever leaving your device.</p>
            </div>
            <div className="grid sm:grid-cols-2 lg:grid-cols-4 gap-5">
              {[
                { icon: <Lock className="w-5 h-5" />, title: "100% client-side", desc: "All parsing and analysis runs in your browser. No servers, no storage, no tracking of your report." , color: "text-emerald-700 bg-emerald-100 dark:bg-emerald-900/40 dark:text-emerald-400" },
                { icon: <Beaker className="w-5 h-5" />, title: "25+ biomarkers", desc: "A built-in medical dictionary covering CBC, lipid, thyroid, liver, kidney, vitamin, and sugar markers.", color: "text-teal-700 bg-teal-100 dark:bg-teal-900/40 dark:text-teal-400" },
                { icon: <Languages className="w-5 h-5" />, title: "Multilingual", desc: "Plain-language explanations in English, Hinglish, and Bengali so families can understand together.", color: "text-sky-700 bg-sky-100 dark:bg-sky-900/40 dark:text-sky-400" },
                { icon: <HeartPulse className="w-5 h-5" />, title: "Doctor-ready", desc: "Get a personalized checklist of questions to bring to your next appointment, ready to print or copy.", color: "text-violet-700 bg-violet-100 dark:bg-violet-900/40 dark:text-violet-400" },
              ].map((f) => (
                <div key={f.title} className="rounded-2xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800/60 p-5">
                  <div className={`w-10 h-10 rounded-xl flex items-center justify-center ${f.color} mb-3`}>{f.icon}</div>
                  <h3 className="font-semibold text-slate-900 dark:text-white mb-1.5">{f.title}</h3>
                  <p className="text-sm text-slate-600 dark:text-slate-400 leading-relaxed">{f.desc}</p>
                </div>
              ))}
            </div>
          </div>
        </section>
      </main>

      <footer className="border-t border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-950 print:hidden">
        <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8 py-8 flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4">
          <div className="flex items-center gap-2">
            <div className="w-7 h-7 rounded-lg bg-teal-700 text-white flex items-center justify-center">
              <Activity className="w-4 h-4" />
            </div>
            <span className="font-semibold text-slate-900 dark:text-white">MedRead</span>
            <span className="text-slate-400 text-sm">· Understand your health, privately.</span>
          </div>
          <div className="text-xs text-slate-500 dark:text-slate-400 max-w-xl leading-relaxed">
            <span className="font-medium text-slate-600 dark:text-slate-300">Disclaimer:</span> MedRead is an educational tool for health literacy. It is not medical advice, diagnosis, or treatment. Always consult a licensed healthcare professional. Built for the Dev Winter of Creativity Hackathon.
          </div>
        </div>
      </footer>
    </div>
  );
}
