import type { Request, Response, NextFunction } from "express";
import jwt from "jsonwebtoken";

// Token tekshiradi va kerak bo'lsa rolni ham tekshiradi
export const allow = (...roles: string[]) =>
  (req: Request, res: Response, next: NextFunction) => {
    const token = req.headers.authorization?.split(" ")[1];
    try {
      const user = jwt.verify(token ?? "", process.env.JWT_SECRET!) as { id: number; role: string };
      if (roles.length && !roles.includes(user.role)) {
        return res.status(403).json({ message: "Ruxsat yo'q" });
      }
      res.locals.user = user;
      next();
    } catch {
      res.status(401).json({ message: "Avval tizimga kiring" });
    }
  };
