# UniKutubxona — universitet elektron kutubxonasi

## Imkoniyatlar
- 3 ta rol: admin, kutubxonachi, talaba
- Katalog, qidiruv va kategoriya filtri
- Kitob va bosma nusxalar hisobi
- Kitob berish va qaytarish (ko'pi bilan 3 ta, 14 kunga)
- Admin panel: foydalanuvchi qo'shish va bloklash
- Qorong'i va yorug' rejim

## Texnologiyalar
- Frontend: React, TypeScript, Vite, Tailwind CSS, React Router, Axios, Motion
- Backend: Node.js, Express, TypeScript, Zod, JWT, bcrypt
- Baza: PostgreSQL, Prisma

## Ishga tushirish
`backend/.env` faylini yarating:

```
DATABASE_URL="postgresql://postgres:PAROL@localhost:5432/elibrary"
JWT_SECRET="uzun_maxfiy_matn"
```

Backend:

```bash
cd backend
npm install
npx prisma migrate dev
npx tsx src/seed.ts
npx tsx src/books.ts
npx tsx watch src/index.ts
```

Frontend (boshqa terminalda):

```bash
cd frontend
npm install
npm run dev
```

Sayt manzili: http://localhost:5173

## Demo hisoblar
| Rol | Email | Parol |
|---|---|---|
| Admin | admin@uni.uz | Admin12345 |
| Kutubxonachi | kutubxona@uni.uz | Kutubxona12345 |
| Talaba | muhammad@uni.uz | Muhammad12345 |
