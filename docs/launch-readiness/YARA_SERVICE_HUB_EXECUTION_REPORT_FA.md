# YARA Care & Services Hub — گزارش نهایی اجرا

زبان: فارسی · مأموریت: MASTER EXECUTION PROMPT (بازطراحی کامل صفحهٔ خدمات).
وضعیت: **انجامشده و تستشده**؛ Commit/Push طبق دست صریح مالک انجام شد.
مبنای کد: `YARA_APP` (بدون تغییر بکاند، بدون Migration، بدون Deploy).

---

## A. Implementation Summary

| بخش | چه ساخته/بازطراحی شد |
|---|---|
| صفحهٔ اصلی | `SupportScreen` به یک wrapper نازک تبدیل شد و `ServiceHubScreen` جایگزین صفحهٔ قبلی شد. مسیر `Routes.Support.Home` unchanged. مرکز کامل کمک در `Routes.Support.Center` باقی ماند. |
| رجیستری وضعیت | `serviceHubCatalog.ts`: **۱۲۴ قابلیت** از سند مأموریت، هرکدام با `status`, `reason`, `prerequisite`, `destination`, `icon`, `category`, `priority`, `boost`. هیچ قابلیتی بهدلیل آماده نبودن حذف نشد. |
| لایهٔ داده | `useServiceHubData.ts`: entitlements, subscription, cases, tickets, saved content, unread count, refill signal — همگی از API/Store واقعی؛ Loading/Error/Empty صادقانه. |
| لایهٔ ناوبری | `useServiceHubNavigation.ts`: تنها نقطهٔ تبدیل مقصد به `navigationRef`؛ مقصدهای پویا از دادهٔ واقعی حل میشوند. |
| پیشنهادها | `useRecommendationPrefs.ts`: رد/تعویق واقعی و پایدار (AsyncStorage) روی یک placeholder صادقانه؛ موتور پیشنهاددهی فعال نیست. |
| کامپوننتهای مشترک | `ServiceHubUI.tsx`: `HubSectionTitle`, `StatusChip`, `ServiceRow`, `ServiceTile`, `QuotaBar`, `MetricPill`, `SkeletonBlock`, `EmptyBlock`, `ErrorBlock`. کامپوننت تکراری `SupportHubParts.tsx` حذف شد. |
| طراحی بصری | تمام رنگ/فاصله/شعاع/سایه/تایپوگرافی از توکنهای تم YARA؛ cards سفید، hairline border، آیکونچیپ سبزآبی، RTL، لمس 48dp، چیدمان واکنشگرا (کاشیهای 48% + wrap). تصاویر اختصاصی داروساز/پزشک در کارتهای متخصصان استفاده شدند. |
| Navigation / Routing | **هیچ تغییری** در Bottom Navigation، سایر صفحات، Stackها، APIها یا OpenAPI ایجاد نشد. تنها `Support.Home` اکنون هاب را mount میکند. |

### تغییرات مرتبط با لاگهای قبل
عبارت «وضعیت اعتبارها در دسترس نیست» از `copy.ts` حذف و در `guards.ts` / `ConsultationGatewayCard.tsx` با `loading` جایگزین شد؛ کیف پول همچنان از هدر «امروز» و دکمهٔ شناور «پروفایل» در دسترس است.

---

## B. Feature Readiness Matrix

منبع واحد حقیقت: `src/features/service-hub/catalog/serviceHubCatalog.ts`. جدول کامل ۱۲۴ ردیف همانجاست؛ خلاصهٔ شواهد:

| وضعیت | تعداد | رفتار UI |
|---|---:|---|
| `READY` | ۳۲ | فعال، قابل کلیک، مقصد واقعی mounted |
| `PARTIALLY_READY` | ۲۰ | بخش آماده فعال؛ بخش ناقص غیرفعال با توضیح |
| `NOT_READY` | ۳۷ | نمایش داده میشود، Disabled، «در حال آمادهسازی» |
| `BLOCKED` | ۲۱ | نمایش داده میشود، Disabled، دلیل تصمیم مالک |
| `COMING_SOON` | ۱۴ | نمایش داده میشود، Disabled، «به زودی» |

