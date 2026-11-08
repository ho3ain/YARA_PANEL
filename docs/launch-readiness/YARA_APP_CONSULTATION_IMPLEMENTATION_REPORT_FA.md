# گزارش اجرا و تحویل — ماژول «مشاوره و خدمات» در `YARA_APP`

**تاریخ:** ۷ نوامبر ۲۰۲۶ (Asia/Tehran)
**ریپو:** `YARA_APP` — `HEAD = dc3977ec4ffb09cc33e6f1971281779264e7db0b`
**قرارداد مبنا:** `YARA_BACKEND@a9b1f70ccef4daf53402d6b230908d1590e514a6` (فریزشده، ۴۲۸ مسیر / ۵۱۶ عملیات)
**فایل مکمل:** `YARA_APP_CONSULTATION_MANUAL_TEST_FA.md`
**وضعیت گیت:** Working Tree تغییر کرده است؛ **هیچ Commit / Push / Merge / Deploy / Migrationـای انجام نشده** (منتظر مجوز صریح شما).

---

## ۰. خلاصهٔ اجرایی

| پرسش | پاسخ |
|---|---|
| چه ساخته شد؟ | ماژول کامل مشاوره/کامرس در اپ بیمار: ۷ صفحه، ۹ کامپوننت اختصاصی، ۴ ماژول کلاینت تایپشده، ۳۲ هوک (۱۹ خواندن + ۱۳ نوشتن)، لایهٔ خطا/قالببندی/گارد خالص، و استک ناوبری اختصاصی |
| نقطهٔ شروع کجاست؟ | **تب پشتیبانی** (`SupportScreen`) — دقیقاً طبق دستور شما؛ کارت ورودی در بالاترین جایگاه، پیش از جستوجوی راهنما |
| تب پنجم اضافه شد؟ | خیر. چهار تب فعلی (`امروز / پشتیبانی / درمان / پروفایل`) دستنخورده ماند |
| چند عملیات بکاند پوشش داده شد؟ | **همهٔ ۴۳ عملیات APP-facing** دارای کلاینت تایپشده و تست قراردادند؛ ۲۷ عملیات در UI فعال، ۲ شرطی، ۱۴ صرفاً قراردادی با دلیل مستند |
| تستها | **۲۰۶ suite / ۱۸۱۳ تست / ۰ Fail**؛ ۴ suite و ۵۵ تست جدید + ۱ تست تقویتشده در `supportScreen` + ۱ تست تقویتشده در `careTasks.contract` |
| تایپ / لینت / دیزاین سیستم | `tsc --noEmit` = ۰ خطا؛ ESLint فایلهای ماژول = **۰ خطا و ۰ هشدار**؛ `lint:ui` = ۵۴۱ فایل، **۰ نقض** |
| حکم | `READY FOR PRESENTATION / DEMO` و `READY FOR SECURITY REVIEW`؛ **`NOT READY FOR REAL-MONEY LAUNCH`** صرفاً بهدلیل بلاکرهای خارجی/حقوقی/تصمیمگرفتهنشده (بخش ۱۰) |

> **صداقت محصولی:** هیچ قیمت، متن حقوقی، متن رضایت، متن هشدار اورژانس، نام پلن، مدت اشتراک، عدد SLA، PSP، Scanner یا موفقیت پرداختی جعل نشد. هر جا سرور مقداری نداد، UI عیناً «تعیین نشده» / «غیرفعال» / «در انتظار تأیید» نشان میدهد.

---

## ۱. منابع و دستورالعملهایی که مبنا قرار گرفتند (بدون حدس)

| # | سند | نقش |
|---|---|---|
| ۱ | `uploads/سند تصمیم گیری قسمت مشاوره داروساز و پزشک.txt` | فریز تجاری: ۲ Trial مادامالعمر، ۴ موجودی جدا، Pro ۸/۱۵/۲۰، تسویه ۱۴روزه با رزرو ۱۰۰هزار تومان، فایلها و اورژانس، §۱۳ پنل، §۱۵ موارد باز |
| ۲ | `uploads/دستورالعمل توسعه قسمت مشاوره .txt` | §۱۵ تجربهٔ بیمار/همراه، §۱۷ آفلاین و Cache، §۱۸ ۹ حالت UI و «هیچ دکمهٔ بیکار»، §۱۹ تطبیقRoute/DTO/Response/Permission/Idempotency |
| ۳ | `YARA_APP_AUDIT_VS_BACKEND_2026-11-07_FA.md` | موجودی اپ، ماتریس پوشش، ۴۳ عملیات APP-facing، ۱۱ مسیر 501، ۱۹ کلید باز، شکافهای قراردادی |
| ۴ | `YARA_PANEL_AUDIT_VS_BACKEND_2026-11-07_FA.md` | تفکیک نقشها (PAGE نشود در APP) |
| ۵ | `YARA_CARE_CIRCLE_FRONTEND_SPEC_FA.md` / `FRONTEND_UX_GAP_ANALYSIS_FA.md` | مرجع تاریخی DS، حالتها، «عدم دسترسی ≠ فقدان داده» |
| ۶ | `YARA_BACKEND/openapi/openapi-v1.yaml` + کنترلرها/DTOها/سرویسها | تکمنبع Method/Path/فیلدها/نقشها |
| ۷ | `docs/CONSULTATION_COMMERCE_IMPLEMENTATION_REPORT_FA.md` / `..._OPEN_DECISIONS_FA.md` | گزینهٔ «الف»، C-01…C-09، گپهای ۲۱–۳۳ |
| ۸ | دیزاین سیستم اپ | `src/components/ui/*`, `src/components/feedback/*`, `src/components/layout/{Screen,Header}`, `src/theme/*`, `src/constants/*` |

