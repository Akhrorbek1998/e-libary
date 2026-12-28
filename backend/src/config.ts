import "dotenv/config";
import path from "node:path";

// Barcha sozlamalar .env faylidan o'qiladi
export const config = {
  port: Number(process.env.PORT ?? 4000),
  jwtSecret: process.env.JWT_SECRET ?? "",
  // Bir nechta manzil vergul bilan: http://localhost:5173,https://kutubxona.uz
  corsOrigins: (process.env.CORS_ORIGIN ?? "http://localhost:5173").split(",").map((s) => s.trim()),
  uploadDir: path.resolve(process.env.UPLOAD_DIR ?? "uploads"),
  // Bo'sh bo'lmasa, server frontend (dist) papkasini ham tarqatadi
  webDir: process.env.WEB_DIR ? path.resolve(process.env.WEB_DIR) : "",
  // 15 daqiqada bitta IP'dan noto'g'ri kirish urinishlari soni
  loginLimit: Number(process.env.LOGIN_LIMIT ?? 20),
  // Nginx kabi proksi orqasida ishlaganda 1 qiling
  trustProxy: Number(process.env.TRUST_PROXY ?? 0),
  production: process.env.NODE_ENV === "production",
};

if (config.jwtSecret.length < 16) {
  console.error("XATO: .env faylida JWT_SECRET kamida 16 belgidan iborat bo'lishi kerak.");
  process.exit(1);
}
