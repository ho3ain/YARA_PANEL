import { useState } from "react";
import {
  Alert,
  Box,
  Button,
  Card,
  CardContent,
  Chip,
  Dialog,
  DialogActions,
  DialogContent,
  DialogTitle,
  Divider,
  FormControl,
  Grid,
  IconButton,
  InputLabel,
  MenuItem,
  Paper,
  Select,
  Stack,
  Switch,
  Tab,
  Table,
  TableBody,
  TableCell,
  TableContainer,
  TableHead,
  TableRow,
  Tabs,
  TextField,
  Tooltip,
  Typography,
} from "@mui/material";
import ContentCopyIcon from "@mui/icons-material/ContentCopy";
import AddIcon from "@mui/icons-material/Add";
import LocalOfferIcon from "@mui/icons-material/LocalOffer";
import AccessTimeIcon from "@mui/icons-material/AccessTime";
import AssessmentIcon from "@mui/icons-material/Assessment";
import HistoryIcon from "@mui/icons-material/History";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";

import { bookingApi } from "../../api/bookingApi";
import { normalizeApiError } from "../../api/http";

export default function PromotionsManagementModule({ providerScoped = false, providerUserId = null }) {
  const queryClient = useQueryClient();
  const [activeTab, setActiveTab] = useState(0);
  const [openCreate, setOpenCreate] = useState(false);
  const [feedback, setFeedback] = useState(null);

  // Form state - Promo Code
  const [code, setCode] = useState("");
  const [promoType, setPromoType] = useState("PERCENTAGE");
  const [percentageValue, setPercentageValue] = useState("10"); // in percent (e.g. 10%)
  const [amountToman, setAmountToman] = useState("50000"); // in Tomans
  const [maxUses, setMaxUses] = useState("100");
  const [startsAt, setStartsAt] = useState(new Date().toISOString().slice(0, 10));
  const [endsAt, setEndsAt] = useState(
    new Date(Date.now() + 30 * 86400000).toISOString().slice(0, 10)
  );

  // Audit and tracking dialog state
  const [selectedPromoForAudit, setSelectedPromoForAudit] = useState(null);

  // Form state - Schedule Discount Rule
  const [openCreateScheduleRule, setOpenCreateScheduleRule] = useState(false);
  const [ruleName, setRuleName] = useState("تخفیف عمومی شیفت صبح");
  const [ruleDiscountType, setRuleDiscountType] = useState("PERCENTAGE");
  const [rulePercentVal, setRulePercentVal] = useState("10");
  const [ruleAmountToman, setRuleAmountToman] = useState("35000");
  const [ruleBadgeLabel, setRuleBadgeLabel] = useState("تخفیف ۱۰٪");
  const [ruleStartTime, setRuleStartTime] = useState("08:00");
  const [ruleEndTime, setRuleEndTime] = useState("12:00");

  const promotionsQ = useQuery({
    queryKey: ["booking", "promotions"],
    queryFn: () => bookingApi.listPromotions({ limit: 100 }),
  });

  const discountRulesQ = useQuery({
    queryKey: ["booking", "discountRules"],
    queryFn: () => bookingApi.listDiscountRules({ limit: 100 }),
  });

  const redemptionsQ = useQuery({
    queryKey: ["booking", "promotions", "redemptions", selectedPromoForAudit?.promotion_id || selectedPromoForAudit?.code],
    queryFn: () =>
      selectedPromoForAudit?.promotion_id
        ? bookingApi.listPromotionRedemptions(selectedPromoForAudit.promotion_id)
        : bookingApi.listAllPromotionRedemptions(),
    enabled: Boolean(selectedPromoForAudit),
  });

  const invalidate = () => {
    queryClient.invalidateQueries({ queryKey: ["booking", "promotions"] });
    queryClient.invalidateQueries({ queryKey: ["booking", "discountRules"] });
  };

  const createMutation = useMutation({
    mutationFn: () => {
      const isPercentage = promoType === "PERCENTAGE";
      const valueBps = isPercentage ? Math.round(Number(percentageValue) * 100) : undefined;
      const amountMinor = !isPercentage ? Math.round(Number(amountToman) * 10) : undefined; // Tomans to Rials
      return bookingApi.createPromotion({
        code: code.trim().toUpperCase(),
        promotion_type: promoType,
        value_bps: valueBps,
        amount_minor: amountMinor,
        max_uses: maxUses ? Number(maxUses) : undefined,
        starts_at: startsAt ? `${startsAt}T00:00:00Z` : undefined,
        ends_at: endsAt ? `${endsAt}T23:59:59Z` : undefined,
      });
    },
    onSuccess: () => {
      setFeedback({ severity: "success", message: "کد تخفیف جدید با موفقیت ایجاد و فعال شد" });
      setOpenCreate(false);
      setCode("");
      invalidate();
    },
    onError: (err) =>
      setFeedback({
        severity: "error",
        message: normalizeApiError(err).message,
      }),
  });

  const createScheduleRuleMutation = useMutation({
    mutationFn: () => {
      const isPercentage = ruleDiscountType === "PERCENTAGE";
      return bookingApi.createDiscountRule({
        provider_user_id: providerUserId || undefined,
        rule_name: ruleName.trim(),
        discount_type: ruleDiscountType,
        value_bps: isPercentage ? Math.round(Number(rulePercentVal) * 100) : undefined,
        amount_minor: !isPercentage ? Math.round(Number(ruleAmountToman) * 10) : undefined,
        badge_label: ruleBadgeLabel.trim(),
        start_time: ruleStartTime,
        end_time: ruleEndTime,
      });
    },
    onSuccess: () => {
      setFeedback({ severity: "success", message: "قانون تخفیف زمان‌بندی جدید با موفقیت ثبت و روی نوبت‌ها فعال شد" });
      setOpenCreateScheduleRule(false);
      invalidate();
    },
    onError: (err) =>
      setFeedback({
        severity: "error",
        message: normalizeApiError(err).message,
      }),
  });

  const toggleMutation = useMutation({
    mutationFn: ({ promotionId, active }) =>
      bookingApi.togglePromotion(promotionId, active),
    onSuccess: (res) => {
      setFeedback({
        severity: "success",
        message: `وضعیت کد تخفیف به ${res?.active ? "فعال" : "غیرفعال"} تغییر یافت`,
      });
      invalidate();
    },
    onError: (err) =>
      setFeedback({
        severity: "error",
        message: normalizeApiError(err).message,
      }),
  });

  const toggleDiscountRuleMutation = useMutation({
    mutationFn: ({ ruleId, active }) =>
      bookingApi.toggleDiscountRule(ruleId, active),
    onSuccess: () => {
      setFeedback({
        severity: "success",
        message: "وضعیت قانون تخفیف زمان‌بندی با موفقیت تغییر یافت",
      });
      invalidate();
    },
    onError: (err) =>
      setFeedback({
        severity: "error",
        message: normalizeApiError(err).message,
      }),
  });

  const deleteDiscountRuleMutation = useMutation({
    mutationFn: (ruleId) => bookingApi.deleteDiscountRule(ruleId),
    onSuccess: () => {
      setFeedback({ severity: "info", message: "قانون تخفیف زمان‌بندی حذف گردید" });
      invalidate();
    },
    onError: (err) =>
      setFeedback({
        severity: "error",
        message: normalizeApiError(err).message,
      }),
  });

  const generateRandomCode = () => {
    const prefix = providerScoped ? "DR" : "YARA";
    const rand = Math.random().toString(36).substring(2, 7).toUpperCase();
    setCode(`${prefix}-${rand}`);
  };

  const copyToClipboard = (text) => {
    navigator.clipboard.writeText(text);
    setFeedback({ severity: "info", message: `کد «${text}» کپی شد` });
  };

  const rows = promotionsQ.data?.items ?? [];
  const discountRuleRows = discountRulesQ.data?.items ?? [];
  const redemptionsList = redemptionsQ.data?.items ?? [];
  const redemptionsSummary = redemptionsQ.data?.summary ?? {
    total_redemptions: 0,
    total_discount_minor: 0,
    total_final_volume_minor: 0,
    unique_patients_count: 0,
  };

  return (
    <Box sx={{ mt: 2 }}>
      {feedback ? (
        <Alert
          severity={feedback.severity}
          onClose={() => setFeedback(null)}
          sx={{ mb: 2 }}
        >
          {feedback.message}
        </Alert>
      ) : null}

      <Paper sx={{ mb: 3 }}>
        <Tabs
          value={activeTab}
          onChange={(_, v) => setActiveTab(v)}
          indicatorColor="primary"
          textColor="primary"
        >
          <Tab icon={<LocalOfferIcon />} iconPosition="start" label="کدهای تخفیف کوپنی و رهگیری مصرف" />
          <Tab icon={<AccessTimeIcon />} iconPosition="start" label="تخفیف‌های خودکار زمان‌بندی و ساعات طلایی" />
        </Tabs>
      </Paper>

      {/* ── TAB 0: کدهای تخفیف کوپنی ── */}
      {activeTab === 0 && (
        <Box>
          <Stack
            direction="row"
            justifyContent="space-between"
            alignItems="center"
            sx={{ mb: 2 }}
          >
            <Stack direction="row" spacing={1} alignItems="center">
              <LocalOfferIcon color="primary" />
              <Typography variant="h6">مدیریت کدهای تخفیف و گزارش مصرف بیماران</Typography>
            </Stack>

            <Button
              variant="contained"
              startIcon={<AddIcon />}
              onClick={() => {
                generateRandomCode();
                setOpenCreate(true);
              }}
            >
              ساخت کد تخفیف جدید
            </Button>
          </Stack>

          {promotionsQ.isLoading ? (
            <Typography>در حال بارگذاری کدهای تخفیف…</Typography>
          ) : promotionsQ.isError ? (
            <Alert severity="error">
              {normalizeApiError(promotionsQ.error).message}
            </Alert>
          ) : (
            <TableContainer component={Paper} variant="outlined">
              <Table>
                <TableHead>
                  <TableRow>
                    <TableCell>کد تخفیف</TableCell>
                    <TableCell>نوع تخفیف</TableCell>
                    <TableCell>مقدار تخفیف</TableCell>
                    <TableCell>مصرف‌شده / سقف</TableCell>
                    <TableCell>اعتبار تا تاریخ</TableCell>
                    <TableCell>وضعیت</TableCell>
                    <TableCell>رهگیری و لاگ مصرف</TableCell>
                    <TableCell>فعال‌سازی</TableCell>
                  </TableRow>
                </TableHead>
                <TableBody>
                  {rows.map((p) => {
                    const isPercentage = p.promotion_type === "PERCENTAGE";
                    const discountDisplay = isPercentage
                      ? `${(Number(p.value_bps) / 100).toLocaleString("fa-IR")} درصد`
                      : `${(Number(p.amount_minor) / 10).toLocaleString("fa-IR")} تومان`;

                    return (
                      <TableRow key={p.promotion_id}>
                        <TableCell>
                          <Stack direction="row" spacing={1} alignItems="center">
                            <Typography fontWeight="bold" sx={{ fontFamily: "monospace" }}>
                              {p.code}
                            </Typography>
                            <Tooltip title="کپی کد">
                              <IconButton size="small" onClick={() => copyToClipboard(p.code)}>
                                <ContentCopyIcon fontSize="small" />
                              </IconButton>
                            </Tooltip>
                          </Stack>
                        </TableCell>
                        <TableCell>
                          <Chip
                            label={isPercentage ? "درصدی" : "مبلغ ثابت"}
                            size="small"
                            color={isPercentage ? "primary" : "secondary"}
                            variant="outlined"
                          />
                        </TableCell>
                        <TableCell fontWeight="bold">{discountDisplay}</TableCell>
                        <TableCell>
                          {Number(p.used_count || 0).toLocaleString("fa-IR")} /{" "}
                          {p.max_uses ? Number(p.max_uses).toLocaleString("fa-IR") : "نامحدود"}
                        </TableCell>
                        <TableCell>
                          {p.ends_at ? new Date(p.ends_at).toLocaleDateString("fa-IR") : "همیشگی"}
                        </TableCell>
                        <TableCell>
                          <Chip
                            label={p.active ? "فعال" : "غیرفعال"}
                            color={p.active ? "success" : "default"}
                            size="small"
                          />
                        </TableCell>
                        <TableCell>
                          <Button
                            size="small"
                            variant="outlined"
                            startIcon={<HistoryIcon />}
                            onClick={() => setSelectedPromoForAudit(p)}
                          >
                            تاریخچه و رهگیری
                          </Button>
                        </TableCell>
                        <TableCell>
                          <Switch
                            checked={Boolean(p.active)}
                            onChange={(e) =>
                              toggleMutation.mutate({
                                promotionId: p.promotion_id,
                                active: e.target.checked,
                              })
                            }
                            disabled={toggleMutation.isPending}
                            size="small"
                          />
                        </TableCell>
                      </TableRow>
                    );
                  })}
                  {rows.length === 0 ? (
                    <TableRow>
                      <TableCell colSpan={8} align="center">
                        هیچ کد تخفیفی تاکنون ایجاد نشده است.
                      </TableCell>
                    </TableRow>
                  ) : null}
                </TableBody>
              </Table>
            </TableContainer>
          )}
        </Box>
      )}

      {/* ── TAB 1: تخفیف‌های زمان‌بندی و ساعات طلایی ── */}
      {activeTab === 1 && (
        <Box>
          <Stack
            direction="row"
            justifyContent="space-between"
            alignItems="center"
            sx={{ mb: 2 }}
          >
            <Stack direction="row" spacing={1} alignItems="center">
              <AccessTimeIcon color="primary" />
              <Typography variant="h6">قوانین تخفیف ساعات و روزهای خاص نوبت‌دهی</Typography>
            </Stack>

            <Button
              variant="contained"
              startIcon={<AddIcon />}
              onClick={() => setOpenCreateScheduleRule(true)}
            >
              افزودن قانون تخفیف زمانی
            </Button>
          </Stack>

          {discountRulesQ.isLoading ? (
            <Typography>در حال بارگذاری قوانین تخفیف زمانی…</Typography>
          ) : (
            <TableContainer component={Paper} variant="outlined">
              <Table>
                <TableHead>
                  <TableRow>
                    <TableCell>عنوان قانون</TableCell>
                    <TableCell>میزان تخفیف</TableCell>
                    <TableCell>برچسب در اپ</TableCell>
                    <TableCell>بازه زمانی</TableCell>
                    <TableCell>پزشک اختصاصی / عمومی</TableCell>
                    <TableCell>وضعیت</TableCell>
                    <TableCell>عملیات</TableCell>
                  </TableRow>
                </TableHead>
                <TableBody>
                  {discountRuleRows.map((r) => {
                    const isPercentage = r.discount_type === "PERCENTAGE";
                    const discountDisplay = isPercentage
                      ? `${(Number(r.value_bps) / 100).toLocaleString("fa-IR")} درصد`
                      : `${(Number(r.amount_minor) / 10).toLocaleString("fa-IR")} تومان`;

                    return (
                      <TableRow key={r.rule_id}>
                        <TableCell fontWeight="bold">{r.rule_name}</TableCell>
                        <TableCell>
                          <Chip
                            label={discountDisplay}
                            size="small"
                            color={isPercentage ? "primary" : "secondary"}
                            variant="outlined"
                          />
                        </TableCell>
                        <TableCell>
                          <Chip label={r.badge_label || "تخفیف"} size="small" color="success" />
                        </TableCell>
                        <TableCell>
                          {r.start_time || "08:00"} تا {r.end_time || "20:00"}
                        </TableCell>
                        <TableCell>
                          {r.provider_user_id ? "پزشک اختصاصی" : "سراسری (تمام پزشکان)"}
                        </TableCell>
                        <TableCell>
                          <Switch
                            checked={Boolean(r.active)}
                            onChange={(e) =>
                              toggleDiscountRuleMutation.mutate({
                                ruleId: r.rule_id,
                                active: e.target.checked,
                              })
                            }
                            size="small"
                          />
                        </TableCell>
                        <TableCell>
                          <Button
                            size="small"
                            color="error"
                            onClick={() => deleteDiscountRuleMutation.mutate(r.rule_id)}
                          >
                            حذف
                          </Button>
                        </TableCell>
                      </TableRow>
                    );
                  })}
                  {discountRuleRows.length === 0 ? (
                    <TableRow>
                      <TableCell colSpan={7} align="center">
                        هیچ قانون تخفیف زمانی فعالی ثبت نشده است.
                      </TableCell>
                    </TableRow>
                  ) : null}
                </TableBody>
              </Table>
            </TableContainer>
          )}
        </Box>
      )}

      {/* Dialog: Create Promotion */}
      <Dialog open={openCreate} onClose={() => setOpenCreate(false)} maxWidth="sm" fullWidth>
        <DialogTitle>ایجاد کد تخفیف جدید</DialogTitle>
        <DialogContent dividers>
          <Stack spacing={2.5} sx={{ mt: 1 }}>
            <Stack direction="row" spacing={1} alignItems="center">
              <TextField
                label="کد تخفیف"
                value={code}
                onChange={(e) => setCode(e.target.value.toUpperCase())}
                fullWidth
                placeholder="مثلاً DR-SUMMER-10"
                helperText="کد را به حروف انگلیسی وارد نمایید"
              />
              <Button variant="outlined" onClick={generateRandomCode} sx={{ height: 56 }}>
                تولید خودکار
              </Button>
            </Stack>

            <FormControl fullWidth>
              <InputLabel>نوع تخفیف</InputLabel>
              <Select
                value={promoType}
                label="نوع تخفیف"
                onChange={(e) => setPromoType(e.target.value)}
              >
                <MenuItem value="PERCENTAGE">درصدی (مثلاً ۱۰٪ یا ۲۰٪)</MenuItem>
                <MenuItem value="FIXED_AMOUNT">مبلغ ثابت به تومان (مثلاً ۵۰,۰۰۰ تومان)</MenuItem>
              </Select>
            </FormControl>

            {promoType === "PERCENTAGE" ? (
              <TextField
                label="درصد تخفیف"
                type="number"
                value={percentageValue}
                onChange={(e) => setPercentageValue(e.target.value)}
                helperText="عددی بین ۱ تا ۱۰۰"
                fullWidth
              />
            ) : (
              <TextField
                label="مبلغ تخفیف به تومان"
                type="number"
                value={amountToman}
                onChange={(e) => setAmountToman(e.target.value)}
                fullWidth
              />
            )}

            <TextField
              label="سقف مجاز استفاده (تعداد)"
              type="number"
              value={maxUses}
              onChange={(e) => setMaxUses(e.target.value)}
              helperText="تعداد کل دفعاتی که بیماران می‌توانند از این کد استفاده کنند"
              fullWidth
            />

            <Stack direction="row" spacing={2}>
              <TextField
                label="تاریخ شروع (YYYY-MM-DD)"
                value={startsAt}
                onChange={(e) => setStartsAt(e.target.value)}
                fullWidth
              />
              <TextField
                label="تاریخ انقضا (YYYY-MM-DD)"
                value={endsAt}
                onChange={(e) => setEndsAt(e.target.value)}
                fullWidth
              />
            </Stack>
          </Stack>
        </DialogContent>
        <DialogActions>
          <Button onClick={() => setOpenCreate(false)}>انصراف</Button>
          <Button
            variant="contained"
            onClick={() => createMutation.mutate()}
            disabled={!code.trim() || createMutation.isPending}
          >
            ایجاد و انتشار کد تخفیف
          </Button>
        </DialogActions>
      </Dialog>

      {/* Dialog: Create Schedule Discount Rule */}
      <Dialog
        open={openCreateScheduleRule}
        onClose={() => setOpenCreateScheduleRule(false)}
        maxWidth="sm"
        fullWidth
      >
        <DialogTitle>ایجاد قانون تخفیف ساعات و روزهای خاص</DialogTitle>
        <DialogContent dividers>
          <Stack spacing={2.5} sx={{ mt: 1 }}>
            <TextField
              label="عنوان قانون تخفیف"
              value={ruleName}
              onChange={(e) => setRuleName(e.target.value)}
              placeholder="مثلاً: تخفیف شیفت صبح مطب"
              fullWidth
            />

            <FormControl fullWidth>
              <InputLabel>نوع تخفیف</InputLabel>
              <Select
                value={ruleDiscountType}
                label="نوع تخفیف"
                onChange={(e) => setRuleDiscountType(e.target.value)}
              >
                <MenuItem value="PERCENTAGE">درصدی (٪)</MenuItem>
                <MenuItem value="FIXED_AMOUNT">مبلغ ثابت به تومان</MenuItem>
              </Select>
            </FormControl>

            {ruleDiscountType === "PERCENTAGE" ? (
              <TextField
                label="درصد تخفیف"
                type="number"
                value={rulePercentVal}
                onChange={(e) => setRulePercentVal(e.target.value)}
                helperText="عددی بین ۱ تا ۱۰۰"
                fullWidth
              />
            ) : (
              <TextField
                label="مبلغ تخفیف به تومان"
                type="number"
                value={ruleAmountToman}
                onChange={(e) => setRuleAmountToman(e.target.value)}
                fullWidth
              />
            )}

            <TextField
              label="متن برچسب نمایشی در اپلیکیشن"
              value={ruleBadgeLabel}
              onChange={(e) => setRuleBadgeLabel(e.target.value)}
              placeholder="مثلاً: تخفیف ۱۰٪ شیفت صبح"
              fullWidth
            />

            <Stack direction="row" spacing={2}>
              <TextField
                label="از ساعت (HH:mm)"
                value={ruleStartTime}
                onChange={(e) => setRuleStartTime(e.target.value)}
                placeholder="08:00"
                fullWidth
              />
              <TextField
                label="تا ساعت (HH:mm)"
                value={ruleEndTime}
                onChange={(e) => setRuleEndTime(e.target.value)}
                placeholder="12:00"
                fullWidth
              />
            </Stack>
          </Stack>
        </DialogContent>
        <DialogActions>
          <Button onClick={() => setOpenCreateScheduleRule(false)}>انصراف</Button>
          <Button
            variant="contained"
            onClick={() => createScheduleRuleMutation.mutate()}
            disabled={!ruleName.trim() || createScheduleRuleMutation.isPending}
          >
            ایجاد و اعمال در تقویم
          </Button>
        </DialogActions>
      </Dialog>

      {/* Dialog: Promotion Usage Audit Trail & Redemptions Tracking */}
      <Dialog
        open={Boolean(selectedPromoForAudit)}
        onClose={() => setSelectedPromoForAudit(null)}
        maxWidth="md"
        fullWidth
      >
        <DialogTitle>
          <Stack direction="row" justifyContent="space-between" alignItems="center">
            <Typography variant="h6" fontWeight="bold">
              رهگیری و گزارش مصرف کد تخفیف: {selectedPromoForAudit?.code}
            </Typography>
            <Chip
              label={selectedPromoForAudit?.active ? "فعال" : "غیرفعال"}
              color={selectedPromoForAudit?.active ? "success" : "default"}
              size="small"
            />
          </Stack>
        </DialogTitle>
        <DialogContent dividers>
          <Stack spacing={3}>
            {/* KPI Summary Cards */}
            <Grid container spacing={2}>
              <Grid item xs={12} sm={3}>
                <Card variant="outlined" sx={{ p: 1.5, textAlign: "center", borderRadius: 2 }}>
                  <Typography variant="caption" color="text.secondary">
                    تعداد کل استفاده
                  </Typography>
                  <Typography variant="h6" fontWeight="bold" color="primary.main" sx={{ mt: 0.5 }}>
                    {Number(redemptionsSummary.total_redemptions || selectedPromoForAudit?.used_count || 0).toLocaleString("fa-IR")} بار
                  </Typography>
                </Card>
              </Grid>
              <Grid item xs={12} sm={3}>
                <Card variant="outlined" sx={{ p: 1.5, textAlign: "center", borderRadius: 2 }}>
                  <Typography variant="caption" color="text.secondary">
                    بیماران یکتا
                  </Typography>
                  <Typography variant="h6" fontWeight="bold" color="info.main" sx={{ mt: 0.5 }}>
                    {Number(redemptionsSummary.unique_patients_count || (selectedPromoForAudit?.used_count ? 1 : 0)).toLocaleString("fa-IR")} نفر
                  </Typography>
                </Card>
              </Grid>
              <Grid item xs={12} sm={3}>
                <Card variant="outlined" sx={{ p: 1.5, textAlign: "center", borderRadius: 2 }}>
                  <Typography variant="caption" color="text.secondary">
                    مجموع تخفیف داده‌شده
                  </Typography>
                  <Typography variant="h6" fontWeight="bold" color="action.main" sx={{ mt: 0.5, color: "#16A34A" }}>
                    {Math.round(Number(redemptionsSummary.total_discount_minor || 0) / 10).toLocaleString("fa-IR")} تومان
                  </Typography>
                </Card>
              </Grid>
              <Grid item xs={12} sm={3}>
                <Card variant="outlined" sx={{ p: 1.5, textAlign: "center", borderRadius: 2 }}>
                  <Typography variant="caption" color="text.secondary">
                    گردش مالی ویزیت‌ها
                  </Typography>
                  <Typography variant="h6" fontWeight="bold" color="text.primary" sx={{ mt: 0.5 }}>
                    {Math.round(Number(redemptionsSummary.total_final_volume_minor || 0) / 10).toLocaleString("fa-IR")} تومان
                  </Typography>
                </Card>
              </Grid>
            </Grid>

            <Divider />

            {/* Redemptions Table */}
            <Typography variant="subtitle1" fontWeight="bold">
              لاگ دقیق تراکنش‌ها و نوبت‌های ثبت‌شده با این کد
            </Typography>

            {redemptionsQ.isLoading ? (
              <Typography>در حال بارگذاری لاگ تراکنش‌ها…</Typography>
            ) : (
              <TableContainer component={Paper} variant="outlined">
                <Table size="small">
                  <TableHead>
                    <TableRow>
                      <TableCell>نام بیمار</TableCell>
                      <TableCell>شماره پیگیری نوبت</TableCell>
                      <TableCell>تعرفه پایه</TableCell>
                      <TableCell>مبلغ تخفیف</TableCell>
                      <TableCell>پرداختی بیمار</TableCell>
                      <TableCell>تاریخ و زمان مصرف</TableCell>
                      <TableCell>وضعیت</TableCell>
                    </TableRow>
                  </TableHead>
                  <TableBody>
                    {redemptionsList.length === 0 ? (
                      <TableRow>
                        <TableCell colSpan={7} align="center" sx={{ py: 3, color: "text.secondary" }}>
                          تاکنون تراکنشی با این کد تخفیف ثبت نشده است.
                        </TableCell>
                      </TableRow>
                    ) : (
                      redemptionsList.map((r, idx) => (
                        <TableRow key={r.redemption_id || idx}>
                          <TableCell fontWeight="bold">{r.patient_name || "کاربر یارا"}</TableCell>
                          <TableCell sx={{ fontFamily: "monospace" }}>{r.booking_number || "-"}</TableCell>
                          <TableCell>{Math.round(Number(r.base_amount_minor || 0) / 10).toLocaleString("fa-IR")} تومان</TableCell>
                          <TableCell sx={{ color: "#16A34A", fontWeight: "bold" }}>
                            - {Math.round(Number(r.discount_amount_minor || 0) / 10).toLocaleString("fa-IR")} تومان
                          </TableCell>
                          <TableCell fontWeight="bold">
                            {Math.round(Number(r.final_amount_minor || 0) / 10).toLocaleString("fa-IR")} تومان
                          </TableCell>
                          <TableCell>
                            {r.redeemed_at ? new Date(r.redeemed_at).toLocaleString("fa-IR") : "-"}
                          </TableCell>
                          <TableCell>
                            <Chip
                              label={r.status === "CONFIRMED" ? "تأیید شده" : r.status === "REFUNDED" ? "مسترد شده" : r.status}
                              size="small"
                              color={r.status === "CONFIRMED" ? "success" : "default"}
                            />
                          </TableCell>
                        </TableRow>
                      ))
                    )}
                  </TableBody>
                </Table>
              </TableContainer>
            )}
          </Stack>
        </DialogContent>
        <DialogActions>
          <Button onClick={() => setSelectedPromoForAudit(null)}>بستن</Button>
        </DialogActions>
      </Dialog>
    </Box>
  );
}
