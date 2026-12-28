import "dotenv/config";
import { prisma } from "./db.js";

// Demo skript: faqat test muhiti uchun (production'da ma'lum parollar bilan hisob yaratilmasligi kerak)
if (process.env.NODE_ENV === "production" && !process.env.ALLOW_DEMO) {
  console.error("Bu skript faqat test muhiti uchun. Production'da ishlatilmaydi.");
  process.exit(1);
}

// [kitob, muallif, kategoriya, nusxalar soni, tavsif]
const books: [string, string, string, number, string][] = [
  ["O'tkan kunlar", "Abdulla Qodiriy", "Badiiy adabiyot", 3, "O'zbek adabiyotidagi birinchi roman. Otabek va Kumushning muhabbati orqali XIX asr o'rtalaridagi Turkiston hayoti tasvirlanadi."],
  ["Mehrobdan chayon", "Abdulla Qodiriy", "Badiiy adabiyot", 2, "Qodiriyning ikkinchi romani, Qo'qon xonligi hayoti va saroydagi fitnalar haqida."],
  ["Kecha va kunduz", "Cho'lpon", "Badiiy adabiyot", 2, "Mustamlaka davridagi o'zbek jamiyati, Razzoq so'fi va Zebining taqdiri haqida roman."],
  ["Yulduzli tunlar", "Pirimqul Qodirov", "Tarix", 2, "Zahiriddin Muhammad Boburning hayoti va faoliyatiga bag'ishlangan tarixiy roman."],
  ["Ulug'bek xazinasi", "Odil Yoqubov", "Tarix", 1, "Mirzo Ulug'bek va uning davri, ilm-fan bilan hokimiyat to'qnashuvi haqida tarixiy roman."],
  ["The Pragmatic Programmer", "Andrew Hunt, David Thomas", "Dasturlash", 2, "Dasturchi kasbiy mahoratini oshirishiga oid amaliy maslahatlar to'plami."],
  ["Introduction to Algorithms", "Thomas H. Cormen", "Dasturlash", 1, "Algoritmlar va ma'lumotlar tuzilmalari bo'yicha keng qo'llaniladigan darslik."],
  ["Database System Concepts", "Abraham Silberschatz", "Ma'lumotlar bazasi", 2, "Ma'lumotlar bazasi tizimlarining nazariyasi va amaliyoti bo'yicha asosiy darslik."],
  ["Computer Networks", "Andrew S. Tanenbaum", "Tarmoqlar", 1, "Kompyuter tarmoqlari asoslari va protokollari bo'yicha klassik darslik."],
  ["Calculus", "James Stewart", "Matematika", 3, "Matematik analiz kursi: limitlar, hosila va integrallar."],
  ["A Brief History of Time", "Stephen Hawking", "Fizika", 2, "Koinotning paydo bo'lishi, qora tuynuklar va vaqt tabiati haqida ommabop kitob."],
];

let n = 100;
for (const [title, author, name, count, description] of books) {
  // Kitob bor bo'lsa, faqat tavsifini yangilaydi, nusxalarni qayta qo'shmaydi
  const existing = await prisma.book.findFirst({ where: { title } });
  if (existing) {
    await prisma.book.update({ where: { id: existing.id }, data: { description } });
    continue;
  }

  const category = await prisma.category.upsert({ where: { name }, update: {}, create: { name } });
  const book = await prisma.book.create({ data: { title, author, description, categoryId: category.id } });

  for (let i = 0; i < count; i++) {
    const inventoryNumber = `KT-${book.id}-${n++}`;
    await prisma.bookCopy.create({ data: { bookId: book.id, inventoryNumber } });
  }
  console.log("Qo'shildi:", title);
}
await prisma.$disconnect();