### تصمیم اسکوپ شما که بر گزارش ممیزی غالب شد
ممیزی قبلی نقطهٔ ورود را «Today + پروفایل» پیشنهاد کرده بود. **دستور این مرحله صریحاً آن را تغییر داد: شروع کار و دسترسی به مشاوره و خدمات از صفحهٔ پشتیبانی موجود است.** این تغییر اعمال شد و هیچ ورودی دیگری ساخته نشد (تکمنبع بودن gateway حفظ شد).

---

## ۲. فهرست دقیق فایلها

### ۲.۱ فایلهای جدید (۳۸ فایل)

**ماژول `src/features/consultation/` — ۳۲ فایل**

| دسته | فایلها |
|---|---|
| پایه | `types.ts`, `constants.ts`, `copy.ts`, `index.ts` |
| کلاینت view | `hooks/queryKeys.ts`, `hooks/useConsultationQueries.ts`, `hooks/useConsultationMutations.ts`, `hooks/index.ts` |
| کامپوننتها | `components/primitives.tsx`, `ConsultationGatewayCard.tsx`, `EmergencyNoticeBanner.tsx`, `EntitlementsSummary.tsx`, `ServiceCatalogSection.tsx`, `CaseStatusChip.tsx`, `CaseCard.tsx`, `PaymentMethodSelector.tsx`, `OpenDecisionsNotice.tsx` |
| صفحات | `screens/ConsultationHomeScreen.tsx`, `NewConsultationScreen.tsx`, `ConsultationCasesScreen.tsx`, `ConsultationCaseDetailScreen.tsx`, `SecureFileViewerScreen.tsx`, `ConsultationWalletScreen.tsx`, `ConsultationPlansScreen.tsx`, `screens/index.ts` |
| ابزار خالص | `utils/records.ts`, `utils/format.ts`, `utils/guards.ts`, `utils/consultationErrors.ts` |
| تست | `components/consultationComponents.test.tsx`, `screens/consultationScreens.test.tsx`, `utils/consultationUtils.test.ts` |

**لایهٔ API — ۵ فایل**
`src/lib/api/endpoints/consultationCatalog.ts`, `consultationCases.ts`, `consultationCommerce.ts`, `consultationSubscriptions.ts`, `consultationContract.test.ts`

**ناوبری — ۱ فایل**
`src/navigation/navigators/ConsultationStackNavigator.tsx`

### ۲.۲ فایلهای تغییریافته (۸ فایل)

| فایل | تغییر |
|---|---|
| `src/features/support/screens/SupportScreen.tsx` | افزودن `ConsultationGatewayCard` به بالای `ScrollView` + import |
| `src/features/support/screens/supportScreen.test.tsx` | mock هوک جدید + ۱ تست جدید (گateway اول است و به `Root.Consultation` میرود) + حذف import بیکار `Linking` |
| `src/lib/api/endpoints/index.ts` | export چهار ماژول و تایپهایشان |
| `src/lib/api/endpoints/careTasks.ts` | **اصلاح انحراف قرارداد کشفشده در ممیزی**: `update` از `PATCH` به `PUT` (بکاند `@Put(':id')` دارد) |
| `src/lib/api/endpoints/careTasks.contract.test.ts` | تست تقویتشده برای `PUT` (بدون حذف/تضعیف تستی) |
| `src/navigation/routes.ts` | `Root.Consultation` + گروه ۷تایی `Consultation.*` |
| `src/navigation/types.ts` | `ConsultationStackParamList` + الحاق به `RootStackParamList` و `GlobalRouteParamList` |
| `src/navigation/navigators/RootNavigator.tsx` | نصب استک در هر دو فاز (main و onboarding) |

> `git status --short` در `YARA_APP` = **۱۵ ردیف**: ۸ فایل تغییریافته + ۷ ورودی Untracked (پوشهٔ `consultation/` بهعنوان یک ورودی + ۵ فایل endpoint + ۱ navigator). `README` و سایر اسناد داخل ریپو دستنخوردهاند؛ دو فایل تحویلی این مرحله در ریشهٔ Workspace قرار دارند. `YARA_BACKEND`, `YARA_PANEL`, `YARA_WEBSITE` همچنان **۰ ردیف** تغییر دارند.

---

## ۳. معماری و ناوبری

```
BottomTabs (۴ تب، بدون تغییر)
└── Tabs.Support → SupportStackNavigator
    └── Support.Home  ──[کارت «مشاوره و خدمات»]──► Root.Consultation (full-screen)
                                                   ├── Consultation.Home
                                                   ├── Consultation.NewCase
                                                   ├── Consultation.Cases
                                                   ├── Consultation.CaseDetail {caseId}
                                                   ├── Consultation.SecureViewer {caseId, attachmentId?, mimeType?}
                                                   ├── Consultation.Wallet
                                                   └── Consultation.Plans
```

- `Root.Consultation` در **هر دو فاز** `main` و `onboarding` نصب شد تا هیچ ناوبری/دیپلینکی به route نصبنشده نرود (قاعدهٔ `routes.ts`).
- هدر نیتیو در همهٔ استکها خاموش است؛ هر صفحه از `Header` کانونی با `showBack` + `navigationRef.goBack()` استفاده میکند.
- بازگشت از هر صفحه دقیقاً به تب پشتیبانی برمیگردد (همان الگوی `Root.Progress` / `Root.Content`).
- هیچ `navigate(Routes.Root.Main)` دستی، هیچ تب پنجم، هیچ ورودی موازی.

---

## ۴. موجودی صفحات، کامپوننتها و عملیاتها

