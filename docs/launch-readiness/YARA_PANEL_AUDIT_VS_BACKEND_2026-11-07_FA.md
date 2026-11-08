# ممیزی دقیق `YARA_PANEL` در برابر بکاند فریزشدهٔ یارا

**تاریخ:** ۷ نوامبر ۲۰۲۶ (Asia/Tehran)
**مبنای ممیزی:** کد واقعی سه ریپازیتوری، بدون اجرای سرور و بدون حدس
**فایل مکمل:** `YARA_APP_AUDIT_VS_BACKEND_2026-11-07_FA.md`

| ریپو | HEAD | Working Tree | توضیح |
|---|---|---|---|
| `YARA_BACKEND` | `a9b1f70ccef4daf53402d6b230908d1590e514a6` | ۰ ردیف | ۴۲۸ مسیر / ۵۱۶ عملیات، ۷۳ Migration، ۱۹ جدول `consultation_commerce`، ۱۰ Policy نسخهدار `owner_frozen` |
| `YARA_PANEL` | `375419f65fa9990d72cab5458e42e6eed8357276` | ۰ ردیف | موضوع این گزارش |
| `YARA_APP` | `dc3977ec4ffb09cc33e6f1971281779264e7db0b` | ۰ ردیف | در فایل جداگانه بررسی شد |
| `YARA_WEBSITE` | `1eee38b3cf42539bdf062cde8d3a1aca4b168762` | ۰ ردیف | خارج از قرارداد عملیاتی؛ تغییری لازم ندارد |

> **کار انجامشده:** فقط خواندن کد و تولید این دو گزارش در ریشهٔ Workspace. **هیچ فایلی داخل ریپازیتوریها تغییر نکرده، هیچ Commit / Push / Merge / Deploy / Migrationـای انجام نشده است.** سند قدیمی `FRONTEND_UX_GAP_ANALYSIS_FA.md` (۲۰۲۶-۱۱-۰۴) بهعنوان مرجع تاریخی خوانده و ادعاهایش با HEAD فعلی راستیآزمایی شد (بخش ۵).

---

## ۰. قاعدهٔ «بدون حدسیات»

1. تمام اعداد، مسیرها، فیلدها و نقشها از `YARA_BACKEND/openapi/openapi-v1.yaml`، کنترلرها، DTOها، سرویسها، Migrationها یا اسکن مستقیم `YARA_PANEL/src` استخراج شدهاند. روش در بخش ۲.
2. **هیچ قیمت، سهم، تعرفه، متن حقوقی، آستانهٔ هشدار، نام پلن، PSP، Scanner، Stack یا تصمیم انتشاری جعل نشد.** مقادیر `null` / `false` / `NOT_TESTED` / `blocked` عیناً نقل شدهاند.
3. **نام صفحات و کامپوننتهای بخش ۶ برچسب مهندسی پیشنهادی** برگرفته از نام مسیرهای API و قرارداد route فعلی پنل است؛ تصمیم محصول/طراحی نیست. قطعیها عبارتاند از: وجود API، Method، DTO، نقش، Permission، فیلدهای پاسخ و گیت fail-closed.
4. هیچ صفحهای برای قابلیت 501 / بدون API / `enabled=false` ساخته نمیشود؛ فهرست ممنوعات در بخش ۸.
5. هرجا بکاند پیشنیاز ناقص دارد (مهمترین: seed نشدن مجوز ادمین کامرس، نبود route فایل برای داروساز)، **بهعنوان پیشنیاز بکاند ثبت شده** و در پنل شبیهسازی نشده است.

---

## ۱. وضعیت واقعی `YARA_PANEL` امروز

| محور | مقدار دقیق | محل |
|---|---|---|
| نام پکیج / نسخه | `pharmacist-panel@0.1.0` | `package.json` |
| استک | React `^18.2` + Vite `^7.3.7` + `react-router-dom@7` + MUI `5.18.0` + `@mui/x-data-grid@6` + `@tanstack/react-query@5` + `axios@1.16` + `react-hook-form` + `yup` + `zustand` + `notistack` + `dayjs` | `package.json` |
| تعداد فایلهای `src` | **۱۸۱** | `find` |
| تستهای واحد | **۶۲** فایل `*.test.js/jsx` | `find` |
| تستهای E2E | **۴** فایل Playwright: `01-support-agent`, `02-pharmacy-refill`, `03-doctor-patients`, `04-admin-audit` | `browser/` |
| اسکریپتها | `start`/`dev`, `build` (با `verify-build-env`), `preview`, `test:ci` (Jest), `lint`, `test:browser` | `package.json` |
| رجیستری API | `src/api/endpoints.js` — **۱۳۸ عملیات یکتا**، همگی عیناً در OpenAPI بکاند موجود | بخش ۲ |
| ماژولهای API | ۲۲ فایل: `adminApi, authApi, client, connectionApi, contentAdminApi, contentApi, diagnostics, doctorApi, endpoints, hooks, http, medicationApi, notificationAdminApi, notificationApi, pharmacyApi, pharmacyStaffApi, prescriptionApi, prescriptionTemplateApi, refillApi, supportApi, types, userProfileApi` | `src/api/` |
| اسنپشات قرارداد | **اسنپشات `openapi/openapi-v1.yaml` داخل پنل = ۲۹۱ مسیر** در برابر **۴۲۸ مسیر بکاند** | `apiContract.test.js` |
| طراحی | `src/theme.js` (RTL-first، Estedad self-hosted، پالت deep-teal، semantic slots)، `src/app/DesignSystemProvider.jsx` (MUI + stylis-plugin-rtl)، `docs/design-system/tokens.json` | — |

### ۱.۱ معماری: یک اپ عملیات، چهار Workspace

`src/auth/access.js` → `WORKSPACES`:

| key | path | نقشها | برچسب |
|---|---|---|---|
| `admin` | `/admin` | `admin`, `super_admin` | مدیریت پلتفرم |
| `support` | `/support` | `support`, `super_admin` | پشتیبانی |
| `pharmacy` | `/pharmacy` | `pharmacist`, `super_admin` | داروخانه |
| `doctor` | `/doctor` | `doctor`, `super_admin` | پزشک |

- `src/router/index.jsx`: یک `<OperationsShell />` محافظتشده با `RequireAuth` و چهار خانوادهٔ route.
- `RequireRole` نقش و `RequirePermission` کدهای مجوز را **فقط بهعنوان UX / defense-in-depth** چک میکند؛ `src/router/guards.jsx` صریحاً مینویسد «backend stays the sole authority».
- `OperationsShell.jsx` دارای `SEGMENT_LABELS` است و `OperationsShell.test.jsx` ثابت میکند «هیچ تکهٔ مسیر انگلیسی خام در breadcrumb دیده نشود» ⇒ **هر segment استاتیک جدید باید برچسب فارسی بگیرد**.
- `Sidebar.jsx` منوی هر workspace را بر اساس `workspacesForRole` میسازد و `importsAndRoutes.test.js` ثابت میکند **هر `path` منو حتماً `<Route>` متناظر داشته باشد**.

