# YARA — Decision Register (K01–K27)

> وضعیت «✅» در این مأموریت یعنی **مدیریتشده / Fail-Closed / Adapter آماده / ثبت در Register**؛
> هیچ مقدار مالک، حقوقی، پزشکی یا Provider جعل نشده است.

| Key | موضوع | نوع تصمیم | وضعیت | مالک تصمیم | اثر بر لانچ | اقدام لازم |
|---|---|---|---|---|---|---|
| K01 | سهم نهایی متخصص و پلتفرم | Owner/Product | BLOCKED_OWNER_DECISION | مالک محصول | آزادسازی درآمد و تسویه | اعلام سهم نسخهدار؛ policy v2 و earning |
| K02 | اولویت مصرف هدیه و موجودی نقدی | Owner/Product | BLOCKED_OWNER_DECISION | مالک محصول | ترتیب مصرف هنگام پذیرش | اعلام ترتیب و ثبت نسخه policy |
| K03 | سیاست Hold/Reserve پیش از پذیرش | Owner/Product | BLOCKED_OWNER_DECISION | مالک محصول | رزرو واقعی وجه | تأیید policy؛ جدول wallet_holds آماده است |
| K04 | کاتالوگ نهایی Topic و Specialty | Owner/Product | BLOCKED_OWNER_DECISION | مالک محصول | فعالسازی موضوعات/تخصصها | تأیید فهرست و approveCatalogItem |
| K05 | قواعد تشخیص و هدایت اورژانس | Medical/Legal | BLOCKED_MEDICAL | تیم پزشکی + حقوقی | هشدار/هدایت اورژانسی | تأیید متن و قواعد بالینی |
| K06 | سیاست نگهداشت، آرشیو و حذف فایل پزشکی | Legal | BLOCKED_LEGAL_APPROVAL | مشاور حقوقی | Retention/حذف | تصویب سیاست آرشیو |
| K07 | سقف چت همزمان | Owner/Product | BLOCKED_OWNER_DECISION | مالک محصول | سقف سخت پذیرش | تأیید عدد یا ابقاء پایش صرف |
| K08 | ساختار نهایی صفهای PANEL | Owner/Product | BLOCKED_OWNER_DECISION | مالک محصول | UI صف متخصص | تأیید ساختار نهایی |
| K09 | معیارهای نهایی بررسی Appeal | Medical/Owner | BLOCKED_MEDICAL | تیم علمی + مالک | نتیجه اعتراض | تصویب criteria_version |
| K10 | جزئیات گزارشهای مدیریتی و مالی | Owner/Product | BLOCKED_OWNER_DECISION | مالک محصول | فیلترها/خروجیها | تأیید مشخصات گزارش |
| K11 | قیمت Pro 8/15/20 | Owner/Product | BLOCKED_OWNER_DECISION | مالک محصول | فروش Pro | اعلام قیمت نسخهدار |
| K12 | حق الزحمه پزشک | Owner/Product | BLOCKED_OWNER_DECISION | مالک محصول | فعالسازی پزشک | اعلام تعرفه |
| K13 | ورود یا عدم ورود پزشک به Pro | Owner/Product | BLOCKED_OWNER_DECISION | مالک محصول | محدوده Pro | تصمیم صریح |
| K14 | جبران سهمیه Pro پس از پایان دوره | Owner/Product | BLOCKED_OWNER_DECISION | مالک محصول | Refund سهمیه منقضی | تصویب قاعده جبران |
| K15 | برداشت نقدی از Wallet | Legal | BLOCKED_LEGAL_APPROVAL | مشاور حقوقی | برداشت/استرداد | تأیید حقوقی |
| K16 | ساختار حقوقی Wallet | Legal | BLOCKED_LEGAL_APPROVAL | مشاور حقوقی + PSP | کیف پول | تصویب ساختار |
| K17 | انتخاب PSP | Provider | BLOCKED_PROVIDER | مالک محصول + PSP | پرداخت/شارژ | انتخاب و اتصال واقعی |
| K18 | قرارداد Callback Signature | Provider | BLOCKED_PROVIDER | PSP | تأیید پرداخت | دریافت قرارداد امضا |
| K19 | انتخاب Malware Scanner | Provider | BLOCKED_PROVIDER | امنیت + Provider | پاکسازی فایل | اتصال اسکنر واقعی |
| K20 | انتخاب Monitoring Stack | Operations | BLOCKED_EXTERNAL_OPERATION | DevOps | Observability | انتخاب stack |
| K21 | آستانه هشدارها | Operations | BLOCKED_EXTERNAL_OPERATION | DevOps + مالک | Alerting | تصویب آستانهها |
| K22 | On-call Owner | Operations | BLOCKED_EXTERNAL_OPERATION | DevOps | پاسخگویی عملیاتی | تعیین مالک |
| K23 | متن رضایت حقوقی | Legal | BLOCKED_LEGAL_APPROVAL | مشاور حقوقی | Consent | تصویب متن و scope |
| K24 | قالبها و زبان اعلانها | Owner/Product | BLOCKED_OWNER_DECISION | مالک محصول | تحویل اعلان | تأیید قالبها |
| K25 | مجوز Staging/Production | Release Authorization | BLOCKED_EXTERNAL_OPERATION | مالک محصول | Migration/Deploy | مجوز صریح |
| K26 | مدت دورههای Pro | Owner/Product | BLOCKED_OWNER_DECISION | مالک محصول | فروش Pro | اعلام duration_days |
| K27 | نام تجاری پلن سوم | Owner/Product | BLOCKED_OWNER_DECISION | مالک محصول | برندینگ | اعلام نام |

همهٔ ۲۷ کلید `BLOCKED_*` هستند و قابلیت وابسته به آنها غیرفعال / Fail-Closed است.