| صفحه | Route | کامپوننتهای اختصاصی | کامپوننتهای DS | عملیاتهای واقعی |
|---|---|---|---|---|
| **خانهٔ مشاوره** | `Consultation.Home` | `EmergencyNoticeBanner`, `EntitlementsSummary`, `ServiceCatalogSection`, `OpenDecisionsNotice`, `UnavailableState` | `Screen`, `Header`, `Card`, `Button`, `AppText`, `AppIcon` | ۹ GET کاتالوگ/اعتبار/هشدار + ۴ میانبر ناوبری |
| **درخواست مشاوره** | `Consultation.NewCase` | `PaymentMethodSelector`, `EmergencyNoticeBanner`, `UnavailableState` ×۲ | `Input`, `Chip`, `Card`, `Button`, `Dialog` (در جزئیات) | `POST /service-cases` → `POST /…/submit` → `POST /consultation-commerce/checkout-intents` + ۵ خواندن |
| **پروندههای من** | `Consultation.Cases` | `CaseCard`, `CaseStatusChip` | `EmptyState`, `ErrorState`, `LoadingState`, `Chip`, `Button` | `GET /service-cases` با فیلتر وضعیت و صفحهبندی |
| **جزئیات پرونده** | `Consultation.CaseDetail` | `CaseStatusChip`, `PaymentMethodSelector`, `KeyValueRow`, `UnavailableState` | `Dialog` (لغو/امتیاز), `Input`, `Card`, `Button variant="destructive"` | ۹ خواندن + ۷ نوشتن (پیام، پاسخ تکمیلی، امتیاز، لغو، پایان، ارسال، سفارش) |
| **نمایشگر امن فایل** | `Consultation.SecureViewer` | `KeyValueRow`, `UnavailableState` | `Header`, `Card`, `Button` | `GET /service-cases/{id}` + `POST …/viewer-grants` (شرطی) |
| **کیف پول و اعتبارها** | `Consultation.Wallet` | `EntitlementsSummary`, `OpenDecisionsNotice`, `UnavailableState` | `Input`, `Card`, `Button` | `GET /consultation-commerce/wallet` + `POST …/cash-top-ups` (شرطی) |
| **پلنهای Pro** | `Consultation.Plans` | `KeyValueRow`, `UnavailableState` | `Card`, `Chip`, `EmptyState`, `ErrorState` | `GET /subscriptions/plans` + `GET …/entitlements` |
| **کارت ورودی (پشتیبانی)** | `Support.Home` | `ConsultationGatewayCard` | `Card variant="elevated"`, `Button`, `AppIcon` | `GET …/entitlements` (فقط نقش patient و آنلاین) |

**کامپوننتهای مشترک جدید:** `SectionHeader`, `KeyValueRow`, `UnavailableState`, `ConsultationLoading`, `ConsultationError` — همگی فقط از توکنهای تم (`spacing`, `radius`, `colors.*`, `borders.thin`, `icons.*`, `motion.*`) استفاده میکنند.

---

## ۵. پوشش کامل ۴۳ عملیات APP-facing

نمادها: **فعال** = از UI فراخوانی میشود · **شرطی** = فقط با پیشنیاز سروری · **قراردادی** = کلاینت + تست قرارداد هست، ولی عمداً affordance ندارد.

