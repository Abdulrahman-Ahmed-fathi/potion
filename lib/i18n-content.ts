export const GOVERNORATE_NAMES_AR: Record<string, string> = {
  Cairo: "القاهرة",
  Giza: "الجيزة",
  Alexandria: "الإسكندرية",
  Qalyubia: "القليوبية",
  "Port Said": "بورسعيد",
  Suez: "السويس",
  Luxor: "الأقصر",
  Aswan: "أسوان",
  Asyut: "أسيوط",
  Beheira: "البحيرة",
  "Beni Suef": "بني سويف",
  Dakahlia: "الدقهلية",
  Damietta: "دمياط",
  Faiyum: "الفيوم",
  Gharbia: "الغربية",
  Ismailia: "الإسماعيلية",
  "Kafr El Sheikh": "كفر الشيخ",
  Matrouh: "مطروح",
  Minya: "المنيا",
  Monufia: "المنوفية",
  "New Valley": "الوادي الجديد",
  "North Sinai": "شمال سيناء",
  Qena: "قنا",
  "Red Sea": "البحر الأحمر",
  Sharqia: "الشرقية",
  Sohag: "سوهاج",
  "South Sinai": "جنوب سيناء",
};

export function getGovernorateLabel(governorate: string, locale: string): string {
  if (locale === "ar") {
    return GOVERNORATE_NAMES_AR[governorate] ?? governorate;
  }
  return governorate;
}

function nonEmpty(value: unknown): string | null {
  if (typeof value !== "string") return null;
  const trimmed = value.trim();
  return trimmed.length > 0 ? value : null;
}

/**
 * Returns the localized text for `field` on `record`:
 * - When `locale === "ar"`, returns `<field>Ar` if non-empty, otherwise falls back to `<field>`.
 * - Otherwise, returns `<field>` if non-empty, otherwise falls back to `<field>Ar`.
 */
export function localized<T extends object>(
  record: T | null | undefined,
  field: string,
  locale: string
): string {
  if (!record) return "";
  const rec = record as Record<string, unknown>;
  const en = nonEmpty(rec[field]);
  const ar = nonEmpty(rec[`${field}Ar`]);

  if (locale === "ar") {
    return ar ?? en ?? "";
  }
  return en ?? ar ?? "";
}

/**
 * Returns which language is missing for a product's core customer-facing text
 * (`name` + `description`), or `null` when both English and Arabic are filled.
 */
export function getMissingTranslationLanguage(record: {
  name?: string | null;
  nameAr?: string | null;
  description?: string | null;
  descriptionAr?: string | null;
}): "ar" | "en" | null {
  const hasEn = Boolean(nonEmpty(record.name) && nonEmpty(record.description));
  const hasAr = Boolean(nonEmpty(record.nameAr) && nonEmpty(record.descriptionAr));
  if (!hasAr) return "ar";
  if (!hasEn) return "en";
  return null;
}

const GENDER_AR: Record<string, string> = {
  Unisex: "للجنسين",
  Men: "رجالي",
  Women: "نسائي",
};

export function localizeGender(gender: string | null | undefined, locale: string): string {
  if (!gender) return "";
  if (locale === "ar") {
    return GENDER_AR[gender] ?? gender;
  }
  return gender;
}

const CONCENTRATION_AR: Record<string, string> = {
  "Eau de Parfum": "أو دو بارفان",
  "Extrait de Parfum": "خلاصة العطر (إكستريت)",
  Extrait: "خلاصة العطر (إكستريت)",
  "Eau de Toilette": "أو دو تواليت",
  "Eau de Cologne": "أو دو كولونيا",
  Parfum: "بارفان",
  "Body Mist": "معطر جسم",
  Oil: "زيت عطري",
};

export function localizeConcentration(
  concentration: string | null | undefined,
  locale: string
): string {
  if (!concentration) return "";
  if (locale === "ar") {
    return CONCENTRATION_AR[concentration] ?? concentration;
  }
  return concentration;
}
