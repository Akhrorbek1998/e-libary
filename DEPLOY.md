# UniKutubxona: serverga joylash qo'llanmasi

Bu qo'llanma loyihani **Ubuntu serverga (VPS)** Docker bilan joylashni ko'rsatadi. Natijada sayt HTTPS bilan, o'z domeningizda ishlaydi, baza va yuklangan fayllar server qayta ishga tushsa ham saqlanadi.

## 0. Nimalar o'zgardi (test paytida topilgan kamchiliklar)

| Kamchilik | Tuzatish |
|---|---|
| Email katta-kichik harfga sezgir edi (`Admin@uni.uz` kirmasdi) | Emaillar kichik harfga o'tkaziladi, qidiruv harfga sezgir emas |
| Barcha xatolar 400 qaytarardi, server xatolari yashirinardi | To'g'ri kodlar: 400, 404, 409, 413, 500 (`errors.ts`) |
| Parolni cheksiz marta taxmin qilish mumkin edi | Login urinishlari cheklangan: 15 daqiqada 20 ta noto'g'ri urinish |
| `JWT_SECRET` bo'lmasa ham server ishlardi | Kalit yo'q yoki qisqa bo'lsa, server ishga tushmaydi |
| Sozlamalar kodga qotirilgan edi (port, CORS, fayl papkasi) | Hammasi `.env` orqali (`config.ts`) |
| Frontend manzili `localhost:4000` ga qotirilgan edi | Production'da bir xil manzil ishlatiladi |
| Token tugasa yoki foydalanuvchi bloklansa, faqat Katalog login'ga qaytarardi | Har qanday sahifadan login'ga qaytariladi |
| Noma'lum manzilda bo'sh sahifa chiqardi | Bosh sahifaga yo'naltiriladi |
| Bitta JS fayl 935 KB edi | 449 KB, grafiklar faqat Statistika sahifasida yuklanadi |
| Demo parollar production'da ishlatilishi mumkin edi | `seed.ts` production'da bloklangan, admin `create-admin` bilan yaratiladi |
| Xavfsizlik sarlavhalari yo'q edi | `helmet` qo'shildi, `/api/health` qo'shildi |

## 1. Kompyuteringizda tayyorlash

**1.1.** `kutubxona-deploy` papkasidagi fayllarni loyihangizga **shu yo'llar bo'yicha** ko'chiring (bor fayllar almashtiriladi):

```
Dockerfile, docker-compose.yml, Caddyfile, .env.example, .dockerignore   -> loyihaning asosiy papkasi
backend/src/*.ts                                                       -> backend/src/
backend/tsconfig.build.json                                            -> backend/
frontend/src/App.tsx, api.ts                                           -> frontend/src/
frontend/.env.production                                               -> frontend/
```

`index.ts` ni almashtirsangiz bo'ladi: unda sizning avvalgi qo'lda o'zgartirishlaringiz (rasm va muqova manzillari, `tokenVersion`) allaqachon bor.

**1.2.** `backend` papkasida ikkita kutubxona o'rnating va skriptlarni qo'shing:

```bash
cd backend
npm i express-rate-limit helmet
npm pkg set scripts.build="tsc -p tsconfig.build.json" scripts.start="node dist/index.js" scripts.create-admin="tsx src/create-admin.ts" scripts.migrate="prisma migrate deploy"
cd ..
```

**1.3.** Asosiy papkadagi `.gitignore` fayliga shu qatorlar bor-yo'qligini tekshiring (bo'lmasa qo'shing):

```
node_modules
.env
dist
uploads
```

**1.4.** Mahalliy tekshiruv (hammasi avvalgidek ishlashi kerak):

```bash
npm run dev
```

Server `JWT_SECRET` yo'q yoki qisqa degan xato bersa, `backend/.env` fayliga kamida 16 belgili `JWT_SECRET="..."` qatorini yozing.

**1.5.** `backend/prisma/migrations` papkasi borligini tekshiring. U GitHub'da ham bo'lishi shart, chunki server bazani shu fayllar orqali yaratadi. Keyin yuklang:

```bash
git add . && git commit -m "Serverga joylashga tayyorlash" && git push
```

## 2. Serverni tayyorlash

Ubuntu 22.04 yoki 24.04 server kerak (kamida 1 GB xotira, 2 GB tavsiya etiladi). Serverga SSH orqali kiring:

```bash
curl -fsSL https://get.docker.com | sh
sudo ufw allow OpenSSH && sudo ufw allow 80 && sudo ufw allow 443 && sudo ufw enable
```

**Domen bo'lsa:** domeningizning `A` yozuvini server IP manziliga yo'naltiring (DNS yangilanishi bir necha daqiqadan bir necha soatgacha davom etadi).

## 3. Loyihani yuklash va sozlash

```bash
git clone https://github.com/Akhrorbek1998/e-libary.git
cd e-libary
cp .env.example .env
nano .env
```

`.env` faylida to'ldiring:
- `POSTGRES_PASSWORD`: kuchli parol (faqat harf va raqam);
- `JWT_SECRET`: `openssl rand -hex 32` buyrug'i bergan matn;
- `DOMAIN`: masalan `kutubxona.universitet.uz` (domen bo'lmasa, shu qatorni o'chiring, sayt `http://SERVER_IP` da ishlaydi);
- `ADMIN_EMAIL`, `ADMIN_PASSWORD` (kamida 10 belgi), `ADMIN_NAME`.

## 4. Ishga tushirish

```bash
docker compose up -d --build
docker compose logs -f app
```