نمونهٔ ردیفها (ستونهای درخواستی سند):

| Feature | UI Implemented | Backend/API Ready | Navigation Connected | Status | شاهد |
|---|---|---|---|---|---|
| مشاوره با داروساز | ✅ | ✅ `/service-cases`, `/consultation-lifecycle/patient/checkout-intents` | ✅ `Consultation.NewCase` | READY | `quick_pharmacist_consultation` |
| پیگیری درخواستها | ✅ | ✅ `GET /service-cases` | ✅ `Consultation.Cases` | READY | `quick_track_requests` |
| بررسی تمدید دارو | ✅ | ◐ موجودی/آستانه بله؛ ثبت درخواست خیر | ✅ `Treatment.Home` / پویا | PARTIALLY_READY | `quick_refill_inventory` |
| مدیریت/مشاهدهٔ Pro | ✅ | ◐ پلنها/سهمیه بله؛ خرید خیر | ✅ `Consultation.Plans` | PARTIALLY_READY | `quick_pro` |
| تیکتهای پشتیبانی | ✅ | ✅ | ✅ `Support.Tickets` | READY | `quick_support_tickets` |
| شبکهٔ مراقبت / وظایف / تحویل | ✅ | ✅ | ✅ `Root.CareNetwork.*` | READY | `care_*` |
| مقالات ذخیرهشده | ✅ | ✅ | ✅ `Root.Content / Content.Saved` | READY | `activity_favorites` |
| کیف پول و اعتبارها | ✅ | ✅ | ✅ `Consultation.Wallet` | READY | `quick_wallet` |
| تمام ۱۳ قابلیت پزشک | ✅ (نمایش) | ❌ `doctor_enabled=false` | ❌ | BLOCKED | `doctor_*` |
| رزرو وقت پزشک | ✅ (نمایش) | ❌ | ❌ | BLOCKED | `doctor_booking` |
| فروشگاه سلامت (۹ قابلیت) | ✅ (نمایش) | ❌ | ❌ | COMING_SOON / NOT_READY | `store_*` |
| موتور پیشنهادها (۶ قابلیت) | ✅ (ساختار) | ❌ | ❌ | NOT_READY | `recommendation_*` |
| جستوجوی هوشمند / AI Concierge | ✅ (نمایش) | ❌ | ❌ | NOT_READY | `future_smart_search`, `future_ai_concierge` |
| بستهها / وفاداری / ارجاع / آزمایشگاه | ✅ (نمایش) | ❌ | ◐ لینک معرفی واقعی | NOT_READY / PARTIALLY_READY | `future_*` |
| یادآوری نوبت | ✅ (نمایش) | ❌ | ❌ | BLOCKED | `future_appointment_reminder` |
| بررسی تداخل دارویی | ✅ (نمایش) | ◐ کاتالوگ بله؛ نظارت حرفهای خیر | ✅ `Treatment.Home` | PARTIALLY_READY | `future_drug_interaction` |

> هیچ ردیفی «صرفاً بهدلیل آماده نبودن» حذف نشده است. `ServiceRow` ردیفهای غیرفعال را با `accessibilityState.disabled` و بدون `onPress` رندر میکند؛ تست `serviceHubScreen.test.tsx` این را قفل کرده است.

---

## C. Disabled Features — دلیل و پیشنیاز

