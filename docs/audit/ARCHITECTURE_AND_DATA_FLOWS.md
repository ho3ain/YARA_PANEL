# معماری و جریان‌های داده (Architecture & Data Flows) — یارا

نمودارها فقط اجزای کشف‌شده در ریپوها را نشان می‌دهند. هر جا رابطه‌ای اثبات نشده، با خط‌چین و برچسب «تأییدنشده» آمده است. هیچ جزء خیالی برای کامل‌نمایی اضافه نشده است.

## ۱) توپولوژی واقعی سیستم

```mermaid
flowchart LR
  subgraph Clients["کلاینت‌ها"]
    APP["اپ بیمار<br/>Expo/RN — YARA_APP@0ebcafc"]
    PANEL["پنل عملیاتی<br/>React/Vite — YARA_PANEL@8eac7ba"]
    WEB["وب‌سایت بازاریابی<br/>Vite MPA استاتیک — YARA_WEBSITE@4338a51"]
  end
  subgraph API["بک‌اند — YARA_BACKEND@b20b209"]
    NEST["NestJS REST<br/>۳۵۴ متد HTTP · بدون global prefix"]
    GUARD["گارد سراسری + مجوزها<br/>app.module.ts:192"]
    QUEUE["صف/زمان‌بندی<br/>reminder · refill · adherence · notification + DLQ"]
    SWAG["Swagger /api/docs<br/>main.ts — گیت تولیدی نامشخص"]
  end
  PG[("PostgreSQL<br/>TypeORM · ۱۰۳ موجودیت · ۴۵ مایگریشن")]
  REDIS[("Redis<br/>صف/کش — پیکربندی env")]
  EXT1["ارائه‌دهنده پیامک<br/>پیاده‌سازی نشده ✖"]
  EXT2["پوش FCM/APNs<br/>در ریپو اثبات نشده ؟"]
  EXT3["HealthKit / Health Connect<br/>آداپتر در اپ؛ همگام‌سازی تأییدنشده ؟"]

  APP -->|"HTTPS + Bearer JWT<br/>src/lib/api/client.ts"| GUARD
  PANEL -->|"HTTPS + Bearer JWT<br/>src/api/client.js (refresh خودکار)"| GUARD
  GUARD --> NEST
  NEST --> PG
  NEST --> QUEUE
  QUEUE --> REDIS
  NEST -.->|"OTP: فقط تولید+ذخیره<br/>auth.service.ts:228"| EXT1
  QUEUE -.-> EXT2
  APP -.-> EXT3
  WEB -.->|"بدون اتصال به API<br/>فرم‌ها نمایشی"| NEST
```

نکات توپولوژی:
- وب‌سایت کاملاً استاتیک است و هیچ فراخوانی شبکه‌ای به بک‌اند ندارد (`js/main.js` و `js/blog-list.js` بدون fetch/XHR).
- ارتباط اپ و پنل با بک‌اند REST روی JWT است؛ وب‌سوکت/GraphQL در دامنهٔ بررسی‌شده یافت نشد.
- زیرساخت میزبانی (کجا اجرا می‌شوند) در هیچ ریپویی تعریف نشده است — `NOT ACCESSIBLE` در این ممیزی.

## ۲) نقشهٔ API و یکپارچگی

| دامنه | پیشوندهای اصلی بک‌اند | مصرف‌کنندهٔ اپ (`src/lib/api/endpoints`) | مصرف‌کنندهٔ پنل (`src/api`) |
|---|---|---|---|
| هویت | `/auth/*`، `/user/devices`، `/auth/settings` | `auth.ts`، `settings.ts` | `authApi.js` |
| پروفایل | ماژول `userProfile` | `patient.ts`، `caregiver.ts`، `account.ts` | `userProfileApi.js` |
| دارو/یادآور | `/medication/*`، `/reminders`، `/conditions` | `medication.ts`، `reminder.ts` | `medicationApi.js` |
| علائم/اندازه‌گیری/فعالیت | `/measurement/*`، ماژول‌های `symptom`/`activities`/`routine` | `symptom.ts`، `measurement.ts`، `activity.ts` | — (موردی یافت نشد) |
| پیشرفت | `/progress`، `/progress/share-view` | `progress.ts` (+ contract test) | — |
| اتصال | `/connections`، `/connection-requests` | `connection.ts` | `connectionApi.js` |
| نسخه/شارژ | `/pharmacist/*`، `/patient/prescriptions`، `/pharmacy/prescription` | (نمایش نسخه بیمار) | `prescriptionApi.js`، `refillApi.js`، `prescriptionTemplateApi.js` |
| داروخانه | `/pharmacy/*` (۸ کنترلر) | — | `pharmacyApi.js`، `pharmacyStaffApi.js` |
| پزشک | `/doctor/patients` | — | `doctorApi.js` (+ روت‌های پیام) |
| مدیریت | `/admin/*` (users، verifications، organizations، support، notifications، pharmacies، reminders) | — | `adminApi.js`، `notificationAdminApi.js` |
| محتوا | `/content/admin` + خواندن عمومی | `content.ts` (+ contract test) | `contentAdminApi.js`، `contentApi.js` |
| پشتیبانی | `/support/*` | `support.ts` | `supportApi.js` |
| اعلان | `/notifications`، `/notifications/preferences` | `notification.ts` | `notificationApi.js` |
| قرارداد | `openapi/openapi-v1.yaml` (۲۹۱ مسیر) + CI | تست‌های contract | کپی YAML در `openapi/` |

