import express from "express";
import cors from "cors";
import helmet from "helmet";
import { rateLimit } from "express-rate-limit";
import bcrypt from "bcryptjs";
import jwt from "jsonwebtoken";
import path from "node:path";
import { z } from "zod";
import { config } from "./config.js";
import { allow } from "./auth.js";
import { prisma } from "./db.js";
import { library } from "./library.js";
import { errorHandler } from "./errors.js";

const app = express();
app.set("trust proxy", config.trustProxy);

// Xavfsizlik sarlavhalari (rasmlar boshqa manzildan ham ochilishi uchun cross-origin ruxsat)
app.use(helmet({ contentSecurityPolicy: false, crossOriginResourcePolicy: { policy: "cross-origin" } }));
app.use(cors({ origin: config.corsOrigins }));
app.use(express.json({ limit: "100kb" }));

// Sog'liqni tekshirish (server va baza ishlayaptimi)
app.get("/api/health", async (_req, res) => {
  await prisma.$queryRaw`SELECT 1`;
  res.json({ status: "ok" });
});

// Noto'g'ri parol bilan urinishlar cheklanadi (muvaffaqiyatli kirishlar sanalmaydi)
const loginLimiter = rateLimit({
  windowMs: 15 * 60 * 1000,
  limit: config.loginLimit,
  skipSuccessfulRequests: true,
  standardHeaders: true,
  legacyHeaders: false,
  message: { message: "Juda ko'p urinish. 15 daqiqadan keyin qayta urinib ko'ring" },
});

const email = z.string().trim().toLowerCase().email();

// Login
app.post("/api/login", loginLimiter, async (req, res) => {
  const data = z.object({ email, password: z.string() }).safeParse(req.body);
  if (!data.success) return res.status(400).json({ message: "Ma'lumot noto'g'ri" });

  const user = await prisma.user.findFirst({ where: { email: { equals: data.data.email, mode: "insensitive" } } });
  const ok = user?.isActive && (await bcrypt.compare(data.data.password, user.passwordHash));
  if (!user || !ok) return res.status(401).json({ message: "Email yoki parol xato" });

  const token = jwt.sign({ id: user.id, role: user.role, v: user.tokenVersion }, config.jwtSecret, { expiresIn: "8h" });
  res.json({ token, user: { id: user.id, fullName: user.fullName, role: user.role, avatar: user.avatar } });
});

// Kim kirganini qaytaradi
app.get("/api/me", allow(), async (_req, res) => {
  const user = await prisma.user.findUnique({
    where: { id: res.locals.user.id },
    select: { id: true, fullName: true, email: true, role: true },
  });
  res.json(user);
});

// Yangi foydalanuvchini faqat admin qo'shadi
app.post("/api/users", allow("ADMIN"), async (req, res) => {
  const data = z.object({
    fullName: z.string().trim().min(3),
    email,
    password: z.string().min(8),
    role: z.enum(["ADMIN", "LIBRARIAN", "STUDENT"]),
  }).safeParse(req.body);
  if (!data.success) return res.status(400).json({ message: "Ma'lumot noto'g'ri" });

  const { password, ...rest } = data.data;
  if (await prisma.user.findFirst({ where: { email: { equals: rest.email, mode: "insensitive" } } })) {
    return res.status(409).json({ message: "Bu email band" });
  }
  const user = await prisma.user.create({
    data: { ...rest, passwordHash: await bcrypt.hash(password, 10) },
  });
  res.status(201).json({ id: user.id });
});

// Yuklangan profil va muqova rasmlari (PDF kitoblar bu yerda ochilmaydi, ular faqat token bilan beriladi)
app.use("/avatars", express.static(path.join(config.uploadDir, "avatars")));
app.use("/covers", express.static(path.join(config.uploadDir, "covers")));

app.use("/api", library);
app.use("/api", (_req, res) => res.status(404).json({ message: "Manzil topilmadi" }));

// Production: server frontend'ni ham tarqatadi (WEB_DIR=../frontend/dist)
if (config.webDir) {
  app.use(express.static(config.webDir));
  app.get("/{*splat}", (_req, res) => res.sendFile(path.join(config.webDir, "index.html")));
}

app.use(errorHandler);

const server = app.listen(config.port, () => console.log(`Server: http://localhost:${config.port}`));

// Docker yoki PM2 to'xtatganda ulanishlarni to'g'ri yopish
async function shutdown() {
  server.close();
  await prisma.$disconnect();
  process.exit(0);
}
process.on("SIGTERM", shutdown);
process.on("SIGINT", shutdown);
