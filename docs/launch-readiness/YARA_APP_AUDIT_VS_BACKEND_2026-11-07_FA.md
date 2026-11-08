# ممیزی دقیق `YARA_APP` در برابر بکاند فریزشدهٔ یارا

**تاریخ:** ۷ نوامبر ۲۰۲۶ (Asia/Tehran)
**مبنای ممیزی:** کد واقعی سه ریپازیتوری، بدون اجرای سرور و بدون حدس
**فایل مکمل:** `YARA_PANEL_AUDIT_VS_BACKEND_2026-11-07_FA.md`

| ریپو | HEAD | Working Tree | توضیح |
|---|---|---|---|
| `YARA_BACKEND` | `a9b1f70ccef4daf53402d6b230908d1590e514a6` | ۰ ردیف | قرارداد فریزشده، ۴۲۸ مسیر / ۵۱۶ عملیات، ۷۳ Migration، ۱۹ جدول `consultation_commerce` |
| `YARA_APP` | `dc3977ec4ffb09cc33e6f1971281779264e7db0b` | ۰ ردیف | موضوع این گزارش؛ آخرین تغییر «CareTask + Today» |
| `YARA_PANEL` | `375419f65fa9990d72cab5458e42e6eed8357276` | ۰ ردیف | در فایل جداگانه بررسی شد |
| `YARA_WEBSITE` | `1eee38b3cf42539bdf062cde8d3a1aca4b168762` | ۰ ردیف | خارج از قرارداد بالینی؛ در این ممیزی تغییری لازم ندارد |

> **کار انجامشده در این مرحله:** فقط خواندن کد و تولید این دو گزارش در ریشهٔ Workspace. **هیچ فایلی داخل `YARA_APP` / `YARA_PANEL` / `YARA_BACKEND` تغییر نکرده، هیچ Commit / Push / Merge / Deploy / Migrationـای انجام نشده است.** اسناد `FRONTEND_UX_GAP_ANALYSIS_FA.md` و `YARA_CARE_CIRCLE_FRONTEND_SPEC_FA.md` (مورخ ۲۰۲۶-۱۱-۰۴، مبنا `3fad651` / `4cc55c3`) صرفاً بهعنوان مرجع تاریخی خوانده شدند؛ چند ادعای آنها با HEAD فعلی منقضی شده و در بخش ۵ صریحاً اصلاح گردیده است.

---

## ۰. قاعدهٔ «بدون حدسیات» در این سند

1. **هر عدد و هر مسیر** یا از `openapi/openapi-v1.yaml` بکاند، یا از اسکن مستقیم فایلهای `src` فرانت، یا از کد کنترلر/سرویس بکاند استخراج شده است. روش استخراج در بخش ۲ آمده.
2. **هیچ مقدار محصولی، مالی، حقوقی، پزشکی یا وندوری جعل نشد.** تمام مقادیر `null`، `enabled=false`، `false` و `NOT_TESTED` عیناً از `src/modules/consultation-commerce/constants.ts` و سرویسها نقل شدهاند.
3. **نام صفحهها و کامپوننتهای بخش ۶ «برچسب مهندسی پیشنهادی» هستند** که مستقیماً از نام مسیرهای API و قرارداد ناوبری فعلی اپ (`Routes.*`) گرفته شدهاند؛ اینها **تصمیم محصول یا طراحی نیستند**. نام نهایی، ترتیب، اولویت و اسکوپ عرضه در دستور مرحلهٔ بعدی شما تعیین میشود. آنچه قطعی است «وجود/عدم وجود API»، «فیلدهای request/response»، «نقش» و «گیتهای امنیتی» است.
4. هیچ صفحهای برای قابلیت **بدون API**، **501 / default-deny**، **`enabled=false`** یا **مقدار تصمیمگرفتهنشده** پیشنهاد نمیشود؛ این موارد در بخش ۸ و ۹ بهصورت «ممنوع / مسدود» فهرست شدهاند.
5. از آنجا که مأموریت «Consultation Commerce» صرفاً بکاندی اجرا شد و اسناد بکاند عبارت `APP Workflow Coverage: پوشش دارد` را دارند، این ممیزی **آن ادعا را با کد فرانت راستیآزمایی کرد**: ادعا ناظر بر «پوشش قرارداد» است، **نه پیادهسازی UI** (بخش ۴).

---

## ۱. وضعیت واقعی `YARA_APP` امروز

| محور | مقدار دقیق | محل |
|---|---|---|
| نام پکیج / نسخه | `patiennt-app@1.211.12` | `package.json` |
| پلتفرم | Expo `~57.0.24` + React Native `0.86.3` + React `19.2.3` + TypeScript `~6.0.3` | `package.json` |
| کتابخانهها | React Navigation 7 (bottom-tabs + native-stack)، `@tanstack/react-query@5`، `axios@1.16`، `zustand@5`، `expo-secure-store`، `expo-camera`، `react-native-svg`، `lucide-react-native` | `package.json` |
| تعداد فایلهای `src` | **۷۷۴** | `find YARA_APP/src -type f` |
| تعداد فایلهای تست | **۲۰۰** (`*.test.ts` / `*.test.tsx`) | همان |
| تعداد صفحات (screens، بدون تست) | **۹۶** | `find .../screens/*.tsx` |
| اسکریپتها | `start`، `android`، `ios`، `web`، `lint` (`expo lint`)، `lint:ui`، `test` (`jest`)، `typecheck` (`tsc --noEmit`)، `doctor` | `package.json` |
| ماژولهای کلاینت API | **۱۸ ماژول + `index.ts`** در `src/lib/api/endpoints/` | `wc -l` |
| عملیات API مصرفی | **۱۴۵ عملیات یکتای (Method, Path)** که **۱۴۴** تای آن عیناً در OpenAPI بکاند هست | بخش ۲ |
| تنظیمات اتصال | `src/config/env.ts` → `env.apiBaseUrl`؛ `apiClient` با Bearer در حافظه، refresh تکپرواز، نرمالسازی `SalamatError` | `src/lib/api/client.ts` |

### ۱.۱ درخت ناوبری (واقعی، از `src/navigation/routes.ts` + navigators)

| سطح | مسیرها | وضعیت نصب |
|---|---|---|
| فازهای ریشه | `Root.Loading`، `Root.Intro`، `Root.Auth`، `Root.Pin`، `Root.Account`، `Root.CareNetwork`، `Root.Companion`، `Root.Progress`، `Root.Content`، `Root.Main` | `RootNavigator.tsx`؛ فازها store-drivenاند و نباید با `navigate()` دستی جابجا شوند |
| تبهای پایین (۴ تب، ثابت) | `Tabs.Today`، `Tabs.Support`، `Tabs.Treatment`، `Tabs.Profile` | `BottomTabsNavigator.tsx` + `MainTabBar.tsx` |
| `TodayStack` | `Today.Home`, `Calendar`, `ReminderDetail`, `MeasurementEntry`, `ActivityEntry`, `SymptomEntry`, `Messages` | نصبشده |
| `TreatmentStack` | **۲۱ مسیر `Treatment.*` + ۸ مسیر `Settings.*` + ۸ مسیر `Reminder.*`**: خانه، تنظیمات، جزئیات آیتم، ویزارد دارو، ۴ صفحهٔ مدیریت دارو، انتخاب گیرنده، ثبت علائم، ۵ گام ویزارد یادآوری دارو | نصبشده |
| `AccountStack` (تب پروفایل) | `Account.Onboarding`, `ConnectOptional`, `CreatePatient`, `EditPatient`, `CreateCaregiver`, `EditCaregiver`, `Home`, `Details`, `Settings`، ۸ مسیر `Settings.*`، `Pro.Landing` | نصبشده |
| `CareNetworkStack` | **۱۶ مسیر**: `Home`, `Permissions`, `Code`, `EnterCode`, `ScanQR`, `Confirmation`, `Detail`, `EditPermissions`, `Tasks`, `TaskCreate`, `TaskDetail`, `Activity`, `Report`, `NotificationSettings`, `Handovers`, `Calendar` | `CareNetworkStackNavigator.tsx` |
| `CompanionStack` | **۶ مسیر**: `People`, `Home`, `Tasks`, `Report`, `Handovers`, `Calendar` | `CompanionStackNavigator.tsx` |
| `ProgressStack` | `Home`, `Customize`, `ExportPdf`, `OnlineView`, `GrantedView` | نصبشده |
| `ContentStack` | `ForYou`, `Article`, `Saved`, `Journeys`, `Journey` | نصبشده |
| `SupportStack` | `Home`, `Tickets`, `TicketDetail`, `CreateTicket` | نصبشده |

