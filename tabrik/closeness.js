// Qarindoshlik va yaqinlik. close: ismini aytib murojaat qilish mumkin bo'lganlar. Ovozda avval ism, keyin murojaat aytiladi.
// Kattalarga ismi bilan murojaat qilinmaydi: ovozda faqat murojaat aytiladi, ism videoda yoziladi.
const list = (group, close, rows) => rows.map(([id, label, title]) => ({ id, label, title, close, group }));

export const CLOSENESS = [
  ...list("Yaqinlar", true, [
    ["dostim", "Do‘stim", "Qadrli do‘stim"], ["dugonam", "Dugonam", "Qadrli dugonam"], ["sevgilim", "Sevgilim", "Jonim sevgilim"], ["yoldoshim", "Turmush o‘rtog‘im", "Aziz umr yo‘ldoshim"],
    ["hamkasbim", "Hamkasbim", "Hurmatli hamkasbim"], ["sinfdoshim", "Sinfdoshim", "Qadrli sinfdoshim"], ["qoshnim", "Qo‘shnim", "Hurmatli qo‘shnim"],
  ]),
  ...list("Katta qarindoshlar", false, [
    ["onam", "Onam", "Aziz onajonim"], ["otam", "Otam", "Aziz otajonim"], ["buvim", "Buvim", "Aziz buvijonim"], ["bobom", "Bobom", "Aziz bobojonim"],
    ["ammam", "Ammam", "Aziz ammajonim"], ["xolam", "Xolam", "Aziz xolajonim"], ["amakim", "Amakim", "Aziz amakijonim"], ["togam", "Tog‘am", "Aziz tog‘ajonim"],
    ["opam", "Opam", "Aziz opajonim"], ["akam", "Akam", "Aziz akajonim"], ["kelinoyim", "Kelinoyim", "Aziz kelinoyijonim"], ["pochcham", "Pochcham", "Aziz pochchajonim"],
    ["qaynonam", "Qaynonam", "Aziz qaynonajonim"], ["qaynotam", "Qaynotam", "Aziz qaynotajonim"], ["ustozim", "Ustozim", "Hurmatli ustozim"],
  ]),
  ...list("Kichik qarindoshlar", true, [
    ["ukam", "Ukam", "Aziz ukajonim"], ["singlim", "Singlim", "Aziz singiljonim"], ["oglim", "O‘g‘lim", "Aziz o‘g‘lim"], ["qizim", "Qizim", "Aziz qizim"], ["jiyanim", "Jiyanim", "Aziz jiyanim"], ["nabiram", "Nabiram", "Aziz nabiram"],
  ]),
];

/**
 * Videodagi va ovozdagi murojaat.
 * who: ro'yxatdagi yozuv yoki undefined; own: foydalanuvchi o'zi yozgan murojaat; voice: ism yozuvi (bo'lsa).
 * hello: salomdagi katta yozuv, then: undan keyingi yozuv, audio: ketma-ket ulanadigan bo'laklar.
 */
export function address({ who, own, first, voice }) {
  if (own) return { title: own, hello: own, audio: ["r-salom", "tabrik"], hint: "Bu murojaat videoda yoziladi, ovozda «Assalomu alaykum!» deyiladi." };
  if (!who) {
    return { title: "", hello: first, audio: [voice ?? "dostim", "tabrik"], hint: !first ? "" : voice ? "Bu ism ovozda ham aytiladi." : "Ism videoda yoziladi, ovozda esa «aziz do‘stim» deyiladi." };
  }
  const quote = `«${who.title[0].toLowerCase()}${who.title.slice(1)}»`;
  if (who.close && voice) return { title: who.title, hello: first, then: who.title, audio: [voice, `m-${who.id}`, "tabrik-uzun"], hint: `Ovozda ism va ${quote} aytiladi.` };
  return { title: who.title, hello: who.title, audio: [`r-${who.id}`, "tabrik"], hint: `Ovozda ${quote} deyiladi${first ? ", ism videoda yoziladi" : ""}.` };
}