### ۱.۲ فهرست کامل Routeها و صفحات موجود

| Workspace | Route | صفحه | گارد |
|---|---|---|---|
| عمومی | `/login`, `/register`, `/reset-password` | `LoginPage`, `RegisterPage`, `ResetPasswordPage` | — |
| مشترک | `/help`, `/account/password`, `/` | `HelpPage`, `ChangePasswordPage`, `HomeRedirect` | `RequireAuth` |
| ادمین | `/admin` | `AdminOverviewPage` | `admin.overview.read` |
| ادمین | `/admin/users`, `/admin/users/:userId` | `AdminUsersPage`, `AdminUserDetailPage` | `users.read` |
| ادمین | `/admin/content`, `/admin/content/new`, `/admin/content/articles/:id` | `AdminArticlesPage`, `AdminArticleDetailPage` | فقط نقش |
| ادمین | `/admin/content/{taxonomy,segments,journeys,campaigns}` | ۴ صفحه | فقط نقش |
| ادمین | `/admin/notifications` | `AdminNotificationsPage` | فقط نقش |
| ادمین | `/admin/analytics` | `AdminAnalyticsPage` | `admin.overview.read` |
| ادمین | `/admin/audit` | `AuditCenterPage` | `audit.read` |
| ادمین | `/admin/organizations` | `AdminRostersPage` | `orgs.read` |
| ادمین | `/admin/support` | `SupportAdminPage` | `support.category.manage` |
| ادمین | `/admin/verifications` | `AdminVerificationQueuePage` | `org.verify` |
| پشتیبانی | `/support`, `/support/tickets`, `/support/tickets/:ticketId`, `/support/faq` | `WorkspaceLanding`, `SupportInboxPage`, `TicketDetailPage`, `FaqPage` | نقش `support` |
| پزشک | `/doctor`, `/doctor/messages`, `/doctor/messages/:conversationId`, `/doctor/patients`, `/doctor/patients/:id`, `/doctor/profile` | ۶ صفحه | نقش + `doctor.conversation.read` / `doctor.patients.view` |
| داروخانه | `/pharmacy` | `PharmacistDashboard` | نقش `pharmacy` |
| داروخانه | `/pharmacy/prescriptions`, `/create`, `/:id`, `/pharmacy/prescription-templates` | ۴ صفحه | نقش |
| داروخانه | `/pharmacy/refill-requests` | `RefillRequestsPage` | نقش |
| داروخانه | `/pharmacy/connections` | `PharmacyConnectionsPage` | نقش |
| داروخانه | `/pharmacy/pharmacy-profile`, `/pharmacy/staff`, `/pharmacy/user-profile` | ۳ صفحه | نقش |
| خطا/لگاسی | `/403`, `*`, و ۷ Redirect قدیمی | `ForbiddenPage`, `NotFoundPage` | — |

**منوی فعلی Sidebar:** ادمین ۱۳ آیتم، داروخانه ۹، پشتیبانی ۳، پزشک ۴ (+ «راهنما» در همه). **هیچ آیتمی با برچسب «مشاوره»، «کامرس»، «Pro»، «کیف پول»، «تسویه»، «سیاست»، «حوادث» یا «مرکز عملیات» وجود ندارد.**

### ۱.۳ جستوجوی مستقیم

| عبارت | نتیجه در `YARA_PANEL/src` |
|---|---|
| `مشاوره` | **۱ فایل**: `pages/Dashboard/PharmacistDashboard.test.jsx` — صرفاً `expect(queryByText(/Consultation/i)).not.toBeInTheDocument()` و کامنت «NO consultations section» |
| `consultation-commerce`, `service-cases`, `service-catalog`, `pharmacist-services`, `checkout`, `entitlements`, `wallet`, `settlement`, `incident`, `pro_plan` | **۰ فایل** |

**نتیجهٔ قطعی:** پنل عمداً فاقد هرگونه سطح مشاوره/درآمد/عملیات جدید است؛ حتی یک کلاینت، route، منو یا رشتهٔ UI برای آن نیست.

### ۱.۴ لایهٔ HTTP و خطا

- `src/api/client.js`: `baseURL = API_URL` (`VITE_API_URL`)، هدر `X-Request-Id`، refresh تکپرواز و دقیقاً **یکبار**، `sessionExpired()`، نرمالسازی `{code,status,message,details,correlation_id,path,raw}`.
- `src/api/endpoints.js`: تکمنبع اعلام مسیرها؛ `src/api/__tests__/apiContract.test.js` تمام اعضا را با **اسنپشات داخلی پنل** مقایسه میکند و همچنین «هیچ فراخوانی HTTP خام خارج از رجیستری» را assert مینماید.
- `src/api/hooks.js`: هوکهای React Query / Mutation برای دامنههای فعلی (نسخه، قالبها، refill، پرسنل، پروفایل، داشبورد، اتصال، پزشک، محتوای ادمین، اعلانها، تیکتها…).
- `src/pages/Admin/AdminUserDetailPage.jsx`: تب «سلامت» با `users.health.read` + فرم «دلیل دسترسی» و سه لیست `data?.medications ?? []` / `prescriptions ?? []` / `measurements ?? []`. خطاهای `MISSING_ACCESS_REASON` و `HEALTH_ACCESS_DENIED` را صادقانه مدیریت میکند و حتی مینویسد «این «عدم دسترسی» است، نه «فقدان داده»» — ولی **حالت `WITHHELD_ADMIN_POLICY` را تشخیص نمیدهد**.

---

## ۲. روش ساخت ماتریس پوشش و کشف انحراف اسنپشات

همان روش فایل APP: استخراج `(Method, Path)` از تمام `http/client.get|post|...` در `src` بهعلاوهٔ رجیستری `ENDPOINTS`، نرمالسازی `{param}`، تطبیق با `YARA_BACKEND/openapi/openapi-v1.yaml`.

| نتیجه | عدد |
|---|---:|
| عملیات بکاند | **۵۱۶** روی **۴۲۸ مسیر** |
| عملیات یکتای PANEL | **۱۳۸** — **۱۳۸ تطابق دقیق، ۰ انحراف** |
| عملیات یکتای APP | ۱۴۵ (۱۴۴ دقیق + ۱ انحراف `PATCH /care-tasks/{id}`) |
| پوشش تجمیعی | **۲۶۷ / ۵۱۶**؛ بدون مصرفکننده **۲۴۹** |
| **اسنپشات OpenAPI داخل پنل** | **۲۹۱ مسیر** در برابر ۴۲۸ مسیر بکاند |
| مسیرهای بکاند که در اسنپشات پنل **نیستند** | **۱۳۸ مسیر** (معادل **۱۶۲ عملیات Method+Path**) |
| مسیرهای اضافی اسنپشات پنل | **۱** مسیر: `/communication` (در بکاند فعلی وجود ندارد؛ در رجیستری پنل هم مصرف نمیشود) |