### ۱.۲ موجودی صفحات بهتفکیک فیچر

| فیچر | screens | components | hooks | پوشش فعلی |
|---|---:|---:|---:|---|
| `account` | ۷ | ۸ | ۵ | هاب پروفایل، ساخت/ویرایش پروفایل بیمار و مراقب، کارت Pro |
| `auth` | ۵ | ۱ | ۷ | OTP، ورود، ثبتنام، فراموشی رمز، PIN |
| `companion` | ۶ | ۱ | ۰ | **تجربهٔ همراه کامل**: افراد تحت حمایت، خانه، وظایف، گزارش، Handover، تقویم |
| `connection` | ۱۶ | ۱۲ | ۳ | شبکهٔ مراقبت، کد/QR، تأیید، مجوزها، ویرایش مجوز، تاریخچه، وظایف، گزارش، تنظیمات اعلان |
| `content` | ۵ | ۱۳ | ۴ | «برای من»، مقاله، ذخیره، Journey |
| `onboarding` | ۲ | ۰ | ۰ | Intro، ConnectOptional |
| `pro` | **۱** | ۲ | ۱ | **فقط `ProLandingScreen` اطلاعاتی** |
| `progress` | ۵ | ۱۷ | ۲ |aggregate، سفارشیسازی، PDF، کد اشتراک، نمایش اعطاشده |
| `reminder` | ۱۰ | ۲۱ | ۰ | ویزارد ۷گام، الگو، جزئیات، مرور |
| `settings` | ۸ | ۲ | ۰ | هاب، ظاهر، ترجیحات، اعلان، امنیت، رضایتها، داده، سلامت |
| `support` | ۴ | ۲ | ۳ | تیکتها، جزئیات، ساخت تیکت |
| `today` | ۷ | ۴ | ۱ | خانه، تقویم، جزئیات یادآوری، ثبت اندازهگیری/فعالیت/علائم، پیامها |
| `treatment` | ۲۰ | ۲۱ | ۷ | دارو، اندازهگیری، فعالیت، علائم، گیرندهٔ مراقبت، ۴ صفحهٔ مدیریت دارو |

> فهرست کامل نام فایلهای screens در پیوست الف آمده است.

### ۱.۳ لایهٔ API، State، آفلاین و Design System

- **کلاینتها (۱۸ ماژول):** `account`, `activity`, `auth`, `careHandovers`, `careTasks`, `caregiver`, `connection`, `consentContract`, `content`, `measurement`, `medication`, `notification`, `patient`, `progress`, `reminder`, `settings`, `support`, `symptom`. `index.ts` فقط ۱۵ تا از آنها را export میکند؛ `content`، `support`، `consentContract` مستقیماً import میشوند.
- **خطاها:** `src/lib/api/errors.ts` شامل `ApiErrorCode` (۱۸ کد عمومی + ۷ کد رابطهای)، `SalamatError`, `NetworkError`, `TimeoutError`. `errorMessages.ts` (`describeApiError`) صرفاً بر **HTTP status** سوئیچ میکند، نه بر کد دامنه. `src/features/connection/utils/connectionErrors.ts` و `careTaskErrors.ts` نگاشت محدود `CONSENT_WITHDRAWN` / `RELATIONSHIP_AMBIGUOUS` دارند.
- **آفلاین:** `src/app/offline/offlineQueue.ts` (صف پایدار، `blockOperation(id, status)`)، `useOfflineSync.ts` (replay امن، `isDeterministicOfflineReplayFailure`، invalidation)، `localNotifications.ts`، `serializedStorage.ts`. عملیات پشتیbanیشده: یادآوری، دارو، **CREATE_CARE_TASK / COMPLETE_CARE_TASK**، ویزارد دارو.
- **State:** Zustand (`accountStore`, `authStore`, `pinStore`, `settingsStore`, `medicationWizardStore`, `useProStore`) + React Query (`queryClient.ts`).
- **Design System موجود (قابل استفاده مجدد، بدون ایجاد DS جدید):** `Screen`, `Header`, `AppText`, `Button`, `Card`, `Chip`, `Dialog`, `Sheet`, `Input`, `CodeInput`, `Checkbox`, `Radio`, `Slider`, `Spinner`, `IconButton`, `TextButton`, `SearchField`, `PersonPicker`, `SettingsControls`, `WaveHeader`, `FloatingAddButton`؛ کامپوننتهای `feedback` (`EmptyState`, `ErrorState`, `LoadingState`, `OfflineBanner`, `StaleIndicator`, `SuccessState`, `skeleton`, `toastConfig`)؛ `motion` (`AnimatedPressable`, `Collapse`, `ImageZoomViewer`, `SwipeActionRow`, `ReadingProgressBar`)؛ توکنها در `src/constants/*` و `src/theme/*`؛ تقویم جلالی در `src/shared/calendar`.
- **Pro فعلی:** `src/features/pro/state/proStore.ts` مقدار ثابت `PRO_NOT_CONFIGURED = {status:"not_configured", plan:null, current_period_end:null, renews_at:null}` را نگه میدارد و کامنت آن صریحاً مینویسد: «There is no subscription backend to query — no table, no endpoint, no payment provider». `ProLandingScreen.tsx` هیچ دکمهٔ خرید/قیمت/چکاوت ندارد و `proLandingScreen.test.tsx` روی «هیچچیزی نمیفروشد» assert میکند. **این دقیقاً نقطهای است که اکنون بکاند واقعی برایش وجود دارد.**

### ۱.۴ جستوجوی مستقیم «مشاوره / consultation / commerce»

| عبارت | نتیجه در `YARA_APP/src` |
|---|---|
| `مشاوره` | **۰ فایل** |
| `consultation-commerce` / `service-cases` / `service-catalog` / `checkout-intents` / `entitlements` / `wallet` / `viewer-grants` | **۰ فایل** |
| `subscription` / `pro plan` | فقط `features/pro` (توضیح «هیچ بکاندی وجود ندارد») و event-listener متغیرها |
| `free_trial` / `settlement` / `refund` / `medical-file` | **۰ فایل** |

**نتیجهٔ قطعی:** ماژول مشاوره/کامرس در اپ **اصلاً وجود ندارد**؛ حتی یک کلاینت، تایپ، route، یا رشتهٔ رابط کاربری برای آن نیست.

---

## ۲. روش ساخت ماتریس پوشش (قابل بازتولید)

1. خواندن `YARA_BACKEND/openapi/openapi-v1.yaml` → **۴۲۸ مسیر، ۵۱۶ عملیات** (`get/post/put/patch/delete`).
2. استخراج تمام فراخوانیهای `apiClient.<method>(...)` از `YARA_APP/src` (بهجز فایلهای تست)، با حل `const *_PREFIX = "/..."` و template literalها و نرمالسازی `{param}` / `${...}` به `{}`.
3. همان کار برای `YARA_PANEL/src` بهعلاوهٔ رجیستری `ENDPOINTS` در `src/api/endpoints.js`.
4. تطبیق دقیق `(Method, Path)` با OpenAPI.

| نتیجه | عدد |
|---|---:|
| عملیات یکتای APP | **۱۴۵** |
| تطابق دقیق APP با بکاند | **۱۴۴** |
| عملیات APP که در بکاند **وجود ندارد** | **۱** ← `PATCH /care-tasks/{id}` |
| عملیات یکتای PANEL | **۱۳۸** (همه دقیق) |
| پوشش تجمیعی APP ∪ PANEL | **۲۶۷ / ۵۱۶** |
| بدون مصرفکنندهٔ فرانت | **۲۴۹ / ۵۱۶** |

### ماتریس پوشش بر حسب پیشوند (همهٔ ۳۴ پیشوند بکاند)

