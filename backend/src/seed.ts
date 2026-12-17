import "dotenv/config";
import bcrypt from "bcryptjs";
import { PrismaClient } from "@prisma/client";

const prisma = new PrismaClient();

// Birinchi adminni yaratadi
await prisma.user.upsert({
  where: { email: "admin@uni.uz" },
  update: {},
  create: {
    fullName: "Bosh admin",
    email: "admin@uni.uz",
    passwordHash: await bcrypt.hash("Admin12345", 10),
    role: "ADMIN",
  },
});
console.log("Admin tayyor");
await prisma.$disconnect();
