export interface SampleReport {
  id: string;
  title: string;
  subtitle: string;
  icon: "cbc" | "lipid" | "rx";
  text: string;
}

export const SAMPLE_REPORTS: SampleReport[] = [
  {
    id: "cbc",
    title: "Complete Blood Count (CBC)",
    subtitle: "Anemia & mild infection indicators",
    icon: "cbc",
    text: `COMPLETE BLOOD COUNT (CBC)
Patient: Sample Patient (Adult)
Date: 2027-01-01

Hemoglobin: 10.2 g/dL
RBC: 3.9 million/uL
WBC: 12,500 /uL
Platelets: 240,000 /uL
MCV: 74 fL

Impression: Low hemoglobin and low MCV noted. Elevated WBC count.`,
  },
  {
    id: "lipid",
    title: "Lipid Profile & HbA1c",
    subtitle: "Borderline cholesterol & pre-diabetes markers",
    icon: "lipid",
    text: `LIPID PROFILE + DIABETES SCREEN
Patient: Sample Patient (Adult)
Date: 2027-01-01
Fasting: Yes

Fasting Blood Glucose: 112 mg/dL
HbA1c: 6.1 %
Total Cholesterol: 228 mg/dL
LDL Cholesterol: 148 mg/dL
HDL Cholesterol: 38 mg/dL
Triglycerides: 210 mg/dL
TSH: 5.8 mIU/L

Note: Borderline high sugars and lipids. TSH mildly elevated.`,
  },
  {
    id: "rx",
    title: "Common Prescription",
    subtitle: "Dosage schedule & medicine notes",
    icon: "rx",
    text: `PRESCRIPTION (Sample)
Patient: Sample Patient
Date: 2027-01-01

Rx:
1. Tab. Metformin 500 mg — 1 tablet after breakfast and 1 tablet after dinner (BD, after food) for 30 days.
2. Tab. Atorvastatin 10 mg — 1 tablet at bedtime (HS) once daily for 30 days.
3. Cap. Vitamin D3 60,000 IU — 1 capsule once weekly after meal for 8 weeks.
4. Tab. Pantoprazole 40 mg — 1 tablet before breakfast (OD, empty stomach) for 14 days.

Advice:
- Check Fasting Glucose and HbA1c after 3 months.
- Do not skip meals while on Metformin.
- Report muscle pain, yellow eyes/skin, or severe weakness to your doctor.
- Avoid alcohol.`,
  },
];