| پیشوند | بکاند | پوشش | باقیمانده | تفسیر برای APP |
|---|---:|---:|---:|---|
| `content` | ۸۳ | ۵۸ | ۲۵ | عمدتاً ادمین محتوا → PANEL؛ بخش خواننده در اپ موجود |
| `pharmacist-services` | ۵۹ | **۰** | ۵۹ | کاملاً PANEL (۱۲ داروساز + ۴۷ ادمین) |
| `admin` | ۳۷ | ۲۸ | ۹ | PANEL |
| `service-cases` | ۳۱ | **۰** | ۳۱ | **APP** (۲۴ واقعی + ۷ مسدود 501) |
| `medication` | ۳۰ | ۲۲ | ۸ | اپ عمدتاً پوشش داده؛ ۳ تای باقیمانده `[STUB]`اند |
| `consultation-commerce` | ۲۶ | **۰** | ۲۶ | **APP ۶ + PANEL ۱۸ ادمین + ۲ ارائهدهنده** |
| `pharmacy` | ۲۳ | ۱۵ | ۸ | PANEL |
| `pharmacist` | ۲۲ | ۲۰ | ۲ | PANEL |
| `auth` | ۱۸ | ۱۶ | ۲ | مشترک |
| `account` | ۱۸ | ۱۶ | ۲ | APP |
| `support` | ۱۵ | ۱۳ | ۲ | مشترک |
| `service-catalog` | ۱۵ | **۰** | ۱۵ | **APP ۱۱ واقعی + ۴ مسدود** |
| `reminders` | ۱۴ | ۸ | ۶ | APP (بخش ادمین/عملیات باقیمانده) |
| `patient` | ۱۴ | ۷ | ۷ | APP / PANEL |
| `progress` | ۱۳ | ۱۳ | ۰ | ✅ کامل |
| `measurement` | ۹ | ۴ | ۵ | APP (analytics/trendها بدون مصرفکننده) |
| `symptoms` | ۹ | ۴ | ۵ | APP |
| `care-tasks` | ۸ | ۷ | **۱** | همان `PUT /care-tasks/{id}` که اپ `PATCH` میفرستد |
| `notifications` | ۷ | ۳ | ۴ | APP |
| `connection-requests` | ۷ | ۷ | ۰ | ✅ کامل |
| `connections` | ۷ | ۷ | ۰ | ✅ کامل |
| `doctor` | ۶ | ۴ | ۲ | PANEL |
| `activities` | ۶ | ۳ | ۳ | APP |
| `care-handovers` | ۶ | ۵ | ۱ | APP |
| `medication-adherence` | ۵ | **۰** | ۵ | بکاند هست، هیچ UI ندارد (بخش ۵، P2) |
| `caregiver` | ۵ | ۲ | ۳ | APP |
| `health` | ۵ | ۳ | ۲ | APP |
| `routines` | ۴ | **۰** | ۴ | بکاند هست، هیچ UI ندارد (بخش ۵، P2) |
| `relationship-consents` | ۳ | **۰** | ۳ | بکاند هست، هیچ UI ندارد (بخش ۵، P2) |
| `symptom-logs` | ۳ | ۱ | ۲ | APP |
| `care-reports` | ۲ | **۰** | ۲ | بکاند هست، هیچ UI ندارد (بخش ۵، P2) |
| `user` | ۲ | ۰ | ۲ | APP |
| `subscriptions` | ۲ | **۰** | ۲ | **APP** |
| `blocks` | ۱ | ۰ | ۱ | APP |
| `conditions` | ۱ | ۱ | ۰ | ✅ |

---

## ۳. آنچه «در بکاند وجود دارد» و مخاطبش APP است

| گروه | تعداد | نقش سرور | محل سرویس |
|---|---:|---|---|
| `/consultation-commerce/*` (بیمار) | **۶** | `@Roles(PATIENT)` | `controllers/patient.controller.ts` |
| `/service-cases/*` واقعی | **۲۴** | `@Roles(PATIENT)` | `controllers/service-cases.controller.ts` + `unsupported-capability.controller.ts` (۲ مسیر Pro) |
| `/service-catalog/*` واقعی | **۱۱** | `PATIENT, PHARMACIST, ADMIN, SUPER_ADMIN` | `controllers/service-catalog.controller.ts` |
| `/subscriptions/*` | **۲** | `ALL_ACTORS` (همگرا شده با `SubscriptionGatewayService`) | `controllers/subscription-boundary.controller.ts` |
| **جمع عملیات APP-facing** | **۴۳** | — | فهرست کامل در پیوست ب |

**مسدود / ممنوع (۱۱ عملیات 501):** ۳ مسیر `health-records`، `medication-review`، `realtime`، `voice-sessions`، `video-sessions`، و ۴ مسیر `POST /service-catalog/service-types/{medication-review|realtime-consultation|voice-consultation|video-consultation}`. اینها در `OUT_OF_SCOPE_CAPABILITIES` باقی ماندهاند حتی بعد از گزینهٔ «الف».

### قراردادهای کلیدی که UI باید عیناً رعایت کند

| موضوع | مقدار واقعی | منبع |
|---|---|---|
| واحد پول | `IRR` (ریال)، `۱ تومان = ۱۰ ریال` | `constants.ts` |
| قیمت تکی مشاوره | `single_price_minor = ۵۰۰٬۰۰۰ IRR` | `FROZEN_DEFAULTS.pricing` |
| سهم داروساز / پلتفرم | `۳۵۰٬۰۰۰` / `۱۵۰٬۰۰۰` IRR (مبالغ صریح؛ `commission_bps` فقط گزارش) | همان + `CommercePricingBridgeService` |
| Free Trial | ۲ بار **مادامالعمر**، غیرپولی، بدون انقضا، غیرقابلانتقال، مصرف فقط با انتخاب صریح، حذف با اولین Pro | `FROZEN_DEFAULTS.trial` |
| Pro | سهمیه ۸ / ۱۵ / ۲۰، فقط داروساز، بدون انتقال سهمیه، `price_minor = null`، `duration_days = null` | `FROZEN_DEFAULTS.pro`؛ ۳ ردیف `pro_plans` |
| کیف پول | ۴ موجودی جدا: `cash`, `compensatory`, `free_trial`, `pro_quota`؛ برداشت/انتقال/سود ممنوع | `WalletService.balances` |
| روش پرداخت | دقیقاً `free_trial | pro_quota | cash | compensatory` — **انتخاب صریح الزامی** | `PAYMENT_METHODS`، `CheckoutService.createOrder` |
| سرویس پزشک | `enabled=false`, `fee_minor=null`, `in_pro=false`، `DOCTOR_FEE_NOT_DECIDED` | `DOCTOR_SERVICE_TYPE_DESCRIPTOR` |
| فرمتهای فایل | پیشفرض `image/jpeg`, `image/png`, `application/pdf`؛ `image/webp` فقط در whitelist امن | `DEFAULT_ALLOWED_MEDICAL_MIMES` |
| نمایشگر امن | `download_direct_disabled=true`، `viewer_ttl_seconds = null` ⇒ تا زمان تنظیم TTL خطا `VIEWER_TTL_NOT_CONFIGURED` | `MedicalFileAccessService.issueViewerGrant` |
| اورژانس | `warning_required_in_request_flow=true` ولی `notice_text_fa=null`, `legal_approval_pending=true`؛ بدون تشخیص/تریاژ/اتصال اورژانس و بدون وعدهٔ پاسخ فوری | `EmergencyNoticeService.notice` |
| بازپرداخت خودکار | `automatic_refunds_enabled=false`، نیازمند تأیید + دلیل | `FROZEN_DEFAULTS.refund` |
| تسویه | ۱۴ روز، دستی، رزرو `۱٬۰۰۰٬۰۰۰ IRR` | `FROZEN_DEFAULTS.settlement` |

---

## ۴. راستیآزمایی ادعای «APP Workflow Coverage: پوشش دارد»

`YARA_BACKEND/docs/PHARMACIST_SERVICES_API_CONTRACT.md` مینویسد «APP Workflow Coverage … پوشش دارد». بررسی کد نشان میدهد:

- این جمله **سطح قرارداد** را توصیف میکند (مسیرها/ DTOها/ Stateها مستند و تستشدهاند)، **نه وجود کد فرانت**.
- در `YARA_APP/src` هیچ ارجاعی به `service-cases`، `service-catalog`، `consultation-commerce`، `subscriptions`، `checkout` یا `wallet` یافت نشد (بخش ۱.۴).
- همان سند در بخش «Frontend Readiness» خودش صادقانه مینویسد: «**Full Integration Ready: خیر**؛ Gateway واقعی، Scanner واقعی و Policy values تأییدشده Blockedاند».
- بنابراین در این ممیزی، آن ادعا **بهعنوان شکاف ثبت شد**، نه بهعنوان پوشش انجامشده.

