// Ismni ovozli yozuvlar ro'yxatidan topish. Turli yozilishlar (Shohrux, Шоҳруҳ, G'ayrat, G‘ayrat) bitta kalitga keladi.
const CYR = { а: "a", б: "b", в: "v", г: "g", ғ: "g", д: "d", е: "e", ё: "yo", ж: "j", з: "z", и: "i", й: "y", к: "k", қ: "q", л: "l", м: "m", н: "n", о: "o", ў: "o", п: "p", р: "r", с: "s", т: "t", у: "u", ф: "f", х: "h", ҳ: "h", ц: "s", ч: "ch", ш: "sh", щ: "sh", ъ: "", ы: "i", ь: "", э: "e", ю: "yu", я: "ya", ş: "sh", ç: "ch", ğ: "g", ö: "o", ı: "i" };

export const nameKey = (name) =>
  [...name.trim().toLowerCase()].map((c) => CYR[c] ?? c).join("").replace(/[^a-z]/g, "").replace(/kh|x/g, "h").replace(/(.)\1/g, "$1");

/**
 * Ism yozuvining kaliti yoki undefined. Yozilgani topilmasa, hurmat qo'shimchasi olib tashlanadi
 * (Dilnozaxon, Adhamjon, «Dilnoza opa») yoki birinchi so'zi olinadi («Dilnoza Karimova»).
 */
export function voiceOf(name, index) {
  const words = name.trim().split(/\s+/);
  for (const text of [name, words[0]]) {
    const key = nameKey(text);
    const found = index[key] ?? index[key.replace(/(hon|jon|bonu)$/, "")];
    if (found) return found;
  }
}

/** Ortiqcha bo'shliqlarni olib tashlaydi, o‘/g‘ belgilarini va (caps bo'lsa) har so'zning bosh harfini to'g'rilaydi. */
export const tidy = (name, caps = true) =>
  name.trim().replace(/\s+/g, " ").replace(/([OoGg])['`´ʻʼ’‘]/g, "$1‘").replace(/['`´ʻʼ]/g, "’")
    .replace(/(^|[\s-])(\p{L})/gu, (all, a, b) => caps ? a + b.toUpperCase() : all);
