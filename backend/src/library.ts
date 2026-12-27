import { Router } from "express";
import type { Request, Response, NextFunction } from "express";
import { z } from "zod";
import multer from "multer";
import fs from "node:fs";
import bcrypt from "bcryptjs";
import jwt from "jsonwebtoken";
import path from "node:path";
import { randomUUID } from "node:crypto";
import { prisma } from "./db.js";
import { allow } from "./auth.js";

export const library = Router();
const staff = allow("ADMIN", "LIBRARIAN");
const id = z.coerce.number().int().positive();

// Bron muddati: kitob tayyor bo'lgan navbatdagi bronlarga 2 kun beriladi,
// olib ketilmasa bron o'chadi va navbat keyingisiga o'tadi
const HOLD_DAYS = 2;
async function syncReservations() {
  const now = new Date();
  await prisma.reservation.deleteMany({ where: { holdUntil: { lt: now } } });

  const queue = await prisma.reservation.findMany({ orderBy: { createdAt: "asc" } });
  const byBook = new Map<number, typeof queue>();
  for (const r of queue) byBook.set(r.bookId, [...(byBook.get(r.bookId) ?? []), r]);

  for (const [bookId, list] of byBook) {
    const free = await prisma.bookCopy.count({ where: { bookId, status: "AVAILABLE" } });
    const next = list.slice(0, free).filter((r) => !r.holdUntil);
    if (next.length > 0) {
      await prisma.reservation.updateMany({
        where: { id: { in: next.map((r) => r.id) } },
        data: { holdUntil: new Date(now.getTime() + HOLD_DAYS * 24 * 60 * 60 * 1000) },
      });
    }
  }
}
setInterval(() => syncReservations().catch(console.error), 60_000);
syncReservations().catch(console.error);

// Kategoriyalar
library.get("/categories", allow(), async (_req, res) => {
  res.json(await prisma.category.findMany());
});
library.post("/categories", staff, async (req, res) => {
  const data = z.object({ name: z.string().min(2) }).parse(req.body);
  res.status(201).json(await prisma.category.create({ data }));
});

// Kitoblar: ro'yxat va qidiruv
library.get("/books", allow(), async (req, res) => {
  const q = String(req.query.q ?? "");
  const books = await prisma.book.findMany({
    where: {
      OR: [
        { title: { contains: q, mode: "insensitive" } },
        { author: { contains: q, mode: "insensitive" } },
      ],
    },
    include: {
      category: true,
      copies: true,
      _count: { select: { reservations: true } },
      // Joriy foydalanuvchi bu kitobni bron qilganmi
      reservations: { where: { userId: res.locals.user.id }, select: { id: true } },
      favorites: { where: { userId: res.locals.user.id }, select: { id: true } },
    },
  });
  res.json(books);
});
library.post("/books", staff, async (req, res) => {
  const data = z.object({
    title: z.string().min(1),
    author: z.string().min(1),
    categoryId: id,
    year: z.number().int().optional(),
    isbn: z.string().optional(),
    description: z.string().optional(),
  }).parse(req.body);
  res.status(201).json(await prisma.book.create({ data }));
});

// Kitobni tahrirlash
library.patch("/books/:id", staff, async (req, res) => {
  const bookId = id.parse(req.params.id);
  const data = z.object({
    title: z.string().min(1).optional(),
    author: z.string().min(1).optional(),
    categoryId: id.optional(),
    year: z.number().int().nullable().optional(),
    isbn: z.string().nullable().optional(),
    description: z.string().nullable().optional(),
  }).parse(req.body);
  res.json(await prisma.book.update({ where: { id: bookId }, data }));
});

// Kitobni o'chirish: faqat qarz tarixi va broni yo'q bo'lsa
library.delete("/books/:id", staff, async (req, res) => {
  const bookId = id.parse(req.params.id);
  const book = await prisma.book.findUnique({ where: { id: bookId } });
  if (!book) return res.status(404).json({ message: "Kitob topilmadi" });

  if ((await prisma.loan.count({ where: { copy: { bookId } } })) > 0) {
    return res.status(409).json({ message: "Bu kitob bo'yicha qarz tarixi bor, o'chirib bo'lmaydi" });
  }
  if ((await prisma.reservation.count({ where: { bookId } })) > 0) {
    return res.status(409).json({ message: "Bu kitob bron qilingan, o'chirib bo'lmaydi" });
  }

  await prisma.$transaction([
    prisma.favorite.deleteMany({ where: { bookId } }),
    prisma.bookCopy.deleteMany({ where: { bookId } }),
    prisma.book.delete({ where: { id: bookId } }),
  ]);
  if (book.fileUrl) fs.unlink(path.resolve("uploads", book.fileUrl), () => {});
  removeCoverFile(book.cover);
  res.json({ message: "O'chirildi" });
});