---

## ۵. شکافها و کارهای لازم (مرتبشده)

### P0 — الزامی، چون API واقعی و فریزشده وجود دارد

| # | شکاف | شاهد دقیق | کار لازم |
|---|---|---|---|
| ۱ | نبود کامل ماژول مشاوره | ۰ فایل حاوی `مشاوره`/`service-cases` | ایجاد `src/features/consultation/` + ۴ ماژول کلاینت تایپشده + routeها + تست قرارداد |
| ۲ | `Pro` به بکاند وصل نیست | `proStore.ts`, `types.ts` صریحاً «هیچ بکاندی نیست» مینویسند | وصل `useProSubscription()` به `GET /consultation-commerce/entitlements` و `GET /subscriptions/plans`؛ پاکسازی در `useLogout` (الگوی ازپیش نوشتهشده در همان فایل) |
| ۳ | عدم نمایش ۴ موجودی جدا | `WalletService.balances` | `EntitlementsSummary` با `cash_minor`, `compensatory_minor`, `free_trial`, `pro_quota`, `currency`, `trial_wiped_by_pro` |
| ۴ | عدم نمایش هشدار محدودهٔ خدمت | `warning_required=true`, `notice_text_fa=null` | `EmergencyNoticeBanner` در مسیر ثبت درخواست؛ **بدون جعل متن حقوقی** |
| ۵ | نبود نگاشت خطاهای دامنه | `errorMessages.ts` فقط status را میبیند | نگاشت `status + message + details`؛ توضیح دقیق در بند ۵.۱ |
| ۶ | صف آفلاین از عملیات مشاوره پشتیبانی نمیکند | `useOfflineSync.ts` فقط ۴ action را میشناسد | اضافهکردن actionهای تیکت/پیام/پرداخت با `Idempotency-Key` پایدار، فقط در صورت مجوز صریح محصول برای آفلاینیبودن این عملیاتها |
| ۷ | `PATCH /care-tasks/{id}` در اپ وجود ندارد در بکاند | `careTasks.ts` از `apiClient.patch` استفاده میکند؛ بکاند `@Put(':id')` (`care-task.controller.ts:91`) و OpenAPI فقط `PUT` | **انحراف قرارداد موجود**: اصلاح به `PUT` یا حذف متد unused؛ بدون تغییر تستها و بدون تضعیف assertion |

### ۵.۱ نکتهٔ فنی بسیار مهم دربارهٔ نگاشت خطا (غیرحدسی)

`src/common/filters/all-exceptions.filter.ts` نشان میدهد:

- اگر Exception با **رشته** پرتاب شود (مثل `new ConflictException('ORDER_ALREADY_EXISTS_FOR_CASE')` در `CheckoutService`)، پاسخ نهایی `code` = کد عمومی وضعیت (`CONFLICT` / `BAD_REQUEST` / `FORBIDDEN` / `SERVICE_UNAVAILABLE`) و **رشتهٔ دامنه در `message`** قرار میگیرد.
- فقط وقتی شیء حاوی `error_code` یا `code` باشد (مثلاً `PermissionGuard` با `PERMISSION_DENIED`)، همان به `code` منتقل میشود.
- **نتیجه برای فرانت:** نمیتوان صرفاً روی «`error_code` ساختاریافته» برای خطاهای commerce حساب کرد. لایهٔ خطای اپ باید با **سهگانهٔ `status` + `message` + `details`** کار کند و `message`های دامنهای شناختهشده را به حالت UX نگاشت دهد (مثلاً `PAYMENT_METHOD_EXPLICIT_CHOICE_REQUIRED`, `DOCTOR_SERVICE_NOT_ENABLED`, `PRO_PLAN_NOT_SELLABLE`, `INSUFFICIENT_BALANCE`, `VIEWER_TTL_NOT_CONFIGURED`, `CALLBACK_VERIFICATION_FAILED`, `CASE_CLOSED_FILE_ACCESS_REVOKED`, `CAPABILITY_OUT_OF_SCOPE`). هیچ متن فارسی جدیدی برای آنها اختراع نشود؛ متن نهایی نیازمند تأیید محصول/حقوقی است.

### P1 — اصلاحات انطباقی لازم همراه با ماژول جدید

| # | مورد | شاهد |
|---|---|---|
| ۸ | قرارداد `error_code` قدیمی (`RELATIONSHIP_REVOKED`, `HEALTH_ACCESS_DENIED`, …) فقط در `connectionErrors.ts` / `careTaskErrors.ts` پوشش محدود دارد | `FRONTEND_UX_GAP_ANALYSIS_FA.md` §3 (قدیمی) |
| ۹ | `describeApiError` نباید 403 را با Empty State اشتباه بگیرد: «عدم دسترسی ≠ فقدان داده» | `errorMessages.ts` + §18 سند اجرایی |
| ۱۰ | تمام صفحات جدید باید ۹ حالت §18 را داشته باشند: Loading / Empty / Error / Success / PermissionDenied / Expired / Revoked / Offline / Conflict | `uploads/دستورالعمل توسعه قسمت مشاوره .txt` §18 |
| ۱۱ | `Idempotency-Key` پایدار برای `POST /service-cases`, `POST /service-cases/:id/payment` (الزامی), پیامها، `POST /consultation-commerce/checkout-intents`, `cash-top-ups`, `POST /subscriptions` | DTOها و `@ApiHeader`ها |
| ۱۲ | عدم جعل `purpose` / `scopes` / `requestedTtlMinutes` در `GrantConsentDto` — متن رضایت و حدود آن تأیید حقوقی نشده | `case.dto.ts` + `OPEN_DECISION_KEYS.consent_legal_text` |

### P2 — بکاند هست، UI نیست؛ **نیازمند تصمیم شما، بدون ساخت خودسرانه**

`GET /routines/today`, `GET/POST /routines*`, `POST /blocks/{blockId}/items` (۴ عملیات)؛ `GET /care-reports/{patientId}/intakes|adherence` (۲)؛ `GET /medication-adherence/{id}/{summary|timeline|status-counts|weekly-report|monthly-report}` (۵)؛ `GET/PUT/DELETE /relationship-consents/*` (۳)؛ `GET /measurement/analytics/trend`, `GET /symptoms/analytics/trend`, `GET /activities/analytics/stats`؛ `GET /notifications/preferences/me`, `PUT /notifications/preferences/me`, `GET /notifications/{id}`, `PUT /notifications/{id}/status`. اینها **از قبل در بکاند وجود داشتهاند** و ربطی به فریز مشاوره ندارند؛ تا دستور صریح شما، فقط بهعنوان «بدون مصرفکننده» ثبت میشوند و هیچ صفحهای برایشان ساخته نمیشود.

### اصلاح ادعاهای منقضیشدهٔ گزارش ۲۰۲۶-۱۱-۰۴

| ادعای قدیمی | واقعیت HEAD فعلی |
|---|---|
| «CareTask بکاند کامل است، اپ صفر» | **نادرست شده**: `CareNetwork.Tasks/TaskCreate/TaskDetail`, `Companion.Tasks`, `careTasks.ts`, `careTasks.contract.test.ts`, و `useOfflineSync` اکنون موجود و تستشدهاند (`dc3977e`) |
| «Routine بکاند دارد، اپ ندارد» | همچنان درست (P2) |
| «Companion Experience باید ساخته شود» | `src/features/companion` با ۶ صفحه نصبشده موجود است |
| «تاریخچهٔ دسترسی API ندارد» | `GET /connections/{id}/activity` در بکاند و `connectionApi.getActivity()` در اپ موجود است؛ `ConnectionActivityScreen` هم هست |
| «مدت اعتبار رابطه DTO ندارد» | `connectionApi.extend(id, durationDays)` و `POST /connections/{id}/extend` موجوداند |
| «Pro در بکاند قرارداد فعالی ندارد» | **منقضی**: ۴ مسیر 501 قدیمی به Endpoint واقعی تبدیل شدند (`C-01` گزینهٔ الف) |

---

## ۶. نقشهٔ کامل اپ «پس از پیادهسازی» — صفحات، کامپوننتها، عملیاتها

