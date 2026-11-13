import { useState } from "react";
import {
  Alert,
  Box,
  Button,
  Checkbox,
  Chip,
  FormControlLabel,
  MenuItem,
  Paper,
  Stack,
  Table,
  TableBody,
  TableCell,
  TableContainer,
  TableHead,
  TableRow,
  TextField,
  Typography,
} from "@mui/material";
import {
  HOLD_TARGET_TYPES,
  RETENTION_CATEGORIES,
  RETENTION_DELETION_MODES,
  RETENTION_IMMUTABLE_CATEGORIES,
} from "./intakeGovernanceHelpers";

export function CountryAvailabilityPanel({
  countries,
  onSaveCountry,
  onToggleCountry,
}) {
  const [form, setForm] = useState({
    country_code: "",
    name_fa: "",
    name_en: "",
    dial_code: "",
    service_allowed: true,
    requires_additional_notice: false,
    notice_fa: "",
    notice_en: "",
    sort_order: 100,
    active: true,
  });

  function submit(e) {
    e.preventDefault();
    const code = form.country_code.trim().toUpperCase();
    if (!code) return;
    onSaveCountry(code, {
      ...form,
      country_code: code,
      name_en: form.name_en.trim() || form.name_fa.trim(),
      sort_order: Number(form.sort_order) || 100,
    });
  }

  return (
    <Stack direction={{ xs: "column", lg: "row" }} spacing={3}>
      <Box sx={{ flex: 1.4, overflowX: "auto" }}>
        <Typography variant="h6" gutterBottom>
          کشورهای قابل پشتیبانی و وضعیت ارائه خدمت ({countries.length})
        </Typography>
        <TableContainer component={Paper} variant="outlined">
          <Table size="small">
            <TableHead>
              <TableRow>
                <TableCell>کد</TableCell>
                <TableCell>نام فارسی</TableCell>
                <TableCell>ارائه خدمت</TableCell>
                <TableCell>فعال در فهرست</TableCell>
                <TableCell>هشدار منطقه‌ای</TableCell>
                <TableCell>اقدامات</TableCell>
              </TableRow>
            </TableHead>
            <TableBody>
              {countries.map((c) => (
                <TableRow key={c.country_code}>
                  <TableCell>{c.country_code}</TableCell>
                  <TableCell>{c.name_fa}</TableCell>
                  <TableCell>
                    <Chip
                      size="small"
                      color={c.service_allowed ? "success" : "warning"}
                      label={c.service_allowed ? "مجاز" : "محدود"}
                    />
                  </TableCell>
                  <TableCell>
                    <Chip
                      size="small"
                      color={c.active ? "primary" : "default"}
                      label={c.active ? "فعال" : "غیرفعال"}
                    />
                  </TableCell>
                  <TableCell>{c.requires_additional_notice ? c.notice_fa || "بله" : "—"}</TableCell>
                  <TableCell>
                    <Stack direction="row" spacing={0.5}>
                      <Button
                        size="small"
                        onClick={() =>
                          setForm({
                            country_code: c.country_code,
                            name_fa: c.name_fa,
                            name_en: c.name_en,
                            dial_code: c.dial_code || "",
                            service_allowed: Boolean(c.service_allowed),
                            requires_additional_notice: Boolean(c.requires_additional_notice),
                            notice_fa: c.notice_fa || "",
                            notice_en: c.notice_en || "",
                            sort_order: c.sort_order ?? 100,
                            active: Boolean(c.active),
                          })
                        }
                      >
                        ویرایش
                      </Button>
                      <Button
                        size="small"
                        color={c.service_allowed ? "warning" : "success"}
                        onClick={() =>
                          onToggleCountry(c.country_code, {
                            country_code: c.country_code,
                            name_fa: c.name_fa,
                            name_en: c.name_en,
                            dial_code: c.dial_code || undefined,
                            service_allowed: !c.service_allowed,
                            requires_additional_notice: Boolean(c.requires_additional_notice),
                            notice_fa: c.notice_fa || undefined,
                            notice_en: c.notice_en || undefined,
                            sort_order: c.sort_order ?? 100,
                            active: Boolean(c.active),
                          })
                        }
                      >
                        {c.service_allowed ? "توقف خدمت" : "فعال‌سازی خدمت"}
                      </Button>
                    </Stack>
                  </TableCell>
                </TableRow>
              ))}
            </TableBody>
          </Table>
        </TableContainer>
      </Box>

      <Paper component="form" onSubmit={submit} variant="outlined" sx={{ flex: 1, p: 2 }}>
        <Stack spacing={1.5}>
          <Typography variant="h6">افزودن / ویرایش تنظیمات کشور</Typography>
          <TextField
            label="کد ایزو کشور (۲ حرفی مثل IR, DE)"
            required
            size="small"
            value={form.country_code}
            onChange={(e) => setForm((f) => ({ ...f, country_code: e.target.value.toUpperCase() }))}
          />
          <TextField
            label="نام فارسی کشور"
            required
            size="small"
            value={form.name_fa}
            onChange={(e) => setForm((f) => ({ ...f, name_fa: e.target.value }))}
          />
          <TextField
            label="نام انگلیسی کشور"
            size="small"
            value={form.name_en}
            onChange={(e) => setForm((f) => ({ ...f, name_en: e.target.value }))}
          />
          <TextField
            label="پیش‌شماره تماس"
            size="small"
            value={form.dial_code}
            onChange={(e) => setForm((f) => ({ ...f, dial_code: e.target.value }))}
          />
          <TextField
            label="متن توضیح / محدودیت قانونی فارسی"
            size="small"
            multiline
            rows={2}
            value={form.notice_fa}
            onChange={(e) => setForm((f) => ({ ...f, notice_fa: e.target.value }))}
          />
          <FormControlLabel
            control={
              <Checkbox
                checked={form.service_allowed}
                onChange={(e) => setForm((f) => ({ ...f, service_allowed: e.target.checked }))}
              />
            }
            label="ارائه خدمات بالینی در این کشور مجاز است"
          />
          <FormControlLabel
            control={
              <Checkbox
                checked={form.requires_additional_notice}
                onChange={(e) =>
                  setForm((f) => ({ ...f, requires_additional_notice: e.target.checked }))
                }
              />
            }
            label="نمایش هشدار اضافی به کاربر قبل از انتخاب خدمت"
          />
          <FormControlLabel
            control={
              <Checkbox
                checked={form.active}
                onChange={(e) => setForm((f) => ({ ...f, active: e.target.checked }))}
              />
            }
            label="نمایش در فهرست اپلیکیشن"
          />
          <Button type="submit" variant="contained">
            ذخیره پیکربندی کشور
          </Button>
        </Stack>
      </Paper>
    </Stack>
  );
}