| خانواده | دلیل واقعی (از کد) | پیشنیاز فعال شدن |
|---|---|---|
| پزشک (۱۳ قابلیت) + نوبتدهی | `consultation/constants.ts`: `doctor_enabled=false`؛ `doctor_consultation` service type `active=false` و `awaiting_product_approval`؛ `connectionTypes.ts` فقط `caregiver` را در V1 مجاز میداند؛ APP هیچ صفحهٔ پزشک ندارد. | تصمیم مالک، حق الزحمه، کاتالوگ تخصص، صفحات Directory/Profile/Booking/Chat/History. |
| فروشگاه سلامت (۹) + سفارش/پرداخت | هیچ API/صفحه/سبد/درگاهی پیادهسازی نشده؛ PSP تأمین نشده است. | پیادهسازی Store + Cart + Order + PSP امضادار. |
| پیشنهادهای شخصی (۶) | موتور پیشنهاددهی وجود ندارد؛ تشخیص پزشکی خودکار ممنوع. | موتور مبتنی بر دادههای مجاز + جداسازی تبلیغ از هشدار سلامت. |
| Pro purchase / تمدید | `pro_plans.price_minor=null`, `duration_days=null`؛ `UnavailableState` در `ConsultationPlansScreen`. | تعیین قیمت/مدت توسط مالک + درگاه تأمینشده. |
| جستوجوی هوشمند / AI Concierge | فهرست متخصصان و سرویس AI تأییدشده وجود ندارد. | Directory + Search engine + تأیید حقوقی/بالینی AI. |
| بستهها / وفاداری / تخفیف شخصی | تعریف/قیمتگذاری نشدهاند. | Service Bundles + Loyalty engine. |
| خدمات آزمایشگاهی / نسخه / ارجاع | یکپارچهسازی و مجوزها وجود ندارد. | Integration + Consent + Referral workflow. |
| ذخیرهٔ متخصص / تاریخچهٔ مستقل گفتگو | مدل `FavoriteSpecialist` و نمای مستقل History وجود ندارد. | مدل داده + API + صفحه. |
| ثبت درخواست Refill نزد داروخانه | بکاند `/pharmacist/refills` وجود دارد ولی APP مسیر ثبت ندارد؛ مدیریت موجودی/یادآوری واقعی است. | مسیر Patient-side Refill + صف داروخانه. |

همهٔ اینها در UI جایگاه مشخص دارند (بخش مربوطه + «همهٔ خدمات»)، بنابراین با آماده شدن بکاند نیازی به بازطراحی اساسی نیست: کافی است `status` در رجیستری تغییر کند.

---

## D. Functional Test Results

| Gate | نتیجه |
|---|---|
| `npx tsc --noEmit` | ✅ ۰ خطا |
| APP Jest کامل (`--runInBand`) | ✅ **۲۱۲ suite / ۱۸۵۲ تست Pass**؛ ۰ Fail |
| تستهای جدید Service Hub | ✅ catalog + screen + wrapper |
| `npm run lint:ui` | ✅ ۵۵۴ فایل، ۰ violation |
| ESLint هدفمند روی ۱۰ فایل تغییرکرده | ✅ ۰ error / ۰ warning |
| `npm run test:qa-seed` | ✅ ۲۷ / ۲۷ |
| `expo export --platform web` | ✅ موفق؛ دو تصویر متخصص باندل شدند |
| OpenAPI / بکاند | بدون تغییر (هیچ Migration/Deployـای انجام نشد) |

**موارد باقیمانده و محدودیتهای واقعی (صادقانه):**
- اجرای موازی Jest در یک نوبت ۲ تست `progressDashboardScreen` را بهدلیل زمانبندی Skeleton بهصورت **Flaky** قرمز کرد؛ همان سوئیت بهتنهایی ۲۸/۲۸ Pass است و اجرای کامل `--runInBand` روی همین کد ۲۱۲/۲۱۲ سبز شد. هیچ تستی حذف/تضعیف نشد.
- تست روی دستگاه فیزیکی / Expo Go اجرا نشد (محیط فقط CLI + Jest + web export). واکنشگرایی با Jest + چیدمان 48%/wrap و قوانین `lint:ui` بررسی شد، نه با شبیهساز گرافیکی.
- همچنان `READY FOR STAGING VALIDATION` است؛ ادعای Production Ready / «کاملاً امن» / «بدون باگ» نشده است.
- K01–K27، PSP، Scanner، Push/SMS، مانیتورینگ، متون حقوقی/رضایت/اورژانس و مجوز انتشار همچنان باز/مدیریتشدهاند.

---

## E. Visual Quality