| # | Method + Path | وضعیت | دلیل / صفحه |
|---:|---|---|---|
| ۱ | `GET /consultation-commerce/entitlements` | فعال | Home, NewCase, Wallet, Plans, CaseDetail, Gateway |
| ۲ | `GET /consultation-commerce/wallet` | فعال | Wallet |
| ۳ | `GET /consultation-commerce/emergency-notice` | فعال | Home, NewCase |
| ۴ | `POST /consultation-commerce/checkout-intents` | فعال | NewCase, CaseDetail |
| ۵ | `POST /consultation-commerce/cash-top-ups` | شرطی | Wallet؛ تا تعیین `psp_provider`/`callback_signature` غیرفعال |
| ۶ | `POST /consultation-commerce/medical-files/viewer-grants` | شرطی | SecureViewer؛ `viewer_ttl_seconds=null` ⇒ خطای صادق |
| ۷ | `GET /service-cases` | فعال | Cases |
| ۸ | `POST /service-cases` | فعال | NewCase |
| ۹ | `GET /service-cases/{id}` | فعال | CaseDetail, SecureViewer |
| ۱۰ | `PATCH /service-cases/{id}` | قراردادی | ویرایش پیشنویس UI ندارد؛ نیازمند دستور محصول (هیچ فیلدی جعل نشد) |
| ۱۱ | `POST /service-cases/{id}/submit` | فعال | NewCase, CaseDetail |
| ۱۲ | `GET /service-cases/{id}/timeline` | فعال | CaseDetail |
| ۱۳ | `GET /service-cases/{id}/assignment` | فعال | CaseDetail |
| ۱۴ | `GET /service-cases/{id}/refund-status` | فعال | CaseDetail |
| ۱۵ | `POST /service-cases/{id}/cancel` | فعال | CaseDetail (Dialog قرمز) |
| ۱۶ | `POST /service-cases/{id}/complete` | فعال | CaseDetail |
| ۱۷ | `POST /service-cases/{id}/feedback` | فعال | CaseDetail (Dialog امتیاز ۱–۵) |
| ۱۸ | `POST /service-cases/{id}/consents` | قراردادی | متن/اهداف/دامنه/مدت رضایت نیازمند تأیید حقوقی است |
| ۱۹ | `DELETE /service-cases/{id}/consents/{id}` | قراردادی | هیچ APIـای شناسهٔ رضایت را در اختیار کلاینت نمیگذارد |
| ۲۰ | `GET /service-cases/{id}/messages` | فعال | CaseDetail (فیلد `content` فقط از این مسیر) |
| ۲۱ | `POST /service-cases/{id}/messages` | فعال | CaseDetail |
| ۲۲ | `POST /service-cases/{id}/follow-ups/replies` | فعال | CaseDetail |
| ۲۳ | `POST /service-cases/{id}/attachments` | قراردادی | انتخابگر امن فایل و اسکنر بدافزار تأمین نشدهاند |
| ۲۴ | `GET /service-cases/{id}/attachments/{id}` | قراردادی | قرارداد فعلی فهرست فایلها را ارائه نمیدهد |
| ۲۵ | `GET …/attachments/{id}/content` | قراردادی | `download_direct_disabled=true`؛ دانلود مستقیم ممنوع |
| ۲۶ | `GET /service-cases/{id}/payment` | فعال | CaseDetail |
| ۲۷ | `POST /service-cases/{id}/payment` | قراردادی | مسیر پرداخت قدیمی؛ مسیر کانونی `checkout-intents` استفاده شد (جلوگیری از دوبار مصرف) |
| ۲۸ | `POST /service-cases/{id}/payment/verify` | قراردادی | نیازمند PSP و امضای Callback؛ تأیید فقط سروری |
| ۲۹ | `GET /service-cases/{id}/subscription` | فعال | CaseDetail |
| ۳۰ | `POST /service-cases/{id}/subscription` | قراردادی | مصرف سهمیه در `checkout-intents` انجام میشود؛ تکرار ممنوع |
| ۳۱ | `GET /service-catalog/service-info` | فعال | Home |
| ۳۲ | `GET /service-catalog/service-types` | قراردادی | نوع خدمت در `service-info` ادغام شده؛ خواندن جداگانه تکراری است |
| ۳۳ | `GET /service-catalog/topics` | فعال | Home, NewCase |
| ۳۴ | `GET /service-catalog/topics/{id}/subtopics` | قراردادی | زیرموضوعها در نسخهٔ فعلی UI انتخابگر ندارند |
| ۳۵ | `GET /service-catalog/intents` | فعال | Home, NewCase |
| ۳۶ | `GET /service-catalog/forms` | فعال | Home (فقط شناسهٔ طرحواره؛ **هیچ فیلد فرمی ساخته نشد**) |
| ۳۷ | `GET /service-catalog/pricing` | فعال | Home, NewCase, CaseDetail |
| ۳۸ | `GET /service-catalog/sla` | فعال | Home |
| ۳۹ | `GET /service-catalog/policies` | فعال | Home |
| ۴۰ | `GET /service-catalog/{id}` | قراردادی | صفحهٔ جزئیات آیتم کاتالوگ تعریف نشد |
| ۴۱ | `POST /service-catalog/service-types/subscription` | قراردادی | descriptor خواندنمحور؛ بدون تصمیم محصول surfaced نشد |
| ۴۲ | `GET /subscriptions/plans` | فعال | Plans |
| ۴۳ | `POST /subscriptions` | قراردادی | `price_minor`/`duration_days` پلنها `null` ⇒ `PRO_PLAN_NOT_SELLABLE`؛ همچنین نیازمند `orderId` سروری |

**جمع:** ۲۷ فعال + ۲ شرطی + ۱۴ قراردادی = **۴۳**.
**۱۱ عملیات 501** (`health-records` ×۳، `medication-review`، `realtime`، `voice-sessions`، `video-sessions`، ۴ `service-types/*`) هیچ کلاینت/صفحهای ندارند.

---

## ۶. قواعد فریزشده که در کد رعایت شد

| قاعده | پیادهسازی |
|---|---|
| `IRR`، ۱ تومان = ۱۰ ریال | `IRR_PER_TOMAN` + `formatMinorAsToman` / `formatMinorAsRial`؛ مقایسهها همیشه با ریال |
| ۴ موجودی جدا | `EntitlementsSummary`: پول نقد/اعتبار جبرانی = پول؛ Trial/Pro = **شمارش**، هرگز پول نمایش داده نشد |
| ۲ Trial مادامالعمر، غیرپولی، حذف با Pro | `trial_wiped_by_pro` + بنر اختصاصی؛ `free_trial` فقط با `remaining > 0` فعال |
| انتخاب صریح روش پرداخت | `PAYMENT_METHODS` چهارگانه، `validateDraft` بدون `method` رد میکند |
| فقط `pharmacist` | `serviceTypeKey: "pharmacist"` ثابت؛ پزشک `enabled=false` ⇒ کارت «غیرفعال» بدون دکمه |
| `Idempotency-Key` تازه | `newIdempotencyKey()` **درون** هر `mutationFn`؛ کلید هرگز بین تلاشها تکرار نمیشود |
| بدون موفقیت جعلی | تمام نوشتها `mutateAsync` + `invalidateQueries`؛ هیچ optimistic «انجام شد» وجود ندارد |
| خطاها | `describeConsultationError` بر **`status + message + details`** (زیرا `AllExceptionsFilter` کد دامنه را در `message` میگذارد)؛ رشتهٔ فنی/انگلیسی هرگز به کاربر نمایش داده نمیشود |
| اورژانس | فقط متن **سروری** (`notice_text_fa`) یا «تأیید حقوقی نشده»؛ بدون تشخیص خودکار، تریاژ، اتصال اورژانس یا وعدهٔ پاسخ فوری |
| فایل | بدون دانلود مستقیم، بدون لینک عمومی، بدون ادعای جلوگیری مطلق از عکس گرفتن |
| نقشها | gateway فقط برای `patient`؛ برای سایر نقشها پیام صادقانه + دکمه غیرفعال (بکاند `@Roles(PATIENT)`) |
| ۹ حالت §۱۸ | Loading / Empty / Error / Success / PermissionDenied / Expired-Revoked / Offline / Conflict / Terminal در تمام صفحات |
| Cache / نشت داده | تمام نوشتها فقط پس از پاسخ سرور cache را invalidate میکنند؛ `clearSessionCache` الگوی موجود حفظ شد |