> **پیشفرض ناوبری (برگرفته از §۲٫۲ سند مادر فرانت و قرارداد فعلی):** تب پنجم اضافه **نمیشود**؛ ۴ تب فعلی حفظ میشود. یک استک ریشهای واحد `Root.Consultation` اضافه میشود که از **کارت ورودی در `Today.Home`** و **ردیف «مشاوره» در `Account.Home`** باز میشود. نام مسیرها با همان الگوی `Routes.Consultation.*` در `src/navigation/routes.ts` تعریف میشوند. نامهای زیر برچسب مهندسیاند.

### خلاصهٔ صفحات

| ID | صفحه (برچسب مهندسی) | Route پیشنهادی | نقطهٔ ورود | تعداد عملیات API |
|---|---|---|---|---:|
| P-01 | خانهٔ مشاوره / کاتالوگ خدمات | `Consultation.Home` | کارت Today + ردیف پروفایل | ۱۲ GET |
| P-02 | درخواست مشاوره (ویزارد) | `Consultation.NewCase` | P-01 | ۱۸ |
| P-03 | پروندههای من | `Consultation.Cases` | P-01 / P-02 | ۴ |
| P-04 | جزئیات پرونده و گفتگو | `Consultation.CaseDetail` | P-03 | ۱۷ |
| P-05 | نمایشگر امن فایل پزشکی | `Consultation.SecureViewer` | P-04 / P-02 | ۳ |
| P-06 | کیف پول و اعتبارها | `Consultation.Wallet` | P-01 / P-02 / P-07 | ۷ |
| P-07 | یارا پرو (بازسازی صفحهٔ موجود) | `Pro.Landing` (موجود) | هاب پروفایل | ۳ |
| P-08 | هشدار محدودهٔ خدمت + ورودیها | کامپوننت سراسری | Today / P-01 / P-02 / P-04 | ۱ |

---

### P-01 — خانهٔ مشاوره / کاتالوگ خدمات

- **کامپوننتها (از DS موجود + جدید):** `Screen`, `Header`, `Card`, `AppText`, `Chip`, `Skeleton`, `EmptyState`, `ErrorState` + `ServiceInfoCard`, `ServiceTypeCard`, `TopicTree`, `IntentList`, `FormSchemaRefList`, `PriceSnapshotCard`, `SlaDisclosure`, `SafetyPolicyCard`, `EntitlementSummaryStrip`, `EmergencyNoticeBanner`.
- **عملیاتها (دقیقاً):** `GET /service-catalog/service-info`، `service-types`، `topics`، `topics/{id}/subtopics`، `intents`، `forms`، `pricing`، `sla`، `policies`، `/{id}`، `GET /consultation-commerce/entitlements`، `GET /consultation-commerce/emergency-notice`.
- **فیلدهای قابل نمایش:** `service_type`, `topics[].id/parent_topic_id/form_schema_id`, `intents[].id/form_schema_id`, `pricing` (شامل `amount_minor`, `currency`, `provider_share_minor`, `platform_share_minor`, `version`), `sla`, `safety`؛ موجودیها `cash_minor / compensatory_minor / free_trial / pro_quota / currency / trial_wiped_by_pro`؛ `emergency.{warning_required, notice_text_fa, legal_approval_pending, automatic_detection, immediate_response_promise}`؛ `allowed_file_mime_types`؛ `open_decisions[]`.
- **محدودیت قطعی:** `GET /service-catalog/forms` فقط **`form_schema_id`** برمیگرداند و هیچ endpointای محتوای فرم را نمیدهد ⇒ `FormSchemaRefList` فقط شناسه/عدم وجود طرحواره را نشان میدهد؛ **هیچ فیلد فرمی ساخته نمیشود**. SLA عددی تأیید نشده ⇒ فقط وضعیت «اعلام نشده/Policy»، بدون عدد ساختگی. `notice_text_fa=null` ⇒ بنر صادق «متن هشدار هنوز تأیید حقوقی نشده»، نه متن جعلی.
- **حالتها:** Loading (Skeleton)، Empty واقعی، 403 `PermissionDeniedState`، Offline (بنر + برچسب دادهٔ کش)، خطای سرور، Success.

### P-02 — درخواست مشاوره (ویزارد)

- **کامپوننتها:** `InviteWizardShell` (الگوی موجود اپ)، `QuestionComposer` (متن آزاد ≤ ۸۰۰۰ نویسه، همیشه مجاز)، `TopicIntentSelector`، `ServiceTypeSelector` (فقط `pharmacist`؛ `doctor` نمایش داده نشود چون `enabled=false`), `FormSchemaRefList`, `AttachmentPicker` + `ScanStatusChip` (`scan_status`/`scan_state` از `attachmentResponse`), `ConsentStep` (غیرفعال تا تصمیم حقوقی), `PaymentMethodSelector` (۴ مقدار `PAYMENT_METHODS` + انتخاب صریح), `EmergencyNoticeBanner`, `ReviewSheet`, `Dialog` تأیید نهایی, `SyncStatusChip`.
- **عملیاتها:** `POST /service-cases` (Draft؛ `serviceTypeKey`, `topicId`, `intentId`, `question`, `answers`, `priority ∈ standard|priority|guaranteed`) → `PATCH /service-cases/{id}` → `POST /service-cases/{id}/consents` → `POST /service-cases/{id}/attachments` (`declaredMimeType`, `fileName`, `contentBase64`) → `POST /service-cases/{id}/payment` (**`Idempotency-Key` الزامی**) → `POST /service-cases/{id}/payment/verify` (`paymentReference`, `authority`, `status`, `signature`, `gatewayTimestamp`؛ تأیید فقط سروری) → `POST /consultation-commerce/checkout-intents` (`caseId`, `method`, `serviceTypeKey`, `idempotencyKey`) → `POST /consultation-commerce/cash-top-ups` → `POST /service-cases/{id}/submit`. همچنین `GET /consultation-commerce/entitlements` و `GET /service-catalog/pricing`.
- **فیلدهای پاسخ کلیدی:** `caseResponse` شامل `case_id`, `case_number`, `domain`, `status`, `priority`, `catalog_snapshot`, `policy_snapshot`, `policy_snapshot_version`, `price_snapshot`, `payment_id`, `conversation_id`, `assigned_provider_user_id`, `follow_up_count`, چهار `*_due_at`, `sla_warning_at`, `sla_breached_at`؛ `attachmentResponse` شامل `attachment_id`, `detected_mime_type`, `size_bytes`, `scan_status`, `scan_state`, `scan_attempts`.
- **محدودیتها:** PSP تنظیم نشده ⇒ `UnconfiguredPaymentGateway` fail-closed است؛ `cash-top-ups` و `payment/verify` **موفقیت شبیهسازیشده نشان نمیدهند**. متن/اهداف/دامنهٔ رضایت و `requestedTtlMinutes` تأیید نشده ⇒ گام رضایت **بدون مقدار جعلی** و بهصورت «نیازمند تأیید حقوقی» نمایش داده میشود. فایل فقط `JPG/JPEG/PNG/PDF` و تا `clean` شدن غیردانلودی.
- **حالتها:** Draft ذخیرهشده / در انتظار پرداخت / رد دائمی / Offline / Conflict (نسخه) / `DOCTOR_SERVICE_NOT_ENABLED` / `CURRENCY_MISMATCH` / `INSUFFICIENT_BALANCE` / `CAPABILITY_OUT_OF_SCOPE`.

### P-03 — پروندههای من

- **کامپوننتها:** `CaseList`, `CaseCard` (شماره، وضعیت State Machine، اولویت، تاریخ شمسی), `StatusFilterBar` (`page>=1`, `limit 1..100`, `status`), `CaseStatusChip`, `AssignmentStatusBadge`, `RefundStatusChip`, `EmptyState`, `OfflineBanner`.
- **عملیاتها:** `GET /service-cases?page&limit&status`، `GET /service-cases/{id}/assignment`، `GET /service-cases/{id}/refund-status`، `GET /service-cases/{id}` (برای ناوبری).
- **حالتها:** لیست خالی واقعی در برابر «دسترسی وجود ندارد» کاملاً جدا؛ بدون نمایش لیست خالی بهجای 403.

### P-04 — جزئیات پرونده و گفتگو

