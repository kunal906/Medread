import { BIOMARKERS, type BiomarkerDef, type Status } from "@/data/biomarkers";

export interface ParsedBiomarker {
  id: string;
  def: BiomarkerDef;
  value: number;
  status: Status;
  raw: string;
}

export interface ParseResult {
  markers: ParsedBiomarker[];
  unknownLines: string[];
  summary: {
    total: number;
    normal: number;
    borderline: number;
    outOfRange: number;
    low: number;
    high: number;
  };
}

function escapeRegExp(s: string): string {
  return s.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
}

function normalizeNumber(raw: string): number {
  // handle "12,500" and "12 500"
  const cleaned = raw.replace(/,/g, "").replace(/\s/g, "");
  return parseFloat(cleaned);
}

function classify(value: number, def: BiomarkerDef): Status {
  const { min, max } = def;
  if (value < min) {
    const band = (max - min) * 0.1;
    // very close to min (within 10% of range below) still counts as LOW but we mark borderline near edges
    if (value >= min - band) return "BORDERLINE";
    return "LOW";
  }
  if (value > max) {
    const band = (max - min) * 0.1;
    if (value <= max + band) return "BORDERLINE";
    return "HIGH";
  }
  // inside range: flag borderline if within 10% of either edge
  const band = (max - min) * 0.1;
  if (band > 0 && (value <= min + band || value >= max - band)) {
    return "BORDERLINE";
  }
  return "NORMAL";
}

function findValueForAlias(text: string, alias: string): { value: number; raw: string } | null {
  // Match patterns like "Hemoglobin: 10.2 g/dL" or "Hemoglobin - 10.2" or "Hemoglobin 10.2"
  // Also handle "HbA1c: 6.1 %" and "WBC: 12,500 /uL"
  const a = escapeRegExp(alias);
  // alias followed by separator then a number (with optional commas/decimal)
  const patterns = [
    new RegExp(
      `(?:^|[^a-zA-Z0-9])(${a})\\s*[:=\\-]\\s*([0-9][0-9,\\s]*\\.?[0-9]*)`,
      "im"
    ),
    new RegExp(
      `(?:^|[^a-zA-Z0-9])(${a})\\s+([0-9][0-9,\\s]*\\.?[0-9]*)\\s*(?:g/dL|mg/dL|mIU/L|ng/mL|ng/dL|pg/mL|mcg/dL|mEq/L|U/L|fL|%|million/uL|/uL|/cumm)?`,
      "im"
    ),
  ];

  for (const re of patterns) {
    const m = text.match(re);
    if (m) {
      const num = normalizeNumber(m[2]);
      if (!Number.isNaN(num) && Number.isFinite(num)) {
        return { value: num, raw: m[0].trim() };
      }
    }
  }
  return null;
}

export function parseReport(text: string): ParseResult {
  const markers: ParsedBiomarker[] = [];
  const seen = new Set<string>();

  // Sort aliases by length desc so more specific ones match first (e.g. "fasting blood glucose" before "glucose")
  for (const def of BIOMARKERS) {
    const aliases = [...def.aliases].sort((a, b) => b.length - a.length);
    let found: { value: number; raw: string } | null = null;
    for (const alias of aliases) {
      found = findValueForAlias(text, alias);
      if (found) break;
    }
    if (found && !seen.has(def.id)) {
      seen.add(def.id);
      markers.push({
        id: def.id,
        def,
        value: found.value,
        status: classify(found.value, def),
        raw: found.raw,
      });
    }
  }

  const summary = {
    total: markers.length,
    normal: markers.filter((m) => m.status === "NORMAL").length,
    borderline: markers.filter((m) => m.status === "BORDERLINE").length,
    outOfRange: markers.filter((m) => m.status === "LOW" || m.status === "HIGH").length,
    low: markers.filter((m) => m.status === "LOW").length,
    high: markers.filter((m) => m.status === "HIGH").length,
  };

  return { markers, unknownLines: [], summary };
}

export function buildSummaryText(result: ParseResult, lang: "en" | "hi" | "bn"): string {
  if (result.markers.length === 0) {
    if (lang === "hi") return "Koi known biomarker nahi mila. Sample report try karein ya apni report paste karein.";
    if (lang === "bn") return "কোনো পরিচিত বায়োমার্কার পাওয়া যায়নি। একটি স্যাম্পল রিপোর্ট দেখুন বা আপনার রিপোর্ট পেস্ট করুন।";
    return "No known biomarkers were detected. Try a sample report or paste your report text.";
  }

  const { total, normal, borderline, outOfRange, low, high } = result.summary;
  const issues = result.markers.filter((m) => m.status !== "NORMAL");

  if (lang === "hi") {
    let s = `Humne ${total} markers analyze kiye: ${normal} normal, ${borderline} borderline, ${outOfRange} range ke bahar (${low} low, ${high} high). `;
    if (issues.length === 0) s += "Overall sab kuch normal range mein lag raha hai. Phir bhi apne doctor se report discuss karein.";
    else {
      const names = issues.slice(0, 4).map((m) => `${m.def.name} (${m.status === "LOW" ? "kam" : m.status === "HIGH" ? "zyada" : "borderline"})`).join(", ");
      s += `Dhyaan dene wale markers: ${names}${issues.length > 4 ? " aur bhi" : ""}. Neeche har marker ka simple explanation aur doctor ke liye sawal diye gaye hain.`;
    }
    return s;
  }

  if (lang === "bn") {
    let s = `আমরা ${total}টি মার্কার বিশ্লেষণ করেছি: ${normal}টি স্বাভাবিক, ${borderline}টি সীমান্ত, ${outOfRange}টি সীমার বাইরে (${low}টি কম, ${high}টি বেশি)। `;
    if (issues.length === 0) s += "সামগ্রিকভাবে সবকিছু স্বাভাবিক সীমায় মনে হচ্ছে। তবুও আপনার ডাক্তারের সাথে রিপোর্ট আলোচনা করুন।";
    else {
      const names = issues.slice(0, 4).map((m) => `${m.def.name} (${m.status === "LOW" ? "কম" : m.status === "HIGH" ? "বেশি" : "সীমান্ত"})`).join(", ");
      s += `যে মার্কারগুলোতে নজর দিন: ${names}${issues.length > 4 ? " ইত্যাদি" : ""}। নিচে প্রতিটি মার্কারের সহজ ব্যাখ্যা এবং ডাক্তারের জন্য প্রশ্ন দেওয়া আছে।`;
    }
    return s;
  }

  let s = `We analyzed ${total} markers: ${normal} normal, ${borderline} borderline, ${outOfRange} out of range (${low} low, ${high} high). `;
  if (issues.length === 0) s += "Overall, everything appears within the reference range. Still, discuss your report with your doctor for full context.";
  else {
    const names = issues.slice(0, 4).map((m) => `${m.def.name} (${m.status.toLowerCase()})`).join(", ");
    s += `Markers to pay attention to: ${names}${issues.length > 4 ? ", and others" : ""}. See plain-language explanations and doctor questions below.`;
  }
  return s;
}