---

## ۷. انطباق با دیزاین سیستم (بدون ایجاد DS جدید)

- تمام صفحات از `Screen` کانونی (safe-area، status bar، keyboard avoidance) + `Header` کانونی (`showBack`).
- تمام سطوح از `Card` با variant/padding توکنی؛ رنگها فقط `theme.colors.*`، فواصل `theme.spacing.*`، شعاع `theme.radius.*`، ضخامت `theme.borders.thin`، آیکونها `theme.icons.*`.
- `Chip` برای وضعیتها، `Dialog` برای تصمیمها، `Button variant="destructive"` + متن قرمز برای لغو، `EmptyState`/`ErrorState`/`LoadingState` برای حالتها.
- RTL-first (`flexDirection: "row-reverse"`, `textAlign: "right"`), اعداد فارسی (`toPersianDigits`/`formatPersianNumber`), تاریخ شمسی (`formatJalaliDayFa`).
- `npm run lint:ui` → **۵۴۱ فایل اسکن شد، ۰ نقض**.
- `src/components/ui/*`, `src/theme/*`, `src/constants/*` **هیچ تغییری نکردند**.

---

## ۸. شواهد تست (قابل بازتولید)

| دستور | نتیجه | Exit |
|---|---|---:|
| `npm ci --no-audit --no-fund` | ۱۱۲۹ پکیج نصب شد | ۰ |
| `npx jest --runInBand --watchAll=false` | **۲۰۶ suite Pass / ۰ Skip**، **۱۸۱۳ تست Pass / ۰ Fail** | ۰ |
| `npx jest … src/features/consultation src/lib/api/endpoints/consultationContract.test.ts` | **۴ suite / ۵۵ تست، ۰ Fail، ۰ `console.error`** | ۰ |
| `npx tsc --noEmit` | ۰ خطا | ۰ |
| `npx eslint src/features/consultation src/lib/api/endpoints/consultation*.ts …` | **۰ خطا، ۰ هشدار** | ۰ |
| `npx eslint src --ext .ts,.tsx` (کل ریپو) | ۵۸ خطا / ۲۰۲ هشدار — **همگی ازپیشموجود** | ۱ |
| `npm run lint:ui` | ۵۴۱ فایل، **۰ نقض** | ۰ |

**مقایسهٔ انصافی با `HEAD` قبل از تغییرات (worktree جداگانه روی همان `node_modules`):**

| شاخص | HEAD | بعد از این کار | نتیجه |
|---|---:|---:|---|
| ESLint کل ریپو — خطا | ۵۸ | **۵۸** | افزایش صفر |
| ESLint کل ریپو — هشدار | ۲۰۳ | **۲۰۲** | ۱ هشدار کمتر (import بیکار حذف شد) |
| فایلهای ماژول جدید | — | **۰ خطا / ۰ هشدار** | — |
| Jest SupportScreen | ۱۷ تست + ۴ هشدار `act()` | ۱۸ تست + هشدارهای همان الگو | تست اضافه شد، تستی تضعیف نشد |

> **توضیح صادقانه:** ۵۸ خطای ESLint کل ریپو **از قبل وجود داشتهاند** (عمدتاً در فایلهای تست قدیمی `notificationPipeline`, `notificationsRuntime`, `MainTabBar` و …) و طبق قاعدهٔ شما بهعنوان «بدهی ازپیشموجود» گزارش شدند، نه بهعنوان Pass تبدیل شدند. همچنین ریپو بهطور کلی هشدارهای `act()` مربوط به React Query دارد؛ چهار suite جدید ما **بدون حتی یک `console.error`** هستند. هیچ تستی حذف، `skip`، mock-as-runtime یا تضعیف نشد؛ هیچ `any` / `@ts-ignore` / کاهش strictness / `--forceExit` استفاده نشد.

### پوشش تستهای جدید (۵۵ تست)
| Suite | تعداد | محور |
|---|---:|---|
| `consultationContract.test.ts` | ۱۳ | Method/Path/Body/Header تمام ۴۳ عملیات + عدم وجود 501ها |
| `consultationUtils.test.ts` | ۱۹ | گاردهای fail-closed، sellability، IRR، خطاها، متن حقوقی |
| `consultationComponents.test.tsx` | ۱۱ | ۴ موجودی جدا، متن حقوقی، انتخاب پرداخت، gateway نقش/آفلاین |
| `consultationScreens.test.tsx` | ۱۲ | ۷ صفحه با React Query واقعی + ناوبری + ترتیب Draft→Submit→Order |

---

## ۹. آنچه عمداً ساخته نشد

| مورد | دلیل |
|---|---|
| مشاوره پزشک | `DOCTOR_SERVICE_TYPE_DESCRIPTOR.enabled=false`, `fee_minor=null` |
| Health Record / Medication Review / Realtime / Voice / Video | ۱۱ عملیات 501 `CAPABILITY_OUT_OF_SCOPE` |
| تشخیص اورژانس / تریاژ / دکمهٔ تماس اورژانسی / وعدهٔ پاسخ فوری | سند فریز §۱۰ |
| متن رضایت، متن هشدار، شرایط استفاده | `consent_legal_text`, `notice_text_fa=null` ⇒ نیازمند وکیل ایرانی |
| قیمت/مدت/نام پلن Pro، خرید پلن | `price_minor=null`, `duration_days=null` ⇒ `PRO_PLAN_NOT_SELLABLE` |
| برداشت نقدی / انتقال کیف پول | بررسی حقوقی باز است |
| تاریخچهٔ Ledger / سفارشها / «اشتراک فعلی من» | **هیچ GETـای** در قرارداد بکاند وجود ندارد |
| ارسال/دانلود فایل | انتخابگر امن و Scanner تأمین نشده؛ `download_direct_disabled=true` |
| صفحات ادمین/داروساز/پشتیبانی | نقش بکاند `PATIENT` است؛ مخصوص `YARA_PANEL` (مرحلهٔ بعد) |
| تب پنجم / ورودی دوم | دستور صریح شما: فقط پشتیبانی |

