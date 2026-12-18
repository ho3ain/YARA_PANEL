import React, { useState, useMemo } from "react";
import {
  Alert,
  Box,
  Button,
  Card,
  Chip,
  Dialog,
  DialogActions,
  DialogContent,
  DialogTitle,
  Divider,
  FormControl,
  Grid,
  InputLabel,
  MenuItem,
  Paper,
  Select,
  Stack,
  Tab,
  Tabs,
  Table,
  TableBody,
  TableCell,
  TableContainer,
  TableHead,
  TableRow,
  TextField,
  Typography,
} from "@mui/material";
import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import communityApi from "../../api/communityApi";
import { normalizeApiError } from "../../utils/connectionErrors";

export default function CommunitySponsoredCampaignsPage() {
  const queryClient = useQueryClient();

  const [activeTab, setActiveTab] = useState("campaigns"); // 'campaigns' | 'analytics'
  const [searchTerm, setSearchTerm] = useState("");
  const [statusFilter, setStatusFilter] = useState("ALL");
  const [feedback, setFeedback] = useState(null);

  // Dialog States
  const [openCampaignDialog, setOpenCampaignDialog] = useState(false);
  const [editingCampaign, setEditingCampaign] = useState(null);
  const [selectedAnalyticsCampId, setSelectedAnalyticsCampId] = useState("camp-pharma-01");

  // Form State
  const [title, setTitle] = useState("");
  const [sponsorName, setSponsorName] = useState("");
  const [sponsorLogo, setSponsorLogo] = useState("");
  const [creativeTitle, setCreativeTitle] = useState("");
  const [creativeBody, setCreativeBody] = useState("");
  const [creativeMediaUrl, setCreativeMediaUrl] = useState("");
  const [ctaLabel, setCtaLabel] = useState("مشاهده و خرید");
  const [ctaUrl, setCtaUrl] = useState("https://");
  const [ctaActionType, setCtaActionType] = useState("EXTERNAL_URL");
  const [impressionsCap, setImpressionsCap] = useState(50000);
  const [clicksCap, setClicksCap] = useState(2500);
  const [frequencyCap, setFrequencyCap] = useState(2);
  const [priority, setPriority] = useState(3);

  // Audience Targeting Form State
  const [targetTopicIds, setTargetTopicIds] = useState([]);
  const [targetCities, setTargetCities] = useState(["ALL"]);
  const [targetAgeMin, setTargetAgeMin] = useState(18);
  const [targetAgeMax, setTargetAgeMax] = useState(70);

  // ── Queries ────────────────────────────────────────────────────────
  const { data: campaigns = [], isLoading: _isCampaignsLoading } = useQuery({
    queryKey: ["community", "campaignsAdminList"],
    queryFn: () => communityApi.listCampaignsAdmin({}),
  });

  const { data: topicTree = [] } = useQuery({
    queryKey: ["community", "topicsTreeAdmin"],
    queryFn: () => communityApi.getTopicTreeAdmin(),
  });

  const { data: analyticsData } = useQuery({
    queryKey: ["community", "campaignAnalytics", selectedAnalyticsCampId],
    queryFn: () => communityApi.getCampaignAnalyticsAdmin(selectedAnalyticsCampId),
    enabled: Boolean(selectedAnalyticsCampId),
  });

  // ── Mutations ──────────────────────────────────────────────────────
  const saveCampaignMutation = useMutation({
    mutationFn: (payload) => {
      if (editingCampaign) {
        return communityApi.updateCampaignAdmin(editingCampaign.campaign_id, payload);
      }
      return communityApi.createCampaignAdmin(payload);
    },
    onSuccess: () => {
      setFeedback({ severity: "success", message: "کمپین تبلیغاتی با موفقیت ذخیره و فعال شد." });
      queryClient.invalidateQueries({ queryKey: ["community", "campaignsAdminList"] });
      setOpenCampaignDialog(false);
      resetForm();
    },
    onError: (err) => setFeedback({ severity: "error", message: normalizeApiError(err).message }),
  });

  const pauseCampaignMutation = useMutation({
    mutationFn: (id) => communityApi.pauseCampaignAdmin(id),
    onSuccess: () => {
      setFeedback({ severity: "info", message: "کمپین با موفقیت متوقف شد." });
      queryClient.invalidateQueries({ queryKey: ["community", "campaignsAdminList"] });
    },
    onError: (err) => setFeedback({ severity: "error", message: normalizeApiError(err).message }),
  });

  const resumeCampaignMutation = useMutation({
    mutationFn: (id) => communityApi.resumeCampaignAdmin(id),
    onSuccess: () => {
      setFeedback({ severity: "success", message: "کمپین با موفقیت مجدداً فعال شد." });
      queryClient.invalidateQueries({ queryKey: ["community", "campaignsAdminList"] });
    },
    onError: (err) => setFeedback({ severity: "error", message: normalizeApiError(err).message }),
  });

  const archiveCampaignMutation = useMutation({
    mutationFn: (id) => communityApi.archiveCampaignAdmin(id),
    onSuccess: () => {
      setFeedback({ severity: "info", message: "کمپین با موفقیت آرشیو شد." });
      queryClient.invalidateQueries({ queryKey: ["community", "campaignsAdminList"] });
    },
    onError: (err) => setFeedback({ severity: "error", message: normalizeApiError(err).message }),
  });

  // ── Helpers ────────────────────────────────────────────────────────
  const resetForm = () => {
    setEditingCampaign(null);
    setTitle("");
    setSponsorName("");
    setSponsorLogo("");
    setCreativeTitle("");
    setCreativeBody("");
    setCreativeMediaUrl("");
    setCtaLabel("مشاهده و خرید");
    setCtaUrl("https://");
    setCtaActionType("EXTERNAL_URL");
    setImpressionsCap(50000);
    setClicksCap(2500);
    setFrequencyCap(2);
    setPriority(3);
    setTargetTopicIds([]);
    setTargetCities(["ALL"]);
    setTargetAgeMin(18);
    setTargetAgeMax(70);
  };

  const handleOpenEdit = (camp) => {
    setEditingCampaign(camp);
    setTitle(camp.title || "");
    setSponsorName(camp.sponsor_name || "");
    setSponsorLogo(camp.sponsor_logo || "");
    setCreativeTitle(camp.creative_title || "");
    setCreativeBody(camp.creative_body || "");
    setCreativeMediaUrl(camp.creative_media_url || "");
    setCtaLabel(camp.cta_label || "مشاهده بیشتر");
    setCtaUrl(camp.cta_url || "https://");
    setCtaActionType(camp.cta_action_type || "EXTERNAL_URL");
    setImpressionsCap(camp.impressions_cap || 50000);
    setClicksCap(camp.clicks_cap || 2500);
    setFrequencyCap(camp.frequency_cap_per_user_per_day ?? 2);
    setPriority(camp.priority || 1);
    setTargetTopicIds(camp.targeting_rules?.target_topic_ids || []);
    setTargetCities(camp.targeting_rules?.target_cities || ["ALL"]);
    setTargetAgeMin(camp.targeting_rules?.target_age_min ?? 18);
    setTargetAgeMax(camp.targeting_rules?.target_age_max ?? 70);
    setOpenCampaignDialog(true);
  };

  const handleSaveCampaign = () => {
    saveCampaignMutation.mutate({
      title,
      sponsor_name: sponsorName,
      sponsor_logo: sponsorLogo || undefined,
      creative_title: creativeTitle,
      creative_body: creativeBody,
      creative_media_url: creativeMediaUrl || undefined,
      cta_label: ctaLabel,
      cta_url: ctaUrl,
      cta_action_type: ctaActionType,
      impressions_cap: Number(impressionsCap),
      clicks_cap: Number(clicksCap),
      frequency_cap_per_user_per_day: Number(frequencyCap),
      priority: Number(priority),
      targeting_rules: {
        target_topic_ids: targetTopicIds,
        target_cities: targetCities,
        target_age_min: Number(targetAgeMin),
        target_age_max: Number(targetAgeMax),
      },
    });
  };

  const filteredCampaigns = useMemo(() => {
    return campaigns.filter((c) => {
      if (statusFilter !== "ALL" && c.status !== statusFilter) return false;
      if (searchTerm) {
        const q = searchTerm.toLowerCase().trim();
        return (
          c.title?.toLowerCase().includes(q) ||
          c.sponsor_name?.toLowerCase().includes(q) ||
          c.creative_title?.toLowerCase().includes(q)
        );
      }
      return true;
    });
  }, [campaigns, statusFilter, searchTerm]);

  return (
    <Box sx={{ p: 3, direction: "rtl", minHeight: "100vh", bgcolor: "background.default" }}>
      {/* Header */}
      <Stack direction="row" justifyContent="space-between" alignItems="center" sx={{ mb: 3 }}>
        <Box>
          <Typography variant="h5" fontWeight="bold" gutterBottom>
            مدیریت محتوای تبلیغاتی و اسپانسری در اکسپلور (Sponsored Campaigns)
          </Typography>
          <Typography variant="body2" color="text.secondary">
            ایجاد کمپین‌های تبلیغاتی هوشمند، هدف‌گذاری دقیق مخاطبان (Audience Targeting)، کنترل سقف نمایش و ره‌گیری لحظه‌ای نرخ تبدیل و کلیک.
          </Typography>
        </Box>
        <Button
          variant="contained"
          color="primary"
          onClick={() => {
            resetForm();
            setOpenCampaignDialog(true);
          }}
        >
          + ایجاد کمپین تبلیغاتی جدید
        </Button>
      </Stack>

      {feedback && (
        <Alert severity={feedback.severity} onClose={() => setFeedback(null)} sx={{ mb: 2 }}>
          {feedback.message}
        </Alert>
      )}

      {/* Tabs */}
      <Paper sx={{ mb: 3 }}>
        <Tabs value={activeTab} onChange={(e, val) => setActiveTab(val)}>
          <Tab value="campaigns" label={`فهرست کمپین‌ها (${campaigns.length})`} />
          <Tab value="analytics" label="داشبورد ره‌گیری و تحلیل عملکرد (Analytics)" />
        </Tabs>
      </Paper>

      {/* TAB 1: CAMPAIGNS LIST */}
      {activeTab === "campaigns" && (
        <Card variant="outlined" sx={{ p: 2 }}>
          {/* Filter Bar */}
          <Stack direction="row" spacing={2} sx={{ mb: 3 }}>
            <TextField
              size="small"
              placeholder="جست‌وجوی عنوان کمپین، نام حامی یا متن..."
              value={searchTerm}
              onChange={(e) => setSearchTerm(e.target.value)}
              sx={{ minWidth: 320 }}
            />
            <FormControl size="small" sx={{ minWidth: 160 }}>
              <InputLabel>وضعیت کمپین</InputLabel>
              <Select value={statusFilter} label="وضعیت کمپین" onChange={(e) => setStatusFilter(e.target.value)}>
                <MenuItem value="ALL">همه وضعیت‌ها</MenuItem>
                <MenuItem value="ACTIVE">فعال (Active)</MenuItem>
                <MenuItem value="PAUSED">متوقف‌شده (Paused)</MenuItem>
                <MenuItem value="COMPLETED">تکمیل‌شده (Completed)</MenuItem>
                <MenuItem value="DRAFT">پیش‌نویس (Draft)</MenuItem>
              </Select>
            </FormControl>
          </Stack>

          {/* Campaigns Table */}
          <TableContainer>
            <Table>
              <TableHead>
                <TableRow>
                  <TableCell>عنوان و حامی تبلیغ</TableCell>
                  <TableCell>متن و دکمه CTA</TableCell>
                  <TableCell>هدف‌گذاری موضوعی</TableCell>
                  <TableCell>تعداد نمایش (Impressions)</TableCell>
                  <TableCell>کلیک‌ها و نرخ CTR</TableCell>
                  <TableCell>تبدیل (Conversions)</TableCell>
                  <TableCell>وضعیت</TableCell>
                  <TableCell>عملیات</TableCell>
                </TableRow>
              </TableHead>
              <TableBody>
                {filteredCampaigns.map((camp) => {
                  const ctr =
                    camp.impressions_count > 0
                      ? ((camp.clicks_count / camp.impressions_count) * 100).toFixed(2)
                      : "0.00";
                  return (
                    <TableRow key={camp.campaign_id} hover>
                      <TableCell>
                        <Typography variant="subtitle2" fontWeight="bold">
                          {camp.title}
                        </Typography>
                        <Typography variant="caption" color="text.secondary">
                          حامی: {camp.sponsor_name}
                        </Typography>
                      </TableCell>
                      <TableCell sx={{ maxWidth: 220 }}>
                        <Typography variant="body2" noWrap>
                          {camp.creative_title}
                        </Typography>
                        <Chip label={camp.cta_label} size="small" variant="outlined" color="primary" sx={{ mt: 0.5 }} />
                      </TableCell>
                      <TableCell>
                        <Chip
                          label={`${camp.targeting_rules?.target_topic_ids?.length || "سراسر"} موضوع`}
                          size="small"
                        />
                      </TableCell>
                      <TableCell>
                        <Typography variant="body2" fontWeight="bold">
                          {camp.impressions_count.toLocaleString("fa-IR")}
                        </Typography>
                        <Typography variant="caption" color="text.secondary">
                          یکتا: {camp.unique_impressions_count.toLocaleString("fa-IR")}
                        </Typography>
                      </TableCell>
                      <TableCell>
                        <Typography variant="body2" fontWeight="bold" color="primary.main">
                          {camp.clicks_count.toLocaleString("fa-IR")}
                        </Typography>
                        <Typography variant="caption" color="success.main" fontWeight="bold">
                          CTR: {ctr}%
                        </Typography>
                      </TableCell>
                      <TableCell>
                        <Typography variant="body2" fontWeight="bold" color="success.dark">
                          {camp.conversions_count.toLocaleString("fa-IR")}
                        </Typography>
                      </TableCell>
                      <TableCell>
                        <Chip
                          label={camp.status}
                          size="small"
                          color={camp.status === "ACTIVE" ? "success" : camp.status === "PAUSED" ? "warning" : "default"}
                        />
                      </TableCell>
                      <TableCell>
                        <Stack direction="row" spacing={0.5}>
                          <Button
                            size="small"
                            variant="outlined"
                            color="info"
                            onClick={() => {
                              setSelectedAnalyticsCampId(camp.campaign_id);
                              setActiveTab("analytics");
                            }}
                          >
                            آمار
                          </Button>
                          <Button size="small" variant="outlined" onClick={() => handleOpenEdit(camp)}>
                            ویرایش
                          </Button>
                          {camp.status === "ACTIVE" ? (
                            <Button
                              size="small"
                              variant="outlined"
                              color="warning"
                              onClick={() => pauseCampaignMutation.mutate(camp.campaign_id)}
                            >
                              توقف
                            </Button>
                          ) : (
                            <Button
                              size="small"
                              variant="outlined"
                              color="success"
                              onClick={() => resumeCampaignMutation.mutate(camp.campaign_id)}
                            >
                              فعال‌سازی
                            </Button>
                          )}
                          <Button
                            size="small"
                            variant="outlined"
                            color="error"
                            onClick={() => archiveCampaignMutation.mutate(camp.campaign_id)}
                          >
                            آرشیو
                          </Button>
                        </Stack>
                      </TableCell>
                    </TableRow>
                  );
                })}
              </TableBody>
            </Table>
          </TableContainer>
        </Card>
      )}

      {/* TAB 2: ANALYTICS DASHBOARD */}
      {activeTab === "analytics" && (
        <Box>
          {/* Campaign Selector Bar */}
          <Paper sx={{ p: 2, mb: 3 }}>
            <Stack direction="row" spacing={2} alignItems="center">
              <Typography variant="subtitle1" fontWeight="bold">
                انتخاب کمپین جهت مشاهده گزارش تفصیلی:
              </Typography>
              <FormControl size="small" sx={{ minWidth: 350 }}>
                <Select
                  value={selectedAnalyticsCampId}
                  onChange={(e) => setSelectedAnalyticsCampId(e.target.value)}
                >
                  {campaigns.map((c) => (
                    <MenuItem key={c.campaign_id} value={c.campaign_id}>
                      {c.title} ({c.sponsor_name})
                    </MenuItem>
                  ))}
                </Select>
              </FormControl>
            </Stack>
          </Paper>

          {/* Metric Summary KPI Cards */}
          <Grid container spacing={2} sx={{ mb: 3 }}>
            {[
              {
                label: "تعداد کل نمایش معتبر (Impressions)",
                value: analyticsData?.summary.impressions || 0,
                color: "primary.main",
              },
              {
                label: "مخاطبان یکتای مشاهده‌کننده",
                value: analyticsData?.summary.unique_impressions || 0,
                color: "info.main",
              },
              {
                label: "کلیک روی لینک یا CTA",
                value: analyticsData?.summary.clicks || 0,
                color: "secondary.main",
              },
              {
                label: "نرخ کلیک به نمایش (CTR)",
                value: `${analyticsData?.summary.ctr_percentage || 0}%`,
                color: "success.main",
              },
              {
                label: "تعداد تبدیل نهایی (Conversions)",
                value: analyticsData?.summary.conversions || 0,
                color: "success.dark",
              },
              {
                label: "نرخ تبدیل به خرید/اقدام",
                value: `${analyticsData?.summary.conversion_rate_percentage || 0}%`,
                color: "warning.dark",
              },
            ].map((kpi, idx) => (
              <Grid item xs={12} sm={6} md={2} key={idx}>
                <Card variant="outlined" sx={{ p: 2 }}>
                  <Typography variant="caption" color="text.secondary">
                    {kpi.label}
                  </Typography>
                  <Typography variant="h5" fontWeight="bold" sx={{ color: kpi.color, mt: 1 }}>
                    {typeof kpi.value === "number" ? kpi.value.toLocaleString("fa-IR") : kpi.value}
                  </Typography>
                </Card>
              </Grid>
            ))}
          </Grid>

          {/* Daily Trend Table */}
          <Grid container spacing={2}>
            <Grid item xs={12} md={7}>
              <Card variant="outlined" sx={{ p: 2 }}>
                <Typography variant="h6" fontWeight="bold" gutterBottom>
                  روند روزانه بازدید و تعامل کمپین
                </Typography>
                <TableContainer>
                  <Table size="small">
                    <TableHead>
                      <TableRow>
                        <TableCell>تاریخ</TableCell>
                        <TableCell>تعداد نمایش</TableCell>
                        <TableCell>تعداد کلیک</TableCell>
                        <TableCell>نرخ CTR</TableCell>
                      </TableRow>
                    </TableHead>
                    <TableBody>
                      {(analyticsData?.timeseries_daily || []).map((row, i) => (
                        <TableRow key={i} hover>
                          <TableCell>{row.date}</TableCell>
                          <TableCell>{row.impressions.toLocaleString("fa-IR")}</TableCell>
                          <TableCell fontWeight="bold" color="primary.main">
                            {row.clicks.toLocaleString("fa-IR")}
                          </TableCell>
                          <TableCell color="success.main">{row.ctr}%</TableCell>
                        </TableRow>
                      ))}
                    </TableBody>
                  </Table>
                </TableContainer>
              </Card>
            </Grid>

            {/* Geographical & Topics Breakdown */}
            <Grid item xs={12} md={5}>
              <Card variant="outlined" sx={{ p: 2, mb: 2 }}>
                <Typography variant="h6" fontWeight="bold" gutterBottom>
                  توزیع مخاطبان بر اساس موضوعات هدف
                </Typography>
                <Table size="small">
                  <TableBody>
                    {(analyticsData?.top_topics || []).map((t, idx) => (
                      <TableRow key={idx}>
                        <TableCell fontWeight="bold">{t.topic_id}</TableCell>
                        <TableCell>{t.impressions.toLocaleString("fa-IR")} ویو</TableCell>
                        <TableCell color="primary.main">{t.clicks.toLocaleString("fa-IR")} کلیک</TableCell>
                      </TableRow>
                    ))}
                  </TableBody>
                </Table>
              </Card>

              <Card variant="outlined" sx={{ p: 2 }}>
                <Typography variant="h6" fontWeight="bold" gutterBottom>
                  توزیع جغرافیایی شهرها
                </Typography>
                <Table size="small">
                  <TableBody>
                    {(analyticsData?.top_cities || []).map((c, idx) => (
                      <TableRow key={idx}>
                        <TableCell fontWeight="bold">{c.city}</TableCell>
                        <TableCell>{c.impressions.toLocaleString("fa-IR")} ویو</TableCell>
                        <TableCell color="primary.main">{c.clicks.toLocaleString("fa-IR")} کلیک</TableCell>
                      </TableRow>
                    ))}
                  </TableBody>
                </Table>
              </Card>
            </Grid>
          </Grid>
        </Box>
      )}

      {/* ── CREATE / EDIT CAMPAIGN DIALOG ─────────────────────────── */}
      <Dialog open={openCampaignDialog} onClose={() => setOpenCampaignDialog(false)} maxWidth="md" fullWidth>
        <DialogTitle>{editingCampaign ? `ویرایش کمپین: ${editingCampaign.title}` : "ایجاد کمپین تبلیغاتی و هدف‌گذاری در اکسپلور"}</DialogTitle>
        <DialogContent dividers>
          <Stack spacing={2.5} sx={{ pt: 1 }}>
            {/* 1. Basic & Sponsor Info */}
            <Typography variant="subtitle1" fontWeight="bold" color="primary">
              ۱. اطلاعات کلی و هویت حامی (Sponsor)
            </Typography>
            <Grid container spacing={2}>
              <Grid item xs={12} sm={6}>
                <TextField
                  fullWidth
                  label="عنوان داخلی کمپین"
                  value={title}
                  onChange={(e) => setTitle(e.target.value)}
                  placeholder="مثال: کمپین معرفی مکمل امگا ۳ داروسازی سلامت"
                  required
                />
              </Grid>
              <Grid item xs={12} sm={6}>
                <TextField
                  fullWidth
                  label="نام تجاری حامی / اسپانسر (نمایش به کاربر)"
                  value={sponsorName}
                  onChange={(e) => setSponsorName(e.target.value)}
                  placeholder="مثال: داروسازی سلامت یارا"
                  required
                />
              </Grid>
            </Grid>

            <Divider />

            {/* 2. Creative Details */}
            <Typography variant="subtitle1" fontWeight="bold" color="primary">
              ۲. محتوای تبلیغاتی و فراخوان به اقدام (Call To Action)
            </Typography>
            <TextField
              fullWidth
              label="تیتر جذاب تبلیغ (Creative Title)"
              value={creativeTitle}
              onChange={(e) => setCreativeTitle(e.target.value)}
              placeholder="مثال: مکمل تخصصی امگا ۳ با خلوص بالا و تاییدیه بالینی"
              required
            />
            <TextField
              fullWidth
              multiline
              rows={3}
              label="متن بدنه تبلیغ"
              value={creativeBody}
              onChange={(e) => setCreativeBody(e.target.value)}
              placeholder="توضیحات محصول یا خدمات سلامت..."
              required
            />

            <Grid container spacing={2}>
              <Grid item xs={12} sm={4}>
                <TextField
                  fullWidth
                  label="متن دکمه اقدام (CTA Button)"
                  value={ctaLabel}
                  onChange={(e) => setCtaLabel(e.target.value)}
                  placeholder="مثال: مشاهده و خرید با تخفیف"
                />
              </Grid>
              <Grid item xs={12} sm={5}>
                <TextField
                  fullWidth
                  label="لینک مقصد CTA (URL)"
                  value={ctaUrl}
                  onChange={(e) => setCtaUrl(e.target.value)}
                  placeholder="https://..."
                  required
                />
              </Grid>
              <Grid item xs={12} sm={3}>
                <FormControl fullWidth>
                  <InputLabel>نوع مقصد</InputLabel>
                  <Select value={ctaActionType} label="نوع مقصد" onChange={(e) => setCtaActionType(e.target.value)}>
                    <MenuItem value="EXTERNAL_URL">وب‌سایت خارجی</MenuItem>
                    <MenuItem value="DEEP_LINK_DOCTOR">پروفایل پزشک</MenuItem>
                    <MenuItem value="DEEP_LINK_SERVICE">خدمت درون‌برنامه‌ای</MenuItem>
                  </Select>
                </FormControl>
              </Grid>
            </Grid>

            <TextField
              fullWidth
              label="آدرس تصویر بنر / رسانه (Media URL)"
              value={creativeMediaUrl}
              onChange={(e) => setCreativeMediaUrl(e.target.value)}
              placeholder="https://cdn.yara.life/..."
            />

            <Divider />

            {/* 3. Audience Targeting Matrix */}
            <Typography variant="subtitle1" fontWeight="bold" color="primary">
              ۳. ماتریس هدف‌گذاری دقیق مخاطبان (Audience Targeting)
            </Typography>
            <Grid container spacing={2}>
              <Grid item xs={12} sm={6}>
                <FormControl fullWidth>
                  <InputLabel>موضوعات سلامت هدف (Target Topics)</InputLabel>
                  <Select
                    multiple
                    value={targetTopicIds}
                    label="موضوعات سلامت هدف (Target Topics)"
                    onChange={(e) => setTargetTopicIds(typeof e.target.value === "string" ? e.target.value.split(",") : e.target.value)}
                    renderValue={(selected) => (
                      <Box sx={{ display: "flex", flexWrap: "wrap", gap: 0.5 }}>
                        {selected.map((val) => {
                          const match = topicTree.find((t) => t.topic_id === val);
                          return <Chip key={val} label={match ? match.name : val} size="small" />;
                        })}
                      </Box>
                    )}
                  >
                    {topicTree.map((top) => (
                      <MenuItem key={top.topic_id} value={top.topic_id}>
                        {top.name}
                      </MenuItem>
                    ))}
                  </Select>
                </FormControl>
              </Grid>

              <Grid item xs={12} sm={6}>
                <FormControl fullWidth>
                  <InputLabel>شهرهای هدف</InputLabel>
                  <Select
                    multiple
                    value={targetCities}
                    label="شهرهای هدف"
                    onChange={(e) => setTargetCities(typeof e.target.value === "string" ? e.target.value.split(",") : e.target.value)}
                    renderValue={(selected) => (
                      <Box sx={{ display: "flex", flexWrap: "wrap", gap: 0.5 }}>
                        {selected.map((v) => (
                          <Chip key={v} label={v === "ALL" ? "همه شهرها" : v} size="small" />
                        ))}
                      </Box>
                    )}
                  >
                    <MenuItem value="ALL">همه شهرها (سراسر کشور)</MenuItem>
                    <MenuItem value="تهران">تهران</MenuItem>
                    <MenuItem value="مشهد">مشهد</MenuItem>
                    <MenuItem value="اصفهان">اصفهان</MenuItem>
                    <MenuItem value="شیراز">شیراز</MenuItem>
                    <MenuItem value="تبریز">تبریز</MenuItem>
                  </Select>
                </FormControl>
              </Grid>
            </Grid>

            <Grid container spacing={2}>
              <Grid item xs={12} sm={4}>
                <TextField
                  fullWidth
                  type="number"
                  label="سقف نمایش روزانه به هر کاربر (Frequency Cap)"
                  value={frequencyCap}
                  onChange={(e) => setFrequencyCap(e.target.value)}
                  helperText="مثال: حداکثر ۲ بار در روز"
                />
              </Grid>
              <Grid item xs={12} sm={4}>
                <TextField
                  fullWidth
                  type="number"
                  label="حداکثر کل نمایش (Impressions Cap)"
                  value={impressionsCap}
                  onChange={(e) => setImpressionsCap(e.target.value)}
                />
              </Grid>
              <Grid item xs={12} sm={4}>
                <TextField
                  fullWidth
                  type="number"
                  label="اولویت نمایش (Priority)"
                  value={priority}
                  onChange={(e) => setPriority(e.target.value)}
                  helperText="عدد بزرگتر = اولویت بالاتر"
                />
              </Grid>
            </Grid>
          </Stack>
        </DialogContent>
        <DialogActions>
          <Button onClick={() => setOpenCampaignDialog(false)}>انصراف</Button>
          <Button
            variant="contained"
            onClick={handleSaveCampaign}
            disabled={!title.trim() || !sponsorName.trim() || !creativeTitle.trim() || !ctaUrl.trim()}
          >
            ذخیره و انتشار کمپین
          </Button>
        </DialogActions>
      </Dialog>
    </Box>
  );
}