نمونهٔ مسیرهای غایب در اسنپشات پنل: تمام ۲۳ مسیر `/consultation-commerce/*`، تمام ۵۰ مسیر `/pharmacist-services/*`، `/service-cases/*`، `/service-catalog/*`، `/care-tasks/*`، `/care-handovers/*`، `/connections/{id}/extend`، `/connections/{id}/activity`، `/consultation-commerce/admin/pricing/sync` و غیره.

> **پیامد اجرایی:** تا وقتی `openapi/openapi-v1.yaml` پنل از بکاند `a9b1f70` بهروز نشود، اضافهکردن حتی یک endpoint جدید به `ENDPOINTS` تست `apiContract.test.js` را قرمز میکند. این یک **کار لازم قطعی** است، نه اختیاری.

### ماتریس پوشش بر حسب پیشوند (برای PANEL)

| پیشوند | بکاند | پوشش | باقیمانده | تفسیر |
|---|---:|---:|---:|---|
| `content` | ۸۳ | ۵۸ | ۲۵ | ادمین محتوا عمدتاً پوشش دارد؛ ۲۵ عملیات باقیمانده (analytics/audience-rules/products/slots/ranking…) |
| `pharmacist-services` | **۵۹** | **۰** | **۵۹** | **بزرگترین شکاف پنل**: ۴۷ ادمین + ۱۲ داروساز |
| `admin` | ۳۷ | ۲۸ | ۹ | مدیریت کاربران/سازمانها/تأیید عمدتاً پوشش دارد |
| `service-cases` | ۳۱ | ۰ | ۳۱ | نقش PATIENT ⇒ APP؛ پنل فقط از namespace ادمین خودش استفاده کند |
| `medication` | ۳۰ | ۲۲ | ۸ | ۳ تای باقیمانده `[STUB]`اند |
| `consultation-commerce` | **۲۶** | **۰** | **۲۶** | **۱۸ ادمین + ۲ ارائهدهنده** ⇒ پنل؛ ۶ بیمار ⇒ APP |
| `pharmacy` | ۲۳ | ۱۵ | ۸ | نسخه/شعبه/مشتری… |
| `pharmacist` | ۲۲ | ۲۰ | ۲ | نسخهنویسی کامل تقریباً |
| `auth` | ۱۸ | ۱۶ | ۲ | مشترک |
| `account` | ۱۸ | ۱۶ | ۲ | APP |
| `support` | ۱۵ | ۱۳ | ۲ | پنل + APP |
| `service-catalog` | ۱۵ | ۰ | ۱۵ | ۱۱ ⇒ APP؛ ۴ ⇒ 501؛ نسخهٔ ادمین در `/pharmacist-services/admin` است |
| `subscriptions` | ۲ | ۰ | ۲ | APP |
| سایر ۲۱ پیشوند | ۱۳۴ | ۸۹ | ۴۵ | دامنههای قدیمی اپ/پنل |

---

## ۳. آنچه در بکاند وجود دارد و مخاطبش PANEL است

| گروه | تعداد | نقش / Permission | محل |
|---|---:|---|---|
| `/consultation-commerce/admin/*` | **۱۸** | `@Roles(ADMIN, SUPER_ADMIN)` + `@Permissions('consultation.commerce.manage')` | `controllers/admin.controller.ts` |
| `/consultation-commerce/provider/*` | **۲** | `@Roles(PHARMACIST)` | `controllers/provider.controller.ts` |
| `/pharmacist-services/admin/*` | **۴۷** | `@Roles(ADMIN, SUPER_ADMIN)` + کدهای `service_case.admin.manage` / `service_case.catalog.manage` / `service_case.finance.manage` | `controllers/pharmacist-admin.controller.ts`, `service-case/controllers/ops.controller.ts` |
| `/pharmacist-services/*` (غیرادمین) | **۱۲** | `@Roles(PHARMACIST)` | `controllers/pharmacist-services.controller.ts` |
| **جمع PANEL-facing** | **۷۹** | — | پیوست ب |

**توزیع دقیق ۴۷ عملیات ادمین خدمات داروساز:** ۱۷ کاتالوگ (service-types/topics/intents/forms/pricing/sla-policies/policies)، ۸ ارائهدهنده (pharmacists + credentials + capabilities + availability)، ۱۳ سلامت/آمادگی/متریک/صف/حسابرسی، ۶ پرونده و تخصیص، ۲ گزارش، ۱ بازپرداخت.

### Permissionهای واقعی (بسیار مهم)

- `src/modules/auth/guards/permission.guard.ts` از `reflector.getAllAndOverride` استفاده میکند ⇒ **`@Permissions` سطح متد، سطح کلاس را بازنویسی میکند**.
- `pharmacist-admin.controller.ts:53`: سطح کلاس `service_case.admin.manage`؛ متدهای کاتالوگ `service_case.catalog.manage`؛ `cases/{id}/refunds`، `reconcile`، `reports/financial` = `service_case.finance.manage`.
- Migration `1799900002000-PharmacistServicesSprint1.ts:604-625` **این سه کد را** در `auth.permissions` و `auth.role_permissions` برای `admin` و `super_admin` seed میکند ⇒ این بخش قابل دسترس است.
- کنترلر کامرس `@Permissions(COMMERCE_ADMIN_PERMISSION)` دارد؛ `constants.ts:255` مقدارش `consultation.commerce.manage` است؛ `constants.ts:256` نیز `consultation.finance.manage` را تعریف کرده ولی **هیچجا استفاده نشده**.
- 🔴 **شکاف بلاککننده:** در `src/migrations/1799900002003-ConsultationCommerceFreeze.ts` این کد فقط در **عبارت RLS** (خط ۳۶۵) آمده؛ **هیچ `INSERT INTO auth.permissions` / `auth.role_permissions`ـای** برای `consultation.commerce.manage` وجود ندارد (جستوجوی کل `src` + `qa` + `docs` فقط ۲ ارجاع نشان داد). بنابراین تا seed صریح آن، `PermissionGuard` تمام ۱۸ مسیر ادمین کامرس را با 403 `PERMISSION_DENIED` و `details.missing = ["consultation.commerce.manage"]` رد میکند. **این پیشنیاز بکاند است؛ پنل نباید آن را دور بزند، شبیهسازی کند یا مجوز جعلی در `usePermission` بسازد.**

---

## ۴. آنچه «پس از پیادهسازی» در پنل دیده خواهد شد — خلاصه

دو خانوادهٔ جدید به چهار Workspace فعلی اضافه میشود، **بدون ساخت Workspace پنجم**:

| خانواده | مسیر پایه | نقش | تعداد صفحه | تعداد عملیات |
|---|---|---|---:|---:|
| **مدیریت مشاوره / مرکز عملیات** (زیر `/admin`) | `/admin/consultation/*` | `admin`, `super_admin` | **۱۱** | ۶۵ |
| **فضای مشاورهٔ داروساز** (زیر `/pharmacy`) | `/pharmacy/consultations/*` | `pharmacist`, `super_admin` | **۳** | ۱۴ |
| جمع | — | — | **۱۴ صفحه** | **۷۹ عملیات** |

