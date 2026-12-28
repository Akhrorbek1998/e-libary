import "dotenv/config";
import bcrypt from "bcryptjs";
import { prisma } from "./db.js";

// Demo skript: faqat test muhiti uchun (production'da ma'lum parollar bilan hisob yaratilmasligi kerak)
if (process.env.NODE_ENV === "production" && !process.env.ALLOW_DEMO) {
  console.error("Bu skript faqat test muhiti uchun. Production'da ishlatilmaydi.");
  process.exit(1);
}

// Demo hisoblar: har rol uchun bittadan
const users = [
  { fullName: "Bosh admin", email: "admin@uni.uz", password: "Admin12345", role: "ADMIN" },
  { fullName: "Kutubxonachi", email: "kutubxona@uni.uz", password: "Kutubxona12345", role: "LIBRARIAN" },
  { fullName: "Muhammad", email: "muhammad@uni.uz", password: "Muhammad12345", role: "STUDENT" },
] as const;

for (const { password, ...user } of users) {
  const passwordHash = await bcrypt.hash(password, 10);
  // Hisob bor bo'lsa yangilaydi, yo'q bo'lsa yaratadi
  await prisma.user.upsert({
    where: { email: user.email },
    update: { ...user, passwordHash, isActive: true },
    create: { ...user, passwordHash },
  });
  console.log("Tayyor:", user.email, user.role);
}
await prisma.$disconnect();