// Nusxani o'chirish: faqat hech qachon berilmagan bo'lsa
library.delete("/copies/:id", staff, async (req, res) => {
  const copyId = id.parse(req.params.id);
  if ((await prisma.loan.count({ where: { copyId } })) > 0) {
    return res.status(409).json({ message: "Bu nusxa bo'yicha qarz tarixi bor, o'chirib bo'lmaydi" });
  }
  await prisma.bookCopy.delete({ where: { id: copyId } });
  res.json({ message: "O'chirildi" });
});

// Kategoriyani o'zgartirish va o'chirish
library.patch("/categories/:id", staff, async (req, res) => {
  const { name } = z.object({ name: z.string().min(2) }).parse(req.body);
  res.json(await prisma.category.update({ where: { id: id.parse(req.params.id) }, data: { name } }));
});
library.delete("/categories/:id", staff, async (req, res) => {
  const categoryId = id.parse(req.params.id);
  if ((await prisma.book.count({ where: { categoryId } })) > 0) {
    return res.status(409).json({ message: "Bu kategoriyada kitoblar bor, o'chirib bo'lmaydi" });
  }
  await prisma.category.delete({ where: { id: categoryId } });
  res.json({ message: "O'chirildi" });
});

// Nusxa qo'shish
library.post("/copies", staff, async (req, res) => {
  const data = z.object({ bookId: id, inventoryNumber: z.string().min(1) }).parse(req.body);
  const copy = await prisma.bookCopy.create({ data });
  await syncReservations();
  res.status(201).json(copy);
});

// Kitob berish: ko'pi bilan 3 ta, 14 kunga
library.post("/loans", staff, async (req, res) => {
  const { userId, copyId } = z.object({ userId: id, copyId: id }).parse(req.body);
  const active = await prisma.loan.findMany({ where: { userId, returnedAt: null } });

  if (active.some((l) => l.dueAt < new Date())) {
    return res.status(409).json({ message: "Muddati o'tgan kitob bor" });
  }
  if (active.length >= 3) {
    return res.status(409).json({ message: "Limit: 3 ta kitob" });
  }

  // Bron navbati: oldinroq bron qilganlar ustun
  const copy = await prisma.bookCopy.findUnique({ where: { id: copyId } });
  if (!copy) return res.status(404).json({ message: "Nusxa topilmadi" });
  const queue = await prisma.reservation.findMany({
    where: { bookId: copy.bookId },
    orderBy: { createdAt: "asc" },
  });
  const free = await prisma.bookCopy.count({ where: { bookId: copy.bookId, status: "AVAILABLE" } });
  const place = queue.findIndex((r) => r.userId === userId);
  if (queue.length > 0 && (place === -1 ? queue.length : place) >= free) {
    return res.status(409).json({ message: "Bu kitob boshqa foydalanuvchi uchun bron qilingan" });
  }

  const loan = await prisma.$transaction(async (tx) => {
    // Faqat bo'sh nusxa beriladi
    const taken = await tx.bookCopy.updateMany({
      where: { id: copyId, status: "AVAILABLE" },
      data: { status: "BORROWED" },
    });
    if (taken.count === 0) return null;
    const dueAt = new Date(Date.now() + 14 * 24 * 60 * 60 * 1000);
    await tx.reservation.deleteMany({ where: { userId, bookId: copy.bookId } });
    return tx.loan.create({ data: { userId, copyId, dueAt } });
  });

  if (!loan) return res.status(409).json({ message: "Nusxa bo'sh emas" });
  res.status(201).json(loan);
});

