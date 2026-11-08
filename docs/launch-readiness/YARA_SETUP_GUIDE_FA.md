# راهنمای راه‌اندازی یارا روی لپ‌تاپ دیگر (بک‌اند + اپ)

وضعیت انتشار (۲۰۲۶-۱۱-۰۴): هر سه repo روی `main` پوش و up-to-date هستند:
`YARA_BACKEND@ddb2284` • `YARA_APP@b3838bf` • `YARA_PANEL@375419f`

---

## ۰) پیش‌نیازهای مشترک (یک بار روی لپ‌تاپ)

| ابزار | نسخه | چرا |
|---|---|---|
| Git | هر نسخهٔ جدید | کلون repoها |
| Node.js | **۲۰ یا بالاتر** (پروژه با 20.20.2 تست شده) | بک‌اند (NestJS) + اپ (Expo 57) |
| PostgreSQL | **17** (نسخهٔ verified بک‌اند) | دیتابیس اصلی |
| Redis | ۶+ | صف/ورکر اعلان بک‌اند (بدون آن بوت کامل نیست) |

ساده‌ترین راه برای PostgreSQL و Redis روی هر سیستم‌عاملی، Docker است:

```bash
docker run -d --name yara-pg -e POSTGRES_PASSWORD=yara_local_pw -p 5432:5432 postgres:17
docker run -d --name yara-redis -p 6379:6379 redis:7
```

(اگر Docker ندارید: PostgreSQL را از postgresql.org و Redis را روی مک با `brew install redis`، روی لینوکس با مدیر بسته، و روی ویندوز از طریق WSL2 یا Memurai بگیرید. روی ویندوز برای خود پروژه‌ها هم Git Bash یا WSL2 راحت‌تر است.)

بعد دیتابیس و کاربر را بسازید:

```bash
psql -h localhost -U postgres -c "CREATE USER yara WITH PASSWORD 'yara_local_pw' SUPERUSER;"
psql -h localhost -U postgres -c "CREATE DATABASE salamat_application OWNER yara;"
```

---

## ۱) بک‌اند — `YARA_BACKEND`

```bash
git clone https://github.com/ho3ain/YARA_BACKEND.git
cd YARA_BACKEND
npm ci
cp .env.example .env
```

حالا فایل `.env` را باز کنید و حداقل این‌ها را پر کنید (خود فایل برای هر متغیر توضیح دارد؛ بقیه پیش‌فرض‌های توسعه کافی است):

```dotenv
NODE_ENV=development
PORT=3000
DB_HOST=localhost
DB_PORT=5432
DB_USERNAME=yara
DB_PASSWORD=yara_local_pw
DB_NAME=salamat_application
REDIS_HOST=localhost
REDIS_PORT=6379
JWT_ACCESS_SECRET=<خروجی دستور زیر>
JWT_REFRESH_SECRET=<یک مقدار متفاوت دیگر>
MEDICAL_DATA_KEY=<خروجی دستور hex زیر>
CORS_ORIGINS=http://localhost:3001
```

ساخت سکرت‌ها:

```bash
node -e "console.log(require('crypto').randomBytes(48).toString('base64url'))"   # برای هر JWT یک بار جدا
node -e "console.log(require('crypto').randomBytes(32).toString('hex'))"          # MEDICAL_DATA_KEY (دقیقاً ۶۴ کاراکتر hex)
```

نکته‌ها:
- `.env` داخل git نیست و نباید کامیت شود.
- برای دیدن کد OTP هنگام لاگین در محیط لوکال (چون `SMS_PROVIDER=none` است)، در `.env` بگذارید: `AUTH_OTP_CONSOLE=true` — کد در کنسول سرور چاپ می‌شود.
- اگر موقع بوت خطای «… environment variable is not defined» گرفتید، یعنی یک سکرت REQUIRED دیگر خالی است؛ پیام خطا اسمش را می‌گوید، از `.env.example` همان را پر کنید.

سپس ساخت اسکیمای دیتابیس و اجرا:

```bash
npm run migration:run     # همهٔ مایگریشن‌ها از صفر تا آخرین (شامل Care Circle)
npm run start:dev         # سرور روی http://localhost:3000 (بدون پیشوند /api)
```

بررسی سلامت: Swagger روی `http://localhost:3000/api/docs`.

دستورهای مفید دیگر:

```bash
npm run build            # بیلد production
npm run start:prod       # اجرای بیلد (node dist/src/main.js)
npm test                 # تست‌های واحد
npm run test:e2e         # تست‌های e2e (نیازمند PostgreSQL/Redis و متغیرهای محیط تست؛
                         #  سوئیت‌های Care Circle با RUN_CARE_CIRCLE_E2E=1 و DB_NAME=yara_care_test* فعال می‌شوند)
```

---

## ۲) اپ موبایل — `YARA_APP`

```bash
git clone https://github.com/ho3ain/YARA_APP.git
cd YARA_APP
npm ci            # اسکریپت postinstall پروژه خودکار اجرا می‌شود
```

### آدرس بک‌اند را به اپ بگویید (مهم‌ترین قدم)

اپ آدرس API را از متغیر `EXPO_PUBLIC_API_BASE_URL` می‌خواند؛ اگر نباشد به `http://localhost:3000` برمی‌گردد (فقط برای وب/امولاتور روی همان ماشین).

- روی گوشی واقعی (Expo Go): آی‌پی لپ‌تاپ در شبکهٔ وای‌فای را پیدا کنید (`ipconfig` در ویندوز / `ifconfig` در مک و لینوکس) و هنگام اجرا بدهید:

```bash
# مک/لینوکس (Git Bash در ویندوز هم همین)
EXPO_PUBLIC_API_BASE_URL=http://192.168.1.20:3000 npx expo start
```

(به‌جای `192.168.1.20` آی‌پی واقعی لپ‌تاپ‌تان.) گوشی و لپ‌تاپ باید روی یک وای‌فای باشند و فایروال لپ‌تاپ پورت‌های 3000 و 8081 را نبندد.

- امولاتور اندروید روی همان لپ‌تاپ: `http://10.0.2.2:3000` یا `adb reverse tcp:3000 tcp:3000` و همان localhost.
- وب: پیش‌فرض localhost کافی است.

### اجرا

```bash
npx expo start        # QR را با Expo Go (اندروید/iOS) اسکن کنید
# یا:
npm run android       # نیازمند Android Studio + SDK و یک امولاتور/گوشی وصل
npm run ios           # فقط روی مک با Xcode
```

دستورهای بررسی کیفیت (همان‌هایی که در CI ذهنی پروژه استفاده شد):

```bash
npm run typecheck     # tsc --noEmit
npm test              # jest
npm run lint:ui       # گاردریل دیزاین سیستم
```

لاگین تست: با همان شماره‌ای که در بک‌اند با `AUTH_OTP_CONSOLE=true` کدش در کنسول سرور چاپ می‌شود وارد شوید؛ برای ساخت حساب/پروفایل، فلوی آنبوردینگ خود اپ را طی کنید.

---

## ۳) پنل وب — `YARA_PANEL` (اختیاری)

```bash
git clone https://github.com/ho3ain/YARA_PANEL.git
cd YARA_PANEL
npm ci
npm run dev
```

آدرس API پنل را از فایل `.env` خودش (اگر هست) با بک‌اند لوکال هماهنگ کنید؛ `CORS_ORIGINS` بک‌اند باید آدرس پنل (پیش‌فرض `http://localhost:3001`) را داشته باشد وگرنه مرورگر عمداً رد می‌شود (fail-closed).

---

## چک‌لیست بالا آمدن سالم

1. `docker ps` → هر دو کانتینر pg و redis بالا.
2. بک‌اند: `npm run migration:run` بدون خطا تمام شود → `npm run start:dev` → باز شدن `localhost:3000/api/docs`.
3. اپ: `npx expo start` با `EXPO_PUBLIC_API_BASE_URL` درست → لاگین با OTP کنسول → صفحهٔ امروز لود شود.
4. اگر اپ به سرور وصل نشد: ترتیب بررسی = آی‌پی/پورت درست، هم‌وای‌فای بودن، فایروال، و در وب `CORS_ORIGINS`.

> نکتهٔ امنیتی: توکن گیت‌هابی که قبلاً در گفتگو فرستاده شده را Revoke کنید؛ برای کلون/پوش روی لپ‌تاپ جدید از GitHub CLI (`gh auth login`) یا یک توکن تازه استفاده کنید و هیچ سکرتی را داخل repo کامیت نکنید.