| معیار | نتیجه |
|---|---|
| Premium / Minimal / Trustworthy | سربرگ مینیمال، سطوح سفید، border مویین، سایهٔ `xs`، بدون گرادیان/Glassmorphism تزئینی. |
| سلسلهمراتب | `headingLg` عنوان، `headingSm` بخشها، `bodyMd` ردیفها، `caption` توضیح؛ چیپ وضعیت کنار عنوان. |
| Responsive | کاشیهای Quick Actions با `width:48%` + `flexWrap`؛ ردیفها `flex:1`؛ `numberOfLines`؛ بدون اسکرول افقی. |
| Consistency | تمام رنگ/فاصله/شعاع/سایه از `theme.*`؛ آیکونها از `AppIcon` (lucide)؛ `Chip` یکپارچه. |
| Disabled | ردیف/کاشی خاکستری، `accessibilityState.disabled`, بدون `onPress`, دلیل کوتاه محترمانه. |
| Loading | `SkeletonBlock` (`SkeletonCard`) هنگام `isLoading`. |
| Empty | `EmptyBlock` اختصاصی با CTA واقعی (مثلاً «درخواست مشاوره»). |
| Error | `ErrorBlock` با «تلاش مجدد» → `refetchAll`. |
| Selected / Active | `tilePriority` + چیپ `فعال` + `QuotaBar` واقعی. |
| Progressive Disclosure | «همهٔ خدمات»، «ساختار فروشگاه»، «قابلیتهای آینده» بهصورت collapsed؛ جلوی شلوغی «به زودی» در ابتدا گرفته شد. |
| دسترسپذیری | `accessibilityLabel` روی دکمهها/ردیفها/چیپها؛ `accessibilityRole=header/button`; حداقل لمس 48dp. |

**مواردی که هنوز نیاز به بهبود دارند (واقعی، نه ادعا):** پیادهسازی صفحات پزشک، فروشگاه، موتور پیشنهاد، جستوجوی هوشمند، AI Concierge و بستهها. همچنین تست بصری روی دستگاه فیزیکی.

---

## F. Files Changed