Birinchi yig'ish 3-5 daqiqa oladi. Loglarda `Server: http://localhost:4000` chiqsa, tayyor (`Ctrl + C` bilan loglardan chiqing, server ishlashda davom etadi). Baza jadvallari avtomatik yaratiladi.

Birinchi administratorni yarating:

```bash
docker compose exec app npm run create-admin
```

Brauzerda `https://sizning-domeningiz` ni oching va shu admin bilan kiring. Tekshirish: `https://sizning-domeningiz/api/health` manzili `{"status":"ok"}` qaytarishi kerak.

**Muhim:** `seed` va `books` skriptlari (demo parollar) production'da ataylab bloklangan. Foydalanuvchi va kitoblarni **Admin** va **Panel** sahifalari orqali qo'shing.

## 5. Yangilash

Kodni o'zgartirib GitHub'ga yuklagandan keyin, serverda:

```bash
cd e-libary && git pull && docker compose up -d --build
```

Baza va yuklangan fayllar saqlanib qoladi. Baza o'zgargan bo'lsa (yangi migratsiya), u ishga tushishda avtomatik qo'llanadi.

## 6. Zaxira nusxa (haftada kamida bir marta)

```bash
# Baza
docker compose exec -T db pg_dump -U elibrary elibrary > zaxira-$(date +%F).sql
# Yuklangan PDF, muqova va rasmlar
docker run --rm -v e-libary_uploads:/data -v $(pwd):/backup alpine tar czf /backup/uploads-$(date +%F).tar.gz -C /data .
```

Zaxirani serverning o'zida emas, **boshqa joyda** saqlang. Bazani tiklash: `docker compose exec -T db psql -U elibrary elibrary < zaxira.sql`.

## 7. Docker'siz variant (qisqacha)

Node.js 22, PostgreSQL 16 va Nginx o'rnatilgan serverda:

```bash
cd frontend && npm ci && npm run build && cd ..
cd backend && npm ci && npx prisma generate && npm run build
npx prisma migrate deploy
ADMIN_EMAIL=admin@universitet.uz ADMIN_PASSWORD="KuchliParol2026" npm run create-admin
sudo npm i -g pm2 && NODE_ENV=production WEB_DIR=../frontend/dist UPLOAD_DIR=/var/lib/kutubxona/uploads TRUST_PROXY=1 pm2 start dist/index.js --name kutubxona
pm2 save && pm2 startup
```

`backend/.env` ichida `DATABASE_URL` va `JWT_SECRET` bo'lishi kerak. Nginx'da `proxy_pass http://127.0.0.1:4000;` va `client_max_body_size 25m;` yozing, HTTPS uchun `certbot --nginx` ishlating.

## 8. Xavfsizlik ro'yxati

- [ ] `.env` GitHub'da **yo'q** (`git ls-files | grep .env` hech narsa chiqarmasligi kerak)
- [ ] Demo hisoblar (`admin@uni.uz` va boshqalar) serverda **yaratilmagan**
- [ ] Domen bo'lsa, sayt HTTPS bilan ochiladi
- [ ] SSH uchun parol o'rniga kalit ishlating, `ufw` yoqilgan
- [ ] Zaxira nusxa jadvali tuzilgan
- [ ] Ma'lumotlar bazasi porti (5432) tashqariga ochilmagan (`docker-compose.yml` da ochilmagan)

## 9. Cheklovlar (bilib qo'ying)

- Token brauzer xotirasida (`localStorage`) saqlanadi va 8 soat amal qiladi. Refresh token yo'q.
- Profil va muqova rasmlari tasodifiy nomli, lekin **ochiq manzilda** turadi. PDF kitoblar esa faqat token bilan ochiladi.
- Login urinishlari IP bo'yicha cheklanadi. Universitet ichida hamma bitta IP'dan kirsa, `.env` da `LOGIN_LIMIT=60` kabi qiymat qo'ying.
- Email yoki bildirishnoma yuborish yo'q.

## 10. Muammolar

| Belgi | Sabab va yechim |
|---|---|
| Server ishga tushmaydi, `JWT_SECRET` haqida xato | `.env` da `JWT_SECRET` yo'q yoki 16 belgidan qisqa |
| `docker compose up` `POSTGRES_PASSWORD ni .env faylida yozing` deydi | `.env` fayli yaratilmagan yoki qator bo'sh |
| Sayt ochilmaydi, HTTPS sertifikat chiqmayapti | DNS hali yangilanmagan yoki 80/443 portlar yopiq. `docker compose logs caddy` ni ko'ring |
| PDF yuklanmaydi (413) | Fayl 20 MB dan katta yoki Nginx'da `client_max_body_size` kichik |
| Hamma "Juda ko'p urinish" xabarini oladi | `TRUST_PROXY=1` yo'q (hamma bitta IP bo'lib ko'rinyapti) yoki `LOGIN_LIMIT` kichik |
| `prisma migrate deploy` xatosi | `backend/prisma/migrations` papkasi GitHub'ga yuklanmagan |

## 11. Testlarni o'zingiz ishga tushirish (ixtiyoriy)

Avtomatik testlar `backend/test/api.test.mjs` (159 ta API tekshiruvi) va `frontend/test/pages.test.tsx` (18 ta sahifa tekshiruvi) fayllarida. Ularni ishga tushirish uchun alohida **test bazasi**, ishlayotgan server va `npm i -D pg` (backend), `npm i -D vitest jsdom @testing-library/react @testing-library/dom` (frontend) kerak. Testlar bazaga ma'lumot yozadi, shuning uchun ularni **hech qachon haqiqiy baza yoki serverga qarshi ishga tushirmang**.