- **کامپوننتها:** `Header`, `Card`, `AppText`, `Dialog` (لغو = قرمز + Dialog مطابق تصمیم قبلی), `MessageThread`, `MessageComposer` (≤ ۸۰۰۰), `FollowUpReplyBox`, `FinalAnswerCard`, `RatingDialog` (۱..۵ + comment ≤ ۲۰۰۰), `TimelineList`, `AttachmentList`, `ConsentRevokeAction`, `QuotaBadge`, `RefundStatusChip`, `SlaDisclosure`, `PaymentStatusChip`, `PermissionDeniedState`.
- **عملیاتها:** `GET /service-cases/{id}`، `GET/POST /service-cases/{id}/messages`، `POST /service-cases/{id}/follow-ups/replies`، `POST /service-cases/{id}/feedback`، `POST /service-cases/{id}/complete`، `POST /service-cases/{id}/cancel`، `GET /service-cases/{id}/timeline`، `GET /service-cases/{id}/payment`، `POST /service-cases/{id}/payment/verify`، `GET /service-cases/{id}/refund-status`، `GET /service-cases/{id}/assignment`، `DELETE /service-cases/{id}/consents/{consentId}`، `GET /service-cases/{id}/subscription`، `POST /service-cases/{id}/subscription`، `GET /service-cases/{id}/attachments/{attachmentId}`.
- **معنای دقیق:** `POST /service-cases/{id}/subscription` دقیقاً **یک واحد** سهمیه Pro مصرف میکند و `case_id` یکتاست؛ `quota_consumed` / `remaining_quota` / `eligible` از `GET` همان مسیر. محتوای پیام **فقط** در پاسخ `GET /service-cases/{id}/messages` (فیلد `content`، رمزگشاییشده سروری) وجود دارد؛ `messageResponse` مربوط به `POST` فقط `message_id`, `conversation_id`, `case_id`, `conversation_seq`, `sender_user_id`, `sender_role`, `message_type`, `read_at`, `created_at` را برمیگرداند ⇒ **UI نباید محتوای پیام را از پاسخ POST بسازد** و تا تأیید سرور، رشتهٔ ورودی کاربر با برچسب «در انتظار تأیید» نشان داده شود.
- **حالتها:** `status` ترمینال (`completed | cancelled | refunded`) ⇒ کنشهای ارسال/ویرایش بسته شوند؛ `CASE_CLOSED_FILE_ACCESS_REVOKED` ⇒ لینک فایل باطل؛ `PRO_QUOTA_EXHAUSTED` / `NO_ACTIVE_PRO_QUOTA` ⇒ پیام صادق، بدون شبیهسازی.

### P-05 — نمایشگر امن فایل پزشکی

- **کامپوننتها:** موجود `ImageZoomViewer` (قابل استفاده برای تصویر)، `Screen`, `Header`, `Card` + `SecureViewerGate`, `ViewerGrantState`, `MimeTypeBadge`, `NoDownloadNotice`, `RevokedGrantState`.
- **عملیاتها:** `GET /service-cases/{id}/attachments/{attachmentId}` (signed URL فقط برای فایل `clean`)، `GET /service-cases/{id}/attachments/{attachmentId}/content?token=…`، `POST /consultation-commerce/medical-files/viewer-grants` (`caseId`, `attachmentId`, `mimeType`).
- **واقعیت قرارداد که باید صادقانه نمایش داده شود:** `viewer_ttl_seconds = null` است ⇒ تا تنظیم از پنل، `issueViewerGrant` با `VIEWER_TTL_NOT_CONFIGURED` رد میشود؛ همچنین این endpoint `@Roles(PATIENT)` است و `provider_user_id` را `null` میگذارد. بنابراین **نمایشگر امنِ واگذارشده به داروساز از طریق HTTP فعلی قابل صدور نیست** (پیشنیاز بکاند، بخش ۹). `download_direct_disabled=true` ⇒ هیچ دکمهٔ دانلود مستقیم ساخته نشود. ادعای «جلوگیری مطلق از عکس گرفتن» ممنوع است (`absolute_screenshot_prevention_claimed=false`).

### P-06 — کیف پول و اعتبارها

- **کامپوننتها:** `BalanceCard` × ۴ (کاملاً جدا)، `CurrencyLabel` (`IRR` + نمایش تومان با تقسیم بر ۱۰، فقط نمایش)، `TrialWipedNotice`، `TopUpSheet` (وضعیت fail-closed), `PlanCard`, `PurchaseConfirmDialog` (تأیید دومرحلهای), `NoWithdrawalNotice`, `OpenDecisionsList`, `EmptyState`.
- **عملیاتها:** `GET /consultation-commerce/wallet`، `GET /consultation-commerce/entitlements`، `POST /consultation-commerce/cash-top-ups` (`amountMinor`, `paymentReference`, `authority`, `signature`, `gatewayTimestamp`, `idempotencyKey`)، `POST /consultation-commerce/checkout-intents`، `GET /subscriptions/plans`، `POST /subscriptions` (`planKey`, `orderId`)، `GET /service-catalog/pricing`.
- **فیلدها:** `cash_minor`, `compensatory_minor`, `free_trial`, `pro_quota`, `currency`, `trial_wiped_by_pro`؛ `ProPlan`: `plan_id`, `key`, `quota_per_period`, `price_minor`, `duration_days`, `currency`, `active`, `version`, `approval_status`.
- **محدودیتها:** `price_minor=null` و `duration_days=null` برای هر ۳ پلن ⇒ `POST /subscriptions` با `PRO_PLAN_NOT_SELLABLE` رد میشود؛ UI **قیمت/مدت/نام برند نسازد** و پلنها را «قابلخرید» نشان ندهد. `cash-top-ups` بدون PSP امضا `CALLBACK_VERIFICATION_FAILED`/`PAYMENT_VERIFICATION_FAILED` میدهد ⇒ «درگاه پرداخت پیکربندی نشده» نمایش داده شود، نه «شارژ شد». هیچ صفحهای برای «تاریخچهٔ Ledger» یا «سفارشها» ساخته نمیشود چون **هیچ GETـای** برای `wallet_ledger_entries` / `consultation_orders` در نقش PATIENT وجود ندارد.
- **اتمیک بودن:** ساخت Pro فقط در برابر `orderId` سروری معتبر (`ORDER_NOT_FOUND_OR_NOT_OWNED`, `ORDER_NOT_ELIGIBLE_FOR_PRO`, `ORDER_AMOUNT_MISMATCH`)؛ کلاینت قیمت اعلام نمیکند.

### P-07 — یارا پرو (بازسازی `Pro.Landing`)

- **کامپوننتهای موجود که حفظ میشوند:** `ProStatusBlock`, `ProBenefits`, `buildProCardViewModel`, `ProfileProCard`.
- **تغییر:** `useProStore` از `PRO_NOT_CONFIGURED` به دادهٔ واقعی `GET /consultation-commerce/entitlements` + `GET /subscriptions/plans` وصل شود؛ `clearEntitlement()` در `useLogout` فراخوانی شود (همان seam ازپیش مستندشده در `proStore.ts`).
- **شکاف قراردادی صریح:** در بکاند **هیچ `GET`ـای برای «اشتراک فعلی کاربر» وجود ندارد**؛ فقط `POST /subscriptions` شیء `UserSubscription` (`plan_key`, `started_at`, `ends_at`, `quota_total`, `quota_used`, `status`) برمیگرداند و `GET /consultation-commerce/entitlements` فقط `pro_quota` و `trial_wiped_by_pro` میدهد. بنابراین فیلدهای `plan` / `current_period_end` / `renews_at` در `ProEntitlement` **از هیچ GETـای قابل پر شدن نیستند**. یا باید پاسخ خرید همان نشست نگه داشته شود (بدون ادعای ماندگاری)، یا endpoint خواندنی جدید با مجوز صریح شما اضافه شود. هیچ مقداری جعل نمیشود.

### P-08 — هشدار محدودهٔ خدمت و نقاط ورود

- **کامپوننتها:** `EmergencyNoticeBanner` (سراسری)، `TodayConsultationEntryCard`، `ProfileConsultationRow`.
- **عملیاتها:** `GET /consultation-commerce/emergency-notice` (و همان داده در `entitlements.emergency`).
- **محتوا:** `warning_required=true`, `notice_text_fa=null`, `legal_approval_pending=true`, `automatic_emergency_detection=false`, `smart_triage=false`, `emergency_connection=false`, `immediate_response_promise=false`. هیچ تشخیص خودکار اورژانس، تریاژ، دکمهٔ تماس اورژانسی یا وعدهٔ پاسخ فوری ساخته **نمیشود**.