// Qarz muddatini bir marta 7 kunga uzaytirish (faqat egasi)
library.post("/loans/:id/extend", allow(), async (req, res) => {
  const loanId = id.parse(req.params.id);
  const userId = res.locals.user.id;
  const loan = await prisma.loan.findUnique({ where: { id: loanId }, include: { copy: true } });

  if (!loan || loan.userId !== userId || loan.returnedAt) {
    return res.status(404).json({ message: "Faol qarz topilmadi" });
  }
  if (loan.extended) {
    return res.status(409).json({ message: "Muddat allaqachon bir marta uzaytirilgan" });
  }
  if (loan.dueAt < new Date()) {
    return res.status(409).json({ message: "Muddati o'tgan kitobni uzaytirib bo'lmaydi, uni qaytaring" });
  }
  const others = await prisma.reservation.count({ where: { bookId: loan.copy.bookId, userId: { not: userId } } });
  if (others > 0) {
    return res.status(409).json({ message: "Bu kitob boshqa foydalanuvchilar uchun bron qilingan" });
  }

  const dueAt = new Date(loan.dueAt.getTime() + 7 * 24 * 60 * 60 * 1000);
  const updated = await prisma.loan.update({ where: { id: loanId }, data: { dueAt, extended: true } });
  res.json({ dueAt: updated.dueAt, extended: updated.extended });
});

// Kitobni qaytarish
library.post("/loans/:id/return", staff, async (req, res) => {
  const loanId = id.parse(req.params.id);
  const loan = await prisma.loan.findUnique({ where: { id: loanId } });
  if (!loan || loan.returnedAt) {
    return res.status(404).json({ message: "Faol qarz topilmadi" });
  }
  await prisma.$transaction([
    prisma.loan.update({ where: { id: loanId }, data: { returnedAt: new Date() } }),
    prisma.bookCopy.update({ where: { id: loan.copyId }, data: { status: "AVAILABLE" } }),
  ]);
  await syncReservations();
  res.json({ message: "Qaytarildi" });
});

// Talabaning o'z kitoblari
library.get("/my-loans", allow(), async (_req, res) => {
  res.json(await prisma.loan.findMany({
    where: { userId: res.locals.user.id },
    include: { copy: { include: { book: true } } },
  }));
});

// Panel uchun: foydalanuvchilar va faol qarzlar
library.get("/users", staff, async (_req, res) => {
  res.json(await prisma.user.findMany({
    where: { isActive: true },
    select: { id: true, fullName: true, email: true },
  }));
});
library.get("/loans", staff, async (_req, res) => {
  res.json(await prisma.loan.findMany({
    where: { returnedAt: null },
    include: { user: { select: { fullName: true } }, copy: { include: { book: true } } },
  }));
});

// Admin: foydalanuvchini bloklamasdan tizimdan chiqarish
library.post("/admin/users/:id/logout", allow("ADMIN"), async (req, res) => {
  await prisma.user.update({
    where: { id: id.parse(req.params.id) },
    data: { tokenVersion: { increment: 1 } },
  });
  res.json({ message: "Foydalanuvchi tizimdan chiqarildi" });
});

// Admin: statistika paneli uchun ma'lumotlar
const monthNames = ["Yan", "Fev", "Mar", "Apr", "May", "Iyn", "Iyl", "Avg", "Sen", "Okt", "Noy", "Dek"];

library.get("/admin/stats", allow("ADMIN"), async (_req, res) => {
  const [loans, categories, users, books] = await Promise.all([
    prisma.loan.findMany({ include: { copy: { include: { book: true } } } }),
    prisma.category.findMany({ include: { _count: { select: { books: true } } } }),
    prisma.user.count(),
    prisma.book.count(),
  ]);

  // Oxirgi 6 oy bo'yicha berilgan kitoblar soni
  const now = new Date();
  const perMonth = Array.from({ length: 6 }, (_, i) => {
    const d = new Date(now.getFullYear(), now.getMonth() - 5 + i, 1);
    const count = loans.filter(
      (l) => l.borrowedAt.getFullYear() === d.getFullYear() && l.borrowedAt.getMonth() === d.getMonth()
    ).length;
    return { month: monthNames[d.getMonth()], count };
  });

  // Eng ko'p olingan 5 ta kitob
  const counts = new Map<string, number>();
  for (const l of loans) counts.set(l.copy.book.title, (counts.get(l.copy.book.title) ?? 0) + 1);
  const topBooks = [...counts]
    .sort((a, b) => b[1] - a[1])
    .slice(0, 5)
    .map(([title, count]) => ({ title, count }));

  res.json({
    totals: {
      books,
      users,
      loans: loans.length,
      active: loans.filter((l) => !l.returnedAt).length,
      overdue: loans.filter((l) => !l.returnedAt && l.dueAt < now).length,
    },
    perMonth,
    topBooks,
    categories: categories.map((c) => ({ name: c.name, value: c._count.books })),
  });
});

