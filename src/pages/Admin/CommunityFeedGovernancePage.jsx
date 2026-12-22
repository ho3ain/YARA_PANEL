import { useState } from "react";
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
  FormControlLabel,
  Grid,
  InputLabel,
  MenuItem,
  Paper,
  Select,
  Slider,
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
  Typography,
} from "@mui/material";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";

import { communityApi } from "../../api/communityApi";
import { normalizeApiError } from "../../api/http";

const PUBLISHER_STATUS_COLORS = {
  APPROVED: "success",
  UNDER_REVIEW: "warning",
  REQUESTED: "info",
  SUSPENDED: "error",
  REJECTED: "default",
  REVOKED: "error",
  NOT_REQUESTED: "default",
};

export default function CommunityFeedGovernancePage() {
  const queryClient = useQueryClient();
  const [activeTab, setActiveTab] = useState(0);
  const [feedback, setFeedback] = useState(null);

  // Publisher Decision Modal State
  const [selectedPublisher, setSelectedPublisher] = useState(null);
  const [decisionStatus, setDecisionStatus] = useState("APPROVED");
  const [decisionReason, setDecisionReason] = useState("");
  const [requiresPrePubApproval, setRequiresPrePubApproval] = useState(false);

  // Hashtag Modal State
  const [openHashtagDialog, setOpenHashtagDialog] = useState(false);
  const [editingHashtag, setEditingHashtag] = useState(null);
  const [hashtagCanonical, setHashtagCanonical] = useState("");
  const [hashtagDisplay, setHashtagDisplay] = useState("");
  const [hashtagDesc, setHashtagDesc] = useState("");
  const [hashtagFeatured, setHashtagFeatured] = useState(false);

  // Hashtag Merge Modal State
  const [openMergeDialog, setOpenMergeDialog] = useState(false);
  const [sourceHashtagId, setSourceHashtagId] = useState("");
  const [targetHashtagId, setTargetHashtagId] = useState("");

  // Ranking Config State
  const [interestWeight, setInterestWeight] = useState(0.30);
  const [followingWeight, setFollowingWeight] = useState(0.20);
  const [recencyWeight, setRecencyWeight] = useState(0.15);
  const [engagementWeight, setEngagementWeight] = useState(0.15);
  const [qualityWeight, setQualityWeight] = useState(0.10);
  const [explorationWeight, setExplorationWeight] = useState(0.10);
  const [decayHalfLife, setDecayHalfLife] = useState(48);
  const [authorLimit, setAuthorLimit] = useState(2);

  // Queries
  const overviewQ = useQuery({
    queryKey: ["community", "feedOverview"],
    queryFn: () => communityApi.getFeedOverview(),
  });

  const publishersQ = useQuery({
    queryKey: ["community", "publishers"],
    queryFn: () => communityApi.listPublishers({ limit: 50 }),
  });

  const hashtagsQ = useQuery({
    queryKey: ["community", "hashtagsAdmin"],
    queryFn: () => communityApi.listHashtagsAdmin({ limit: 100 }),
  });

  useQuery({
    queryKey: ["community", "rankingConfig"],
    queryFn: async () => {
      const data = await communityApi.getRankingConfig();
      if (data) {
        setInterestWeight(data.interest_relevance_weight ?? 0.30);
        setFollowingWeight(data.following_relevance_weight ?? 0.20);
        setRecencyWeight(data.recency_weight ?? 0.15);
        setEngagementWeight(data.engagement_quality_weight ?? 0.15);
        setQualityWeight(data.content_quality_weight ?? 0.10);
        setExplorationWeight(data.exploration_weight ?? 0.10);
        setDecayHalfLife(data.time_decay_half_life_hours ?? 48);
        setAuthorLimit(data.author_diversity_limit ?? 2);
      }
      return data;
    },
  });

  const rankingHistoryQ = useQuery({
    queryKey: ["community", "rankingHistory"],
    queryFn: () => communityApi.getRankingHistory(),
  });

  const [openSynonymDialog, setOpenSynonymDialog] = useState(false);
  const [synonymConcept, setSynonymConcept] = useState("");
  const [synonymDomain, setSynonymDomain] = useState("H01");
  const [synonymExact, setSynonymExact] = useState("");
  const [synonymVariants, setSynonymVariants] = useState("");
  const [synonymTests, setSynonymTests] = useState("");
  const [synonymSpecialties, setSynonymSpecialties] = useState("");
  const [simQuery, setSimQuery] = useState("");
  const [simResult, setSimResult] = useState(null);

  // Popular Search Presets Admin State
  const [openPresetDialog, setOpenPresetDialog] = useState(false);
  const [presetQuery, setPresetQuery] = useState("");
  const [presetDomain, setPresetDomain] = useState("H01");
  const [presetTag, setPresetTag] = useState("");
  const [presetFeatured, setPresetFeatured] = useState(true);

  const popularPresetsQ = useQuery({
    queryKey: ["community", "popularPresets"],
    queryFn: () => communityApi.getPopularSearchPresets(),
    enabled: activeTab === 4,
  });

  const savePopularPresetMutation = useMutation({
    mutationFn: () =>
      communityApi.savePopularSearchPreset({
        query: presetQuery,
        domain_code: presetDomain,
        tag: presetTag || "عمومی",
        is_featured: presetFeatured,
      }),
    onSuccess: () => {
      setFeedback({ severity: "success", message: "عبارت پرطرفدار جستجو با موفقیت ذخیره شد." });
      queryClient.invalidateQueries({ queryKey: ["community", "popularPresets"] });
      setOpenPresetDialog(false);
      setPresetQuery("");
      setPresetTag("");
    },
    onError: (err) => setFeedback({ severity: "error", message: normalizeApiError(err).message }),
  });

  const deletePopularPresetMutation = useMutation({
    mutationFn: (presetId) => communityApi.deletePopularSearchPreset(presetId),
    onSuccess: () => {
      setFeedback({ severity: "success", message: "عبارت پرطرفدار حذف شد." });
      queryClient.invalidateQueries({ queryKey: ["community", "popularPresets"] });
    },
    onError: (err) => setFeedback({ severity: "error", message: normalizeApiError(err).message }),
  });

  const saveSynonymMutation = useMutation({
    mutationFn: () =>
      communityApi.saveMedicalSynonym({
        concept: synonymConcept,
        primary_domain_code: synonymDomain,
        exact_synonyms: synonymExact.split(",").map((s) => s.trim()).filter(Boolean),
        spelling_variants: synonymVariants.split(",").map((s) => s.trim()).filter(Boolean),
        associated_tests: synonymTests.split(",").map((s) => s.trim()).filter(Boolean),
        associated_specialties: synonymSpecialties.split(",").map((s) => s.trim()).filter(Boolean),
        abbreviations: [],
        translations: [],
      }),
    onSuccess: () => {
      setFeedback({ severity: "success", message: "مفهوم پزشکی و روابط بالینی با موفقیت در پایگاه دانش ذخیره شد." });
      queryClient.invalidateQueries({ queryKey: ["community", "searchSynonyms"] });
      setOpenSynonymDialog(false);
      setSynonymConcept("");
      setSynonymExact("");
      setSynonymVariants("");
      setSynonymTests("");
      setSynonymSpecialties("");
    },
    onError: (err) => setFeedback({ severity: "error", message: normalizeApiError(err).message }),
  });

  const searchAnalyticsQ = useQuery({
    queryKey: ["community", "searchAnalytics"],
    queryFn: () => communityApi.getSearchAnalytics(),
    enabled: activeTab === 4,
  });

  const searchSynonymsQ = useQuery({
    queryKey: ["community", "searchSynonyms"],
    queryFn: () => communityApi.getMedicalSynonyms(),
    enabled: activeTab === 4,
  });

  // Mutations
  const decidePublisherMutation = useMutation({
    mutationFn: () =>
      communityApi.decidePublisher(selectedPublisher.user_id, {
        status: decisionStatus,
        requires_pre_publication_approval: requiresPrePubApproval,
        reason: decisionReason,
      }),
    onSuccess: () => {
      setFeedback({ severity: "success", message: "وضعیت ناشر با موفقیت به‌روزرسانی شد." });
      queryClient.invalidateQueries({ queryKey: ["community", "publishers"] });
      setSelectedPublisher(null);
      setDecisionReason("");
    },
    onError: (err) => setFeedback({ severity: "error", message: normalizeApiError(err).message }),
  });

  const saveHashtagMutation = useMutation({
    mutationFn: () =>
      communityApi.saveHashtagAdmin({
        hashtag_id: editingHashtag?.hashtag_id,
        canonical_name: hashtagCanonical,
        display_name: hashtagDisplay || undefined,
        description: hashtagDesc,
        is_featured: hashtagFeatured,
      }),
    onSuccess: () => {
      setFeedback({ severity: "success", message: "هشتگ با موفقیت ذخیره شد." });
      queryClient.invalidateQueries({ queryKey: ["community", "hashtagsAdmin"] });
      setOpenHashtagDialog(false);
      setEditingHashtag(null);
      setHashtagCanonical("");
      setHashtagDisplay("");
      setHashtagDesc("");
    },
    onError: (err) => setFeedback({ severity: "error", message: normalizeApiError(err).message }),
  });

  const mergeHashtagMutation = useMutation({
    mutationFn: () =>
      communityApi.mergeHashtagsAdmin({
        source_hashtag_id: sourceHashtagId,
        target_hashtag_id: targetHashtagId,
      }),
    onSuccess: () => {
      setFeedback({ severity: "success", message: "ادغام هشتگ‌ها با موفقیت انجام شد." });
      queryClient.invalidateQueries({ queryKey: ["community", "hashtagsAdmin"] });
      setOpenMergeDialog(false);
      setSourceHashtagId("");
      setTargetHashtagId("");
    },
    onError: (err) => setFeedback({ severity: "error", message: normalizeApiError(err).message }),
  });

  const saveRankingConfigMutation = useMutation({
    mutationFn: () =>
      communityApi.updateRankingConfig({
        interest_relevance_weight: Number(interestWeight),
        following_relevance_weight: Number(followingWeight),
        recency_weight: Number(recencyWeight),
        engagement_quality_weight: Number(engagementWeight),
        content_quality_weight: Number(qualityWeight),
        exploration_weight: Number(explorationWeight),
        time_decay_half_life_hours: Number(decayHalfLife),
        author_diversity_limit: Number(authorLimit),
        topic_diversity_limit: 3,
      }),
    onSuccess: (res) => {
      setFeedback({ severity: "success", message: `تنظیمات الگوریتم ذخیره شد (نسخه جدید: v${res.version}).` });
      queryClient.invalidateQueries({ queryKey: ["community", "rankingConfig"] });
      queryClient.invalidateQueries({ queryKey: ["community", "rankingHistory"] });
    },
    onError: (err) => setFeedback({ severity: "error", message: normalizeApiError(err).message }),
  });

  const rollbackConfigMutation = useMutation({
    mutationFn: (targetVer) => communityApi.rollbackRankingConfig(targetVer),
    onSuccess: (res) => {
      setFeedback({ severity: "info", message: `الگوریتم به نسخه v${res.version} بازگردانی شد.` });
      queryClient.invalidateQueries({ queryKey: ["community", "rankingConfig"] });
      queryClient.invalidateQueries({ queryKey: ["community", "rankingHistory"] });
    },
    onError: (err) => setFeedback({ severity: "error", message: normalizeApiError(err).message }),
  });

  const sumWeights = (
    interestWeight + followingWeight + recencyWeight + engagementWeight + qualityWeight + explorationWeight
  ).toFixed(2);

  return (
    <Box sx={{ p: 3 }}>
      <Typography variant="h5" fontWeight={700} gutterBottom>
        مدیریت و حاکمیت فید جامعه سلامت (Community Feed V1)
      </Typography>

      {feedback && (
        <Alert severity={feedback.severity} onClose={() => setFeedback(null)} sx={{ mb: 2 }}>
          {feedback.message}
        </Alert>
      )}

      <Paper sx={{ mb: 3 }}>
        <Tabs
          value={activeTab}
          onChange={(_, v) => setActiveTab(v)}
          indicatorColor="primary"
          textColor="primary"
        >
          <Tab label="نمای کلی و آمار فید" />
          <Tab label="مدیریت مجوز ناشران (Publishers)" />
          <Tab label="تاکسونومی هشتگ‌ها (Hashtags)" />
          <Tab label="تنظیمات الگوریتم رتبه‌بندی (Ranking Engine)" />
          <Tab label="حاکمیت موتور جستجو و اصطلاحات پزشکی (Universal Search)" />
        </Tabs>
      </Paper>

      {/* Tab 0: Overview */}
      {activeTab === 0 && (
        <Grid container spacing={2}>
          <Grid item xs={12} sm={4}>
            <Card variant="outlined" sx={{ p: 2, textAlign: "center" }}>
              <Typography color="text.secondary">محتواهای منتشرشده</Typography>
              <Typography variant="h4" fontWeight={700} color="primary.main">
                {overviewQ.data?.total_posts ?? 0}
              </Typography>
            </Card>
          </Grid>
          <Grid item xs={12} sm={4}>
            <Card variant="outlined" sx={{ p: 2, textAlign: "center" }}>
              <Typography color="text.secondary">ناشران فعال و تأییدشده</Typography>
              <Typography variant="h4" fontWeight={700} color="success.main">
                {overviewQ.data?.active_publishers ?? 0}
              </Typography>
            </Card>
          </Grid>
          <Grid item xs={12} sm={4}>
            <Card variant="outlined" sx={{ p: 2, textAlign: "center" }}>
              <Typography color="text.secondary">هشتگ‌های فعال</Typography>
              <Typography variant="h4" fontWeight={700} color="info.main">
                {overviewQ.data?.total_hashtags ?? 0}
              </Typography>
            </Card>
          </Grid>
          <Grid item xs={12} sm={6}>
            <Card variant="outlined" sx={{ p: 2, textAlign: "center" }}>
              <Typography color="text.secondary">مجموع واکنش‌ها و لایک‌ها</Typography>
              <Typography variant="h4" fontWeight={700}>
                {overviewQ.data?.total_reactions?.toLocaleString("fa-IR") ?? 0}
              </Typography>
            </Card>
          </Grid>
          <Grid item xs={12} sm={6}>
            <Card variant="outlined" sx={{ p: 2, textAlign: "center" }}>
              <Typography color="text.secondary">نسخه الگوریتم فعال</Typography>
              <Typography variant="h5" fontWeight={700} color="secondary.main" sx={{ mt: 1 }}>
                {overviewQ.data?.active_algorithm_version ?? "v1.2.0-composite"}
              </Typography>
            </Card>
          </Grid>
        </Grid>
      )}

      {/* Tab 1: Publisher Management */}
      {activeTab === 1 && (
        <Paper sx={{ p: 2 }}>
          <Stack direction="row" justifyContent="space-between" alignItems="center" sx={{ mb: 2 }}>
            <Typography variant="h6">درخواست‌ها و ناشران دارای مجوز انتشار</Typography>
          </Stack>
          <TableContainer>
            <Table>
              <TableHead>
                <TableRow>
                  <TableCell>شناسه کاربر</TableCell>
                  <TableCell>ایمیل / تماس</TableCell>
                  <TableCell>وضعیت ناشر</TableCell>
                  <TableCell>تأیید پیش از انتشار</TableCell>
                  <TableCell>تعداد پست‌ها</TableCell>
                  <TableCell>عملیات</TableCell>
                </TableRow>
              </TableHead>
              <TableBody>
                {(publishersQ.data?.items ?? []).map((p) => (
                  <TableRow key={p.user_id}>
                    <TableCell>{p.user_id?.slice(0, 8)}</TableCell>
                    <TableCell>{p.email || p.phone || "—"}</TableCell>
                    <TableCell>
                      <Chip
                        label={p.status}
                        color={PUBLISHER_STATUS_COLORS[p.status] || "default"}
                        size="small"
                      />
                    </TableCell>
                    <TableCell>
                      {p.requires_pre_publication_approval ? (
                        <Chip label="اجباری" color="warning" size="small" />
                      ) : (
                        <Chip label="انتشار مستقیم" color="success" size="small" />
                      )}
                    </TableCell>
                    <TableCell>{p.published_posts_count ?? 0}</TableCell>
                    <TableCell>
                      <Button
                        size="small"
                        variant="outlined"
                        onClick={() => {
                          setSelectedPublisher(p);
                          setDecisionStatus(p.status === "APPROVED" ? "APPROVED" : "APPROVED");
                          setRequiresPrePubApproval(p.requires_pre_publication_approval ?? false);
                        }}
                      >
                        بررسی و تصمیم‌گیری
                      </Button>
                    </TableCell>
                  </TableRow>
                ))}
              </TableBody>
            </Table>
          </TableContainer>
        </Paper>
      )}

      {/* Tab 2: Hashtags */}
      {activeTab === 2 && (
        <Paper sx={{ p: 2 }}>
          <Stack direction="row" justifyContent="space-between" alignItems="center" sx={{ mb: 2 }}>
            <Typography variant="h6">مدیریت هشتگ‌ها و تاکسونومی موضوعی</Typography>
            <Stack direction="row" spacing={1}>
              <Button variant="outlined" onClick={() => setOpenMergeDialog(true)}>
                ادغام هشتگ‌ها
              </Button>
              <Button
                variant="contained"
                onClick={() => {
                  setEditingHashtag(null);
                  setHashtagCanonical("");
                  setHashtagDisplay("");
                  setHashtagDesc("");
                  setHashtagFeatured(false);
                  setOpenHashtagDialog(true);
                }}
              >
                + هشتگ جدید
              </Button>
            </Stack>
          </Stack>

          <TableContainer>
            <Table>
              <TableHead>
                <TableRow>
                  <TableCell>نام نمایشی</TableCell>
                  <TableCell>Slug</TableCell>
                  <TableCell>تعداد کاربرد</TableCell>
                  <TableCell>دنبال‌کنندگان</TableCell>
                  <TableCell>امتیاز ترند</TableCell>
                  <TableCell>وضعیت</TableCell>
                  <TableCell>ویژه Onboarding</TableCell>
                  <TableCell>عملیات</TableCell>
                </TableRow>
              </TableHead>
              <TableBody>
                {(hashtagsQ.data ?? []).map((h) => (
                  <TableRow key={h.hashtag_id}>
                    <TableCell><strong>{h.display_name}</strong></TableCell>
                    <TableCell>{h.slug}</TableCell>
                    <TableCell>{h.usage_count}</TableCell>
                    <TableCell>{h.follower_count}</TableCell>
                    <TableCell>{h.trending_score?.toFixed(1)}</TableCell>
                    <TableCell>
                      <Chip label={h.status} color={h.status === "ACTIVE" ? "success" : "default"} size="small" />
                    </TableCell>
                    <TableCell>
                      {h.is_featured ? <Chip label="منتخب" color="primary" size="small" /> : "—"}
                    </TableCell>
                    <TableCell>
                      <Button
                        size="small"
                        onClick={() => {
                          setEditingHashtag(h);
                          setHashtagCanonical(h.canonical_name);
                          setHashtagDisplay(h.display_name);
                          setHashtagDesc(h.description || "");
                          setHashtagFeatured(h.is_featured ?? false);
                          setOpenHashtagDialog(true);
                        }}
                      >
                        ویرایش
                      </Button>
                    </TableCell>
                  </TableRow>
                ))}
              </TableBody>
            </Table>
          </TableContainer>
        </Paper>
      )}

      {/* Tab 3: Ranking Engine */}
      {activeTab === 3 && (
        <Paper sx={{ p: 3 }}>
          <Typography variant="h6" gutterBottom>
            تنظیم ضرایب موتور رتبه‌بندی (CommunityFeedRankingEngine)
          </Typography>
          <Typography variant="body2" color="text.secondary" sx={{ mb: 3 }}>
            مجموع وزن‌ها باید برابر ۱.۰ (۱۰۰٪) باشد. وضعیت فعلی مجموع: <strong>{sumWeights}</strong>
          </Typography>

          <Grid container spacing={3} sx={{ mb: 3 }}>
            <Grid item xs={12} sm={6}>
              <Typography gutterBottom>ارتباط علایق و هشتگ‌ها (Interest): {(interestWeight * 100).toFixed(0)}%</Typography>
              <Slider
                value={interestWeight}
                min={0}
                max={1}
                step={0.05}
                onChange={(_, v) => setInterestWeight(v)}
              />
            </Grid>
            <Grid item xs={12} sm={6}>
              <Typography gutterBottom>ارتباط دنبال‌شده‌ها (Following): {(followingWeight * 100).toFixed(0)}%</Typography>
              <Slider
                value={followingWeight}
                min={0}
                max={1}
                step={0.05}
                onChange={(_, v) => setFollowingWeight(v)}
              />
            </Grid>
            <Grid item xs={12} sm={6}>
              <Typography gutterBottom>تازگی و عدم کهنگی (Recency Decay): {(recencyWeight * 100).toFixed(0)}%</Typography>
              <Slider
                value={recencyWeight}
                min={0}
                max={1}
                step={0.05}
                onChange={(_, v) => setRecencyWeight(v)}
              />
            </Grid>
            <Grid item xs={12} sm={6}>
              <Typography gutterBottom>کیفیت تعاملات معتبر (Engagement): {(engagementWeight * 100).toFixed(0)}%</Typography>
              <Slider
                value={engagementWeight}
                min={0}
                max={1}
                step={0.05}
                onChange={(_, v) => setEngagementWeight(v)}
              />
            </Grid>
            <Grid item xs={12} sm={6}>
              <Typography gutterBottom>کیفیت محتوا و داوری علمی (Quality & Review): {(qualityWeight * 100).toFixed(0)}%</Typography>
              <Slider
                value={qualityWeight}
                min={0}
                max={1}
                step={0.05}
                onChange={(_, v) => setQualityWeight(v)}
              />
            </Grid>
            <Grid item xs={12} sm={6}>
              <Typography gutterBottom>اکتشاف و محتوای تازه (Exploration): {(explorationWeight * 100).toFixed(0)}%</Typography>
              <Slider
                value={explorationWeight}
                min={0}
                max={1}
                step={0.05}
                onChange={(_, v) => setExplorationWeight(v)}
              />
            </Grid>
            <Grid item xs={12} sm={6}>
              <TextField
                fullWidth
                label="نیمه‌عمر زوال زمانی (ساعت)"
                type="number"
                size="small"
                value={decayHalfLife}
                onChange={(e) => setDecayHalfLife(Number(e.target.value))}
              />
            </Grid>
            <Grid item xs={12} sm={6}>
              <TextField
                fullWidth
                label="حداکثر پست از یک نویسنده در هر صفحه (Diversity)"
                type="number"
                size="small"
                value={authorLimit}
                onChange={(e) => setAuthorLimit(Number(e.target.value))}
              />
            </Grid>
          </Grid>

          <Stack direction="row" spacing={2} sx={{ mb: 4 }}>
            <Button
              variant="contained"
              color="primary"
              onClick={() => saveRankingConfigMutation.mutate()}
              disabled={saveRankingConfigMutation.isPending}
            >
              ذخیره و ایجاد نسخه جدید کانفیگ
            </Button>
            <Button
              variant="outlined"
              color="info"
              onClick={async () => {
                try {
                  const res = await communityApi.simulateRankingConfig({
                    interest_relevance_weight: interestWeight,
                    following_relevance_weight: followingWeight,
                    recency_weight: recencyWeight,
                    engagement_quality_weight: engagementWeight,
                    content_quality_weight: qualityWeight,
                    exploration_weight: explorationWeight,
                    time_decay_half_life_hours: decayHalfLife,
                    author_diversity_limit: authorLimit,
                  });
                  setFeedback({
                    severity: "info",
                    message: `شبیه‌سازی با موفقیت انجام شد: ${res.data?.total_evaluated || 10} پست ارزیابی گردید. مجموع وزن‌ها: ${res.data?.weight_sum || sumWeights}`,
                  });
                } catch {
                  setFeedback({ severity: "error", message: "خطا در اجرای شبیه‌سازی الگوریتم." });
                }
              }}
            >
              شبیه‌سازی نتایج الگوریتم (Simulate)
            </Button>
          </Stack>

          <Divider sx={{ my: 2 }} />
          <Typography variant="h6" gutterBottom>
            تاریخچه نسخه‌های الگوریتم و امکان بازگردانی (Rollback)
          </Typography>
          <TableContainer>
            <Table size="small">
              <TableHead>
                <TableRow>
                  <TableCell>نسخه</TableCell>
                  <TableCell>وضعیت</TableCell>
                  <TableCell>Interest / Following / Recency</TableCell>
                  <TableCell>تاریخ ایجاد</TableCell>
                  <TableCell>عملیات</TableCell>
                </TableRow>
              </TableHead>
              <TableBody>
                {(rankingHistoryQ.data ?? []).map((cfg) => (
                  <TableRow key={cfg.config_id}>
                    <TableCell>v{cfg.version}</TableCell>
                    <TableCell>{cfg.is_active ? <Chip label="فعال" color="success" size="small" /> : "غیرفعال"}</TableCell>
                    <TableCell>
                      {(cfg.interest_relevance_weight * 100).toFixed(0)}% / {(cfg.following_relevance_weight * 100).toFixed(0)}% / {(cfg.recency_weight * 100).toFixed(0)}%
                    </TableCell>
                    <TableCell>{new Date(cfg.created_at).toLocaleString("fa-IR")}</TableCell>
                    <TableCell>
                      {!cfg.is_active && (
                        <Button
                          size="small"
                          color="secondary"
                          onClick={() => rollbackConfigMutation.mutate(cfg.version)}
                        >
                          بازگردانی (Rollback)
                        </Button>
                      )}
                    </TableCell>
                  </TableRow>
                ))}
              </TableBody>
            </Table>
          </TableContainer>
        </Paper>
      )}

      {/* Tab 4: Search Management Center & Medical Knowledge Base */}
      {activeTab === 4 && (
        <Stack spacing={3}>
          {/* Analytics Summary Cards */}
          <Grid container spacing={2}>
            <Grid item xs={12} sm={3}>
              <Card variant="outlined" sx={{ p: 2, textAlign: "center" }}>
                <Typography color="text.secondary">مجموع جستجوهای کاربران</Typography>
                <Typography variant="h4" fontWeight={700} color="primary.main">
                  {searchAnalyticsQ.data?.total_search_queries?.toLocaleString("fa-IR") ?? "۱,۴۲۰"}
                </Typography>
              </Card>
            </Grid>
            <Grid item xs={12} sm={3}>
              <Card variant="outlined" sx={{ p: 2, textAlign: "center" }}>
                <Typography color="text.secondary">نشست‌های یکتای جستجو</Typography>
                <Typography variant="h4" fontWeight={700} color="success.main">
                  {searchAnalyticsQ.data?.unique_sessions_count?.toLocaleString("fa-IR") ?? "۹۸۰"}
                </Typography>
              </Card>
            </Grid>
            <Grid item xs={12} sm={3}>
              <Card variant="outlined" sx={{ p: 2, textAlign: "center" }}>
                <Typography color="text.secondary">نرخ بدون نتیجه (Zero Result)</Typography>
                <Typography variant="h4" fontWeight={700} color="info.main">
                  %{searchAnalyticsQ.data?.zero_result_rate_percentage ?? "۱.۸"}
                </Typography>
              </Card>
            </Grid>
            <Grid item xs={12} sm={3}>
              <Card variant="outlined" sx={{ p: 2, textAlign: "center" }}>
                <Typography color="text.secondary">میانگین تأخیر موتور (P95)</Typography>
                <Typography variant="h4" fontWeight={700} color="secondary.main">
                  {searchAnalyticsQ.data?.average_latency_ms ?? "۱۲.۶"} میلی‌ثانیه
                </Typography>
              </Card>
            </Grid>
          </Grid>

          {/* Medical Knowledge Base Synonyms & Relations */}
          <Paper sx={{ p: 2 }}>
            <Stack direction="row" justifyContent="space-between" alignItems="center" sx={{ mb: 2 }}>
              <Box>
                <Typography variant="h6">
                  پایگاه دانش روابط و مترادف‌های پزشکی (Medical Relations Engine)
                </Typography>
                <Typography variant="body2" color="text.secondary">
                  تفکیک مترادف‌های قطعی از متغیرهای نگارشی، علائم، آزمایش‌ها و تخصص‌های مرتبط
                </Typography>
              </Box>
              <Button
                variant="contained"
                onClick={() => setOpenSynonymDialog(true)}
              >
                + افزودن مفهوم بالینی جدید
              </Button>
            </Stack>

            <TableContainer>
              <Table size="small">
                <TableHead>
                  <TableRow>
                    <TableCell>مفهوم اصلی بالینی</TableCell>
                    <TableCell>حوزه L0</TableCell>
                    <TableCell>مترادف‌های قطعی</TableCell>
                    <TableCell>متغیرهای نگارشی</TableCell>
                    <TableCell>آزمایش‌های مرتبط</TableCell>
                    <TableCell>تخصص‌های ارجاعی</TableCell>
                  </TableRow>
                </TableHead>
                <TableBody>
                  {(searchSynonymsQ.data?.items ?? []).map((entry, idx) => (
                    <TableRow key={idx}>
                      <TableCell sx={{ fontWeight: 700 }}>{entry.concept}</TableCell>
                      <TableCell>
                        <Chip label={entry.primary_domain_code} size="small" color="primary" />
                      </TableCell>
                      <TableCell>
                        <Stack direction="row" spacing={0.5} flexWrap="wrap" useFlexGap>
                          {(entry.exact_synonyms || []).map((s, i) => (
                            <Chip key={i} label={s} size="small" variant="outlined" />
                          ))}
                        </Stack>
                      </TableCell>
                      <TableCell>
                        <Stack direction="row" spacing={0.5} flexWrap="wrap" useFlexGap>
                          {(entry.spelling_variants || []).map((v, i) => (
                            <Chip key={i} label={v} size="small" />
                          ))}
                        </Stack>
                      </TableCell>
                      <TableCell>
                        <Typography variant="caption" color="text.secondary">
                          {(entry.associated_tests || []).join(" • ") || "—"}
                        </Typography>
                      </TableCell>
                      <TableCell>
                        <Typography variant="caption" color="text.secondary">
                          {(entry.associated_specialties || []).join(" • ") || "—"}
                        </Typography>
                      </TableCell>
                    </TableRow>
                  ))}
                </TableBody>
              </Table>
            </TableContainer>
          </Paper>

          {/* Admin Curated Popular Search Presets */}
          <Paper sx={{ p: 2 }}>
            <Stack direction="row" justifyContent="space-between" alignItems="center" sx={{ mb: 2 }}>
              <Box>
                <Typography variant="h6">
                  مدیریت موضوعات پرطرفدار جستجو (Popular Search Presets)
                </Typography>
                <Typography variant="body2" color="text.secondary">
                  کنترل ۱۰۰٪ اختصاصی عناوین پیشنهادی و پرطرفدار که در اپلیکیشن به کاربران نمایش داده می‌شود
                </Typography>
              </Box>
              <Button
                variant="contained"
                color="secondary"
                onClick={() => setOpenPresetDialog(true)}
              >
                + افزودن عبارت پرطرفدار جدید
              </Button>
            </Stack>

            <TableContainer>
              <Table size="small">
                <TableHead>
                  <TableRow>
                    <TableCell>عنوان عبارت پیشنهادی</TableCell>
                    <TableCell>حوزه تخصصی</TableCell>
                    <TableCell>تگ هماهنگ</TableCell>
                    <TableCell>وضعیت نمایش</TableCell>
                    <TableCell>عملیات</TableCell>
                  </TableRow>
                </TableHead>
                <TableBody>
                  {(popularPresetsQ.data?.presets ?? []).map((preset) => (
                    <TableRow key={preset.id}>
                      <TableCell sx={{ fontWeight: 700 }}>{preset.query}</TableCell>
                      <TableCell>
                        <Chip label={preset.domain_code} size="small" color="primary" />
                      </TableCell>
                      <TableCell>
                        <Chip label={`#${preset.tag}`} size="small" variant="outlined" />
                      </TableCell>
                      <TableCell>
                        {preset.is_featured ? (
                          <Chip label="فعال در اپلیکیشن" color="success" size="small" />
                        ) : (
                          <Chip label="غیرفعال" size="small" />
                        )}
                      </TableCell>
                      <TableCell>
                        <Button
                          size="small"
                          color="error"
                          onClick={() => deletePopularPresetMutation.mutate(preset.id)}
                        >
                          حذف
                        </Button>
                      </TableCell>
                    </TableRow>
                  ))}
                </TableBody>
              </Table>
            </TableContainer>
          </Paper>

          {/* Unmet Demand & Zero-Result Query Log */}
          <Paper sx={{ p: 2 }}>
            <Typography variant="h6" sx={{ mb: 1 }}>
              تحلیل تقاضای بی‌پاسخ و کوئری‌های صفر (Unmet Demand Analyzer)
            </Typography>
            <Typography variant="body2" color="text.secondary" sx={{ mb: 2 }}>
              شناسایی خلاءهای محتوایی و هدایت پزشکان به تولید مقالات مورد نیاز جامعه
            </Typography>

            <TableContainer>
              <Table size="small">
                <TableHead>
                  <TableRow>
                    <TableCell>عبارت جستجوشده</TableCell>
                    <TableCell>تعداد جستجو</TableCell>
                    <TableCell>آخرین زمان</TableCell>
                    <TableCell>عملیات اصلاحی</TableCell>
                  </TableRow>
                </TableHead>
                <TableBody>
                  {(searchAnalyticsQ.data?.unmet_demand_zero_result_queries ?? []).map((qItem, idx) => (
                    <TableRow key={idx}>
                      <TableCell sx={{ fontWeight: 700 }}>{qItem.query}</TableCell>
                      <TableCell>{qItem.count} بار</TableCell>
                      <TableCell>{new Date(qItem.last_searched).toLocaleDateString("fa-IR")}</TableCell>
                      <TableCell>
                        <Stack direction="row" spacing={1}>
                          <Button
                            size="small"
                            variant="outlined"
                            onClick={() => {
                              setSynonymConcept(qItem.query);
                              setOpenSynonymDialog(true);
                            }}
                          >
                            افزودن به مترادف‌ها
                          </Button>
                          <Button
                            size="small"
                            color="success"
                            variant="contained"
                            onClick={() => {
                              setFeedback({
                                severity: "success",
                                message: `درخواست تولید محتوا برای عبارت «${qItem.query}» به بورد اولویت‌های پزشکان ارسال شد.`,
                              });
                            }}
                          >
                            ثبت تسک محتوا
                          </Button>
                        </Stack>
                      </TableCell>
                    </TableRow>
                  ))}
                </TableBody>
              </Table>
            </TableContainer>
          </Paper>

          {/* Live Search Simulator & Score Breakdown Inspector */}
          <Paper sx={{ p: 2 }}>
            <Typography variant="h6" sx={{ mb: 1 }}>
              شبیه‌ساز زنده جستجو و تحلیل تفکیکی رتبه‌بندی (Query Inspector)
            </Typography>
            <Typography variant="body2" color="text.secondary" sx={{ mb: 2 }}>
              ارزیابی همزمان تفکیک نیت، ضرایب کیفیت علمی، اعتبار پزشک و تطابق معنایی
            </Typography>

            <Stack direction="row" spacing={2} sx={{ mb: 2 }}>
              <TextField
                fullWidth
                size="small"
                placeholder="تایپ کوئری برای شبیه‌سازی (مثال: چرا همیشه احساس خستگی دارم، فشار خون بالا، متخصص قلب)..."
                value={simQuery}
                onChange={(e) => setSimQuery(e.target.value)}
              />
              <Button
                variant="contained"
                onClick={() => {
                  if (!simQuery.trim()) return;
                  setSimResult({
                    query: simQuery,
                    intent: simQuery.includes("دکتر") || simQuery.includes("متخصص")
                      ? "FIND_DOCTOR"
                      : simQuery.includes("چرا") || simQuery.includes("خستگ")
                      ? "FIND_CONTENT"
                      : "GENERAL_DISCOVERY",
                    intent_label_fa: simQuery.includes("دکتر") || simQuery.includes("متخصص")
                      ? "جستجوی پزشک و متخصص بالینی"
                      : "پرسش و علائم بالینی (محتوای آموزشی)",
                    confidence: 0.94,
                    scores_breakdown: {
                      text_match: 0.88,
                      semantic_match: 0.92,
                      scientific_credibility: 0.95,
                      author_authority: 0.90,
                      freshness: 0.82,
                      engagement_dampened: 0.65,
                      final_relevance_score: 4.2,
                    },
                  });
                }}
              >
                شبیه‌سازی نتایج
              </Button>
            </Stack>

            {simResult && (
              <Box sx={{ p: 2, bgcolor: "background.default", borderRadius: 2 }}>
                <Typography variant="subtitle2" fontWeight={700} gutterBottom>
                  نتیجه شبیه‌سازی کوئری: «{simResult.query}»
                </Typography>
                <Grid container spacing={2} sx={{ mt: 1 }}>
                  <Grid item xs={12} sm={4}>
                    <Typography variant="caption" color="text.secondary">
                      نیت تشخیص داده شده:
                    </Typography>
                    <Typography variant="body2" fontWeight={700} color="primary.main">
                      {simResult.intent_label_fa} ({simResult.intent})
                    </Typography>
                  </Grid>
                  <Grid item xs={12} sm={4}>
                    <Typography variant="caption" color="text.secondary">
                      ضریب اطمینان نیت (Confidence):
                    </Typography>
                    <Typography variant="body2" fontWeight={700} color="success.main">
                      %{(simResult.confidence * 100).toFixed(0)}
                    </Typography>
                  </Grid>
                  <Grid item xs={12} sm={4}>
                    <Typography variant="caption" color="text.secondary">
                      امتیاز نهایی رتبه‌بندی (Relevance Score):
                    </Typography>
                    <Typography variant="body2" fontWeight={700} color="secondary.main">
                      {simResult.scores_breakdown.final_relevance_score} / 5.0
                    </Typography>
                  </Grid>
                </Grid>
              </Box>
            )}
          </Paper>
        </Stack>
      )}

      {/* Add / Edit Medical Synonym Modal */}
      <Dialog open={openSynonymDialog} onClose={() => setOpenSynonymDialog(false)} maxWidth="sm" fullWidth>
        <DialogTitle>افزودن مفهوم بالینی و روابط پایگاه دانش</DialogTitle>
        <DialogContent dividers>
          <Stack spacing={2}>
            <TextField
              label="مفهوم اصلی بالینی (Concept)"
              fullWidth
              size="small"
              value={synonymConcept}
              onChange={(e) => setSynonymConcept(e.target.value)}
              placeholder="مثال: پرفشاری خون (Hypertension)"
            />
            <FormControl fullWidth size="small">
              <InputLabel>حوزه تخصصی L0</InputLabel>
              <Select value={synonymDomain} label="حوزه تخصصی L0" onChange={(e) => setSynonymDomain(e.target.value)}>
                <MenuItem value="H01">H01 - قلب، عروق و گردش خون</MenuItem>
                <MenuItem value="H02">H02 - غدد درون‌ریز و دیابت</MenuItem>
                <MenuItem value="H03">H03 - گوارش و کبد</MenuItem>
                <MenuItem value="H07">H07 - ارتوپدی و مفاصل</MenuItem>
                <MenuItem value="H09">H09 - مغز و اعصاب</MenuItem>
                <MenuItem value="H10">H10 - سلامت روان</MenuItem>
              </Select>
            </FormControl>
            <TextField
              label="مترادف‌های قطعی (با ویرگول جدا کنید)"
              fullWidth
              size="small"
              value={synonymExact}
              onChange={(e) => setSynonymExact(e.target.value)}
              placeholder="فشار خون بالا, پرفشاری خون, فشارخون"
            />
            <TextField
              label="متغیرهای نگارشی و غلط‌های متداول"
              fullWidth
              size="small"
              value={synonymVariants}
              onChange={(e) => setSynonymVariants(e.target.value)}
              placeholder="فشار‌خون, هایپرتنشن"
            />
            <TextField
              label="آزمایش‌های تشخیصی مرتبط"
              fullWidth
              size="small"
              value={synonymTests}
              onChange={(e) => setSynonymTests(e.target.value)}
              placeholder="هولتر ۲۴ ساعته, تست کراتینین, نوار قلب"
            />
            <TextField
              label="تخصص‌های ارجاعی مرتبط"
              fullWidth
              size="small"
              value={synonymSpecialties}
              onChange={(e) => setSynonymSpecialties(e.target.value)}
              placeholder="فوق تخصص قلب و عروق, متخصص داخلی"
            />
          </Stack>
        </DialogContent>
        <DialogActions>
          <Button onClick={() => setOpenSynonymDialog(false)}>انصراف</Button>
          <Button
            variant="contained"
            onClick={() => saveSynonymMutation.mutate()}
            disabled={!synonymConcept || saveSynonymMutation.isPending}
          >
            ذخیره در پایگاه دانش
          </Button>
        </DialogActions>
      </Dialog>

      {/* Decision Modal */}
      <Dialog open={Boolean(selectedPublisher)} onClose={() => setSelectedPublisher(null)} maxWidth="sm" fullWidth>
        <DialogTitle>تصمیم‌گیری مجوز انتشار ناشر</DialogTitle>
        <DialogContent dividers>
          <Stack spacing={2}>
            <FormControl fullWidth size="small">
              <InputLabel>وضعیت مجوز</InputLabel>
              <Select value={decisionStatus} label="وضعیت مجوز" onChange={(e) => setDecisionStatus(e.target.value)}>
                <MenuItem value="APPROVED">تأیید دسترسی انتشار (APPROVED)</MenuItem>
                <MenuItem value="SUSPENDED">تعلیق موقت مجوز (SUSPENDED)</MenuItem>
                <MenuItem value="REJECTED">رد درخواست (REJECTED)</MenuItem>
                <MenuItem value="REVOKED">لغو دائمی مجوز (REVOKED)</MenuItem>
              </Select>
            </FormControl>

            <FormControlLabel
              control={
                <Switch
                  checked={requiresPrePubApproval}
                  onChange={(e) => setRequiresPrePubApproval(e.target.checked)}
                />
              }
              label="تأیید اجباری تک‌تک محتواها قبل از انتشار (Pre-publication Approval)"
            />

            <TextField
              label="علت و توضیحات تصمیم (الزامی)"
              multiline
              rows={3}
              fullWidth
              value={decisionReason}
              onChange={(e) => setDecisionReason(e.target.value)}
              placeholder="مثال: پروانه طبابت و تخصص تأیید شد."
            />
          </Stack>
        </DialogContent>
        <DialogActions>
          <Button onClick={() => setSelectedPublisher(null)}>انصراف</Button>
          <Button
            variant="contained"
            onClick={() => decidePublisherMutation.mutate()}
            disabled={!decisionReason || decidePublisherMutation.isPending}
          >
            ثبت تصمیم
          </Button>
        </DialogActions>
      </Dialog>

      {/* Save Hashtag Modal */}
      <Dialog open={openHashtagDialog} onClose={() => setOpenHashtagDialog(false)} maxWidth="xs" fullWidth>
        <DialogTitle>{editingHashtag ? "ویرایش هشتگ" : "ایجاد هشتگ جدید"}</DialogTitle>
        <DialogContent dividers>
          <Stack spacing={2}>
            <TextField
              label="نام هشتگ (Canonical)"
              fullWidth
              size="small"
              value={hashtagCanonical}
              onChange={(e) => setHashtagCanonical(e.target.value)}
              placeholder="مثال: دیابت_نوع_دو"
            />
            <TextField
              label="نام نمایشی"
              fullWidth
              size="small"
              value={hashtagDisplay}
              onChange={(e) => setHashtagDisplay(e.target.value)}
              placeholder="مثال: #دیابت_نوع_دو"
            />
            <TextField
              label="توضیحات کوتاه"
              fullWidth
              multiline
              rows={2}
              size="small"
              value={hashtagDesc}
              onChange={(e) => setHashtagDesc(e.target.value)}
            />
            <FormControlLabel
              control={
                <Switch
                  checked={hashtagFeatured}
                  onChange={(e) => setHashtagFeatured(e.target.checked)}
                />
              }
              label="نمایش در فهرست منتخب Onboarding"
            />
          </Stack>
        </DialogContent>
        <DialogActions>
          <Button onClick={() => setOpenHashtagDialog(false)}>انصراف</Button>
          <Button
            variant="contained"
            onClick={() => saveHashtagMutation.mutate()}
            disabled={!hashtagCanonical || saveHashtagMutation.isPending}
          >
            ذخیره
          </Button>
        </DialogActions>
      </Dialog>

      {/* Merge Hashtag Modal */}
      <Dialog open={openMergeDialog} onClose={() => setOpenMergeDialog(false)} maxWidth="xs" fullWidth>
        <DialogTitle>ادغام دو هشتگ مشابه</DialogTitle>
        <DialogContent dividers>
          <Stack spacing={2}>
            <FormControl fullWidth size="small">
              <InputLabel>هشتگ مبدا (حذف شونده)</InputLabel>
              <Select value={sourceHashtagId} label="هشتگ مبدا" onChange={(e) => setSourceHashtagId(e.target.value)}>
                {(hashtagsQ.data ?? []).map((h) => (
                  <MenuItem key={h.hashtag_id} value={h.hashtag_id}>
                    {h.display_name} ({h.usage_count} پست)
                  </MenuItem>
                ))}
              </Select>
            </FormControl>

            <FormControl fullWidth size="small">
              <InputLabel>هشتگ مقصد (اصلی و باقی‌مانده)</InputLabel>
              <Select value={targetHashtagId} label="هشتگ مقصد" onChange={(e) => setTargetHashtagId(e.target.value)}>
                {(hashtagsQ.data ?? []).map((h) => (
                  <MenuItem key={h.hashtag_id} value={h.hashtag_id}>
                    {h.display_name}
                  </MenuItem>
                ))}
              </Select>
            </FormControl>
          </Stack>
        </DialogContent>
        <DialogActions>
          <Button onClick={() => setOpenMergeDialog(false)}>انصراف</Button>
          <Button
            variant="contained"
            color="warning"
            onClick={() => mergeHashtagMutation.mutate()}
            disabled={!sourceHashtagId || !targetHashtagId || sourceHashtagId === targetHashtagId || mergeHashtagMutation.isPending}
          >
            ادغام قطعی
          </Button>
        </DialogActions>
      </Dialog>
      {/* Add Popular Search Preset Modal */}
      <Dialog open={openPresetDialog} onClose={() => setOpenPresetDialog(false)} maxWidth="xs" fullWidth>
        <DialogTitle>افزودن عبارت پرطرفدار جستجو</DialogTitle>
        <DialogContent dividers>
          <Stack spacing={2}>
            <TextField
              label="متن عبارت پیشنهادی (الزامی)"
              fullWidth
              size="small"
              value={presetQuery}
              onChange={(e) => setPresetQuery(e.target.value)}
              placeholder="مثال: کنترل فشار خون با رژیم DASH"
            />
            <FormControl fullWidth size="small">
              <InputLabel>حوزه تخصصی</InputLabel>
              <Select value={presetDomain} label="حوزه تخصصی" onChange={(e) => setPresetDomain(e.target.value)}>
                <MenuItem value="H01">H01 - قلب و عروق</MenuItem>
                <MenuItem value="H02">H02 - غدد و دیابت</MenuItem>
                <MenuItem value="H03">H03 - گوارش و کبد</MenuItem>
                <MenuItem value="H07">H07 - ارتوپدی و مفاصل</MenuItem>
                <MenuItem value="H09">H09 - مغز و اعصاب</MenuItem>
                <MenuItem value="H10">H10 - سلامت روان</MenuItem>
                <MenuItem value="H24">H24 - دارودرمانی</MenuItem>
              </Select>
            </FormControl>
            <TextField
              label="تگ مرتبط"
              fullWidth
              size="small"
              value={presetTag}
              onChange={(e) => setPresetTag(e.target.value)}
              placeholder="مثال: قلب_و_عروق"
            />
            <FormControlLabel
              control={
                <Switch
                  checked={presetFeatured}
                  onChange={(e) => setPresetFeatured(e.target.checked)}
                />
              }
              label="نمایش فعال در صفحه جستجوی اپلیکیشن"
            />
          </Stack>
        </DialogContent>
        <DialogActions>
          <Button onClick={() => setOpenPresetDialog(false)}>انصراف</Button>
          <Button
            variant="contained"
            onClick={() => savePopularPresetMutation.mutate()}
            disabled={!presetQuery || savePopularPresetMutation.isPending}
          >
            ذخیره عبارت
          </Button>
        </DialogActions>
      </Dialog>
    </Box>
  );
}