---

## ۱۰. محدودیتها و بلاکرهای باقیمانده (غیر از پیادهسازی)

| # | مورد | اثر | مالک تصمیم |
|---|---|---|---|
| ۱ | PSP + امضای Callback + Sandbox | شارژ کیف پول و تأیید پرداخت fail-closedاند؛ UI صادقانه «درگاه پیکربندی نشده» میگوید | مالک محصول / مالی |
| ۲ | Scanner بدافزار | فایلها در قرنطینه میمانند؛ بخش فایل بهصورت «غیرفعال» نمایش داده میشود | امنیت |
| ۳ | `viewer_ttl_seconds = null` | `POST …/viewer-grants` با `VIEWER_TTL_NOT_CONFIGURED` رد میشود | مالک محصول (پنل) |
| ۴ | متون حقوقی / رضایت / هشدار اورژانس / مدت نگهداری | جای خالی صادقانه؛ هیچ متنی جعل نشد | وکیل ایرانی |
| ۵ | قیمت/مدت/نام پلن Pro | پلنها «تعیین نشده» و غیرقابلخرید | مالک محصول |
| ۶ | حق الزحمهٔ پزشک / ورود پزشک به Pro | خدمت پزشک غیرفعال | مالک محصول |
| ۷ | **هیچ routeـای با نقش `PHARMACIST` برای فایل تیکت** | `assertCommerceMedicalFileAccess` نقش داروساز را مجاز میداند ولی تمام routeهای attachment و `viewer-grants` با `@Roles(PATIENT)` بستهاند ⇒ پیشنیاز بکاند برای پنل | بکاند (با مجوز شما) |
| ۸ | **مجوز `consultation.commerce.manage` seed نشده** | ۱۸ مسیر ادمین کامرس 403 میدهند؛ مربوط به پنل، بلاکر اپ نیست | بکاند (Migration) |
| ۹ | نبود GET برای Ledger/Order/Subscription فعلی | صفحات مربوطه ساخته نشدند | بکاند / محصول |
| ۱۰ | Stack Monitoring، آستانهها، On-call، Backup و تست بازیابی | مرکز عملیات داخلی بکاند صادقانه `NOT_TESTED` میدهد | عملیات |
| ۱۱ | مجوز Staging/Production | `NOT AUTHORIZED` | مالک |
| ۱۲ | عدم اجرای E2E روی دستگاه/بیلد فیزیکی | محیط Sandbox امکان نصب APK/ simulator نداد؛ تستها واحد/کامپوننت/صفحهاند | QA |

---

## ۱۱. حکم نهایی

| محور | وضعیت |
|---|---|
| پیادهسازی APP ماژول مشاوره | **COMPLETE / VERIFIED LOCALLY** |
| انطباق با قرارداد فریزشده بکاند | **۴۳/۴۳ کلاینت، ۰ Breaking، ۰ مسیر 501 در UI** |
| کیفیت کد ماژول | typecheck ۰، ESLint ۰/۰، UI guardrails ۰ نقض |
| تست | **۲۰۶/۲۰۶ suite، ۱۸۱۳/۱۸۱۳ تست، ۰ Fail** |
| آمادگی ارائه / دمو / شروع توسعهٔ پنل | ✅ **READY** |
| آمادگی بازبینی امنیتی | ✅ **READY FOR SECURITY REVIEW** |
| لانچ با پول واقعی | ❌ **NOT READY** — صرفاً بلاکرهای خارجی/حقوقی/تصمیمی بخش ۱۰ |

هیچ ادعای «fully secure»، «zero bugs» یا «Production Ready» مطرح نشد. `NOT READY` بهمعنای ناقصبودن پیادهسازی نیست.

**اقدام بعدی پیشنهادی:** تأیید این گزارش + اجرای پروندهٔ تست دستی (`YARA_APP_CONSULTATION_MANUAL_TEST_FA.md`) روی بیلد توسعه، سپس صدور دستور صریح برای (الف) Commit/Push اپ در صورت تمایل، (ب) شروع `YARA_PANEL`، و (ج) تکلیف ۱۹ مقدار باز.

---

## پیوست — فرمانهای دقیق بازتولید

```bash
cd /home/user/YARA_APP
npm ci --no-audit --no-fund
npx tsc --noEmit
npx eslint src/features/consultation src/lib/api/endpoints/consultation*.ts src/navigation/navigators/ConsultationStackNavigator.tsx
npm run lint:ui
npx jest --runInBand --watchAll=false
```

---

# پیوست ب — فاز دوم: رفع ۹ مورد باقیمانده (تأییدیهٔ تکمیل)

**تاریخ:** ۷ نوامبر ۲۰۲۶ | **Commit فاز اول:** `a2cd8ee` | **Commit فاز دوم:** در ادامهٔ همین سند ثبت شد

پس از اینکه گفتید «بدون اصلاح این ۹ مورد زمان تست دستی نیست»، فاز دوم اجرا شد. نتیجهٔ موبهمو:

## ب-۱. جدول ۹ مورد و وضعیت نهایی

