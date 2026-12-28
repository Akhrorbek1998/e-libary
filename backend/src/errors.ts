import type { ErrorRequestHandler } from "express";
import { ZodError } from "zod";
import multer from "multer";
import { Prisma } from "@prisma/client";

// Barcha xatolarni bitta joyda to'g'ri HTTP kodiga aylantiradi
export const errorHandler: ErrorRequestHandler = (err, _req, res, _next) => {
  if (err instanceof ZodError) {
    return res.status(400).json({ message: "Ma'lumot noto'g'ri" });
  }
  if (err instanceof multer.MulterError) {
    const message = err.code === "LIMIT_FILE_SIZE" ? "Fayl hajmi juda katta" : "Faylni yuklab bo'lmadi";
    return res.status(400).json({ message });
  }
  if (err?.type === "entity.too.large") {
    return res.status(413).json({ message: "So'rov hajmi juda katta" });
  }
  if (err?.type === "entity.parse.failed") {
    return res.status(400).json({ message: "So'rov formati noto'g'ri" });
  }
  if (err instanceof Prisma.PrismaClientKnownRequestError) {
    if (err.code === "P2002") return res.status(409).json({ message: "Bunday yozuv allaqachon mavjud" });
    if (err.code === "P2025") return res.status(404).json({ message: "Yozuv topilmadi" });
    if (err.code === "P2003") return res.status(400).json({ message: "Bog'langan yozuv topilmadi" });
  }
  if (typeof err?.status === "number" && err.status >= 400 && err.status < 500) {
    return res.status(err.status).json({ message: "So'rov noto'g'ri" });
  }
  console.error(err);
  res.status(500).json({ message: "Serverda xatolik yuz berdi" });
};