export function RetentionGovernancePanel({
  canManageRetention,
  policies,
  legalHolds,
  retentionEvents,
  sweepResult,
  onSavePolicy,
  onApprovePolicy,
  onTogglePolicy,
  onPlaceHold,
  onReleaseHold,
  onRunSweep,
}) {
  const [policyForm, setPolicyForm] = useState({
    policy_key: "",
    data_category: "MATCHING_INTAKE",
    title_fa: "",
    title_en: "",
    retention_days: 365,
    archive_after_days: 90,
    deletion_mode: "ARCHIVE_ONLY",
    auto_execute_enabled: false,
    legal_basis_reference: "",
  });

  const [holdForm, setHoldForm] = useState({
    data_category: "CLINICAL_ANSWERS",
    target_entity_type: "GLOBAL_CATEGORY",
    target_entity_id: "",
    reason: "",
    legal_reference: "",
  });

  const [releaseNotes, setReleaseNotes] = useState({});

  if (!canManageRetention) {
    return (
      <Alert severity="warning">
        دسترسی مدیریت سیاست‌های نگهداری، بایگانی و توقف قانونی (`intake.retention.manage`) برای حساب شما فعال نیست.
      </Alert>
    );
  }

  const isImmutable = RETENTION_IMMUTABLE_CATEGORIES.includes(policyForm.data_category);

  return (
    <Stack spacing={3}>
      <Alert severity="info">
        حذف زمان‌بندی‌شده بدون سیاست فعال و تأییدشده (با تفکیک وظایف سازنده و تأییدکننده) ممنوع است. دسته‌های حقوقی (لاگ ممیزی، رضایت‌ها و مجوزهای اشتراک داده) فقط به حالت «بایگانی» محدود هستند و هرگز حذف نمی‌شوند.
      </Alert>

      <Stack direction={{ xs: "column", lg: "row" }} spacing={3}>
        <Box sx={{ flex: 1.4, overflowX: "auto" }}>
          <Typography variant="h6" gutterBottom>
            سیاست‌های نگهداری و بایگانی بر اساس دسته داده ({policies.length})
          </Typography>
          <TableContainer component={Paper} variant="outlined">
            <Table size="small">
              <TableHead>
                <TableRow>
                  <TableCell>کلید</TableCell>
                  <TableCell>دسته داده</TableCell>
                  <TableCell>نگهداری / بایگانی (روز)</TableCell>
                  <TableCell>حالت</TableCell>
                  <TableCell>وضعیت</TableCell>
                  <TableCell>اقدامات</TableCell>
                </TableRow>
              </TableHead>
              <TableBody>
                {policies.map((p) => {
                  const isSeededTemplate = !p.created_by && !p.approved_by;
                  return (
                  <TableRow key={p.policy_id}>
                    <TableCell>{p.policy_key}</TableCell>
                    <TableCell>{p.data_category}</TableCell>
                    <TableCell>
                      {p.retention_days} / {p.archive_after_days ?? "—"}
                    </TableCell>
                    <TableCell>{p.deletion_mode}</TableCell>
                    <TableCell>
                      <Stack direction="row" spacing={0.5} flexWrap="wrap">
                        <Chip
                          size="small"
                          color={p.active ? "success" : "default"}
                          label={p.active ? "فعال" : "غیرفعال"}
                        />
                        <Chip
                          size="small"
                          color={
                            p.approved_by
                              ? "primary"
                              : isSeededTemplate
                                ? "info"
                                : "warning"
                          }
                          label={
                            p.approved_by
                              ? "تأییدشده"
                              : isSeededTemplate
                                ? "الگوی پیش‌نویس (نیازمند ارسال ادمین)"
                                : "نیازمند تأیید"
                          }
                        />
                      </Stack>
                    </TableCell>
                    <TableCell>
                      <Stack direction="row" spacing={0.5} flexWrap="wrap">
                        {isSeededTemplate && (
                          <Button
                            size="small"
                            variant="outlined"
                            onClick={() =>
                              setPolicyForm({
                                policy_key: p.policy_key,
                                data_category: p.data_category,
                                title_fa: p.title_fa || "",
                                title_en: p.title_en || "",
                                retention_days: p.retention_days ?? 365,
                                archive_after_days: p.archive_after_days ?? 90,
                                deletion_mode: p.deletion_mode || "ARCHIVE_ONLY",
                                auto_execute_enabled: Boolean(p.auto_execute_enabled),
                                legal_basis_reference: p.legal_basis_reference || "",
                              })
                            }
                          >
                            سفارشی‌سازی و ارسال پیش‌نویس
                          </Button>
                        )}
                        {!p.approved_by && !isSeededTemplate && (
                          <Button
                            size="small"
                            variant="contained"
                            onClick={() => onApprovePolicy(p.policy_id)}
                          >
                            تأیید مستقل و فعال‌سازی
                          </Button>
                        )}
                        {p.approved_by && (
                          <Button
                            size="small"
                            onClick={() => onTogglePolicy(p.policy_id, !p.active)}
                          >
                            {p.active ? "توقف سیاست" : "فعال‌سازی"}
                          </Button>
                        )}
                      </Stack>
                    </TableCell>
                  </TableRow>
                  );
                })}
              </TableBody>
            </Table>
          </TableContainer>
        </Box>

        <Paper
          component="form"
          onSubmit={(e) => {
            e.preventDefault();
            onSavePolicy({
              ...policyForm,
              title_en: policyForm.title_en.trim() || policyForm.title_fa.trim(),
              retention_days: Number(policyForm.retention_days),
              archive_after_days: Number(policyForm.archive_after_days) || undefined,
              deletion_mode: isImmutable ? "ARCHIVE_ONLY" : policyForm.deletion_mode,
            });
          }}
          variant="outlined"
          sx={{ flex: 1, p: 2 }}
        >
          <Stack spacing={1.5}>
            <Typography variant="h6">تعریف / ویرایش پیش‌نویس سیاست نگهداری</Typography>
            <TextField
              label="کلید سیاست"
              required
              size="small"
              value={policyForm.policy_key}
              onChange={(e) => setPolicyForm((f) => ({ ...f, policy_key: e.target.value }))}
            />
            <TextField
              select
              label="دسته داده"
              size="small"
              value={policyForm.data_category}
              onChange={(e) => {
                const cat = e.target.value;
                setPolicyForm((f) => ({
                  ...f,
                  data_category: cat,
                  deletion_mode: RETENTION_IMMUTABLE_CATEGORIES.includes(cat)
                    ? "ARCHIVE_ONLY"
                    : f.deletion_mode,
                }));
              }}
            >
              {RETENTION_CATEGORIES.map((c) => (
                <MenuItem key={c} value={c}>
                  {c}
                </MenuItem>
              ))}
            </TextField>
            <TextField
              label="عنوان فارسی"
              required
              size="small"
              value={policyForm.title_fa}
              onChange={(e) => setPolicyForm((f) => ({ ...f, title_fa: e.target.value }))}
            />
            <Stack direction="row" spacing={1}>
              <TextField
                label="مدت نگهداری (روز)"
                type="number"
                size="small"
                fullWidth
                value={policyForm.retention_days}
                onChange={(e) => setPolicyForm((f) => ({ ...f, retention_days: e.target.value }))}
              />
              <TextField
                label="بایگانی پس از (روز)"
                type="number"
                size="small"
                fullWidth
                value={policyForm.archive_after_days}
                onChange={(e) => setPolicyForm((f) => ({ ...f, archive_after_days: e.target.value }))}
              />
            </Stack>
            <TextField
              select
              label="حالت اجرا"
              size="small"
              disabled={isImmutable}
              value={isImmutable ? "ARCHIVE_ONLY" : policyForm.deletion_mode}
              onChange={(e) => setPolicyForm((f) => ({ ...f, deletion_mode: e.target.value }))}
            >
              {RETENTION_DELETION_MODES.map((m) => (
                <MenuItem key={m.value} value={m.value}>
                  {m.label}
                </MenuItem>
              ))}
            </TextField>
            <TextField
              label="مستند قانونی / مصوبه"
              size="small"
              value={policyForm.legal_basis_reference}
              onChange={(e) => setPolicyForm((f) => ({ ...f, legal_basis_reference: e.target.value }))}
            />
            <FormControlLabel
              control={
                <Checkbox
                  checked={policyForm.auto_execute_enabled}
                  onChange={(e) =>
                    setPolicyForm((f) => ({ ...f, auto_execute_enabled: e.target.checked }))
                  }
                />
              }
              label="اجرای خودکار شبانه پس از تأیید مستقل"
            />
            <Button type="submit" variant="contained">
              ثبت پیش‌نویس سیاست
            </Button>
          </Stack>
        </Paper>
      </Stack>

      <Paper variant="outlined" sx={{ p: 2 }}>
        <Stack direction={{ xs: "column", md: "row" }} justifyContent="space-between" alignItems="center" spacing={1}>
          <Box>
            <Typography variant="h6">اجرای شبیه‌سازی و پاکسازی کنترل‌شده نگهداری داده</Typography>
            <Typography variant="body2" color="text.secondary">
              ابتدا «شبیه‌سازی (Dry-Run)» تعداد موارد مشمول بایگانی/حذف و موارد متوقف‌شده توسط توقف قانونی را گزارش می‌دهد.
            </Typography>
          </Box>
          <Stack direction="row" spacing={1}>
            <Button variant="outlined" onClick={() => onRunSweep(true)}>
              شبیه‌سازی (Dry-Run)
            </Button>
            <Button variant="contained" color="warning" onClick={() => onRunSweep(false)}>
              اجرای کنترل‌شده مطابق سیاست‌های فعال
            </Button>
          </Stack>
        </Stack>
        {sweepResult && (
          <Alert severity={sweepResult.dry_run ? "info" : "success"} sx={{ mt: 2 }}>
            حالت: {sweepResult.dry_run ? "شبیه‌سازی آزمایشی" : "اجرای واقعی"} | سیاست‌های ارزیابی‌شده:{" "}
            {sweepResult.evaluated_policies_count} | سیاست‌های غیرفعال/بدون تأیید نادیده‌گرفته‌شده:{" "}
            {sweepResult.skipped_unapproved_or_inactive_count}
            <Box component="pre" sx={{ m: 0, mt: 1, fontSize: 12, overflowX: "auto" }}>
              {JSON.stringify(sweepResult.outcomes, null, 2)}
            </Box>
          </Alert>
        )}
      </Paper>

      <Stack direction={{ xs: "column", lg: "row" }} spacing={3}>
        <Box sx={{ flex: 1.4, overflowX: "auto" }}>
          <Typography variant="h6" gutterBottom>
            توقف‌های قانونی (Legal Holds — {legalHolds.length})
          </Typography>
          <TableContainer component={Paper} variant="outlined">
            <Table size="small">
              <TableHead>
                <TableRow>
                  <TableCell>دسته</TableCell>
                  <TableCell>هدف</TableCell>
                  <TableCell>دلیل</TableCell>
                  <TableCell>وضعیت</TableCell>
                  <TableCell>آزادسازی</TableCell>
                </TableRow>
              </TableHead>
              <TableBody>
                {legalHolds.map((h) => (
                  <TableRow key={h.hold_id}>
                    <TableCell>{h.data_category}</TableCell>
                    <TableCell>
                      {h.target_entity_type} {h.target_entity_id ? `(${h.target_entity_id})` : ""}
                    </TableCell>
                    <TableCell>{h.reason}</TableCell>
                    <TableCell>
                      <Chip
                        size="small"
                        color={h.status === "ACTIVE" ? "error" : "default"}
                        label={h.status}
                      />
                    </TableCell>
                    <TableCell>
                      {h.status === "ACTIVE" ? (
                        <Stack direction="row" spacing={0.5}>
                          <TextField
                            size="small"
                            placeholder="دلیل رفع توقف..."
                            value={releaseNotes[h.hold_id] || ""}
                            onChange={(e) =>
                              setReleaseNotes((m) => ({ ...m, [h.hold_id]: e.target.value }))
                            }
                          />
                          <Button
                            size="small"
                            color="warning"
                            onClick={() =>
                              onReleaseHold(h.hold_id, releaseNotes[h.hold_id] || "رفع توقف با دستور حقوقی")
                            }
                          >
                            رفع توقف
                          </Button>
                        </Stack>
                      ) : (
                        h.release_reason || "آزادشده"
                      )}
                    </TableCell>
                  </TableRow>
                ))}
              </TableBody>
            </Table>
          </TableContainer>
        </Box>

        <Paper
          component="form"
          onSubmit={(e) => {
            e.preventDefault();
            onPlaceHold({
              ...holdForm,
              target_entity_id:
                holdForm.target_entity_type === "GLOBAL_CATEGORY"
                  ? undefined
                  : holdForm.target_entity_id.trim(),
            });
          }}
          variant="outlined"
          sx={{ flex: 1, p: 2 }}
        >
          <Stack spacing={1.5}>
            <Typography variant="h6">ثبت توقف قانونی (Legal Hold)</Typography>
            <TextField
              select
              label="دسته داده"
              size="small"
              value={holdForm.data_category}
              onChange={(e) => setHoldForm((f) => ({ ...f, data_category: e.target.value }))}
            >
              {RETENTION_CATEGORIES.map((c) => (
                <MenuItem key={c} value={c}>
                  {c}
                </MenuItem>
              ))}
            </TextField>
            <TextField
              select
              label="دامنه هدف"
              size="small"
              value={holdForm.target_entity_type}
              onChange={(e) => setHoldForm((f) => ({ ...f, target_entity_type: e.target.value }))}
            >
              {HOLD_TARGET_TYPES.map((t) => (
                <MenuItem key={t.value} value={t.value}>
                  {t.label}
                </MenuItem>
              ))}
            </TextField>
            {holdForm.target_entity_type !== "GLOBAL_CATEGORY" && (
              <TextField
                label="شناسه UUID هدف"
                required
                size="small"
                value={holdForm.target_entity_id}
                onChange={(e) => setHoldForm((f) => ({ ...f, target_entity_id: e.target.value }))}
              />
            )}
            <TextField
              label="دلیل حقوقی / پرونده"
              required
              size="small"
              value={holdForm.reason}
              onChange={(e) => setHoldForm((f) => ({ ...f, reason: e.target.value }))}
            />
            <Button type="submit" variant="contained" color="error">
              ثبت توقف قانونی
            </Button>
          </Stack>
        </Paper>
      </Stack>

      <Paper variant="outlined" sx={{ p: 2 }}>
        <Typography variant="subtitle1" fontWeight={700} gutterBottom>
          گزارش ممیزی موتور نگهداری داده ({retentionEvents.length})
        </Typography>
        <TableContainer>
          <Table size="small">
            <TableHead>
              <TableRow>
                <TableCell>زمان</TableCell>
                <TableCell>عملیات</TableCell>
                <TableCell>انجام‌دهنده</TableCell>
                <TableCell>جزئیات</TableCell>
              </TableRow>
            </TableHead>
            <TableBody>
              {retentionEvents.slice(0, 15).map((ev) => (
                <TableRow key={ev.id}>
                  <TableCell>{ev.created_at ? new Date(ev.created_at).toLocaleString("fa-IR") : "—"}</TableCell>
                  <TableCell>{ev.action}</TableCell>
                  <TableCell>{ev.performed_by}</TableCell>
                  <TableCell>{JSON.stringify(ev.payload || {})}</TableCell>
                </TableRow>
              ))}
            </TableBody>
          </Table>
        </TableContainer>
      </Paper>
    </Stack>
  );
}