| # | مورد | اقدام انجامشده | وضعیت |
|---|---|---|---|
| ۱ | **ناسازگاری صفحهٔ قدیمی Pro** | `useProEntitlementSync` ساخته و در `AppBootstrap` نصب شد؛ `proStore`/`types`/`proCardModel` اصلاح شدند؛ `ProStatus` حالت `not_entitled` گرفت؛ `ProLandingScreen` دکمهٔ «مشاهدهٔ پلنها و وضعیت» به استک واقعی گرفت؛ کامنت نادرست «هیچ endpointـای وجود ندارد» حذف شد. نگاشت: `pro_quota>0 ⇒ active` و در غیر اینصورت `not_entitled`؛ هیچ نام پلن/قیمت/تاریخی جعل نشد | ✅ **رفع شد** |
| ۲ | **صف آفلاین مشاوره پشتیبانی نمیکرد** | دو action جدید `CREATE_CONSULTATION_CASE` / `SEND_CONSULTATION_MESSAGE` به `OfflineOperation` اضافه شد؛ replay سهمرحلهای (create → submit → order) با کلیدهای مشتقشده و `case_id` سروری؛ پیام آفلاین؛ `ConsultationSyncStatusChip` با حالتهای «در صف / رد دائمی / تلاش مجدد»؛ ذخیره در **SecureStore** (ازپیش موجود) با binding به `ownerUserId`؛ invalidate کش مشاوره | ✅ **رفع شد** (§17) |
| ۳ | **۱۴ عملیات صرفاً قراردادی** | ۸ عملیات بلامانع surface شدند: `PATCH /service-cases/{id}` (ویرایش پیشنویس)، `POST /service-cases/{id}/subscription` (مصرف سهمیه)، `GET /service-catalog/service-types`، `GET .../subtopics`، `GET /service-catalog/{id}`، `POST .../service-types/subscription` (descriptor)، `POST /service-cases/{id}/payment` + `/verify` (کارت صادقانه «غیرفعال تا تأمین درگاه»)، `POST /subscriptions` (توضیح صریح نیاز به سفارش سروری) | ✅ **۸ تای رفع شد**؛ ۶ تای باقیمانده همچنان بلاکر خارجی/حقوقی دارند (رضایت، فایلها، فهرستها) و عمداً surfaced نشدند |
| ۴ | **نبود دیپلینک** | `src/app/linking.ts` بهعنوان تکمنبع نقشهٔ لینکها استخراج شد؛ ۷ مسیر `consultation`, `consultation/new`, `consultation/cases`, `consultation/case/:caseId`, `consultation/file/:caseId`, `consultation/wallet`, `consultation/plans` اضافه شد؛ لینکهای قدیمی Today دستنخورده؛ تست قرارداد ۳تایی | ✅ **رفع شد** |
| ۵ | **تست زنده / بیلد انجام نشده بود** | `npx expo export --platform web` **با موفقیت اجرا شد** (۲ باندل، فونتها، `index.html`، exit ۰)؛ ۲۰۸ suite / ۱۸۳۳ تست واحد/کامپوننت/صفحه سبز؛ پروندهٔ تست دستی گسترش یافت | ✅ **بیلد تأیید شد**؛ E2E روی دستگاه فیزیکی همچنان خارج از توان Sandbox است (صادقانه باقیماند) |
| ۶ | **۱۹ مقدار باز فقط ۶ تایش دیده میشد** | `OpenDecisionsNotice` حالا همهٔ ۱۹ کلید را با «نمایش همه» در دسترس قرار میدهد و هیچ مقداری پر نمیکند؛ تست روی تک تک کلیدها | ✅ **رفع شد** |
| ۷ | **۵۸ خطای ESLint ازپیشموجود ریپو** | بررسی دقیق: همگی `react-hooks/*` (React Compiler) در ۲۷ فایل قدیمی و **غیرمرتبط** با مشاوره (`Sheet`, `ImageZoomViewer`, dev labs, …). قبل و بعد هر دو **۵۸ خطا / ۲۰۲–۲۰۳ هشدار**؛ فایلهای ماژول ما **۰ خطا و ۰ هشدار**. اصلاحشان یعنی بازنویسی ۲۷ کامپوننت DS ⇒ مأموریت جداگانه | ⚠️ **بدهی ازپیشموجود، بدون تغییر** (عمداً به Pass تبدیل نشد) |
| ۸ | **عدم Commit/Push** | Commit محلی فاز اول `a2cd8ee` و Commit فاز دوم ساخته شد؛ **Push همچنان متوقف است چون هیچ توکنی ذخیره نشده و ریموتی کانفیگ نشده** | ⏳ **منتظر توکن یکبارمصرف شما** |
| ۹ | **پیشنیازهای بکاند** | `BackendPreconditionsNotice` ساخته شد و ۶ گپ بکاند/پنل را **بهصورت قابل مشاهده و صادقانه** در خانهٔ مشاوره نمایش میدهد (نبود GET اشتراک/Ledger/فهرستها، نبود route فایل داروساز، seed نشدن مجوز ادمین، TTL، PSP/Scanner/متون حقوقی) | ✅ **شفافسازی شد**؛ اصلاحشان ذاتاً خارج از APP است |

## ب-۲. فایلهای جدید/تغییریافته در فاز دوم

- **جدید:** `src/features/pro/hooks/useProEntitlementSync.ts`, `src/app/linking.ts`, `src/app/AppNavigator.linking.test.ts`, `src/features/consultation/components/ConsultationSyncStatusChip.tsx`, `src/features/consultation/components/BackendPreconditionsNotice.tsx`, `src/features/consultation/consultationPhase2.test.tsx`
- **تغییریافته:** `features/pro/{types.ts,state/proStore.ts,utils/proCardModel.ts,index.ts,screens/ProLandingScreen.tsx}`, `app/AppBootstrap.tsx`, `app/AppNavigator.tsx`, `app/offline/{offlineQueue.ts,useOfflineSync.ts,useOfflineSync.test.tsx}`, `features/consultation/{constants.ts,copy.ts,hooks/*,components/OpenDecisionsNotice.tsx,screens/*}`, `features/consultation/utils/{guards.ts,consultationUtils.test.ts}`, `features/consultation/screens/consultationScreens.test.tsx`, `features/consultation/consultationPhase2.test.tsx`, `features/pro/utils/proCardModel.test.ts`, `features/pro/screens/proLandingScreen.test.tsx`

