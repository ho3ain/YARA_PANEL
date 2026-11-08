# Communication Module — Boundary Decision

`src/modules/communication/` یک ماژول Legacy/Unused بدون Route، Entity یا Service واقعی است.
طبق معماری فریزشده، هیچ «سیستم چت موازی» ساخته نشد.

مرز مسئولیت:
- `service_case.conversations` / `service_case.messages` = گفتوگوی مشاوره (CaseConversationService).
- `notification.notifications` = اعلانها و In-App Inbox.
- `entities/communication/chat-conversation.entity.ts` + `support` = تیکتهای پشتیبانی و رشتههای `doctor_patient` مبتنی بر Connection.
- `ConsultationLifecycleService.lifecycle_notices` = صف اعلان چرخه مشاوره تا تأیید قالب (بدون تحویل جعلی).

تصمیم: ماژول `communication` بهعنوان Legacy/Unused مستند میماند؛ حذف فایل یا ساخت route جدید بدون دستور معماری ممنوع است.
شاهد: عدم وجود route در `CommunicationController`؛ تستهای `apiContract` و `openapi:validate-paths` پاس.
