import type { Request, Response, NextFunction } from "express";
import jwt from "jsonwebtoken";
import { prisma } from "./db.js";
import { config } from "./config.js";

// Tokenni va foydalanuvchi holatini bazadan tekshiradi, kerak bo'lsa rolni ham
export const allow = (...roles: string[]) =>
  async (req: Request, res: Response, next: NextFunction) => {
    const token = req.headers.authorization?.split(" ")[1];
    try {
      const payload = jwt.verify(token ?? "", config.jwtSecret) as { id: number; v: number };
      const user = await prisma.user.findUnique({ where: { id: payload.id } });

      // Bloklangan yoki tizimdan chiqarilgan bo'lsa, token ishlamaydi
      if (!user || !user.isActive || user.tokenVersion !== payload.v) {
        return res.status(401).json({ message: "Avval tizimga kiring" });
      }
      if (roles.length && !roles.includes(user.role)) {
        return res.status(403).json({ message: "Ruxsat yo'q" });
      }
      res.locals.user = { id: user.id, role: user.role };
      next();
    } catch {
      res.status(401).json({ message: "Avval tizimga kiring" });
    }
  };