همچنین:
- منوی `admin` و `pharmacy` در `Sidebar.jsx` گسترش مییابد؛ `SEGMENT_LABELS` در `OperationsShell.jsx` برچسب فارسیsegmentهای جدید میگیرد؛ `router/index.jsx` routeها و `RequireRole`/`RequirePermission` متناظر میگیرد.
- `ENDPOINTS` رجیستری + ماژولهای `src/api/*` + هوکهای `hooks.js` + اسنپشات `openapi/openapi-v1.yaml` بهروز میشوند.
- **هیچ صفحهای برای مشاهدهٔ محتوای پزشکی بیمار توسط ادمین/پشتیبانی ساخته نمیشود**؛ مرکز عملیات فقط شناسهها، شدت، تأثیر، مالک، کد خطا، `correlation_id` و شمارشها را نشان میدهد.

---

## ۵. شکافها و کارهای لازم

### P0 — الزامی

| # | شکاف | شاهد | کار لازم |
|---|---|---|---|
| ۱ | نبود کامل ماژول مشاوره/کامرس | ۰ فایل حاوی `consultation-commerce` | ۱۴ صفحه + ماژولهای API + هوکها + routeها + منو + تست |
| ۲ | **اسنپشات OpenAPI قدیمی** | ۲۹۱ مسیر در برابر ۴۲۸؛ ۱۳۸ مسیر / ۱۶۲ عملیات غایب | کپی `YARA_BACKEND/openapi/openapi-v1.yaml` به `YARA_PANEL/openapi/openapi-v1.yaml` پیش از هر endpoint جدید؛ وگرنه `apiContract.test.js` قرمز میشود |
| ۳ | **مجوز ادمین کامرس seed نشده** | بخش ۳ | پیشنیاز بکاند: `INSERT` کد `consultation.commerce.manage` برای `admin`/`super_admin`، با همان الگوی حسابرسیشدهٔ Migration 2000 |
| ۴ | ۱۱ عملیات ادمین کامرس بدون UI | پیوست ب | صفحات A-01…A-07 |
| ۵ | ۴۷ عملیات ادمین خدمات داروساز بدون UI | پیوست ب | صفحات A-01/A-08…A-11 |
| ۶ | ۱۲ عملیات داروساز + ۲ عملیات درآمد/تسویه بدون UI | پیوست ب | صفحات B-01…B-03 |
| ۷ | `AdminUserDetailPage` تب «سلامت» همچنان لیست خالی نشان میدهد | `AdminUserDetailPage.jsx:187-210`؛ بکاند `admin-user-detail.service.ts:462,472` پاسخ `medication_read_policy.mode = 'WITHHELD_ADMIN_POLICY'` با آرایههای خالی میدهد | اگر `mode === 'WITHHELD_ADMIN_POLICY'` ⇒ بهجای ۳ لیست، پیام سیاستی واحد؛ یا حذف کامل تب و فرم «دلیل دسترسی». تست `AdminUserDetailPage.test.jsx` بهروز شود (نمایش پیام withheld، عدم نمایش لیست) |
| ۸ | 401 تعلیق حساب فقط به logout عمومی ختم میشود | `client.js` `sessionExpired()` بدون بررسی `AUTH.ACCOUNT_SUSPENDED`؛ `guards.jsx` | پیام صریح «حساب تعلیق شده؛ با پشتیبانی تماس بگیرید» و جلوگیری از حلقهٔ refresh (همان الگوی موجود، فقط تشخیص کد) |
| ۹ | breadcrumb / منو / route invariants | `OperationsShell.test.jsx`, `importsAndRoutes.test.js` | اضافهکردن برچسبهای فارسی و `<Route>` برای هر مسیر منوی جدید |
| ۱۰ | قرارداد خطا | `all-exceptions.filter.ts` | نگاشت `status + message + details`؛ بسیاری از خطاهای commerce رشتهٔ دامنه در `message` دارند و `code` عمومی است (`PERMISSION_DENIED` استثناست) |

### P1 — اصلاحات انطباقی

| # | مورد | شاهد |
|---|---|---|
| ۱۱ | نمایش `AMBIGUOUS_RELATIONSHIP` / `RELATIONSHIP_AMBIGUOUS` در پنل پشتیبانی بهصورت «نیازمند بررسی»، فقط خواندنی | گزارش قدیمی §۴٫۲؛ ابزار آشتیسازی بکاند فقط SQL گزارش فقطخواندنی است |
| ۱۲ | هیچ ابزار merge خودکار روابط ساخته نشود | همان |
| ۱۳ | داشبورد داروخانه همچنان `customers`/`inventory`/`CRM` نشان ندهد | `PharmacistDashboard.test.jsx:264-274` — تست رگرسیون حفظ شود |
| ۱۴ | تغییرات خطرناک Policy حتماً «تأیید مجدد + دلیل + تاریخچه» داشته باشند | سند فریز §۱۳ «دو قانون ضروری»؛ `DANGEROUS_POLICY_KEYS` = `pricing, pro, refund, files, safety, wallet, settlement` |
| ۱۵ | `Idempotency-Key` برای تمام Mutationها | DTOها: `PolicyChangeDto`, `PlanDto`, `TrialAllocationDto`, `RefundDto`, `SyncPricingDto`, `ResolveIncidentDto` |
| ۱۶ | «پذیرفتهشده توسط ارائهدهنده» هرگز «تحویلشده» نمایش داده نشود | تصمیم Q19 قدیمی؛ `ops-summary` وضعیتها را صادقانه `NOT_TESTED` میدهد |

### P2 — نیازمند تصمیم شما (بدون ساخت خودسرانه)

۲۵ عملیات `content/admin` باقیمانده (analytics، audience-rules، products، slots، ranking-config، preview-as-user، publications/run)، ۹ عملیات `admin` (reminders scheduler/organizations/notifications)، ۸ عملیات `pharmacy` (customers، prescription lifecycle)، ۲ عملیات `doctor`، ۲ عملیات `pharmacist`، و ۳ `[STUB]` قدیمی. اینها پیش از فریز مشاوره هم بودهاند؛ تا دستور صریح، فقط بهعنوان «بدون مصرفکننده» ثبت میشوند.

---

## ۶. نقشهٔ کامل صفحات پس از پیادهسازی

> تمام نامها برچسب مهندسیاند. کامپوننتهای پایه از MUI 5 موجود (`DataGrid`, `Tabs`, `Dialog`, `Alert`, `Skeleton`, `Chip`, `TextField`, `Button`, `Breadcrumbs`, `Snackbar`/`notistack`) و `StatCard`, `ErrorBoundary`, `WorkspaceSwitcher`, `ThemeModeToggle` استفاده میکنند؛ **هیچ Design System جدیدی ساخته نمیشود**.

### الف) خانوادهٔ ادمین — ۱۱ صفحه

#### A-01 — نمای کلی مشاوره / مرکز عملیات (`/admin/consultation`)