قرارداد خطا یکدست است (`{code, message, status, correlation_id, path, timestamp}` — `AllExceptionsFilter` در `main.ts`) و هدرهای `Idempotency-Key` و `X-Request-Id` در CORS مجاز شمرده شده‌اند.

## ۳) مدل داده (خلاصهٔ روابط اصلی)

```mermaid
erDiagram
  USER ||--o{ USER_SESSION : "سشن‌ها"
  USER ||--o{ USER_DEVICE : "دستگاه‌ها"
  USER ||--o{ VERIFICATION_TOKEN : "OTP/توکن‌ها"
  USER }o--o{ PERMISSION : "از طریق نقش (role-permission)"
  USER ||--o{ PATIENT_MEDICATION : "داروهای بیمار"
  PATIENT_MEDICATION ||--o{ MEDICATION_INTAKE_LOG : "ثبت مصرف"
  USER ||--o{ MEASUREMENT_PLAN : "پلن اندازه‌گیری"
  MEASUREMENT_PLAN ||--o{ MEASUREMENT_RECORD : "رکوردها"
  USER ||--o{ PRESCRIPTION : "نسخه‌ها"
  PRESCRIPTION ||--|{ PRESCRIPTION_ITEM : "اقلام"
  USER }o--o{ CONNECTION : "شبکه مراقبت"
  ORGANIZATION ||--o{ ORGANIZATION_MEMBER : "اعضا"
  USER ||--o{ NOTIFICATION : "اعلان‌ها"
  USER ||--o{ CONSENT_GRANT : "رضایت‌ها"
  USER ||--o{ PROGRESS_SHARE_CODE : "اشتراک گزارش"
```

شواهد: `src/entities/auth/user.entity.ts`، `user-session.entity.ts`، `role-permission.entity.ts`؛ `src/entities/medication/*`؛ `src/entities/measurement/*`؛ `src/entities/prescription/*`؛ `src/modules/connection/entities/*`؛ `src/entities/organization/*`؛ `src/modules/progress/entities/progress-share-code.entity.ts`. مایگریشن‌ها: ۴۵ فایل در `src/migrations` (از `0000000000001-InitBaseline` تا فازهای ۴/۵ یادآور و مجوزها). یکتایی‌های جزئی برای رخدادهای یادآور در مایگریشن‌ها دیده می‌شود (`PartialOccurrenceUniqueIndex`، `FixReminderActiveUniqueIndex`) که نشانهٔ توجه به یکپارچگی داده در سطح DB است.

## ۴) جریان احراز هویت و مجوز

```mermaid
sequenceDiagram
  participant U as کاربر
  participant C as اپ/پنل
  participant A as بک‌اند /auth
  participant DB as PostgreSQL
  U->>C: ورود (رمز عبور)
  C->>A: POST /auth/login
  A->>DB: بررسی کاربر + ساخت سشن
  A-->>C: access + refresh JWT
  C->>A: درخواست‌ها با Bearer
  A->>A: گارد سراسری + دکوریتور مجوز (۱۶۰ کاربرد)
  Note over C,A: پنل: رفرش خودکار هنگام 401 (client.js:114)<br/>اپ: استور سشن + ذخیره امن
  U->>C: ورود بدون رمز (OTP)
  C->>A: POST /auth/phone/request-otp
  A->>DB: تولید+هش+ذخیره کد (۵ دقیقه)
  A-->>C: «کد تولید شد ولی پیامک ارسال نشد» ✖ تحویل پیاده‌سازی نشده
```