---

## ۷. تغییرات فنی زیرساختی لازم (غیرصفحهای)

| لایه | فایلهای جدید / تغییریافته | محتوا |
|---|---|---|
| API | `src/lib/api/endpoints/{serviceCatalog,serviceCases,commerce,subscriptions}.ts` + ۴ تست `*.contract.test.ts` | تایپهای دقیق DTO/Response از `case.dto.ts`, `commerce.dto.ts`, `response.mapper.ts`؛ `Idempotency-Key`؛ `snake_case` |
| ناوبری | `src/navigation/routes.ts`, `types.ts`, `navigators/ConsultationStackNavigator.tsx`, `RootNavigator.tsx` | `Root.Consultation` + ۶ route؛ **بدون تب پنجم**؛ حفظ دیپلینکهای فعلی |
| State | `features/consultation/state/*`, `features/pro/state/proStore.ts`, `app/offline/*` | کش فقط با `invalidate` پس از تأیید سرور؛ پاکسازی کانتکست هنگام logout/revocation |
| خطا | `lib/api/errors.ts`, `errorMessages.ts` | نگاشت `status + message + details`؛ عدم نمایش کد فنی/HTTP به کاربر |
| تست | کنار هر screen یک `*.test.tsx` + تست قرارداد endpoint + تست حالتها | الگوی موجود ۲۰۰ فایل تست |
| طراحی | فقط توکنها و کامپوننتهای `src/components/*` | «بدون تأیید، Design System جدید ایجاد نکن» (§18) |

---

## ۸. آنچه عمداً ساخته نمیشود (فهرست قطعی)

| دسته | مسیرها / دلیل |
|---|---|
| ۱۱ عملیات 501 | `/service-cases/{id}/health-records*`, `medication-review`, `realtime`, `voice-sessions`, `video-sessions`؛ ۴ `POST /service-catalog/service-types/{medication-review\|realtime-consultation\|voice-consultation\|video-consultation}` |
| خدمت پزشک | `DOCTOR_SERVICE_TYPE_DESCRIPTOR.enabled=false`, `fee_minor=null` ⇒ هیچ کارت/صفحه/انتخاب «مشاوره پزشک» |
| اورژانس | بدون تشخیص/تریاژ/اتصال/وعدهٔ پاسخ فوری (§10 سند فریز) |
| برداشت/انتقال وجه | `WALLET_WITHDRAWAL_BLOCKED_LEGAL_REVIEW`, `WALLET_TRANSFER_NOT_SUPPORTED` |
| تاریخچهای بدون API | Ledger کیف پول، سفارشها، بازپرداختها، اشتراک فعلی، محتوای Form Schema, فایل داروساز |
| نقشهای دیگر در اپ | `/consultation-commerce/admin/*` (ادمین)، `/consultation-commerce/provider/*` (داروساز)، `/pharmacist-services/*` ⇒ مخصوص PANEL؛ در APP ساخته نشود |
| ۳ `[STUB]` قدیمی | `GET /medication/stats`, `GET /medication/pharmacy/analytics`, `PATCH /medication/pharmacy/inventory/{id}` |
| محتوای پزشکی ادمین/پشتیبانی | `CLINICAL_CONTENT_ACCESS_DENIED`؛ حتی در اپ هم مسیر مشاهدهای برای نقش دیگر ساخته نشود |

---

## ۹. مقادیر باز، بلاکرها و پیشنیازهای بکاند (بدون جعل)

`OPEN_DECISION_KEYS` در `constants.ts` دقیقاً ۱۹ کلید است:
`pro_plan_prices`, `doctor_fee_minor`, `doctor_in_pro`, `pro_quota_compensation_after_expiry`, `cash_wallet_withdrawal`, `wallet_legal_structure`, `psp_provider`, `callback_signature`, `malware_scanner_vendor`, `monitoring_stack`, `alert_thresholds`, `on_call_owner`, `consent_legal_text`, `medical_archive_retention`, `sla_numeric_values`, `notification_templates_locale`, `staging_production_authorization`, `pro_plan_duration_days`, `pro_third_plan_brand_name`.

| پیشنیاز | اثر دقیق بر APP | شاهد |
|---|---|---|
| PSP + امضای Callback | شارژ کیف پول و تأیید پرداخت fail-closedاند | `UnconfiguredPaymentGateway`, `CheckoutService.topUpCash` |
| Scanner واقعی | فایلها در قرنطینه میمانند؛ `clean-only download` عملیاتی نیست | `AttachmentScanService`، Runbook 7 |
| `viewer_ttl_seconds = null` | `POST .../viewer-grants` با `VIEWER_TTL_NOT_CONFIGURED` رد میشود | `MedicalFileAccessService` |
| متن رضایت / متن هشدار / مدت نگهداری | `null` ⇒ گام رضایت و بنر هشدار بدون متن جعلی | `safety.notice_text_fa`, `consent_legal_text` |
| قیمت/مدت/نام پلن Pro | `null` ⇒ `PRO_PLAN_NOT_SELLABLE`؛ پلنها غیرقابلخرید | `pro_plans`, `SubscriptionService.purchase` |
| حق الزحمهٔ پزشک | خدمت پزشک کاملاً غیرفعال | `DOCTOR_FEE_NOT_DECIDED` |
| **هیچ GETـای برای اشتراک فعلی / Ledger / سفارشها** | صفحات مربوطه ساخته نشوند؛ یا نیازمند افزودهٔ بکاند با مجوز صریح | بخش ۶ / P-06 / P-07 |
| **مسیر فایل برای داروساز وجود ندارد** | `assertCommerceMedicalFileAccess` نقش `PHARMACIST` را مجاز میداند، ولی تمام routeهای attachment در `service-cases.controller.ts` با `@Roles(PATIENT)` بستهاند و `viewer-grants` هم `@Roles(PATIENT)` است ⇒ بدون افزودهٔ بکاند، PANEL نمیتواند فایل تیکت را ببیند | `patient.controller.ts:84`, `service-cases.controller.ts:259-305` |
| مجوز `consultation.commerce.manage` | مربوط به PANEL است؛ در هیچ Migrationـی `INSERT INTO auth.permissions` نشده (فقط در عبارت RLS آمده) | `constants.ts:255`, `1799900002003...:365`, `1799900002000...:604-625` |

---

## ۱۰. Definition of Done پیشنهادی (بدون ادعای Production)

- تمام ۴۳ عملیات APP-facing دارای کلاینت تایپشده و تست قرارداد باشند و هیچ مسیر 501/غیرفعال وارد UI نشود.
- هر ۸ صفحه ۹ حالت §18 را پوشش دهد و با سه نقش (بیمار / همراه مجاز / همراه بدون مجوز) تست شود؛ سوییچ کانتکست بدون نشت داده.
- `npm test` (Jest)، `npm run typecheck`، `npm run lint` و `npm run lint:ui` سبز؛ هیچ تستی حذف/تضعیف/`skip` نشود.
- عدم وجود رشتهٔ PHI / توکن / Secret / بدنهٔ پیام در لاگها و پیامهای خطا (مطابق `redactApiUrlForLog` موجود).
- قرارداد بکاند تغییر نکند؛ `openapi-diff` = ۰ Breaking بماند.
- حکم نهایی همچنان `NOT READY FOR PRODUCTION` تا رفع بلاکرهای خارجی؛ `READY FOR FRONTEND DEVELOPMENT` حفظ شود.

---

## ۱۱. مواردی که «دستور توسعهٔ مرحلهٔ بعدی» شما باید مشخص کند (پرسشی در این مرحله مطرح نشد)

1. اسکوپ دقیق: فقط ماژول مشاوره/کامرس، یا همزمان P2های قدیمی (Routine / Adherence / Care Reports / Relationship Consents) هم وارد شوند.
2. نامگذاری نهایی صفحات/منوها و محل دقیق نقاط ورود (کارت Today، ردیف پروفایل، یا هر دو).
3. تکلیف مقادیر `null` (قیمت/مدت/نام پلن، TTL نمایشگر، متن رضایت و هشدار، SLA عددی، قالب اعلان) — اینکه UI آنها را «تعیین نشده» نشان دهد یا مرحله به تعویق بیفتد.
4. مجوز افزودهٔ بکاند برای `GET` اشتراک فعلی / Ledger / فایل داروساز / seed مجوز ادمین، در صورت نیاز.
5. سیاست آفلاین برای عملیات مالی و پزشکی (آیا اصلاً مجاز به صف شدن هستند یا خیر).
6. ترتیب فازها و معیار پذیرش هر فاز.