- **کامپوننتها:** `StatCard` × ۴، `ReadinessBanner`, `DependencyTable`, `GatewayDiagnosticsCard`, `MetricGrid`, `MetricKeyLegend`, `JobFailuresTable`, `OutboxTable`, `CapabilityDenialsTable`, `IncidentMiniList`, `BackupRestoreStatus`, `AdminActionLogTable`, `ErrorBoundary`.
- **عملیاتها (۱۶):** `GET /consultation-commerce/admin/ops-summary`, `admin-action-logs`, `emergency-notice`؛ `GET /pharmacist-services/admin/health`, `technical-health`, `dependency-health`, `operational-readiness`, `release-readiness`, `gateway-diagnostics`, `capability-denials`, `readiness`, `metrics`, `metric-keys`, `job-failures`, `outbox`, `audit`.
- **فیلدهای دقیق `ops-summary`:** `total_incidents`, `open_incidents`, `critical_incidents`, `mean_time_to_resolve_ms` (یا `null`), `recurring_error_groups[]`, `queue_status = 'NOT_TESTED_NO_QUEUE_INTROSPECTION'`, `backup_health = 'NOT_TESTED_NO_BACKUP_SYSTEM'`, `restore_test = 'NOT_PERFORMED_LOCAL_ONLY'`, `generated_at`.
- **قاعدهٔ صداقت:** مقادیر `NOT_TESTED` / `blocked` / `NOT AUTHORIZED` دقیقاً همانطور نمایش داده شوند؛ آستانهها، On-call و Stack خارجی `null`اند ⇒ بخش «هشدار خودکار» بهصورت «تنظیم نشده / نیازمند تصمیم» نمایش یابد، نه عدد ساختگی. `readiness.ready=false` ⇒ بنر « blocked ».

#### A-02 — سیاستهای تجاری و نسخهها (`/admin/consultation/policies`)

- **کامپوننتها:** `PolicyTabs` (۱۰ کلید), `PolicyJsonEditor`, `DangerousChangeDialog` (تأیید مجدد + `reason`), `ReconfirmDialog`, `PolicyHistoryTimeline`, `PricingSplitCard`, `SyncPricingButton`, `SafeMimeWhitelistSelector`, `EmergencyNoticeReview`.
- **عملیاتها (۵):** `GET/POST /consultation-commerce/admin/policies`, `POST .../policies/reconfirm`, `GET .../policy-history?key=`, `POST .../pricing/sync`.
- **فیلدها:** `CommercePolicy`: `policy_id, key, version, config, validation_status, approval_status, effective_from, config_hash, change_reason, changed_by, active, created_at`؛ `CommercePolicyChange`: `from_version, to_version, actor_user_id, reason, required_reconfirmation, reconfirmed_by, reconfirmed_at`.
- **کلیدهای Policy:** `trial, pricing, pro, wallet, settlement, refund, files, safety, operations, doctor`. کلیدهای خطرناک: `pricing, pro, refund, files, safety, wallet, settlement`.
- **محدودیت:** `pricing/sync` فقط مبالغ صریح `single_price_minor = provider_share_minor + platform_share_minor` را به `PricingConfig` نسخهدار mirror میکند و `commission_bps` را **فقط برای گزارش** محاسبه مینماید؛ تقسیم نامعتبر ⇒ `INVALID_PRICING_SPLIT`. انتخاب فرمت فقط از `SAFE_MEDICAL_MIME_WHITELIST` (`image/jpeg`, `image/png`, `application/pdf`, `image/webp`)؛ امکان فعالکردن فرمت اجرایی وجود ندارد.

#### A-03 — پلنهای Pro (`/admin/consultation/plans`)

- **کامپوننتها:** `PlanTable` (DataGrid), `PlanEditor` (`key`, `quotaPerPeriod`, `priceMinor`, `durationDays`, `reason`), `ActivatePlanDialog`, `ApprovalStatusChip`, `NullValueCell`.
- **عملیاتها (۳):** `GET/POST .../plans`, `POST .../plans/activate`.
- **فیلدها:** `plan_id, key, quota_per_period, price_minor, duration_days, currency, active, version, approval_status`.
- **واقعیت فعلی (بدون جعل):** ۳ پلن با ظرفیت ۸/۱۵/۲۰ و `price_minor = null`, `duration_days = null`, `approval_status = 'awaiting_product_approval'`, `active = false`. `activatePlan` تا تعیین قیمت و مدت پلن را **قابلفروش نمیکند**؛ UI باید «تعیین نشده / در انتظار تأیید محصول» نشان دهد.

#### A-04 — تخصیص دستی Free Trial (`/admin/consultation/trials`)

- **کامپوننتها:** `UserPicker`, `CountInput`, `ReasonInput`, `IdempotencyKeyBadge`, `ConfirmDialog`.
- **عملیات (۱):** `POST .../trial-allocations` با `userId`, `count`, `reason`, `idempotencyKey`.
- **نکته:** هیچ `GET`ـای برای تاریخچهٔ تخصیصها وجود ندارد ⇒ **صفحهای برای تاریخچه ساخته نشود**.

#### A-05 — بازپرداخت و شکایات (`/admin/consultation/refunds`)

- **کامپوننتها:** `RefundForm` (`orderId?`, `caseId`, `reason`, `automatic=false`, `idempotencyKey`), `ApprovalDialog`, `ByPurchaseTypeNotice`, `AutoRefundDisabledNotice`.
- **عملیاتها (۲):** `POST /consultation-commerce/admin/refunds`, `POST /pharmacist-services/admin/cases/{id}/refunds`.
- **محدودیت:** `automatic_refunds_enabled=false` و `approval_required=true`؛ هیچ GETـای برای فهرست `consultation_refunds` وجود ندارد ⇒ جدول سوابق ساخته نشود. `GET /service-cases/{id}/refund-status` نقش PATIENT دارد و از پنل قابل فراخوانی نیست.

#### A-06 — تسویهٔ داروسازان (`/admin/consultation/settlements`)

- **کامپوننتها:** `ProviderPicker`, `SettlementRunTable`, `ReserveInfoCard`, `ConfirmPaymentDialog` (`paymentReference`, `reason`), `NoDoubleSettlementNotice`.
- **عملیاتها (۲):** `GET .../settlement-runs?providerUserId=`, `POST .../settlement-runs/{id}/confirm`.
- **فیلدهای `providerReport`:** `balance_minor`, `settled_minor`, `currency`, `earning_count`, `earning_total_minor`, `settlement_runs[]` (`run_id, period_end, settleable_minor, status`), `subscription_price_independent: true`.
- **قواعد:** دوره ۱۴ روز، رزرو `۱٬۰۰۰٬۰۰۰ IRR`، `mode = manual_bank_transfer`؛ `confirmPayment` برای `status='paid'` idempotent است (کسر دوباره ممنوع). در صورت نبود run ⇒ پاسخ `{error_code:'SETTLEMENT_RUN_NOT_FOUND'}` صادقانه نمایش یابد.

#### A-07 — حوادث / Incidentها (`/admin/consultation/incidents`)