// Admin: barcha foydalanuvchilar va bloklash
library.get("/admin/users", allow("ADMIN"), async (_req, res) => {
  res.json(await prisma.user.findMany({
    select: { id: true, fullName: true, email: true, role: true, isActive: true, avatar: true },
    orderBy: { id: "asc" },
  }));
});
library.patch("/admin/users/:id", allow("ADMIN"), async (req, res) => {
  const userId = id.parse(req.params.id);
  const { isActive } = z.object({ isActive: z.boolean() }).parse(req.body);
  if (userId === res.locals.user.id) {
    return res.status(409).json({ message: "O'zingizni bloklay olmaysiz" });
  }
  await prisma.user.update({ where: { id: userId }, data: { isActive } });
  res.json({ message: "Saqlandi" });
});

// PDF fayllar uploads papkasida saqlanadi
const upload = multer({
  storage: multer.diskStorage({
    destination: "uploads",
    filename: (_req, _file, cb) => cb(null, `${randomUUID()}.pdf`),
  }),
  limits: { fileSize: 20 * 1024 * 1024 }, // 20 MB
  fileFilter: (_req, file, cb) => cb(null, file.mimetype === "application/pdf"),
});

// PDF yuklash: faqat xodimlar
library.post("/books/:id/file", staff, upload.single("file"), async (req, res) => {
  if (!req.file) return res.status(400).json({ message: "Faqat PDF fayl yuklang" });
  const bookId = id.parse(req.params.id);
  const old = await prisma.book.findUnique({ where: { id: bookId }, select: { fileUrl: true } });
  if (!old) {
    fs.unlink(path.resolve("uploads", req.file.filename), () => {});
    return res.status(404).json({ message: "Kitob topilmadi" });
  }
  await prisma.book.update({ where: { id: bookId }, data: { fileUrl: req.file.filename } });
  if (old.fileUrl) fs.unlink(path.resolve("uploads", old.fileUrl), () => {}); // eski fayl o'chadi
  res.json({ message: "Yuklandi" });
});

// PDF'ni o'chirish: kitob faqat bosma bo'lib qoladi
library.delete("/books/:id/file", staff, async (req, res) => {
  const bookId = id.parse(req.params.id);
  const book = await prisma.book.findUnique({ where: { id: bookId }, select: { fileUrl: true } });
  if (!book?.fileUrl) return res.status(404).json({ message: "PDF fayl yo'q" });
  await prisma.book.update({ where: { id: bookId }, data: { fileUrl: null } });
  fs.unlink(path.resolve("uploads", book.fileUrl), () => {});
  res.json({ message: "O'chirildi" });
});

// PDF o'qish: faqat tizimga kirganlar
library.get("/books/:id/file", allow(), async (req, res) => {
  const book = await prisma.book.findUnique({ where: { id: id.parse(req.params.id) } });
  if (!book?.fileUrl) return res.status(404).json({ message: "Fayl yo'q" });
  res.sendFile(path.resolve("uploads", book.fileUrl));
});

// Bron qilish
library.post("/books/:id/reserve", allow(), async (req, res) => {
  const bookId = id.parse(req.params.id);
  const userId = res.locals.user.id;
  if ((await prisma.bookCopy.count({ where: { bookId, status: { not: "LOST" } } })) === 0) {
    return res.status(409).json({ message: "Bu kitobning bosma nusxasi yo'q" });
  }
  const holding = await prisma.loan.findFirst({
    where: { userId, returnedAt: null, copy: { bookId } },
  });
  if (holding) {
    return res.status(409).json({ message: "Bu kitob hozir sizda, bron qilish shart emas" });
  }
  if (await prisma.reservation.findUnique({ where: { userId_bookId: { userId, bookId } } })) {
    return res.status(409).json({ message: "Siz bu kitobni bron qilgansiz" });
  }
  await prisma.reservation.create({ data: { userId, bookId } });
  await syncReservations();
  res.status(201).json({ message: "Bron qilindi" });
});
library.get("/my-reservations", allow(), async (_req, res) => {
  const list = await prisma.reservation.findMany({
    where: { userId: res.locals.user.id },
    include: { book: true },
    orderBy: { createdAt: "asc" },
  });
  // Har bir bron uchun navbatdagi o'rin va navbat uzunligi
  res.json(await Promise.all(list.map(async (r) => ({
    ...r,
    position: (await prisma.reservation.count({ where: { bookId: r.bookId, createdAt: { lt: r.createdAt } } })) + 1,
    queueSize: await prisma.reservation.count({ where: { bookId: r.bookId } }),
  }))));
});
library.get("/reservations", staff, async (_req, res) => {
  res.json(await prisma.reservation.findMany({
    include: { book: true, user: { select: { fullName: true, email: true } } },
    orderBy: { createdAt: "asc" },
  }));
});
// Bekor qilish: egasi yoki xodim
library.delete("/reservations/:id", allow(), async (req, res) => {
  const { id: userId, role } = res.locals.user;
  await prisma.reservation.deleteMany({
    where: { id: id.parse(req.params.id), ...(role === "STUDENT" && { userId }) },
  });
  await syncReservations();
  res.json({ message: "Bekor qilindi" });
});