---

## پیوست الف — فهرست کامل صفحات موجود APP (۹۶ فایل)

<details>
<summary>account / auth / companion / connection (۳۴ فایل)</summary>

`account`: `AccountDetailsScreen`, `CreateCaregiverProfileScreen`, `CreatePatientProfileScreen`, `EditCaregiverProfileScreen`, `EditPatientProfileScreen`, `OnboardingScreen`, `ProfileHomeScreen`.
`auth`: `AuthLoadingScreen`, `ForgotPasswordScreen`, `LoginScreen`, `PinScreen`, `RegisterScreen`.
`companion`: `CompanionCalendarScreen`, `CompanionHandoversScreen`, `CompanionHomeScreen`, `CompanionReportScreen`, `CompanionTasksScreen`, `SupportedPeopleScreen`.
`connection`: `CareCalendarScreen`, `CareHandoversScreen`, `CareNetworkHomeScreen`, `CareNotificationSettingsScreen`, `CareReportScreen`, `CareTaskCreateScreen`, `CareTaskDetailScreen`, `CareTasksScreen`, `ConnectionActivityScreen`, `ConnectionCodeScreen`, `ConnectionConfirmationScreen`, `ConnectionDetailScreen`, `ConnectionPermissionsScreen`, `EditConnectionPermissionsScreen`, `EnterConnectionCodeScreen`, `ScanConnectionQRScreen`.

</details>

<details>
<summary>content / onboarding / pro / progress / reminder (۲۳ فایل)</summary>

`content`: `ArticleScreen`, `ForYouScreen`, `JourneyScreen`, `JourneysScreen`, `SavedScreen`.
`onboarding`: `ConnectOptionalScreen`, `IntroScreen`.
`pro`: `ProLandingScreen`.
`progress`: `ProgressCustomizeScreen`, `ProgressExportPdfScreen`, `ProgressGrantedViewScreen`, `ProgressOnlineViewScreen`, `ProgressScreen`.
`reminder`: `MeasurementFrequencyScreen`, `MeasurementScheduleScreen`, `ReminderDetailsScreen`, `ReminderPatternScreen`, `ReminderReviewScreen`, و ۵ صفحهٔ `screens/medication/MedicationWizard*`.

</details>

<details>
<summary>settings / support / today / treatment (۳۹ فایل)</summary>

`settings`: `AppearanceScreen`, `ConsentSettingsScreen`, `DataExportScreen`, `HealthConnectScreen`, `NotificationSettingsScreen`, `PreferencesScreen`, `SecuritySettingsScreen`, `SettingsHubScreen`.
`support`: `CreateTicketScreen`, `SupportScreen`, `TicketDetailScreen`, `TicketsScreen`.
`today`: `ActivityEntryScreen`, `CalendarPerformanceScreen`, `MeasurementEntryScreen`, `MessagesScreen`, `ReminderOccurrenceDetailScreen`, `SymptomEntryScreen`, `TodayScreen`.
`treatment`: `ActivityRecipientScreen`, `AddCareRecipientScreen`, `MeasurementConfigurationScreen`, `MeasurementRecipientScreen`, `MedicationConditionScreen`, `MedicationConditionSearchScreen`, `MedicationDetailScreen`, `MedicationRecipientScreen`, `SelectActivityScreen`, `SelectMeasurementScreen`, `SelectMedicationScreen`, `SelectMedicationUnitScreen`, `SelectSymptomScreen`, `SymptomRecipientScreen`, `TreatmentScreen`, و ۴ صفحهٔ `screens/medicationManagement/*`.

</details>

## پیوست ب — فهرست کامل ۴۳ عملیات APP-facing بکاند

| # | Method | Path | صفحهٔ مقصد |
|---:|---|---|---|
| ۱ | GET | `/consultation-commerce/entitlements` | P-01, P-02, P-06, P-07 |
| ۲ | GET | `/consultation-commerce/wallet` | P-06 |
| ۳ | GET | `/consultation-commerce/emergency-notice` | P-01, P-02, P-08 |
| ۴ | POST | `/consultation-commerce/checkout-intents` | P-02, P-06 |
| ۵ | POST | `/consultation-commerce/cash-top-ups` | P-06 |
| ۶ | POST | `/consultation-commerce/medical-files/viewer-grants` | P-05 |
| ۷ | GET | `/service-cases` | P-03 |
| ۸ | POST | `/service-cases` | P-02 |
| ۹ | GET | `/service-cases/{id}` | P-04 |
| ۱۰ | PATCH | `/service-cases/{id}` | P-02 |
| ۱۱ | POST | `/service-cases/{id}/submit` | P-02 |
| ۱۲ | GET | `/service-cases/{id}/timeline` | P-04 |
| ۱۳ | GET | `/service-cases/{id}/assignment` | P-03, P-04 |
| ۱۴ | GET | `/service-cases/{id}/refund-status` | P-03, P-04 |
| ۱۵ | POST | `/service-cases/{id}/cancel` | P-04 |
| ۱۶ | POST | `/service-cases/{id}/complete` | P-04 |
| ۱۷ | POST | `/service-cases/{id}/feedback` | P-04 |
| ۱۸ | POST | `/service-cases/{id}/consents` | P-02 |
| ۱۹ | DELETE | `/service-cases/{id}/consents/{consentId}` | P-04 |
| ۲۰ | GET | `/service-cases/{id}/messages` | P-04 |
| ۲۱ | POST | `/service-cases/{id}/messages` | P-04 |
| ۲۲ | POST | `/service-cases/{id}/follow-ups/replies` | P-04 |
| ۲۳ | POST | `/service-cases/{id}/attachments` | P-02, P-04 |
| ۲۴ | GET | `/service-cases/{id}/attachments/{attachmentId}` | P-05 |
| ۲۵ | GET | `/service-cases/{id}/attachments/{attachmentId}/content` | P-05 |
| ۲۶ | GET | `/service-cases/{id}/payment` | P-02, P-04 |
| ۲۷ | POST | `/service-cases/{id}/payment` | P-02 |
| ۲۸ | POST | `/service-cases/{id}/payment/verify` | P-02 |
| ۲۹ | GET | `/service-cases/{id}/subscription` | P-04, P-06 |
| ۳۰ | POST | `/service-cases/{id}/subscription` | P-02, P-04 |
| ۳۱ | GET | `/service-catalog/service-info` | P-01 |
| ۳۲ | GET | `/service-catalog/service-types` | P-01, P-02 |
| ۳۳ | GET | `/service-catalog/topics` | P-01, P-02 |
| ۳۴ | GET | `/service-catalog/topics/{id}/subtopics` | P-02 |
| ۳۵ | GET | `/service-catalog/intents` | P-01, P-02 |
| ۳۶ | GET | `/service-catalog/forms` | P-02 |
| ۳۷ | GET | `/service-catalog/pricing` | P-01, P-02, P-06 |
| ۳۸ | GET | `/service-catalog/sla` | P-01, P-04 |
| ۳۹ | GET | `/service-catalog/policies` | P-01, P-02 |
| ۴۰ | GET | `/service-catalog/{id}` | P-01 |
| ۴۱ | POST | `/service-catalog/service-types/subscription` | P-06, P-07 |
| ۴۲ | GET | `/subscriptions/plans` | P-06, P-07 |
| ۴۳ | POST | `/subscriptions` | P-06 |

**مسدود (نباید UI داشته باشند):** `GET/POST /service-cases/{id}/health-records`، `GET /service-cases/{id}/health-records/{recordId}`، `POST /service-cases/{id}/medication-review`، `GET /service-cases/{id}/realtime`، `POST /service-cases/{id}/voice-sessions`، `POST /service-cases/{id}/video-sessions`، و ۴ مسیر `POST /service-catalog/service-types/{medication-review,realtime-consultation,voice-consultation,video-consultation}` = **۱۱ عملیات**.