- **کامپوننتها:** `IncidentTable`, `DomainStatusFilterBar`, `CreateIncidentDialog`, `ResolveIncidentDialog` (`rootCause`, `fixVerification {verified, evidence, testName}`), `MTTRCard`, `CorrelationLink`.
- **عملیاتها (۳):** `GET .../incidents?domain&status`, `POST .../incidents`, `PATCH .../incidents/{id}`.
- **فیلدها:** `incident_id, domain, severity ∈ critical|high|medium|low, impact, owner, status, correlation_type, correlation_id, root_cause, fix_verification, resolved_at, started_at`.
- **قاعده:** شناسه یکتا، شدت/تأثیر/مالک الزامی، علت ریشهای + شواهد تست رفع مشکل الزامی؛ بدون PHI / توکن / Secret / بدنه در جدول.

#### A-08 — کاتالوگ خدمات (`/admin/consultation/catalog`)

- **کامپوننتها:** `CatalogTabs` (ServiceType / Topic / Intent / Form / Pricing / SLA / Policy), `VersionedRowEditor`, `ActivationToggle`, `ApprovalStatusChip`, `NoInventedValueNotice`.
- **عملیاتها (۱۷):** `GET/POST/PATCH /pharmacist-services/admin/service-types|topics|intents` (۹)، `GET/POST .../forms|pricing|sla-policies|policies` (۸).
- **محدودیت:** SLA عددی و متون Safety/Referral تأیید نشدهاند ⇒ فرمها فقط ساختار نسخهدار را ویرایش کنند، مقدار محصولی پیشفرض نسازند. `service_case.catalog.manage` لازم است.

#### A-09 — مدیریت داروسازان (`/admin/consultation/providers`)

- **کامپوننتها:** `ProviderTable`, `CreateProviderDialog`, `StatusEditor`, `CredentialReviewDialog` (verify/reject), `CapabilityEditor`, `AvailabilityEditor`.
- **عملیاتها (۸):** `GET/POST/PATCH .../pharmacists`, `POST .../pharmacists/{id}/credentials`, `POST .../credentials/{credentialId}/verify`, `POST .../credentials/{credentialId}/reject`, `POST .../capabilities`, `POST .../availability`.
- **گارد:** `service_case.admin.manage`.

#### A-10 — پروندهها و صف تخصیص (`/admin/consultation/cases`)

- **کامپوننتها:** `AssignmentQueueTable`, `CaseTable`, `ManualAssignDialog`, `CancelCaseDialog`, `ReconcileDialog`, `ConsentTable`, `CaseTimelinePreview`.
- **عملیاتها (۶):** `GET .../assignment-queue`, `GET .../cases`, `POST .../cases/{id}/assign`, `POST .../cases/{id}/cancel`, `POST .../cases/{id}/reconcile`, `GET .../consents`.
- **نکته:** `POST .../cases/{id}/refunds` متعلق به A-05 و نیازمند `service_case.finance.manage` است.

#### A-11 — گزارشهای مالی و عملکرد (`/admin/consultation/reports`)

- **کامپوننتها:** `FinancialReportCard`, `PerformanceReportCard`, `RangeFilter`, `EmptyState`.
- **عملیاتها (۲):** `GET .../reports/performance` (گارد `service_case.admin.manage`), `GET .../reports/financial` (گارد `service_case.finance.manage`).
- **قاعده:** اعداد فقط از پاسخ سرور؛ هیچ محاسبهای بهعنوان «درآمد واقعی» جعل نشود.

---

### ب) خانوادهٔ داروساز — ۳ صفحه

#### B-01 — صف مشاورههای من (`/pharmacy/consultations`)

- **کامپوننتها:** `QueueCard`, `OfferCard`, `AcceptRejectDialog` (`RejectCaseDto.reason`), `CaseList`, `ProfileStatusChip`, `EmptyState`.
- **عملیاتها (۵):** `GET /pharmacist-services/queue`, `GET .../cases`, `POST .../cases/{id}/accept?offerId=`, `POST .../cases/{id}/reject?offerId=`, `GET .../profile`.
- **قاعده:** فقط داروساز تخصیصیافته، واجدشرایط و روی پرونده باز. `SLA` عددی تأیید نشده ⇒ نمایش وضعیت، نه عدد ساختگی.

#### B-02 — جزئیات پرونده و پاسخ حرفهای (`/pharmacy/consultations/:id`)

- **کامپوننتها:** `CaseDetailHeader`, `MessageThread`, `MessageComposer` (≤ ۸۰۰۰), `FollowUpComposer` (`content`, `requestedFields?`), `FinalAnswerComposer`, `ReferDialog` (`targetDomain`, `reason`), `SlaTimeline`, `CaseStateChip`, `AttachmentNotice`.
- **عملیاتها (۷):** `GET .../cases/{id}`, `GET/POST .../cases/{id}/messages`, `POST .../cases/{id}/follow-ups`, `POST .../cases/{id}/final-answer`, `POST .../cases/{id}/refer`, `GET .../cases/{id}/sla`.
- **فیلدهای SLA:** `case_id`, `status`, `acceptance_due_at`, `first_response_due_at`, `final_answer_due_at`, `patient_reply_due_at`, `sla_breached_at`.
- 🔴 **پیشنیاز بکاند (غیرقابل شبیهسازی):** هیچ routeـای با نقش `PHARMACIST` برای فایلهای ضمیمه وجود ندارد. `assertCommerceMedicalFileAccess` نقش `PHARMACIST` را مجاز میداند، ولی تمام routeهای `attachments` در `service-cases.controller.ts` با `@Roles(PATIENT)` بستهاند و `POST /consultation-commerce/medical-files/viewer-grants` نیز `@Roles(PATIENT)` است ⇒ **نمایشگر امن فایل برای داروساز فعلاً از طریق HTTP قابل پیادهسازی نیست**. تا اصلاح قرارداد، `AttachmentNotice` فقط وجود/وضعیت فایل (بدون محتوا، بدون لینک، بدون دکمهٔ دانلود) را صادقانه نشان میدهد.

#### B-03 — درآمد و تسویهٔ من (`/pharmacy/consultations/earnings`)

- **کامپوننتها:** `BalanceCard` × ۲, `EarningCountCard`, `SettlementRunTable`, `ReservedBalanceCard`, `PriceIndependenceNotice`.
- **عملیاتها (۲):** `GET /consultation-commerce/provider/earnings`, `GET /consultation-commerce/provider/settlements` (هر دو همان `providerReport` را برمیگردانند).
- **قاعده:** حق الزحمه فقط با «پاسخ نهایی + پروندهٔ `completed`» و دقیقاً یکبار برای هر Case ثبت میشود؛ مستقل از قیمت اشتراک. رزرو `۱٬۰۰۰٬۰۰۰ IRR` و تسویهٔ دستی ۱۴روزه از Policy خوانده شود، نه hardcode.

---

## ۷. تغییرات فنی زیرساختی لازم