نکات امنیتی مشهود: OTP در لاگ چاپ نمی‌شود (فقط شمارهٔ ماسک‌شده — SEC-02)؛ بای‌پس توسعه دوبار گیت شده (`NODE_ENV` + `AUTH_DEV_BYPASS`)؛ در پنل نقش‌ها از پاسخ تأییدشدهٔ `/auth/me` می‌آیند (`guards.jsx:36`) نه از دادهٔ محلی قابل‌دستکاری — ولی مجوز نهایی باید سمت سرور باشد که گارد سراسری و دکوریتورها شاهد آن‌اند.

## ۵) جریان هستهٔ درمان (یادآور تا ثبت مصرف)

```mermaid
sequenceDiagram
  participant P as بیمار (اپ)
  participant API as بک‌اند
  participant SCH as زمان‌بند/صف
  participant DB as PostgreSQL
  P->>API: ساخت پلن دارویی (medication/my/plans)
  API->>DB: ذخیره پلن + تولید رخدادها
  SCH->>DB: ساخت رخدادهای روز (reminderScheduler)
  SCH-->>P: اعلان — مسیر دستگاه تأییدنشده ؟
  P->>API: ثبت مصرف (intake) از صفحه «امروز»
  API->>DB: medication-intake-log + به‌روزرسانی موجودی
  API-->>P: وضعیت روز/پیشرفت
```

نقطهٔ گسست شناخته‌شده فقط حلقهٔ «اعلان روی دستگاه» است؛ بقیهٔ زنجیره در کد کامل و تست‌دار است ولی در این ممیزی زنده اجرا نشد.

## ۶) جریان نسخه و شارژ (پنل ↔ بیمار)

داروساز در پنل نسخه می‌سازد (`pharmacist/prescriptions`) ← بیمار در اپ می‌بیند (`patient/prescriptions`) ← درخواست شارژ (`medication/my/refill-requests`) ← داروخانه در پنل پردازش می‌کند (`pharmacist/refills` + اسکجولر شارژ). چرخهٔ عمر شارژ مایگریشن اختصاصی دارد (`1794000000000-RefillLifecycle`). دادهٔ seed این جریان خالی گزارش شده است (`RR-02`)؛ پس صحنهٔ نمایشی آماده‌ای برای QA وجود ندارد (TASK-009).

## ۷) ناسازگاری‌ها و حلقه‌های گمشدهٔ یافت‌شده

1. **OTP:** فرانت و اندپوینت هست، «تحویل» نیست (FEAT-002).
2. **اعلان دستگاه:** سرور و ترجیحات هست، اثبات تحویل روی دستگاه نیست (FEAT-015).
3. **وب‌سایت ↔ بک‌اند:** هیچ اتصالی نیست؛ فرم‌ها مقصد ندارند (FEAT-032).
4. **Pro:** UI هست، entitlement بک‌اندی نیست (FEAT-030).
5. **OpenAPI ↔ کد:** پوشش کامل ۳۵۴ متد توسط سند ۲۹۱ مسیری اثبات نشده؛ CI وجود دارد ولی خروجی‌اش در این ممیزی دیده نشد (FEAT-033).
6. **گفت‌وگو:** بک‌اند و پنل هست؛ سمت بیمار نامشخص (FEAT-029).
7. سابقهٔ ناسازگاری‌های اصلاح‌شده (قرارداد آیتم علائم، توکن رفرش لاگ‌اوت) نشان می‌دهد ریسک drift بین اپ و بک‌اند واقعی است و تست‌های contract فعلی فقط بخشی از سطح را می‌پوشانند (۲ فایل contract در اپ).

## ۸) قیود معماری شناخته‌شده

- مقدار `EXPO_PUBLIC_API_BASE_URL` در زمان استارت Metro داخل باندل اپ inline می‌شود (`src/config/env.ts`) — تغییر محیط = بیلد/استارت دوباره؛ ذاتاً درست برای Expo ولی در عملیات باید مدیریت شود.
- بک‌اند بدون پیشوند نسخه در URL اجرا می‌شود؛ نسخه‌بندی فعلاً «قراردادی» (OpenAPI V1 + baseline) است نه مسیری.
- زمان‌بندی‌ها (یادآور/شارژ/پایبندی/اعلان/انتشار محتوا) داخل خود سرویس‌اند؛ رفتار چندنمونه‌ای (multi-instance) آن‌ها در این ممیزی بررسی نشد — `UNKNOWN` برای مقیاس افقی.
- اجزای خارج از دسترس: زیرساخت میزبانی، ارائه‌دهنده‌های پیامک/پوش/ایمیل، منبع دادهٔ تداخلات دارویی، حساب‌های فروشگاه اپ. هیچ‌کدام در نمودارها به‌صورت قطعی رسم نشده‌اند.
