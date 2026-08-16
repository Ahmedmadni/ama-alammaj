import { leadStatuses } from "@/data/lead-status";

/**
 * استيراد العملاء من ملف جدولي — يُستخدم CSV (المدعوم أصلًا في Excel عبر
 * "حفظ باسم CSV UTF-8") بدل إضافة مكتبة XLSX ثقيلة للمتصفح.
 * المحلل هنا يدعم الفواصل داخل علامات الاقتباس والاقتباس المزدوج المهرَّب.
 */
export const importColumns = [
  "اسم العميل",
  "رقم الجوال",
  "البريد الإلكتروني",
  "اسم الشركة",
  "الخدمة",
  "المصدر",
  "الحالة",
  "ملاحظات",
] as const;

export type ParsedCustomer = {
  rowNumber: number;
  name: string;
  phone: string;
  email: string;
  company: string;
  service: string;
  source: string;
  status: string;
  notes: string;
  errors: string[];
  duplicate: boolean;
};

/** محلل CSV بسيط يحترم علامات الاقتباس والأسطر داخلها. */
export function parseCsv(text: string): string[][] {
  const rows: string[][] = [];
  let row: string[] = [];
  let cell = "";
  let inQuotes = false;

  // إزالة علامة ترتيب البايت (BOM) التي يضيفها Excel لملفات UTF-8.
  const src = text.charCodeAt(0) === 0xfeff ? text.slice(1) : text;

  for (let i = 0; i < src.length; i++) {
    const ch = src[i];
    if (inQuotes) {
      if (ch === '"') {
        if (src[i + 1] === '"') {
          cell += '"';
          i++;
        } else {
          inQuotes = false;
        }
      } else {
        cell += ch;
      }
      continue;
    }
    if (ch === '"') {
      inQuotes = true;
    } else if (ch === ",") {
      row.push(cell);
      cell = "";
    } else if (ch === "\n") {
      row.push(cell);
      rows.push(row);
      row = [];
      cell = "";
    } else if (ch !== "\r") {
      cell += ch;
    }
  }
  if (cell.length > 0 || row.length > 0) {
    row.push(cell);
    rows.push(row);
  }
  return rows.filter((r) => r.some((c) => c.trim() !== ""));
}

const statusByLabel = new Map<string, string>(leadStatuses.map((s) => [s.label, s.value]));

/** يبني ملف القالب بترميز UTF-8 مع BOM ليفتح في Excel بعربية سليمة. */
export function buildTemplateCsv(): string {
  const example = [
    "محمد العتيبي",
    "0501234567",
    "mohammed@example.com",
    "شركة نموذجية",
    "الحلول الرقمية",
    "معرض تجاري",
    "تم التواصل",
    "مهتم بمتجر إلكتروني",
  ];
  return "﻿" + importColumns.join(",") + "\n" + example.join(",") + "\n";
}

const saudiPhone = /^(?:\+?966|0)?5\d{8}$/;
const emailish = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

/**
 * يتحقق من الصفوف ويحدد المكرر مقابل أرقام الجوال الموجودة مسبقًا.
 * لا يُستورد أي صف يحمل أخطاء، ولا يُحذف أو يُعدَّل أي سجل قائم.
 */
export function validateRows(rows: string[][], existingPhones: Set<string>): ParsedCustomer[] {
  if (rows.length === 0) return [];
  const [header, ...body] = rows;
  const idx = (col: string) => header!.findIndex((h) => h.trim() === col);
  const map = {
    name: idx("اسم العميل"),
    phone: idx("رقم الجوال"),
    email: idx("البريد الإلكتروني"),
    company: idx("اسم الشركة"),
    service: idx("الخدمة"),
    source: idx("المصدر"),
    status: idx("الحالة"),
    notes: idx("ملاحظات"),
  };

  const at = (r: string[], i: number) => (i >= 0 ? (r[i] ?? "").trim() : "");
  const seenInFile = new Set<string>();

  return body.map((r, i) => {
    const name = at(r, map.name);
    const rawPhone = at(r, map.phone);
    const phone = rawPhone.replace(/[\s-]/g, "");
    const email = at(r, map.email);
    const statusLabel = at(r, map.status);
    const errors: string[] = [];

    if (!name) errors.push("اسم العميل مطلوب");
    if (!phone) errors.push("رقم الجوال مطلوب");
    else if (!saudiPhone.test(phone)) errors.push("رقم الجوال غير صالح");
    if (email && !emailish.test(email)) errors.push("البريد الإلكتروني غير صالح");
    if (statusLabel && !statusByLabel.has(statusLabel)) errors.push("الحالة غير معروفة");

    const duplicate =
      (phone !== "" && existingPhones.has(phone)) || (phone !== "" && seenInFile.has(phone));
    if (phone) seenInFile.add(phone);

    return {
      rowNumber: i + 2, // +2: صف العناوين + الفهرسة من واحد
      name,
      phone,
      email,
      company: at(r, map.company),
      service: at(r, map.service) || "غير محدد",
      source: at(r, map.source) || "استيراد",
      status: statusLabel ? (statusByLabel.get(statusLabel) ?? "contacted") : "contacted",
      notes: at(r, map.notes),
      errors,
      duplicate,
    };
  });
}