| لایه | کار |
|---|---|
| `openapi/openapi-v1.yaml` | بهروزرسانی از بکاند `a9b1f70` (۲۹۱ → ۴۲۸ مسیر)؛ حذف/بررسی `/communication` اضافی |
| `src/api/endpoints.js` | افزودن ۷۹ عملیات در گروههای `commerceAdmin`, `commerceProvider`, `pharmacistServices`, `pharmacistServicesAdmin` |
| `src/api/*.js` | ۴ ماژول جدید + توابع متناظر؛ رعایت قانون «هیچ فراخوانی خام خارج از رجیستری» |
| `src/api/hooks.js` | `useQuery`/`useMutation` + `invalidateQueries` پس از هر تغییر Policy/Plan/Incident |
| `src/router/index.jsx` | ۱۴ `<Route>` با `RequireRole` + `RequirePermission`؛ `super_admin` همانند سایر صفحات |
| `src/components/layout/Sidebar.jsx` | آیتمهای منو؛ تست `importsAndRoutes` باید پاس شود |
| `src/layouts/OperationsShell.jsx` | `SEGMENT_LABELS` فارسی: `consultation, policies, plans, trials, refunds, settlements, incidents, catalog, providers, cases, reports, earnings, queue, health` … |
| `src/pages/Admin/AdminUserDetailPage.jsx` | اصلاح تب سلامت (بند P0-7) + بهروزرسانی تست |
| `src/api/client.js` | تشخیص 401 تعلیق (بند P0-8) |
| تست | Jest کنار هر صفحه + `apiContract.test.js` + `__repoChecks__/*` + ۴ Playwright موجود بدون شکست + E2E جدید فقط در صورت مجوز |

---

## ۸. آنچه عمداً ساخته نمیشود

| مورد | دلیل دقیق |
|---|---|
| مشاهدهٔ محتوای پزشکی / فایل تیکت توسط ادمین یا پشتیبانی | `assertCommerceMedicalFileAccess` ⇒ `CLINICAL_CONTENT_ACCESS_DENIED`؛ سند فریز §۸/§۹؛ `admin_support_content_access = false` |
| ابزار merge خودکار روابط / break-glass | خارج از اسکوپ، فقط نمایش وضعیت «نیازمند بررسی» |
| صفحهٔ «مشاوره پزشک» | `DOCTOR_SERVICE_TYPE_DESCRIPTOR.enabled=false`, `fee_minor=null` |
| Realtime / Voice / Video / Medication Review / Health Record | ۱۱ عملیات 501 `CAPABILITY_OUT_OF_SCOPE` |
| تاریخچهٔ تخصیص Trial / فهرست بازپرداختها / Ledger کاربر / اشتراک فعلی | هیچ GETـای در قرارداد نیست |
| تاریخچهٔ فایل / دانلود مستقیم / ادعای جلوگیری مطلق از اسکرینشات | `download_direct_disabled=true`, `absolute_screenshot_prevention_claimed=false` |
| قیمت/مدت/نام پلن، متن رضایت/هشدار، SLA عددی، آستانهٔ هشدار، On-call | `null` و `BLOCKED PRODUCT/LEGAL/EXTERNAL`؛ UI فقط «تعیین نشده» |
| تغییر فرمت فایل به فرمت ناامن | فقط `SAFE_MEDICAL_MIME_WHITELIST` |
| ادعای «Production Ready» / «fully secure» | `NOT READY`؛ PSP/Scanner/Monitoring/تأیید حقوقی/مجوز Staging-Production بازاند |

---

## ۹. مقادیر باز و بلاکرها (عیناً از بکاند)

`OPEN_DECISION_KEYS` (۱۹ کلید): `pro_plan_prices`, `doctor_fee_minor`, `doctor_in_pro`, `pro_quota_compensation_after_expiry`, `cash_wallet_withdrawal`, `wallet_legal_structure`, `psp_provider`, `callback_signature`, `malware_scanner_vendor`, `monitoring_stack`, `alert_thresholds`, `on_call_owner`, `consent_legal_text`, `medical_archive_retention`, `sla_numeric_values`, `notification_templates_locale`, `staging_production_authorization`, `pro_plan_duration_days`, `pro_third_plan_brand_name`.

| بلاکر | اثر بر پنل | منبع |
|---|---|---|
| PSP + امضای Callback | پرداخت/مغایرت operational نیست؛ `gateway-diagnostics` صادقانه blocked | `PaymentGatewayReadinessService`, D-01/D-02 |
| Scanner واقعی | `dependency-health` و `readiness` = `blocked`؛ فایلها قرنطینه | D-07، Runbook 7 |
| Stack/آستانه/On-call | مرکز عملیات داخلی ساخته شد ولی هشدار خارجی/Backup/restore = `NOT_TESTED` | `OperationsService.summary`, D-12 |
| متون حقوقی | `notice_text_fa = null`, `legal_approval_pending = true` | D-08/D-09 |
| قیمت/مدت پلنها | `PRO_PLAN_NOT_SELLABLE` تا تصمیم مالک | §۱۵ سند فریز |
| **seed مجوز `consultation.commerce.manage`** | ۱۸ مسیر ادمین کامرس 403 میدهند تا انجام شود | بخش ۳ |
| **route فایل برای PHARMACIST** | نمایشگر امن داروساز از HTTP فعلی قابل ساخت نیست | بخش ۶ / B-02 |
| مجوز Staging/Production | `NOT AUTHORIZED`؛ هیچ Deploy/Migrationـای در این ممیزی انجام نشد | D-13 |

**محدودیتهای کیفیتی ازپیشموجود بکاند (بدون تغییر، صادقانه گزارش میشوند):** ESLint کل ریپو ۷۴۱۵ خطا / ۳۴۹ warning، ۵ suite + ۱۶ تست Skip، ۳۰۰ warning سبکی OpenAPI، ۸ یافتهٔ moderate در `npm audit --omit=dev`، و عدم E2E کامل APP↔Backend↔PSP.

---

## ۱۰. Definition of Done پیشنهادی

- ۷۹ عملیات PANEL-facing در رجیستری/ماژول/هوک/صفحه پوشش یابند و `apiContract.test.js` روی اسنپشات ۴۲۸ مسیر سبز شود.
- تمام ۱۴ صفحه حالتهای Loading / Empty / 403 `PermissionDenied` / خطای سرور / `blocked` / `NOT_TESTED` / موفقیت واقعی را صادقانه نشان دهند؛ هیچ دکمهٔ بیکار، مقدار جعلی یا «موفقیت شبیهسازیشده» نباشد.
- `npm run test:ci`, `npm run lint`, `npm run build` سبز؛ تستهای ساختاری `__repoChecks__` و ۴ Playwright موجود شکسته نشوند؛ هیچ تستی حذف/`skip`/تضعیف نشود.
- تغییرات خطرناک Policy حتماً `reason` + `reconfirm` + `policy-history` داشته باشند.
- عدم وجود PHI / توکن / Secret / بدنهٔ پیام در لاگ، متریک، جدول یا پیام خطا.
- قرارداد بکاند ۰ Breaking بماند؛ APP/PANEL همچنان `READY FOR FRONTEND DEVELOPMENT`، و وضعیت نهایی `NOT READY FOR PRODUCTION` باقی بماند.

---