| فایل | تغییر |
|---|---|
| `src/features/service-hub/catalog/serviceHubCatalog.ts` | **جدید** — رجیستری ۱۲۴ قابلیت + ۱۰ دسته + توابع selector. |
| `src/features/service-hub/catalog/serviceHubCatalog.test.ts` | **جدید** — قفل قرارداد: هیچ قابلیتی حذف نشود، غیرفعالها صادق باشند. |
| `src/features/service-hub/hooks/useServiceHubData.ts` | **جدید** — دادهٔ واقعی سرور/Store. |
| `src/features/service-hub/hooks/useServiceHubNavigation.ts` | **جدید** — تنها مرز ناوبری. |
| `src/features/service-hub/hooks/useRecommendationPrefs.ts` | **جدید** — رد/تعویق پایدار. |
| `src/features/service-hub/components/ServiceHubUI.tsx` | **جدید** — کامپوننتهای مشترک. |
| `src/features/service-hub/screens/ServiceHubScreen.tsx` | **جدید** — صفحهٔ کامل ۱۰ بخش. |
| `src/features/service-hub/screens/serviceHubScreen.test.tsx` | **جدید** — ۷ تست قرارداد UI. |
| `src/features/support/screens/SupportScreen.tsx` | **اصلاح** — wrapper نازک. |
| `src/features/support/screens/supportScreen.test.tsx` | **ارتقا** — تستهای منسوخ به قرارداد فعلی. |
| `src/features/support/components/SupportHubParts.tsx | **حذف** — کامپوننت تکراری جایگزین شد. |
| `src/features/consultation/copy.ts`, `guards.ts`, `ConsultationGatewayCard.tsx` | **اصلاح** — حذف عبارت قدیمی «وضعیت اعتبارها در دسترس نیست». |
| `docs/launch-readiness/YARA_CONSULTATION_MANUAL_TEST_MASTER_FA.md` | **بهروزرسانی** — منطبق با هاب جدید. |
| `docs/launch-readiness/YARA_SERVICE_HUB_EXECUTION_REPORT_FA.md` | **جدید** — این گزارش. |
| `docs/launch-readiness/QA_README.md`, `qa/README.md` | **بهروزرسانی** — ارجاع به گزارش هاب. |

هیچ فایل بکاند، PANEL یا WEBSITE تغییر نکرد (فقط کپی مستندات طبق تصمیم قبلی).

---

## G. Remaining Work (اولویتبندی)

| اولویت | مورد |
|---|---|
| P0 | تصمیم مالک دربارهٔ `doctor_consultation` و حق الزحمه؛ سپس صفحات پزشک/نوبتدهی + تغییر وضعیت ۲۱ ردیف BLOCKED. |
| P0 | تعیین قیمت و مدت پلنها + درگاه پرداخت امضادار ⇒ Pro purchase / تمدید و Store Activations. |
| P1 | Patient-side Refill request + صف داروخانه. |
| P1 | Directory/Profile/Favorite متخصصان و نمای مستقل History/Recommendations. |
| P2 | موتور پیشنهاددهی مجاز + جستوجوی هوشمند + AI Concierge (با تأیید حقوقی/بالینی). |
| P2 | Service Bundles، Loyalty، Referral tracking، آزمایشگاه/نسخه/ارجاع. |
| P3 | تست بصری روی دستگاه فیزیکی/تبلت و رفع Flaky زمانبندی `progressDashboardScreen` در اجرای موازی. |
| P3 | مانیتورینگ، On-call، Push/SMS، مجوز انتشار (K01–K27). |

هیچکدام نیاز به بازطراحی اساسی صفحه ندارند؛ رجیستری برای همین طراحی شده است.

---

## H. Final Verdict

# ✅ COMPLETE WITH DISABLED FEATURES

دلیل: تمام ۱۲ معیار پذیرش سند محقق شدهاند — صفحه به سطح Premium رسیده، **تمام قابلیتها** (۱۲۴ مورد) در معماری لحاظ شدهاند، قابلیتهای READY واقعاً فعال و متصلاند، قابلیتهای ناآماده صادقانه Disabledاند، هیچ قابلیت ساختگی یا مسیر ناقص ارائه نشده، ساختار منظم و قابل توسعه است، YARA Pro و خدمات درآمدزا مرتبط و شفاف نمایش داده میشوند، حالتهای حساب/داده مدیریت شدهاند و تستهای مرتبط اجرا و ثبت شدهاند.

تنها دلیل انتخاب این وضعیت بهجای `COMPLETE` این است که بخشی از قابلیتها بهدلیل **واقعاً آماده نبودن بکاند، مسیر یا تصمیم مالک** غیرفعالاند — دقیقاً همان چیزی که سند خواسته بود: «هیچ قابلیت ناقصی بهعنوان فعال ارائه نشود».

> حکم کلی محصول همچنان **`READY FOR STAGING VALIDATION`**. بدون Merge/Deploy، بدون Migration انتشاری، بدون Commit/Push خارج از دستور صریح مالک. توکن کلاسیک ارائهشده باید توسط مالک Revoke شود.

---

## پیوست: شواهد Push

هشهای کامیت اصلی کد/مستندات (پیش از کامیت شواهد):
`YARA_APP@eda888d` · `YARA_BACKEND@e3ab567` · `YARA_PANEL@523dea6` ·
`YARA_WEBSITE@1eee38b` (بدون تغییر). هش جاری را با `git -C <REPO> rev-parse HEAD`
بگیرید؛ جزئیات در `YARA_PUSH_EVIDENCE_FA.md`.

> **پاکسازی نهایی (پس از Push):** نویسههای بیگانهٔ بهجامانده در مستندات تاریخی،
> رجیستری و یک رشتهٔ تست اصلاح شد؛ artifactهای کش ریشه حذف شدند. گیتها دوباره
> اجرا شدند: tsc ۰، Jest ۲۱۲/۱۸۵۲، ESLint ۰ error / ۰ warning، lint:ui ۰ violation،
> QA fixture ۲۷/۲۷، خروجی وب موفق. Working Tree چهار ریپو clean و remoteها MATCH.
