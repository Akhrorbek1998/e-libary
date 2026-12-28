import "dotenv/config";
import bcrypt from "bcryptjs";
import { prisma } from "./db.js";

// Production uchun birinchi adminni yaratadi: ADMIN_EMAIL va ADMIN_PASSWORD .env faylidan olinadi
const email = process.env.ADMIN_EMAIL?.trim().toLowerCase();
const password = process.env.ADMIN_PASSWORD;
const fullName = process.env.ADMIN_NAME?.trim() || "Bosh admin";

if (!email || !password || password.length < 10) {
  console.error("XATO: ADMIN_EMAIL va ADMIN_PASSWORD (kamida 10 belgi) ni .env faylida yozing.");
  process.exit(1);
}

const passwordHash = await bcrypt.hash(password, 10);
await prisma.user.upsert({
  where: { email },
  update: { passwordHash, fullName, role: "ADMIN", isActive: true, tokenVersion: { increment: 1 } },
  create: { email, passwordHash, fullName, role: "ADMIN" },
});
console.log(`Admin tayyor: ${email}`);
await prisma.$disconnect();