## ۱۱. مواردی که دستور توسعهٔ مرحلهٔ بعدی شما باید مشخص کند (پرسشی مطرح نشد)

1. اسکوپ: فقط ۱۴ صفحهٔ مشاوره/کامرس، یا P2های قدیمی (content-admin / reminder-admin / pharmacy-customer) همزمان.
2. نامگذاری نهایی منوها/صفحات و محل قرارگیری در `Sidebar`.
3. تکلیف مقادیر `null` و بلاکرها: نمایش «تعیین نشده» یا تعویق صفحه تا تصمیم مالک/حقوقی/PSP.
4. مجوز اصلاح بکاند برای seed مجوز `consultation.commerce.manage` و route فایل داروساز.
5. سیاست نمایش تب «سلامت» ادمین: پیام withheld یا حذف کامل تب و فرم دلیل.
6. ترتیب فازها، معیار پذیرش و اینکهدستور Commit/Push برای فرانتها هم صادر میشود یا خیر (تاکنون فقط بکاند مجوز Commit+Push داشته است).

---

## پیوست الف — فهرست کامل صفحات موجود PANEL (همهٔ routeها)

`/login`, `/register`, `/reset-password`, `/help`, `/account/password`, `/` → `HomeRedirect`؛
`/admin`, `/admin/users`, `/admin/users/:userId`, `/admin/content`, `/admin/content/new`, `/admin/content/articles/:id`, `/admin/content/taxonomy`, `/admin/content/segments`, `/admin/content/journeys`, `/admin/content/campaigns`, `/admin/notifications`, `/admin/analytics`, `/admin/audit`, `/admin/organizations`, `/admin/support`, `/admin/verifications`؛
`/support`, `/support/tickets`, `/support/tickets/:ticketId`, `/support/faq`؛
`/doctor`, `/doctor/messages`, `/doctor/messages/:conversationId`, `/doctor/patients`, `/doctor/patients/:id`, `/doctor/profile`؛
`/pharmacy`, `/pharmacy/prescriptions`, `/pharmacy/prescriptions/create`, `/pharmacy/prescriptions/:id`, `/pharmacy/prescription-templates`, `/pharmacy/refill-requests`, `/pharmacy/connections`, `/pharmacy/pharmacy-profile`, `/pharmacy/staff`, `/pharmacy/user-profile`؛
`/403`, `*` و ۷ Redirect لگاسی (`dashboard`, `prescriptions`, `prescriptions/create`, `prescriptions/:id`, `refill-requests`, `pharmacy-profile`, `user-profile`).

## پیوست ب — فهرست کامل ۷۹ عملیات PANEL-facing

### ب-۱: `/consultation-commerce/admin` (۱۸)

| # | Method | Path | صفحه |
|---:|---|---|---|
| ۱ | GET | `/consultation-commerce/admin/policies` | A-02 |
| ۲ | POST | `/consultation-commerce/admin/policies` | A-02 |
| ۳ | POST | `/consultation-commerce/admin/policies/reconfirm` | A-02 |
| ۴ | GET | `/consultation-commerce/admin/policy-history` | A-02 |
| ۵ | GET | `/consultation-commerce/admin/plans` | A-03 |
| ۶ | POST | `/consultation-commerce/admin/plans` | A-03 |
| ۷ | POST | `/consultation-commerce/admin/plans/activate` | A-03 |
| ۸ | POST | `/consultation-commerce/admin/trial-allocations` | A-04 |
| ۹ | POST | `/consultation-commerce/admin/refunds` | A-05 |
| ۱۰ | GET | `/consultation-commerce/admin/settlement-runs` | A-06 |
| ۱۱ | POST | `/consultation-commerce/admin/settlement-runs/{id}/confirm` | A-06 |
| ۱۲ | GET | `/consultation-commerce/admin/incidents` | A-07 |
| ۱۳ | POST | `/consultation-commerce/admin/incidents` | A-07 |
| ۱۴ | PATCH | `/consultation-commerce/admin/incidents/{id}` | A-07 |
| ۱۵ | GET | `/consultation-commerce/admin/ops-summary` | A-01 |
| ۱۶ | GET | `/consultation-commerce/admin/admin-action-logs` | A-01 |
| ۱۷ | POST | `/consultation-commerce/admin/pricing/sync` | A-02 |
| ۱۸ | GET | `/consultation-commerce/admin/emergency-notice` | A-01, A-02 |

### ب-۲: `/consultation-commerce/provider` (۲)

`GET /consultation-commerce/provider/earnings` و `GET /consultation-commerce/provider/settlements` ⇒ B-03.

### ب-۳: `/pharmacist-services/admin` (۴۷)

| گروه | عملیات | صفحه |
|---|---|---|
| کاتالوگ (۱۷) | `GET/POST/PATCH service-types`, `GET/POST/PATCH topics`, `GET/POST/PATCH intents`, `GET/POST forms`, `GET/POST pricing`, `GET/POST sla-policies`, `GET/POST policies` | A-08 |
| ارائهدهندگان (۸) | `GET/POST/PATCH pharmacists`, `POST pharmacists/{id}/credentials`, `POST .../credentials/{itemid}/verify`, `POST .../credentials/{itemid}/reject`, `POST .../capabilities`, `POST .../availability` | A-09 |
| سلامت/آمادگی/متریک (۱۳) | `GET health`, `technical-health`, `dependency-health`, `operational-readiness`, `release-readiness`, `gateway-diagnostics`, `capability-denials`, `readiness`, `metrics`, `metric-keys`, `job-failures`, `outbox`, `audit` | A-01 |
| پرونده/تخصیص (۶) | `GET assignment-queue`, `GET cases`, `POST cases/{id}/assign`, `POST cases/{id}/cancel`, `POST cases/{id}/reconcile`, `GET consents` | A-10 |
| مالی/گزارش (۳) | `POST cases/{id}/refunds`, `GET reports/performance`, `GET reports/financial` | A-05, A-11 |

### ب-۴: `/pharmacist-services` (۱۲)

`GET queue`, `GET cases`, `GET cases/{id}`, `POST cases/{id}/accept`, `POST cases/{id}/reject`, `GET cases/{id}/messages`, `POST cases/{id}/messages`, `POST cases/{id}/follow-ups`, `POST cases/{id}/final-answer`, `POST cases/{id}/refer`, `GET cases/{id}/sla`, `GET profile` ⇒ B-01 / B-02.

### ب-۵: مسدود (نباید UI داشته باشند)

۱۱ عملیات 501: `GET/POST /service-cases/{id}/health-records`, `GET /service-cases/{id}/health-records/{recordId}`, `POST /service-cases/{id}/medication-review`, `GET /service-cases/{id}/realtime`, `POST /service-cases/{id}/voice-sessions`, `POST /service-cases/{id}/video-sessions`, و ۴ `POST /service-catalog/service-types/{medication-review|realtime-consultation|voice-consultation|video-consultation}`. بهعلاوهٔ ۳ `[STUB]` قدیمی `GET /medication/stats`, `GET /medication/pharmacy/analytics`, `PATCH /medication/pharmacy/inventory/{id}`.
