import "dotenv/config";
import express from "express";
import cors from "cors";
import bcrypt from "bcryptjs";
import jwt from "jsonwebtoken";
import { z } from "zod";
import { allow } from "./auth.js";
import { prisma } from "./db.js";
import { library } from "./library.js";

const app = express();
app.use(cors({ origin: "http://localhost:5173" }));
app.use(express.json());

// Login
app.post("/api/login", async (req, res) => {
  const data = z.object({ email: z.string().email(), password: z.string() }).safeParse(req.body);
  if (!data.success) return res.status(400).json({ message: "Ma'lumot noto'g'ri" });

  const user = await prisma.user.findUnique({ where: { email: data.data.email } });
  const ok = user?.isActive && (await bcrypt.compare(data.data.password, user.passwordHash));
  if (!user || !ok) return res.status(401).json({ message: "Email yoki parol xato" });

  const token = jwt.sign({ id: user.id, role: user.role, v: user.tokenVersion }, process.env.JWT_SECRET!, { expiresIn: "8h" });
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
    fullName: z.string().min(3),
    email: z.string().email(),
    password: z.string().min(8),
    role: z.enum(["ADMIN", "LIBRARIAN", "STUDENT"]),
  }).safeParse(req.body);
  if (!data.success) return res.status(400).json({ message: "Ma'lumot noto'g'ri" });

  const { password, ...rest } = data.data;
  if (await prisma.user.findUnique({ where: { email: rest.email } })) {
    return res.status(409).json({ message: "Bu email band" });
  }
  const user = await prisma.user.create({
    data: { ...rest, passwordHash: await bcrypt.hash(password, 10) },
  });
  res.status(201).json({ id: user.id });
});

app.use("/avatars", express.static("uploads/avatars"));

app.use("/covers", express.static("uploads/covers"));

app.use("/api", library);

app.listen(4000, () => console.log("Server: http://localhost:4000"));