// Sevimlilarga qo'shish yoki olib tashlash
library.post("/books/:id/favorite", allow(), async (req, res) => {
  const bookId = id.parse(req.params.id);
  const key = { userId_bookId: { userId: res.locals.user.id, bookId } };
  if (await prisma.favorite.findUnique({ where: key })) {
    await prisma.favorite.delete({ where: key });
    return res.json({ favorite: false });
  }
  await prisma.favorite.create({ data: { userId: res.locals.user.id, bookId } });
  res.status(201).json({ favorite: true });
});

// Bitta kitobning batafsil ma'lumoti
library.get("/books/:id", allow(), async (req, res) => {
  const bookId = id.parse(req.params.id);
  const userId = res.locals.user.id;
  const book = await prisma.book.findUnique({
    where: { id: bookId },
    include: {
      category: true,
      copies: { include: { loans: { where: { returnedAt: null }, select: { dueAt: true } } } },
      _count: { select: { reservations: true } },
    },
  });
  if (!book) return res.status(404).json({ message: "Kitob topilmadi" });

  // Foydalanuvchining bron navbatidagi o'rni
  const mine = await prisma.reservation.findUnique({ where: { userId_bookId: { userId, bookId } } });
  const myPosition = mine
    ? (await prisma.reservation.count({ where: { bookId, createdAt: { lt: mine.createdAt } } })) + 1
    : null;
  const isFavorite = Boolean(await prisma.favorite.findUnique({ where: { userId_bookId: { userId, bookId } } }));
  res.json({ ...book, myPosition, isFavorite });
});

// Profil rasmi: faqat JPG, PNG, WebP, 2 MB gacha
const imageTypes: Record<string, string> = { "image/jpeg": ".jpg", "image/png": ".png", "image/webp": ".webp" };
const avatarUpload = multer({
  storage: multer.diskStorage({
    destination: "uploads/avatars",
    filename: (_req, file, cb) => cb(null, `${randomUUID()}${imageTypes[file.mimetype]}`),
  }),
  limits: { fileSize: 2 * 1024 * 1024 },
  fileFilter: (_req, file, cb) => cb(null, file.mimetype in imageTypes),
});
const removeAvatarFile = (name?: string | null) => {
  if (name) fs.unlink(path.resolve("uploads/avatars", name), () => {});
};

// Kitob muqovasi: JPG, PNG, WebP, 3 MB gacha
const coverUpload = multer({
  storage: multer.diskStorage({
    destination: "uploads/covers",
    filename: (_req, file, cb) => cb(null, `${randomUUID()}${imageTypes[file.mimetype]}`),
  }),
  limits: { fileSize: 3 * 1024 * 1024 },
  fileFilter: (_req, file, cb) => cb(null, file.mimetype in imageTypes),
});
const removeCoverFile = (name?: string | null) => {
  if (name) fs.unlink(path.resolve("uploads/covers", name), () => {});
};

library.post("/books/:id/cover", staff, coverUpload.single("cover"), async (req, res) => {
  if (!req.file) return res.status(400).json({ message: "Faqat JPG, PNG yoki WebP rasm yuklang (3 MB gacha)" });
  const bookId = id.parse(req.params.id);
  const old = await prisma.book.findUnique({ where: { id: bookId }, select: { cover: true } });
  if (!old) {
    removeCoverFile(req.file.filename);
    return res.status(404).json({ message: "Kitob topilmadi" });
  }
  await prisma.book.update({ where: { id: bookId }, data: { cover: req.file.filename } });
  removeCoverFile(old.cover);
  res.json({ cover: req.file.filename });
});

