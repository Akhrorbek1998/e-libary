import "dotenv/config";
import { prisma } from "./db.js";

// DEMO: statistika grafiklari to'lishi uchun o'tgan oylarga qaytarilgan qarzlar yaratadi
const user = await prisma.user.findFirst({ where: { role: "STUDENT" } });
const copies = await prisma.bookCopy.findMany();

if (!user || copies.length === 0) {
  console.log("Avval talaba va kitob nusxalari bo'lishi kerak");
} else {
  const day = 24 * 60 * 60 * 1000;
  for (let i = 0; i < 30; i++) {
    const copy = copies[Math.floor(Math.random() * copies.length)];
    const borrowedAt = new Date(Date.now() - Math.floor(Math.random() * 150) * day);
    await prisma.loan.create({
      data: {
        userId: user.id,
        copyId: copy.id,
        borrowedAt,
        dueAt: new Date(borrowedAt.getTime() + 14 * day),
        returnedAt: new Date(borrowedAt.getTime() + 10 * day),
      },
    });
  }
  console.log("30 ta demo qarz yaratildi");
}
await prisma.$disconnect();