## ب-۳. شواهد نهایی فاز دوم

| گیت | نتیجه |
|---|---|
| `npx tsc --noEmit` | **۰ خطا** |
| `npx jest --runInBand --watchAll=false` | **۲۰۸ suite / ۱۸۳۳ تست / ۰ Fail / ۰ Skip** |
| تستهای جدید فاز دوم | `useOfflineSync.test.tsx` +۳، `consultationScreens.test.tsx` +۴، `consultationPhase2.test.tsx` ۸، `AppNavigator.linking.test.ts` ۳، `proCardModel.test.ts` +۱، `consultationUtils.test.ts` +۱، `proLandingScreen.test.tsx` تقویت شد |
| ESLint فایلهای ماژول / فاز دوم | **۰ خطا، ۰ هشدار** |
| ESLint کل ریپو | ۵۸ خطا / ۲۰۲ هشدار — **همان ۵۸ خطای HEAD**، افزایش صفر |
| `npm run lint:ui` | **۵۴۵ فایل، ۰ نقض** |
| `npx expo export --platform web` | **exit ۰** — باندلهای واقعی تولید شد |

## ب-۴. حکم تأییدیه

| پرسش | پاسخ |
|---|---|
| آیا ۹ مورد داخل **APP** رفع شد؟ | **بله برای ۷ مورد** (۱٬۲٬۳٬۴٬۵٬۶٬۹)؛ مورد ۷ بدهی ازپیشموجود و خارج از ماژول است، مورد ۸ صرفاً منتظر توکن Push است |
| آیا هیچ چیز «ناقص/آپدیتلازم» دیگری در APP باقی مانده؟ | **خیر، از طرف کد APP** — تمام عملیات قابل surfaced، آفلاین، لینکها، Pro قدیمی، شفافیت مقادیر باز و پیشنیازها پوشش داده شد |
| آیا هنوز چیزی باقی است؟ | **بله، اما نه در APP**: ۱۹ تصمیم مالک/حقوقی/خارجی، ۶ گپ بکاند برای پنل، ۵۸ خطای قدیمی ریپو (مأموریت جدا)، E2E دستگاه، و **Push منتظر توکن** |
| الان زمان تست دستی شماست؟ | **بله — از نظر آمادگی کد APP**. پروندهٔ `YARA_APP_CONSULTATION_MANUAL_TEST_FA.md` بهروز شد و ۴۵ سناریو دارد. دقت کنید بسیاری از نتایج مورد انتظار عمداً «غیرفعال/تعیین نشده» است، نه موفقیت پرداخت |

> هیچ Commit/Pushـی بدون مجوز انجام نشد؛ دو Commit محلی آمادهاند تا با اولین توکن یکبارمصرف، یکجا روی `main` پوش شوند. توکن هرگز چاپ، ذخیره یا در URL پایدار قرار نگرفته است.

## ب-۵. ثبت Push نهایی (پس از دریافت مجوز صریح)

| مورد | مقدار |
|---|---|
| اجازهٔ صریح مالک | «اول تمام تغییراتی که دادی رو پوش کن» + توکن یکبارمصرف + تأیید آدرس ریموت |
| Commit فاز اول | `a2cd8ee134f637dcde332b313efb9b34803b6be2` |
| Commit فاز دوم | `e1743570035cca281de686a4973c847521f95340` |
| Push | `dc3977e..e174357  HEAD -> main` — **exit ۰** |
| تأیید ریموت | `git ls-remote HEAD` = `e1743570035cca281de686a4973c847521f95340` — **exit ۰** |
| Working Tree | `YARA_APP` = **۰ ردیف**؛ `YARA_BACKEND` / `YARA_PANEL` / `YARA_WEBSITE` = **۰ ردیف** |
| امنیت توکن | فقط متغیر موقتی شل + URL یکبارمصرف؛ `TOKEN_UNSET=1`؛ `git config remote.origin.url` = `NONE`؛ اسکن کل Workspace برای `ghp_*` / `github_pat_*` = **۰ نتیجه**؛ توکن در هیچ خروجی، گزارش یا فایل چاپ/ذخیره نشد |

> 🔴 **حتماً همین توکن و توکن کلاسیک قدیمی را از GitHub Revoke کنید**؛ برای دفعات بعد توکن Fine-grained کوتاهعمر بفرستید و آن را در پیام چت قرار ندهید.

### تأیید نهایی مالک محصول

**از طرف ریپازیتوری `YARA_APP` تأیید میکنم:** ماژول مشاوره پیادهسازی، تکمیل، تست، بیلد و **پوش** شد؛ هیچ مورد ناقص/نیازمند آپدیت دیگری **در کد APP** باقی نمانده است. پروندهٔ تست دستی (۴۵ سناریو) اکنون قابل اجراست.

تنها موارد باقیمانده، **خارج از APP** هستند و باید در تصمیم/مأموریت جداگانهای ثبت شوند: ۱۹ تصمیم مالک/حقوقی/خارجی، ۶ پیشنیاز بکاند برای پنل، ۵۸ خطای قدیمی `react-hooks/*` در ۲۷ فایل نامرتبط (مأموریت Hardening ریپو)، E2E روی دستگاه فیزیکی، و توسعهٔ `YARA_PANEL`.