library.delete("/books/:id/cover", staff, async (req, res) => {
  const bookId = id.parse(req.params.id);
  const book = await prisma.book.findUnique({ where: { id: bookId }, select: { cover: true } });
  if (!book?.cover) return res.status(404).json({ message: "Muqova rasmi yo'q" });
  await prisma.book.update({ where: { id: bookId }, data: { cover: null } });
  removeCoverFile(book.cover);
  res.json({ cover: null });
});

library.post("/me/avatar", allow(), avatarUpload.single("avatar"), async (req, res) => {
  if (!req.file) return res.status(400).json({ message: "Faqat JPG, PNG yoki WebP rasm yuklang" });
  const userId = res.locals.user.id;
  const old = await prisma.user.findUnique({ where: { id: userId }, select: { avatar: true } });
  await prisma.user.update({ where: { id: userId }, data: { avatar: req.file.filename } });
  removeAvatarFile(old?.avatar);
  res.json({ avatar: req.file.filename });
});

library.delete("/me/avatar", allow(), async (_req, res) => {
  const userId = res.locals.user.id;
  const old = await prisma.user.findUnique({ where: { id: userId }, select: { avatar: true } });
  await prisma.user.update({ where: { id: userId }, data: { avatar: null } });
  removeAvatarFile(old?.avatar);
  res.json({ avatar: null });
});

// Profil: qisqa statistika
library.get("/me/summary", allow(), async (_req, res) => {
  const userId = res.locals.user.id;
  const [user, total, active, favorites, reservations] = await Promise.all([
    prisma.user.findUnique({ where: { id: userId }, select: { email: true, createdAt: true } }),
    prisma.loan.count({ where: { userId } }),
    prisma.loan.count({ where: { userId, returnedAt: null } }),
    prisma.favorite.count({ where: { userId } }),
    prisma.reservation.count({ where: { userId } }),
  ]);
  res.json({ ...user, total, active, favorites, reservations });
});

// Profil: barcha qurilmalardan chiqish (joriy qurilma tizimda qoladi)
library.post("/me/logout-all", allow(), async (_req, res) => {
  const user = await prisma.user.update({
    where: { id: res.locals.user.id },
    data: { tokenVersion: { increment: 1 } },
  });
  const token = jwt.sign({ id: user.id, role: user.role, v: user.tokenVersion }, process.env.JWT_SECRET!, { expiresIn: "8h" });
  res.json({ token });
});

// Profil: ismni o'zgartirish
library.patch("/me", allow(), async (req, res) => {
  const { fullName } = z.object({ fullName: z.string().min(3) }).parse(req.body);
  const user = await prisma.user.update({
    where: { id: res.locals.user.id },
    data: { fullName },
    select: { id: true, fullName: true, role: true },
  });
  res.json(user);
});

// Profil: parolni o'zgartirish
library.post("/me/password", allow(), async (req, res) => {
  const { current, newPassword } = z.object({
    current: z.string(),
    newPassword: z.string().min(8),
  }).parse(req.body);

  const user = await prisma.user.findUnique({ where: { id: res.locals.user.id } });
  if (!user || !(await bcrypt.compare(current, user.passwordHash))) {
    return res.status(400).json({ message: "Joriy parol noto'g'ri" });
  }
  if (current === newPassword) {
    return res.status(400).json({ message: "Yangi parol eskisidan farq qilishi kerak" });
  }

  // Versiya oshadi: boshqa qurilmalardagi eski tokenlar bekor bo'ladi
  const updated = await prisma.user.update({
    where: { id: user.id },
    data: { passwordHash: await bcrypt.hash(newPassword, 10), tokenVersion: { increment: 1 } },
  });
  const token = jwt.sign({ id: user.id, role: user.role, v: updated.tokenVersion }, process.env.JWT_SECRET!, { expiresIn: "8h" });
  res.json({ token });
});

// Xatolarni bitta joyda ushlash
library.use((err: unknown, _req: Request, res: Response, _next: NextFunction) => {
  console.error(err);
  res.status(400).json({ message: "So'rov noto'g'ri yoki bunday yozuv bor" });
});
