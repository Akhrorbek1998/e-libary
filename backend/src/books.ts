import "dotenv/config";
import { prisma } from "./db.js";

// [kitob, muallif, kategoriya, nusxalar soni]
const books: [string, string, string, number][] = [
  ["O'tkan kunlar", "Abdulla Qodiriy", "Badiiy adabiyot", 3],
  ["Mehrobdan chayon", "Abdulla Qodiriy", "Badiiy adabiyot", 2],
  ["Kecha va kunduz", "Cho'lpon", "Badiiy adabiyot", 2],
  ["Yulduzli tunlar", "Pirimqul Qodirov", "Tarix", 2],
  ["Ulug'bek xazinasi", "Odil Yoqubov", "Tarix", 1],
  ["The Pragmatic Programmer", "Andrew Hunt, David Thomas", "Dasturlash", 2],
  ["Introduction to Algorithms", "Thomas H. Cormen", "Dasturlash", 1],
  ["Database System Concepts", "Abraham Silberschatz", "Ma'lumotlar bazasi", 2],
  ["Computer Networks", "Andrew S. Tanenbaum", "Tarmoqlar", 1],
  ["Calculus", "James Stewart", "Matematika", 3],
  ["A Brief History of Time", "Stephen Hawking", "Fizika", 2],
];

let n = 100;
for (const [title, author, name, count] of books) {
  // Kitob bor bo'lsa, qayta qo'shmaydi
  if (await prisma.book.findFirst({ where: { title } })) continue;

  const category = await prisma.category.upsert({ where: { name }, update: {}, create: { name } });
  const book = await prisma.book.create({ data: { title, author, categoryId: category.id } });

  for (let i = 0; i < count; i++) {
    const inventoryNumber = `KT-${book.id}-${n++}`;
    await prisma.bookCopy.create({ data: { bookId: book.id, inventoryNumber } });
  }
  console.log("Qo'shildi:", title);
}
await prisma.$disconnect();
