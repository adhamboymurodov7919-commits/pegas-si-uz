// Ismni ovozli yozuvlar ro'yxatidan topish. Turli yozilishlar (Shohrux, Шоҳруҳ, G'ayrat, G‘ayrat) bitta kalitga keladi.
const CYR = { а: "a", б: "b", в: "v", г: "g", ғ: "g", д: "d", е: "e", ё: "yo", ж: "j", з: "z", и: "i", й: "y", к: "k", қ: "q", л: "l", м: "m", н: "n", о: "o", ў: "o", п: "p", р: "r", с: "s", т: "t", у: "u", ф: "f", х: "h", ҳ: "h", ц: "s", ч: "ch", ш: "sh", щ: "sh", ъ: "", ы: "i", ь: "", э: "e", ю: "yu", я: "ya" };

export const nameKey = (name) =>
  [...name.trim().toLowerCase()].map((c) => CYR[c] ?? c).join("").replace(/[^a-z]/g, "").replace(/kh|x/g, "h").replace(/(.)\1/g, "$1");

/** Ortiqcha bo'shliqlarni olib tashlaydi, o‘/g‘ belgilarini va (caps bo'lsa) har so'zning bosh harfini to'g'rilaydi. */
export const tidy = (name, caps = true) =>
  name.trim().replace(/\s+/g, " ").replace(/([OoGg])['`´ʻʼ’‘]/g, "$1‘").replace(/['`´ʻʼ]/g, "’")
    .replace(/(^|[\s-])(\p{L})/gu, (all, a, b) => caps ? a + b.toUpperCase() : all);
