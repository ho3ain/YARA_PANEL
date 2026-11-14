import { useState } from "react";
import {
  Alert,
  Box,
  Button,
  Chip,
  MenuItem,
  Paper,
  Stack,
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

import { safetyApi } from "../../api/safetyMatchingApi";
import { normalizeApiError } from "../../api/http";
import { usePermission } from "../../auth/access";

const GOVERNANCE_STATUS_LABELS = {
  DRAFT: "پیش‌نویس (غیرفعال)",
  SUBMITTED_FOR_REVIEW: "در صف بازبینی بالینی",
  CLINICAL_REVIEW: "در حال بازبینی بالینی",
  CHANGES_REQUESTED: "نیازمند اصلاح",
  APPROVED: "تأیید بالینی (آماده انتشار)",
  PUBLISHED: "منتشرشده و فعال",
  SUSPENDED: "معلق",
  DEPRECATED: "منسوخ",
  REJECTED: "ردشده",
};

const ESCALATION_STATUS_LABELS = {
  OPEN: "باز (در انتظار بررسی)",
  IN_REVIEW: "در حال بررسی بالینی",
  CLEARED_FOR_MATCHING: "ترخیص‌شده برای تطبیق",
  ESCALATED_EMERGENCY: "ارجاع اورژانسی",
  REFERRED_EXTERNAL: "ارجاع خارج از پلتفرم",
  CLOSED_WITHDRAWN: "بسته‌شده / انصراف",
};

const SAFETY_LAYERS = [
  "L1_CRITICAL_RED_FLAG",
  "L2_SCOPE_JURISDICTION",
  "L3_CLINICAL_PROTOCOL",
  "L4_MISSING_CONTRADICTORY",
  "L5_MEDICATION_CONTRACT",
  "L6_CLINICAL_RECORD_CONTRACT",
  "L7_FINAL_DISPOSITION",
];

const PROTOCOL_CATEGORIES = [
  "CARDIOPULMONARY_CHEST_PAIN",
  "NEUROLOGICAL_STROKE_SEIZURE",
  "ANAPHYLAXIS_AIRWAY",
  "BLEEDING_TRAUMA",
  "MENTAL_HEALTH_SELF_HARM",
  "PEDIATRIC_HIGH_RISK",
  "PREGNANCY_OBSTETRIC_RISK",
  "PREVENTIVE_DRUG_TOXICITY_OVERDOSE",
  "INFECTIOUS_SEPSIS_FEVER",
  "CHRONIC_DECOMPENSATION",
  "SENSITIVE_VULNERABLE_MINOR_REPRESENTATIVE",
  "OUT_OF_TELEMEDICINE_SCOPE",
];

const RULE_CATEGORIES = [
  "EMERGENCY_TRIGGER",
  "URGENT_REVIEW_TRIGGER",
  "MODALITY_RESTRICTION",
  "SCOPE_BOUNDARY",
  "MISSING_DATA_CONSERVATIVE",
  "MEDICATION_INTERACTION_CONTRACT",
  "RECORD_SIGNAL_CONTRACT",
  "CONTINUITY_GUARD",
];

export default function SafetyGovernancePage() {
  const queryClient = useQueryClient();
  const [tab, setTab] = useState("protocols");
  const [feedback, setFeedback] = useState(null);

  const canManageProtocols = usePermission("safety.protocol.manage");
  const canManageRules = usePermission("safety.rule.manage");
  const canClinicalReview = usePermission("safety.clinical.review");
  const canClinicalApprove = usePermission("safety.clinical.approve");
  const canPublish = usePermission("safety.governance.publish");
  const canManagePolicy = usePermission("safety.policy.manage");
  const canManageOps = usePermission("safety.operations.manage");

  // ── Draft Rule Form State ────────────────────────────────────────────
  const [ruleKey, setRuleKey] = useState("");
  const [ruleTitleFa, setRuleTitleFa] = useState("");
  const [ruleTitleEn, setRuleTitleEn] = useState("");
  const [ruleLayer, setRuleLayer] = useState("L1_CRITICAL_RED_FLAG");
  const [ruleScenario, setRuleScenario] = useState("CARDIOPULMONARY_CHEST_PAIN");
  const [ruleCategory, setRuleCategory] = useState("URGENT_REVIEW_TRIGGER");
  const [ruleRouting, setRuleRouting] = useState("URGENT_CLINICAL_REVIEW");
  const [ruleAstField, setRuleAstField] = useState("symptom_signal");
  const [ruleAstValue, setRuleAstValue] = useState("true");

  // ── Draft Protocol Form State ────────────────────────────────────────
  const [protoKey, setProtoKey] = useState("");
  const [protoCategory, setProtoCategory] = useState("CARDIOPULMONARY_CHEST_PAIN");
  const [protoTitleFa, setProtoTitleFa] = useState("");
  const [protoGuidanceFa, setProtoGuidanceFa] = useState("");

  // ── Escalation Resolve State ─────────────────────────────────────────
  const [resolveNotes, setResolveNotes] = useState({});
  const [resolveDecision, setResolveDecision] = useState({});
  const [showOverdueOnly, setShowOverdueOnly] = useState(false);

  // ── Incident Create State ────────────────────────────────────────────
  const [incidentSeverity, setIncidentSeverity] = useState("HIGH");
  const [incidentType, setIncidentType] = useState("CLINICAL_SAFETY_SIGNAL");
  const [incidentCategory, setIncidentCategory] = useState("CARDIOPULMONARY_CHEST_PAIN");
  const [incidentSummary, setIncidentSummary] = useState("");

  // ── Queries ──────────────────────────────────────────────────────────
  const policyQ = useQuery({
    queryKey: ["safety", "policy"],
    queryFn: () => safetyApi.getPolicy(),
  });
  const policyHistoryQ = useQuery({
    queryKey: ["safety", "policyHistory"],
    queryFn: () => safetyApi.listPolicyHistory(),
    enabled: tab === "policy",
  });
  const protocolsQ = useQuery({
    queryKey: ["safety", "protocols"],
    queryFn: () => safetyApi.listProtocols(),
    enabled: tab === "protocols",
  });
  const rulesQ = useQuery({
    queryKey: ["safety", "rules"],
    queryFn: () => safetyApi.listRules(),
    enabled: tab === "rules",
  });
  const escalationsQ = useQuery({
    queryKey: ["safety", "escalations"],
    queryFn: () => safetyApi.listEscalations(),
    enabled: tab === "escalations",
  });
  const overdueEscalationsQ = useQuery({
    queryKey: ["safety", "overdueEscalations"],
    queryFn: () => safetyApi.listOverdueEscalations(),
    enabled: tab === "escalations" && showOverdueOnly,
  });
  const incidentsQ = useQuery({
    queryKey: ["safety", "incidents"],
    queryFn: () => safetyApi.listIncidents(),
    enabled: tab === "incidents",
  });
  const followupsQ = useQuery({
    queryKey: ["safety", "followups"],
    queryFn: () => safetyApi.listFollowups(),
    enabled: tab === "followups",
  });
  const eventsQ = useQuery({
    queryKey: ["safety", "governanceEvents"],
    queryFn: () => safetyApi.listGovernanceEvents(),
    enabled: tab === "events",
  });

  const runAction = useMutation({
    mutationFn: (fn) => fn(),
    onSuccess: () => {
      setFeedback({ severity: "success", message: "عملیات حاکمیت ایمنی با موفقیت ثبت شد." });
      queryClient.invalidateQueries({ queryKey: ["safety"] });
    },
    onError: (err) => {
      const n = normalizeApiError(err);
      setFeedback({ severity: "error", message: n.message || "خطا در اجرای عملیات ایمنی" });
    },
  });

  const handleCreateProtocol = (e) => {
    e.preventDefault();
    runAction.mutate(() =>
      safetyApi.createProtocol({
        protocol_key: protoKey.trim(),
        scenario_category: protoCategory,
        title_fa: protoTitleFa.trim(),
        title_en: protoKey.trim(),
        description_fa: protoGuidanceFa.trim(),
        description_en: "Template draft pending clinical approval",
        default_routing_path: "URGENT_CLINICAL_REVIEW",
        country_scope: ["IR"],
        is_template_only: true,
      }),
    );
  };

  const handleCreateRule = (e) => {
    e.preventDefault();
    const parsedVal = ruleAstValue === "true" ? true : ruleAstValue === "false" ? false : ruleAstValue;
    runAction.mutate(() =>
      safetyApi.createRule({
        rule_key: ruleKey.trim(),
        scenario_category: ruleScenario,
        safety_layer: ruleLayer,
        rule_category: ruleCategory,
        title_fa: ruleTitleFa.trim(),
        title_en: (ruleTitleEn || ruleKey).trim(),
        routing_impact: ruleRouting,
        country_scope: ["IR"],
        is_template_only: false,
        condition_ast: {
          op: "EQ",
          field: ruleAstField.trim(),
          value: parsedVal,
        },
        effect_payload: { guidance_key: ruleKey.trim() },
      }),
    );
  };

  const handleCreateIncident = (e) => {
    e.preventDefault();
    runAction.mutate(() =>
      safetyApi.createIncident({
        incident_type: incidentType,
        severity: incidentSeverity,
        scenario_category: incidentCategory,
        summary_non_phi: incidentSummary.trim(),
      }),
    );
  };

  const renderQueryError = (q) => {
    if (!q.isError) return null;
    const err = normalizeApiError(q.error);
    return (
      <Alert severity={err.status === 403 ? "warning" : "error"} sx={{ my: 2 }}>
        {err.message}
      </Alert>
    );
  };

  return (
    <Box sx={{ p: 2 }}>
      <Stack spacing={2}>
        <Box>
          <Typography variant="h5" fontWeight={700}>
            حاکمیت موتور ایمنی بالینی (Phase 3 Safety Layer)
          </Typography>
          <Typography variant="body2" color="text.secondary" sx={{ mt: 0.5 }}>
            ساختار قطعی ۷ لایه در فاز ۳ (DISABLED_DETERMINISTIC_ONLY) با قلمرو فعال ایران و تفکیک وظایف نویسنده، تأییدکننده بالینی و منتشرکننده.
          </Typography>
        </Box>

        {feedback && (
          <Alert severity={feedback.severity} onClose={() => setFeedback(null)}>
            {feedback.message}
          </Alert>
        )}

        <Paper variant="outlined">
          <Tabs
            value={tab}
            onChange={(_, v) => setTab(v)}
            variant="scrollable"
            scrollButtons="auto"
          >
            <Tab value="protocols" label="پروتکل‌های ۱۲ دسته" />
            <Tab value="rules" label="قوانین ۷ لایه" />
            <Tab value="escalations" label="صف ارجاع فوری بالینی" />
            <Tab value="policy" label="سیاست ایمنی و قلمرو ایران" />
            <Tab value="incidents" label="رخدادها و شکایات ایمنی" />
            <Tab value="followups" label="پیگیری‌های پس از مشاوره" />
            <Tab value="events" label="ممیزی حاکمیتی" />
          </Tabs>
        </Paper>

        {tab === "protocols" && (
          <Stack spacing={2}>
            <Alert severity="info">
              ۱۲ دسته‌بندی بالینی به صورت قالب پیش‌نویس غیرفعال (DRAFT template_only) ایجاد شده‌اند و تا پیش از تأیید بالینی مستقل و انتشار تفکیک‌شده فعال نمی‌شوند.
            </Alert>

            {canManageProtocols && (
              <Paper variant="outlined" sx={{ p: 2 }} component="form" onSubmit={handleCreateProtocol}>
                <Typography variant="subtitle1" fontWeight={600} gutterBottom>
                  ایجاد پیش‌نویس پروتکل ایمنی جدید
                </Typography>
                <Stack direction={{ xs: "column", md: "row" }} spacing={1.5} sx={{ mt: 1 }}>
                  <TextField
                    size="small"
                    label="کلید پروتکل"
                    value={protoKey}
                    onChange={(e) => setProtoKey(e.target.value)}
                    required
                  />
                  <TextField
                    select
                    size="small"
                    label="دسته‌بندی بالینی"
                    value={protoCategory}
                    onChange={(e) => setProtoCategory(e.target.value)}
                    sx={{ minWidth: 230 }}
                  >
                    {PROTOCOL_CATEGORIES.map((c) => (
                      <MenuItem key={c} value={c}>
                        {c}
                      </MenuItem>
                    ))}
                  </TextField>
                  <TextField
                    size="small"
                    label="عنوان فارسی"
                    value={protoTitleFa}
                    onChange={(e) => setProtoTitleFa(e.target.value)}
                    required
                  />
                  <TextField
                    size="small"
                    label="توضیح پیش‌نویس"
                    value={protoGuidanceFa}
                    onChange={(e) => setProtoGuidanceFa(e.target.value)}
                    required
                    sx={{ flex: 1 }}
                  />
                  <Button type="submit" variant="contained" disabled={runAction.isPending}>
                    ثبت پیش‌نویس
                  </Button>
                </Stack>
              </Paper>
            )}

            {renderQueryError(protocolsQ)}
            <TableContainer component={Paper} variant="outlined">
              <Table size="small">
                <TableHead>
                  <TableRow>
                    <TableCell>کلید و نسخه</TableCell>
                    <TableCell>دسته‌بندی</TableCell>
                    <TableCell>عنوان</TableCell>
                    <TableCell>وضعیت ساختار بالینی</TableCell>
                    <TableCell>نوع قالب</TableCell>
                    <TableCell>وضعیت حاکمیتی</TableCell>
                    <TableCell>اقدامات SoD</TableCell>
                  </TableRow>
                </TableHead>
                <TableBody>
                  {(protocolsQ.data ?? []).map((p) => (
                    <TableRow key={p.protocol_id}>
                      <TableCell>
                        {p.protocol_key} (v{p.version})
                      </TableCell>
                      <TableCell>{p.scenario_category}</TableCell>
                      <TableCell>{p.title_fa}</TableCell>
                      <TableCell>
                        <Chip
                          size="small"
                          color={
                            p.governance_blueprint?.clinical_authoring_status ===
                            "PENDING_CLINICAL_AUTHORING"
                              ? "warning"
                              : "default"
                          }
                          label={
                            p.governance_blueprint?.clinical_authoring_status ===
                            "PENDING_CLINICAL_AUTHORING"
                              ? "بلاک پیش‌راه‌اندازی (نیازمند تدوین بالینی)"
                              : p.governance_blueprint?.clinical_authoring_status ?? "تعریف‌شده"
                          }
                        />
                      </TableCell>
                      <TableCell>
                        <Chip
                          size="small"
                          label={p.is_template_only ? "فقط قالب (غیرفعال)" : "پروتکل اجرایی"}
                          color={p.is_template_only ? "warning" : "primary"}
                        />
                      </TableCell>
                      <TableCell>
                        <Chip
                          size="small"
                          label={GOVERNANCE_STATUS_LABELS[p.governance_status] ?? p.governance_status}
                          color={p.governance_status === "PUBLISHED" ? "success" : "default"}
                        />
                      </TableCell>
                      <TableCell>
                        <Stack direction="row" spacing={1}>
                          {canManageProtocols && p.governance_status === "DRAFT" && (
                            <Button
                              size="small"
                              variant="outlined"
                              onClick={() => runAction.mutate(() => safetyApi.submitProtocol(p.protocol_id))}
                            >
                              ارسال برای بازبینی
                            </Button>
                          )}
                          {canClinicalReview && p.governance_status === "SUBMITTED_FOR_REVIEW" && (
                            <Button
                              size="small"
                              variant="outlined"
                              onClick={() => runAction.mutate(() => safetyApi.claimProtocolReview(p.protocol_id))}
                            >
                              پذیرش بازبینی
                            </Button>
                          )}
                          {canClinicalApprove && p.governance_status === "CLINICAL_REVIEW" && (
                            <Button
                              size="small"
                              variant="contained"
                              color="success"
                              onClick={() =>
                                runAction.mutate(() =>
                                  safetyApi.decideProtocolReview(p.protocol_id, {
                                    decision: "APPROVE",
                                    notes: "تأیید بالینی پس از بازبینی مستندات",
                                  }),
                                )
                              }
                            >
                              تأیید بالینی
                            </Button>
                          )}
                          {canPublish && p.governance_status === "APPROVED" && (
                            <Button
                              size="small"
                              variant="contained"
                              onClick={() => runAction.mutate(() => safetyApi.publishProtocol(p.protocol_id))}
                            >
                              انتشار رسمی
                            </Button>
                          )}
                          {canPublish && p.governance_status === "PUBLISHED" && (
                            <Button
                              size="small"
                              color="warning"
                              variant="outlined"
                              onClick={() =>
                                runAction.mutate(() =>
                                  safetyApi.deprecateProtocol(
                                    p.protocol_id,
                                    "منسوخ‌سازی حاکمیتی جهت جایگزینی نسخه جدید",
                                  ),
                                )
                              }
                            >
                              منسوخ‌سازی
                            </Button>
                          )}
                          {canPublish && p.governance_status === "DEPRECATED" && (
                            <Button
                              size="small"
                              color="error"
                              variant="outlined"
                              onClick={() =>
                                runAction.mutate(() =>
                                  safetyApi.archiveProtocol(
                                    p.protocol_id,
                                    "بایگانی پس از منسوخ‌سازی",
                                  ),
                                )
                              }
                            >
                              بایگانی
                            </Button>
                          )}
                        </Stack>
                      </TableCell>
                    </TableRow>
                  ))}
                  {!protocolsQ.isLoading && (protocolsQ.data ?? []).length === 0 && (
                    <TableRow>
                      <TableCell colSpan={7} align="center">
                        پروتکلی یافت نشد.
                      </TableCell>
                    </TableRow>
                  )}
                </TableBody>
              </Table>
            </TableContainer>
          </Stack>
        )}

        {tab === "rules" && (
          <Stack spacing={2}>
            {canManageRules && (
              <Paper variant="outlined" sx={{ p: 2 }} component="form" onSubmit={handleCreateRule}>
                <Typography variant="subtitle1" fontWeight={600} gutterBottom>
                  تعریف قانون ایمنی جدید (AST قطعی)
                </Typography>
                <Stack direction={{ xs: "column", md: "row" }} spacing={1.5} sx={{ mt: 1 }} useFlexGap flexWrap="wrap">
                  <TextField
                    size="small"
                    label="کلید قانون"
                    value={ruleKey}
                    onChange={(e) => setRuleKey(e.target.value)}
                    required
                  />
                  <TextField
                    size="small"
                    label="عنوان فارسی"
                    value={ruleTitleFa}
                    onChange={(e) => setRuleTitleFa(e.target.value)}
                    required
                  />
                  <TextField
                    size="small"
                    label="عنوان انگلیسی"
                    value={ruleTitleEn}
                    onChange={(e) => setRuleTitleEn(e.target.value)}
                  />
                  <TextField
                    select
                    size="small"
                    label="سناریوی بالینی"
                    value={ruleScenario}
                    onChange={(e) => setRuleScenario(e.target.value)}
                    sx={{ minWidth: 220 }}
                  >
                    {PROTOCOL_CATEGORIES.map((c) => (
                      <MenuItem key={c} value={c}>
                        {c}
                      </MenuItem>
                    ))}
                  </TextField>
                  <TextField
                    select
                    size="small"
                    label="لایه ایمنی"
                    value={ruleLayer}
                    onChange={(e) => setRuleLayer(e.target.value)}
                    sx={{ minWidth: 210 }}
                  >
                    {SAFETY_LAYERS.map((l) => (
                      <MenuItem key={l} value={l}>
                        {l}
                      </MenuItem>
                    ))}
                  </TextField>
                  <TextField
                    select
                    size="small"
                    label="دسته قانون"
                    value={ruleCategory}
                    onChange={(e) => setRuleCategory(e.target.value)}
                    sx={{ minWidth: 200 }}
                  >
                    {RULE_CATEGORIES.map((rc) => (
                      <MenuItem key={rc} value={rc}>
                        {rc}
                      </MenuItem>
                    ))}
                  </TextField>
                  <TextField
                    select
                    size="small"
                    label="اثر مسیریابی"
                    value={ruleRouting}
                    onChange={(e) => setRuleRouting(e.target.value)}
                  >
                    <MenuItem value="EMERGENCY">EMERGENCY</MenuItem>
                    <MenuItem value="URGENT_CLINICAL_REVIEW">URGENT_CLINICAL_REVIEW</MenuItem>
                    <MenuItem value="ROUTINE">ROUTINE</MenuItem>
                    <MenuItem value="FLAG_ONLY">FLAG_ONLY</MenuItem>
                  </TextField>
                  <TextField
                    size="small"
                    label="field در AST"
                    value={ruleAstField}
                    onChange={(e) => setRuleAstField(e.target.value)}
                  />
                  <TextField
                    size="small"
                    label="مقدار مقایسه (EQ)"
                    value={ruleAstValue}
                    onChange={(e) => setRuleAstValue(e.target.value)}
                  />
                  <Button type="submit" variant="contained" disabled={runAction.isPending}>
                    ساخت پیش‌نویس قانون
                  </Button>
                </Stack>
              </Paper>
            )}

            {renderQueryError(rulesQ)}
            <TableContainer component={Paper} variant="outlined">
              <Table size="small">
                <TableHead>
                  <TableRow>
                    <TableCell>کلید / نسخه</TableCell>
                    <TableCell>لایه</TableCell>
                    <TableCell>مسیریابی</TableCell>
                    <TableCell>وضعیت</TableCell>
                    <TableCell>عملیات SoD</TableCell>
                  </TableRow>
                </TableHead>
                <TableBody>
                  {(rulesQ.data ?? []).map((r) => (
                    <TableRow key={r.rule_id}>
                      <TableCell>
                        {r.rule_key} (v{r.version}) — {r.title_fa}
                      </TableCell>
                      <TableCell>{r.safety_layer}</TableCell>
                      <TableCell>{r.routing_impact}</TableCell>
                      <TableCell>
                        <Chip
                          size="small"
                          label={GOVERNANCE_STATUS_LABELS[r.governance_status] ?? r.governance_status}
                          color={r.governance_status === "PUBLISHED" ? "success" : "default"}
                        />
                      </TableCell>
                      <TableCell>
                        <Stack direction="row" spacing={1}>
                          {canManageRules && r.governance_status === "DRAFT" && (
                            <Button
                              size="small"
                              variant="outlined"
                              onClick={() => runAction.mutate(() => safetyApi.submitRule(r.rule_id))}
                            >
                              ارسال برای بازبینی
                            </Button>
                          )}
                          {canClinicalReview && r.governance_status === "SUBMITTED_FOR_REVIEW" && (
                            <Button
                              size="small"
                              variant="outlined"
                              onClick={() => runAction.mutate(() => safetyApi.claimRuleReview(r.rule_id))}
                            >
                              پذیرش بازبینی
                            </Button>
                          )}
                          {canClinicalApprove && r.governance_status === "CLINICAL_REVIEW" && (
                            <Button
                              size="small"
                              variant="contained"
                              color="success"
                              onClick={() =>
                                runAction.mutate(() =>
                                  safetyApi.decideRuleReview(r.rule_id, {
                                    decision: "APPROVE",
                                    notes: "تأیید بالینی قانون ایمنی",
                                  }),
                                )
                              }
                            >
                              تأیید بالینی
                            </Button>
                          )}
                          {canPublish && r.governance_status === "APPROVED" && (
                            <Button
                              size="small"
                              variant="contained"
                              onClick={() => runAction.mutate(() => safetyApi.publishRule(r.rule_id))}
                            >
                              انتشار رسمی
                            </Button>
                          )}
                          {canPublish && r.governance_status === "PUBLISHED" && (
                            <Button
                              size="small"
                              color="warning"
                              variant="outlined"
                              onClick={() =>
                                runAction.mutate(() =>
                                  safetyApi.suspendRule(r.rule_id, "تعلیق حاکمیتی جهت بازنگری بالینی"),
                                )
                              }
                            >
                              تعلیق
                            </Button>
                          )}
                          {canPublish &&
                            (r.governance_status === "PUBLISHED" ||
                              r.governance_status === "SUSPENDED") && (
                              <Button
                                size="small"
                                color="warning"
                                variant="outlined"
                                onClick={() =>
                                  runAction.mutate(() =>
                                    safetyApi.deprecateRule(
                                      r.rule_id,
                                      "منسوخ‌سازی حاکمیتی قانون",
                                    ),
                                  )
                                }
                              >
                                منسوخ‌سازی
                              </Button>
                            )}
                          {canPublish && r.governance_status === "DEPRECATED" && (
                            <Button
                              size="small"
                              color="error"
                              variant="outlined"
                              onClick={() =>
                                runAction.mutate(() =>
                                  safetyApi.archiveRule(
                                    r.rule_id,
                                    "بایگانی پس از منسوخ‌سازی",
                                  ),
                                )
                              }
                            >
                              بایگانی
                            </Button>
                          )}
                        </Stack>
                      </TableCell>
                    </TableRow>
                  ))}
                  {!rulesQ.isLoading && (rulesQ.data ?? []).length === 0 && (
                    <TableRow>
                      <TableCell colSpan={5} align="center">
                        قانون ایمنی تعریف نشده است.
                      </TableCell>
                    </TableRow>
                  )}
                </TableBody>
              </Table>
            </TableContainer>
          </Stack>
        )}

        {tab === "escalations" && (
          <Stack spacing={2}>
            <Stack direction="row" spacing={1} alignItems="center">
              <Button
                size="small"
                variant={showOverdueOnly ? "contained" : "outlined"}
                color={showOverdueOnly ? "warning" : "inherit"}
                onClick={() => setShowOverdueOnly((v) => !v)}
              >
                {showOverdueOnly ? "نمایش همه ارجاع‌ها" : "فقط ارجاع‌های معوق (SLA)"}
              </Button>
              {showOverdueOnly && overdueEscalationsQ.data ? (
                <Typography variant="caption" color="warning">
                  {overdueEscalationsQ.data.length} ارجاع معوق
                </Typography>
              ) : null}
            </Stack>
            {renderQueryError(showOverdueOnly ? overdueEscalationsQ : escalationsQ)}
            <TableContainer component={Paper} variant="outlined">
              <Table size="small">
                <TableHead>
                  <TableRow>
                    <TableCell>شناسه ارجاع</TableCell>
                    <TableCell>نوع ارجاع</TableCell>
                    <TableCell>سطح فوری</TableCell>
                    <TableCell>وضعیت</TableCell>
                    <TableCell>مهلت SLA</TableCell>
                    <TableCell>تخصیص / تصمیم</TableCell>
                  </TableRow>
                </TableHead>
                <TableBody>
                  {((showOverdueOnly ? overdueEscalationsQ.data : escalationsQ.data) ?? []).map((esc) => (
                    <TableRow key={esc.escalation_id}>
                      <TableCell>{esc.escalation_id.slice(0, 8)}…</TableCell>
                      <TableCell>{esc.escalation_type}</TableCell>
                      <TableCell>
                        <Chip
                          size="small"
                          label={esc.severity}
                          color={esc.severity === "CRITICAL" ? "error" : "warning"}
                        />
                      </TableCell>
                      <TableCell>{ESCALATION_STATUS_LABELS[esc.status] ?? esc.status}</TableCell>
                      <TableCell>
                        {esc.sla_due_at ? (
                          <Chip
                            size="small"
                            label={new Date(esc.sla_due_at).toLocaleString("fa-IR")}
                            color={
                              new Date(esc.sla_due_at) < new Date()
                                ? "error"
                                : "default"
                            }
                          />
                        ) : (
                          "—"
                        )}
                      </TableCell>
                      <TableCell>
                        {canManageOps && (esc.status === "OPEN" || esc.status === "IN_REVIEW") ? (
                          <Stack direction={{ xs: "column", md: "row" }} spacing={1}>
                            {esc.status === "OPEN" && (
                              <Button
                                size="small"
                                variant="outlined"
                                onClick={() =>
                                  runAction.mutate(() => safetyApi.claimEscalation(esc.escalation_id))
                                }
                              >
                                پذیرش بررسی
                              </Button>
                            )}
                            <TextField
                              select
                              size="small"
                              value={resolveDecision[esc.escalation_id] ?? "CLEARED_FOR_MATCHING"}
                              onChange={(e) =>
                                setResolveDecision((prev) => ({
                                  ...prev,
                                  [esc.escalation_id]: e.target.value,
                                }))
                              }
                            >
                              <MenuItem value="CLEARED_FOR_MATCHING">ترخیص برای تطبیق</MenuItem>
                              <MenuItem value="ESCALATED_EMERGENCY">ارجاع اورژانسی</MenuItem>
                              <MenuItem value="REFERRED_EXTERNAL">ارجاع خارج از پلتفرم</MenuItem>
                              <MenuItem value="CLOSED_WITHDRAWN">بسته‌شدن</MenuItem>
                            </TextField>
                            <TextField
                              size="small"
                              placeholder="یادداشت تصمیم بالینی"
                              value={resolveNotes[esc.escalation_id] ?? ""}
                              onChange={(e) =>
                                setResolveNotes((prev) => ({
                                  ...prev,
                                  [esc.escalation_id]: e.target.value,
                                }))
                              }
                            />
                            <Button
                              size="small"
                              variant="contained"
                              onClick={() =>
                                runAction.mutate(() =>
                                  safetyApi.resolveEscalation(esc.escalation_id, {
                                    action:
                                      resolveDecision[esc.escalation_id] ?? "CLEARED_FOR_MATCHING",
                                    notes:
                                      resolveNotes[esc.escalation_id] ||
                                      "بررسی بالینی انجام شد و نتیجه ثبت گردید.",
                                  }),
                                )
                              }
                            >
                              ثبت تصمیم
                            </Button>
                          </Stack>
                        ) : (
                          esc.resolution_notes || "—"
                        )}
                      </TableCell>
                    </TableRow>
                  ))}
                  {!escalationsQ.isLoading && (escalationsQ.data ?? []).length === 0 && (
                    <TableRow>
                      <TableCell colSpan={5} align="center">
                        صف ارجاع فوری بالینی خالی است.
                      </TableCell>
                    </TableRow>
                  )}
                </TableBody>
              </Table>
            </TableContainer>
          </Stack>
        )}

        {tab === "policy" && (
          <Stack spacing={2}>
            {renderQueryError(policyQ)}
            {policyQ.data && (
              <Paper variant="outlined" sx={{ p: 2 }}>
                <Typography variant="subtitle1" fontWeight={600}>
                  سیاست فعال ایمنی: {policyQ.data.policy_key} (نسخه {policyQ.data.version})
                </Typography>
                <Typography variant="body2" color="text.secondary" sx={{ mt: 1 }}>
                  وضعیت هوش مصنوعی: {policyQ.data.ai_execution_mode} | قلمروهای فعال:{" "}
                  {(policyQ.data.config?.active_country_codes ?? ["IR"]).join("، ")}
                </Typography>
                {canManagePolicy && (
                  <Button
                    sx={{ mt: 2 }}
                    variant="outlined"
                    onClick={() =>
                      runAction.mutate(() =>
                        safetyApi.updatePolicy({
                          config: {
                            ...(policyQ.data.config ?? {}),
                            active_country_codes: ["IR"],
                            ai_execution_mode: "DISABLED_DETERMINISTIC_ONLY",
                          },
                        }),
                      )
                    }
                  >
                    ثبت نسخه تأییدشده سیاست ایران (قطعی بدون AI)
                  </Button>
                )}
              </Paper>
            )}
            <TableContainer component={Paper} variant="outlined">
              <Table size="small">
                <TableHead>
                  <TableRow>
                    <TableCell>کلید</TableCell>
                    <TableCell>نسخه</TableCell>
                    <TableCell>حالت AI</TableCell>
                    <TableCell>کشورهای فعال</TableCell>
                  </TableRow>
                </TableHead>
                <TableBody>
                  {(policyHistoryQ.data ?? []).map((ph) => (
                    <TableRow key={ph.policy_id}>
                      <TableCell>{ph.policy_key}</TableCell>
                      <TableCell>{ph.version}</TableCell>
                      <TableCell>{ph.ai_execution_mode}</TableCell>
                      <TableCell>{(ph.config?.active_country_codes ?? ["IR"]).join(", ")}</TableCell>
                    </TableRow>
                  ))}
                </TableBody>
              </Table>
            </TableContainer>
          </Stack>
        )}

        {tab === "incidents" && (
          <Stack spacing={2}>
            {canManageOps && (
              <Paper variant="outlined" sx={{ p: 2 }} component="form" onSubmit={handleCreateIncident}>
                <Typography variant="subtitle1" fontWeight={600} gutterBottom>
                  ثبت رخداد ایمنی جدید (بدون PHI)
                </Typography>
                <Stack direction={{ xs: "column", md: "row" }} spacing={1.5} flexWrap="wrap" useFlexGap>
                  <TextField
                    select
                    size="small"
                    label="نوع رخداد"
                    value={incidentType}
                    onChange={(e) => setIncidentType(e.target.value)}
                    sx={{ minWidth: 200 }}
                  >
                    <MenuItem value="CLINICAL_SAFETY_SIGNAL">CLINICAL_SAFETY_SIGNAL</MenuItem>
                    <MenuItem value="IN_SESSION_DETERIORATION">IN_SESSION_DETERIORATION</MenuItem>
                    <MenuItem value="SAFETY_COMPLAINT">SAFETY_COMPLAINT</MenuItem>
                    <MenuItem value="HIGH_RISK_BREACH">HIGH_RISK_BREACH</MenuItem>
                    <MenuItem value="POST_CONSULTATION_ALERT">POST_CONSULTATION_ALERT</MenuItem>
                    <MenuItem value="POLICY_OR_JURISDICTION_BREACH">POLICY_OR_JURISDICTION_BREACH</MenuItem>
                  </TextField>
                  <TextField
                    select
                    size="small"
                    label="دسته‌بندی"
                    value={incidentCategory}
                    onChange={(e) => setIncidentCategory(e.target.value)}
                    sx={{ minWidth: 220 }}
                  >
                    {PROTOCOL_CATEGORIES.map((c) => (
                      <MenuItem key={c} value={c}>
                        {c}
                      </MenuItem>
                    ))}
                  </TextField>
                  <TextField
                    select
                    size="small"
                    label="شدت"
                    value={incidentSeverity}
                    onChange={(e) => setIncidentSeverity(e.target.value)}
                  >
                    <MenuItem value="CRITICAL">CRITICAL</MenuItem>
                    <MenuItem value="HIGH">HIGH</MenuItem>
                    <MenuItem value="MODERATE">MODERATE</MenuItem>
                    <MenuItem value="LOW">LOW</MenuItem>
                  </TextField>
                  <TextField
                    size="small"
                    label="شرح غیرشخصی رخداد (Non-PHI)"
                    value={incidentSummary}
                    onChange={(e) => setIncidentSummary(e.target.value)}
                    required
                    sx={{ flex: 1 }}
                  />
                  <Button type="submit" variant="contained">
                    ثبت رخداد
                  </Button>
                </Stack>
              </Paper>
            )}
            {renderQueryError(incidentsQ)}
            <TableContainer component={Paper} variant="outlined">
              <Table size="small">
                <TableHead>
                  <TableRow>
                    <TableCell>نوع رخداد</TableCell>
                    <TableCell>دسته‌بندی</TableCell>
                    <TableCell>شدت</TableCell>
                    <TableCell>وضعیت</TableCell>
                    <TableCell>شرح غیرشخصی</TableCell>
                  </TableRow>
                </TableHead>
                <TableBody>
                  {(incidentsQ.data ?? []).map((inc) => (
                    <TableRow key={inc.incident_id}>
                      <TableCell>{inc.incident_type ?? "CLINICAL_SAFETY_SIGNAL"}</TableCell>
                      <TableCell>{inc.scenario_category ?? "—"}</TableCell>
                      <TableCell>{inc.severity}</TableCell>
                      <TableCell>{inc.status}</TableCell>
                      <TableCell>{inc.summary_non_phi}</TableCell>
                    </TableRow>
                  ))}
                  {!incidentsQ.isLoading && (incidentsQ.data ?? []).length === 0 && (
                    <TableRow>
                      <TableCell colSpan={5} align="center">
                        رخدادی ثبت نشده است.
                      </TableCell>
                    </TableRow>
                  )}
                </TableBody>
              </Table>
            </TableContainer>
          </Stack>
        )}

        {tab === "followups" && (
          <Stack spacing={2}>
            {renderQueryError(followupsQ)}
            <TableContainer component={Paper} variant="outlined">
              <Table size="small">
                <TableHead>
                  <TableRow>
                    <TableCell>نوع پیگیری</TableCell>
                    <TableCell>وضعیت</TableCell>
                    <TableCell>گزارش بدترشدن حال</TableCell>
                    <TableCell>علائم هشدار فارسی</TableCell>
                    <TableCell>برنامه اقدام</TableCell>
                  </TableRow>
                </TableHead>
                <TableBody>
                  {(followupsQ.data ?? []).map((fu) => (
                    <TableRow key={fu.followup_id}>
                      <TableCell>{fu.followup_type}</TableCell>
                      <TableCell>
                        <Chip
                          size="small"
                          color={fu.status === "ESCALATED_DETERIORATION" ? "error" : "default"}
                          label={fu.status}
                        />
                      </TableCell>
                      <TableCell>{fu.patient_reported_deterioration ? "بله (تشدیدشده)" : "خیر"}</TableCell>
                      <TableCell>{fu.warning_signs_fa}</TableCell>
                      <TableCell>{fu.action_plan_fa}</TableCell>
                    </TableRow>
                  ))}
                  {!followupsQ.isLoading && (followupsQ.data ?? []).length === 0 && (
                    <TableRow>
                      <TableCell colSpan={5} align="center">
                        پیگیری پس از مشاوره‌ای ثبت نشده است.
                      </TableCell>
                    </TableRow>
                  )}
                </TableBody>
              </Table>
            </TableContainer>
          </Stack>
        )}

        {tab === "events" && (
          <TableContainer component={Paper} variant="outlined">
            <Table size="small">
              <TableHead>
                <TableRow>
                  <TableCell>رویداد</TableCell>
                  <TableCell>موجودیت</TableCell>
                  <TableCell>زمان</TableCell>
                </TableRow>
              </TableHead>
              <TableBody>
                {(eventsQ.data ?? []).map((ev) => (
                  <TableRow key={ev.event_id}>
                    <TableCell>{ev.event_type}</TableCell>
                    <TableCell>
                      {ev.entity_type} ({ev.entity_id?.slice(0, 8)}…)
                    </TableCell>
                    <TableCell>{new Date(ev.created_at).toLocaleString("fa-IR")}</TableCell>
                  </TableRow>
                ))}
              </TableBody>
            </Table>
          </TableContainer>
        )}
      </Stack>
    </Box>
  );
}
