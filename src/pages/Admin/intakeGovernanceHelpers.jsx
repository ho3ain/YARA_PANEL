import { useMemo, useState } from "react";
import {
  Alert,
  Button,
  Chip,
  Dialog,
  DialogActions,
  DialogContent,
  DialogTitle,
  Divider,
  FormControlLabel,
  MenuItem,
  Paper,
  Radio,
  RadioGroup,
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

export const LEAF_OPERATORS = [
  { value: "EQ", label: "مساوی با (EQ)" },
  { value: "NEQ", label: "مخالف با (NEQ)" },
  { value: "IN", label: "شامل یکی از (IN)" },
  { value: "NOT_IN", label: "هیچ‌کدام از (NOT_IN)" },
  { value: "GT", label: "بزرگ‌تر از (GT)" },
  { value: "GTE", label: "بزرگ‌تر یا مساوی (GTE)" },
  { value: "LT", label: "کوچک‌تر از (LT)" },
  { value: "LTE", label: "کوچک‌تر یا مساوی (LTE)" },
  { value: "CONTAINS", label: "دارای متن/مورد (CONTAINS)" },
  { value: "IS_ANSWERED", label: "پاسخ داده شده (IS_ANSWERED)" },
  { value: "IS_STATUS", label: "وضعیت پاسخ مساوی با (IS_STATUS)" },
];

export const RETENTION_CATEGORIES = [
  "MATCHING_INTAKE",
  "CLINICAL_ANSWERS",
  "CLINICAL_DOCUMENTS",
  "DATA_ACCESS_REQUESTS",
  "DATA_SHARING_GRANTS",
  "CONSENT_RECORDS",
  "AUDIT_LOGS",
  "IDENTITY_DATA",
  "MEDICATION_ADHERENCE_REFERENCES",
];

export const RETENTION_IMMUTABLE_CATEGORIES = [
  "AUDIT_LOGS",
  "CONSENT_RECORDS",
  "DATA_SHARING_GRANTS",
];

export const RETENTION_DELETION_MODES = [
  { value: "ARCHIVE_ONLY", label: "فقط بایگانی (ARCHIVE_ONLY)" },
  { value: "SOFT_REDACT", label: "پوشاندن محتوا با حفظ ممیزی (SOFT_REDACT)" },
  { value: "ANONYMIZE", label: "بی‌نام‌سازی ایمن (ANONYMIZE)" },
  { value: "DELETE_ALLOWED", label: "حذف کنترل‌شده (DELETE_ALLOWED)" },
];

export const HOLD_TARGET_TYPES = [
  { value: "GLOBAL_CATEGORY", label: "سراسری برای کل دسته" },
  { value: "INTAKE_SESSION", label: "نشست شرح‌حال (session_id)" },
  { value: "SERVICE_CASE", label: "پرونده مشاوره (case_id)" },
  { value: "MATCHING_PROFILE", label: "پروفایل تطبیق (profile_id)" },
  { value: "PATIENT", label: "بیمار (patient_id)" },
];

export function parseAstToVisual(ast) {
  if (!ast || typeof ast !== "object") {
    return {
      combinator: "AND",
      conditions: [{ field: "sample_symptom", op: "EQ", valueText: "severe" }],
    };
  }
  if ((ast.op === "AND" || ast.op === "OR") && Array.isArray(ast.conditions)) {
    const simple = ast.conditions.every(
      (c) => c && typeof c === "object" && c.op !== "AND" && c.op !== "OR" && c.op !== "NOT",
    );
    if (simple && ast.conditions.length > 0) {
      return {
        combinator: ast.op,
        conditions: ast.conditions.map((c) => ({
          field: c.field || "",
          op: c.op || "EQ",
          valueText: Array.isArray(c.value)
            ? c.value.join(", ")
            : c.value !== undefined && c.value !== null
              ? String(c.value)
              : "",
        })),
      };
    }
    return null;
  }
  if (ast.op && ast.op !== "NOT" && ast.field) {
    return {
      combinator: "AND",
      conditions: [
        {
          field: ast.field,
          op: ast.op,
          valueText: Array.isArray(ast.value)
            ? ast.value.join(", ")
            : ast.value !== undefined && ast.value !== null
              ? String(ast.value)
              : "",
        },
      ],
    };
  }
  return null;
}

function coerceVisualValue(op, text) {
  const trimmed = (text ?? "").trim();
  if (op === "IS_ANSWERED") return undefined;
  if (op === "IN" || op === "NOT_IN") {
    return trimmed
      .split(",")
      .map((s) => s.trim())
      .filter(Boolean);
  }
  if (trimmed === "true") return true;
  if (trimmed === "false") return false;
  if (["GT", "GTE", "LT", "LTE"].includes(op) && trimmed !== "" && !Number.isNaN(Number(trimmed))) {
    return Number(trimmed);
  }
  return trimmed;
}

export function buildAstFromVisual(visual) {
  const leafNodes = (visual.conditions || [])
    .filter((c) => (c.field || "").trim())
    .map((c) => {
      const node = { op: c.op || "EQ", field: c.field.trim() };
      if (c.op !== "IS_ANSWERED") {
        node.value = coerceVisualValue(c.op, c.valueText);
      }
      return node;
    });
  if (leafNodes.length === 0) {
    return { op: "EQ", field: "sample_symptom", value: "severe" };
  }
  if (leafNodes.length === 1) return leafNodes[0];
  return {
    op: visual.combinator === "OR" ? "OR" : "AND",
    conditions: leafNodes,
  };
}

function extractAstFieldsClient(node, out = new Set()) {
  if (!node || typeof node !== "object") return out;
  if (typeof node.field === "string" && node.field.trim()) out.add(node.field.trim());
  if (Array.isArray(node.conditions)) {
    for (const c of node.conditions) extractAstFieldsClient(c, out);
  }
  if (node.condition) extractAstFieldsClient(node.condition, out);
  return out;
}

function stableJsonClient(val) {
  if (val === null || val === undefined || typeof val !== "object") return JSON.stringify(val);
  if (Array.isArray(val)) return `[${val.map(stableJsonClient).join(",")}]`;
  const entries = Object.entries(val).sort(([a], [b]) => a.localeCompare(b));
  return `{${entries.map(([k, v]) => `${JSON.stringify(k)}:${stableJsonClient(v)}`).join(",")}}`;
}

function extractTargetKeysClient(payload, keyById) {
  if (!payload || typeof payload !== "object") return [];
  const keys = new Set();
  const addKey = (v) => typeof v === "string" && v.trim() && keys.add(v.trim());
  const addId = (v) => {
    if (typeof v === "string" && v.trim() && keyById.get(v.trim())) {
      keys.add(keyById.get(v.trim()));
    }
  };
  addId(payload.target_question_id);
  if (Array.isArray(payload.target_question_ids)) payload.target_question_ids.forEach(addId);
  addKey(payload.target_question_key);
  if (Array.isArray(payload.target_question_keys)) payload.target_question_keys.forEach(addKey);
  return [...keys];
}

export function analyzeRuleGraphClient({ candidateRule, existingRules = [], questions = [] }) {
  const keyById = new Map((questions || []).map((q) => [q.question_id, q.question_key]));
  const activeStatuses = new Set([
    "DRAFT",
    "SUBMITTED_FOR_REVIEW",
    "CLINICAL_REVIEW",
    "CHANGES_REQUESTED",
    "APPROVED",
    "PUBLISHED",
  ]);
  const others = (existingRules || []).filter(
    (r) => activeStatuses.has(r.governance_status) && r.rule_id !== candidateRule?.rule_id,
  );
  const combined = candidateRule ? [...others, candidateRule] : others;
  const graph = new Map();
  for (const r of combined) {
    if (r.rule_type !== "VISIBILITY" && r.rule_type !== "REQUIRED_OVERRIDE") continue;
    const deps = extractAstFieldsClient(r.condition_ast);
    const targets = extractTargetKeysClient(r.effect_payload, keyById);
    for (const tk of targets) {
      if (!graph.has(tk)) graph.set(tk, new Set());
      for (const d of deps) graph.get(tk).add(d);
    }
  }
  const circular_dependencies = [];
  const seen = new Set();
  const state = new Map();
  const stack = [];
  const dfs = (node) => {
    const cur = state.get(node);
    if (cur === "visiting") {
      const idx = stack.indexOf(node);
      const cyc = [...stack.slice(Math.max(0, idx)), node].join("->");
      if (!seen.has(cyc)) {
        seen.add(cyc);
        circular_dependencies.push(cyc);
      }
      return;
    }
    if (cur === "visited") return;
    state.set(node, "visiting");
    stack.push(node);
    for (const d of graph.get(node) ?? []) dfs(d);
    stack.pop();
    state.set(node, "visited");
  };
  for (const n of graph.keys()) dfs(n);

  const conflicts = [];
  if (candidateRule && (candidateRule.rule_type === "VISIBILITY" || candidateRule.rule_type === "REQUIRED_OVERRIDE")) {
    const candAst = stableJsonClient(candidateRule.condition_ast);
    const candTargets = new Set(extractTargetKeysClient(candidateRule.effect_payload, keyById));
    for (const other of others) {
      if (other.rule_type !== candidateRule.rule_type) continue;
      if (other.rule_key === candidateRule.rule_key) continue;
      if (stableJsonClient(other.condition_ast) !== candAst) continue;
      const otherTargets = extractTargetKeysClient(other.effect_payload, keyById);
      if (!otherTargets.some((t) => candTargets.has(t))) continue;
      if (
        (other.rule_type === "VISIBILITY" &&
          (candidateRule.effect_payload?.visible !== false) !== (other.effect_payload?.visible !== false)) ||
        (other.rule_type === "REQUIRED_OVERRIDE" &&
          (candidateRule.effect_payload?.required !== false) !== (other.effect_payload?.required !== false))
      ) {
        conflicts.push(other.rule_key);
      }
    }
  }
  return { circular_dependencies, conflicts };
}

export function evalPreviewCondition(node, answers) {
  if (!node || typeof node !== "object") return true;
  if (node.op === "AND") {
    return (node.conditions || []).every((c) => evalPreviewCondition(c, answers));
  }
  if (node.op === "OR") {
    return (node.conditions || []).some((c) => evalPreviewCondition(c, answers));
  }
  if (node.op === "NOT") {
    return !evalPreviewCondition(node.condition, answers);
  }
  const ans = answers[node.field];
  const val = ans?.value;
  switch (node.op) {
    case "IS_ANSWERED":
      return ans?.answer_status === "ANSWERED" && val !== undefined && val !== null && val !== "";
    case "IS_STATUS":
      return ans?.answer_status === node.value;
    case "EQ":
      return ans?.answer_status === "ANSWERED" && val === node.value;
    case "NEQ":
      return ans?.answer_status === "ANSWERED" && val !== node.value;
    case "IN":
      return Array.isArray(node.value) && node.value.includes(val);
    case "NOT_IN":
      return Array.isArray(node.value) && !node.value.includes(val);
    case "GT":
      return typeof val === "number" && val > Number(node.value);
    case "GTE":
      return typeof val === "number" && val >= Number(node.value);
    case "LT":
      return typeof val === "number" && val < Number(node.value);
    case "LTE":
      return typeof val === "number" && val <= Number(node.value);
    case "CONTAINS":
      return Array.isArray(val)
        ? val.includes(node.value)
        : String(val ?? "").includes(String(node.value ?? ""));
    default:
      return false;
  }
}

export function VisualRuleBuilder({
  questions,
  ruleForm,
  setRuleForm,
  advancedJsonMode,
  setAdvancedJsonMode,
  existingRules = [],
  editingRuleId = null,
}) {
  const visualState = useMemo(() => {
    try {
      const parsed = JSON.parse(ruleForm.condition_ast_json || "{}");
      return parseAstToVisual(parsed);
    } catch {
      return null;
    }
  }, [ruleForm.condition_ast_json]);

  const parsedAst = useMemo(() => {
    try {
      return JSON.parse(ruleForm.condition_ast_json || "{}");
    } catch {
      return null;
    }
  }, [ruleForm.condition_ast_json]);

  const parsedEffect = useMemo(() => {
    try {
      return JSON.parse(ruleForm.action_payload_json || "{}");
    } catch {
      return {};
    }
  }, [ruleForm.action_payload_json]);

  const staticIssues = useMemo(
    () =>
      analyzeRuleGraphClient({
        candidateRule: parsedAst
          ? {
              rule_id: editingRuleId,
              rule_key: ruleForm.rule_key,
              rule_type: ruleForm.rule_type,
              condition_ast: parsedAst,
              effect_payload: parsedEffect,
            }
          : null,
        existingRules,
        questions,
      }),
    [parsedAst, parsedEffect, editingRuleId, ruleForm.rule_key, ruleForm.rule_type, existingRules, questions],
  );

  const updateVisual = (nextVisual) => {
    const ast = buildAstFromVisual(nextVisual);
    setRuleForm((f) => ({
      ...f,
      condition_ast_json: JSON.stringify(ast, null, 2),
    }));
  };

  const updateEffectField = (key, value) => {
    const next = { ...parsedEffect };
    if (value === "" || value === undefined) delete next[key];
    else next[key] = value;
    setRuleForm((f) => ({
      ...f,
      action_payload_json: JSON.stringify(next, null, 2),
    }));
  };

  return (
    <Stack spacing={1.5}>
      <Stack direction="row" justifyContent="space-between" alignItems="center">
        <Typography variant="subtitle2">
          سازنده گرافیکی قانون (بدون نیاز به کدنویسی)
        </Typography>
        <Button
          size="small"
          variant={advancedJsonMode ? "contained" : "outlined"}
          onClick={() => setAdvancedJsonMode((v) => !v)}
        >
          {advancedJsonMode ? "بازگشت به حالت گرافیکی" : "حالت پیشرفته (JSON)"}
        </Button>
      </Stack>

      {!advancedJsonMode && visualState ? (
        <Paper variant="outlined" sx={{ p: 1.5, bgcolor: "action.hover" }}>
          <Stack spacing={1}>
            <TextField
              select
              size="small"
              label="منطق ترکیب شرط‌ها"
              value={visualState.combinator}
              onChange={(e) =>
                updateVisual({ ...visualState, combinator: e.target.value })
              }
            >
              <MenuItem value="AND">همه شرط‌ها برقرار باشد (AND)</MenuItem>
              <MenuItem value="OR">حداقل یکی از شرط‌ها برقرار باشد (OR)</MenuItem>
            </TextField>

            {visualState.conditions.map((cond, idx) => (
              <Stack
                key={idx}
                direction={{ xs: "column", sm: "row" }}
                spacing={1}
                alignItems="center"
              >
                <TextField
                  select
                  size="small"
                  label="کلید سوال مرجع"
                  sx={{ minWidth: 160, flex: 1 }}
                  value={cond.field}
                  onChange={(e) =>
                    updateVisual({
                      ...visualState,
                      conditions: visualState.conditions.map((c, i) =>
                        i === idx ? { ...c, field: e.target.value } : c,
                      ),
                    })
                  }
                >
                  {(questions || []).map((q) => (
                    <MenuItem key={q.question_id || q.question_key} value={q.question_key}>
                      {q.label_fa} ({q.question_key})
                    </MenuItem>
                  ))}
                  {!(questions || []).some((q) => q.question_key === cond.field) && cond.field && (
                    <MenuItem value={cond.field}>{cond.field}</MenuItem>
                  )}
                </TextField>
                <TextField
                  select
                  size="small"
                  label="عملگر"
                  sx={{ minWidth: 150 }}
                  value={cond.op}
                  onChange={(e) =>
                    updateVisual({
                      ...visualState,
                      conditions: visualState.conditions.map((c, i) =>
                        i === idx ? { ...c, op: e.target.value } : c,
                      ),
                    })
                  }
                >
                  {LEAF_OPERATORS.map((op) => (
                    <MenuItem key={op.value} value={op.value}>
                      {op.label}
                    </MenuItem>
                  ))}
                </TextField>
                {cond.op !== "IS_ANSWERED" && (
                  <TextField
                    size="small"
                    label={
                      cond.op === "IN" || cond.op === "NOT_IN"
                        ? "مقادیر (با کاما)"
                        : "مقدار مقایسه"
                    }
                    sx={{ minWidth: 130, flex: 1 }}
                    value={cond.valueText}
                    onChange={(e) =>
                      updateVisual({
                        ...visualState,
                        conditions: visualState.conditions.map((c, i) =>
                          i === idx ? { ...c, valueText: e.target.value } : c,
                        ),
                      })
                    }
                  />
                )}
                {visualState.conditions.length > 1 && (
                  <Button
                    size="small"
                    color="error"
                    onClick={() =>
                      updateVisual({
                        ...visualState,
                        conditions: visualState.conditions.filter((_, i) => i !== idx),
                      })
                    }
                  >
                    حذف
                  </Button>
                )}
              </Stack>
            ))}

            <Button
              size="small"
              variant="outlined"
              onClick={() =>
                updateVisual({
                  ...visualState,
                  conditions: [
                    ...visualState.conditions,
                    {
                      field: questions?.[0]?.question_key || "sample_symptom",
                      op: "EQ",
                      valueText: "",
                    },
                  ],
                })
              }
            >
              + افزودن شرط جدید
            </Button>

            <Divider sx={{ my: 0.5 }} />
            <Typography variant="caption" color="text.secondary">
              خروجی ساختاریافته اقدام قانون:
            </Typography>
            <Stack direction={{ xs: "column", sm: "row" }} spacing={1}>
              <TextField
                select
                size="small"
                label="شدت پیام / هشدار"
                sx={{ minWidth: 130 }}
                value={parsedEffect.severity || "high"}
                onChange={(e) => updateEffectField("severity", e.target.value)}
              >
                <MenuItem value="low">پایین</MenuItem>
                <MenuItem value="medium">متوسط</MenuItem>
                <MenuItem value="high">بالا</MenuItem>
                <MenuItem value="critical">بحرانی / اورژانسی</MenuItem>
              </TextField>
              <TextField
                size="small"
                label="پیام فارسی خروجی"
                fullWidth
                value={parsedEffect.message_fa || parsedEffect.notice_fa || ""}
                onChange={(e) => updateEffectField("message_fa", e.target.value)}
              />
            </Stack>
            {ruleForm.rule_type === "DOCUMENT_REQUIREMENT" && (
              <TextField
                size="small"
                label="نوع مدرک الزامی (مثلاً lab_report یا prescription_image)"
                value={parsedEffect.document_type || ""}
                onChange={(e) => updateEffectField("document_type", e.target.value)}
              />
            )}
            {(ruleForm.rule_type === "VISIBILITY" || ruleForm.rule_type === "REQUIRED_OVERRIDE") && (
              <Stack direction={{ xs: "column", sm: "row" }} spacing={1}>
                <TextField
                  select
                  size="small"
                  label="سوال هدف قانون"
                  sx={{ minWidth: 180, flex: 1 }}
                  value={parsedEffect.target_question_id || ""}
                  onChange={(e) => updateEffectField("target_question_id", e.target.value)}
                >
                  <MenuItem value="">انتخاب سوال هدف</MenuItem>
                  {(questions || []).map((q) => (
                    <MenuItem key={q.question_id} value={q.question_id}>
                      {q.label_fa} ({q.question_key})
                    </MenuItem>
                  ))}
                </TextField>
                {ruleForm.rule_type === "VISIBILITY" ? (
                  <TextField
                    select
                    size="small"
                    label="وضعیت نمایش"
                    sx={{ minWidth: 140 }}
                    value={parsedEffect.visible === false ? "false" : "true"}
                    onChange={(e) => updateEffectField("visible", e.target.value === "true")}
                  >
                    <MenuItem value="true">نمایش سوال (visible: true)</MenuItem>
                    <MenuItem value="false">مخفی‌سازی سوال (visible: false)</MenuItem>
                  </TextField>
                ) : (
                  <TextField
                    select
                    size="small"
                    label="وضعیت اجباری"
                    sx={{ minWidth: 140 }}
                    value={parsedEffect.required === false ? "false" : "true"}
                    onChange={(e) => updateEffectField("required", e.target.value === "true")}
                  >
                    <MenuItem value="true">اجباری شود (required: true)</MenuItem>
                    <MenuItem value="false">اختیاری شود (required: false)</MenuItem>
                  </TextField>
                )}
              </Stack>
            )}
          </Stack>
        </Paper>
      ) : (
        <Alert severity="info">
          {!visualState && !advancedJsonMode
            ? "این قانون از ساختار تو در توی پیشرفته استفاده می‌کند؛ نمایش به حالت JSON فعال است."
            : "حالت ویرایش مستقیم AST/Payload JSON فعال است."}
        </Alert>
      )}
      {(staticIssues.circular_dependencies.length > 0 || staticIssues.conflicts.length > 0) && (
        <Alert severity="error" data-testid="rule-static-error">
          {staticIssues.circular_dependencies.length > 0 && (
            <div>
              وابستگی چرخه‌ای در قوانین شناسایی شد: {staticIssues.circular_dependencies.join(" ، ")}
            </div>
          )}
          {staticIssues.conflicts.length > 0 && (
            <div>
              تعارض مستقیم با قوانین موجود ({staticIssues.conflicts.join(" ، ")}) شناسایی شد.
            </div>
          )}
        </Alert>
      )}
    </Stack>
  );
}

export function PatientIntakePreviewDialog({ open, onClose, questionnaire, questionsById }) {
  const [previewAnswers, setPreviewAnswers] = useState({});

  const items = useMemo(() => {
    const raw = questionnaire?.items || [];
    return [...raw].sort((a, b) => Number(a.sort_order) - Number(b.sort_order));
  }, [questionnaire]);

  const updateAnswer = (qKey, next) => {
    setPreviewAnswers((prev) => ({ ...prev, [qKey]: next }));
  };

  return (
    <Dialog open={open} onClose={onClose} fullWidth maxWidth="md" dir="rtl">
      <DialogTitle>
        پیش‌نمایش نمای بیمار: {questionnaire?.title_fa || "پرسشنامه بدون عنوان"}
      </DialogTitle>
      <DialogContent dividers>
        <Alert severity="info" sx={{ mb: 2 }}>
          این شبیه‌سازی تمام قوانین نمایش شرطی، گزینه‌های «نمی‌دانم / هیچ‌کدام / عدم تمایل» و ترتیب واقعی سوالات را پیش از انتشار بررسی می‌کند.
        </Alert>
        <Stack spacing={2}>
          {items.length === 0 && (
            <Alert severity="warning">هنوز هیچ سوالی به این پرسشنامه اضافه نشده است.</Alert>
          )}
          {items.map((item, idx) => {
            const q = questionsById.get(item.question_id) || item.question || {};
            const qKey = item.question_key || q.question_key || item.question_id;
            let visRule = null;
            try {
              if (item.visibility_rule_text?.trim()) {
                visRule = JSON.parse(item.visibility_rule_text);
              } else if (item.visibility_rule) {
                visRule = item.visibility_rule;
              }
            } catch {
              visRule = null;
            }
            const visible = visRule ? evalPreviewCondition(visRule, previewAnswers) : true;
            const current = previewAnswers[qKey] || { answer_status: "NOT_ANSWERED", value: "" };

            return (
              <Paper
                key={item.question_id}
                variant="outlined"
                sx={{ p: 1.5, opacity: visible ? 1 : 0.45 }}
              >
                <Stack spacing={1}>
                  <Stack direction="row" justifyContent="space-between" alignItems="center">
                    <Typography variant="subtitle2">
                      {idx + 1}. {q.label_fa || item.label_fa || qKey}{" "}
                      {item.required && <Chip size="small" color="error" label="اجباری" />}
                    </Typography>
                    <Chip
                      size="small"
                      color={visible ? "success" : "default"}
                      label={visible ? `نمایش در بخش ${item.section_key}` : "مخفی با قانون شرطی"}
                    />
                  </Stack>

                  {visible && (
                    <>
                      {q.question_type === "BOOLEAN" ? (
                        <RadioGroup
                          row
                          value={
                            current.answer_status === "ANSWERED"
                              ? String(current.value)
                              : ""
                          }
                          onChange={(e) =>
                            updateAnswer(qKey, {
                              answer_status: "ANSWERED",
                              value: e.target.value === "true",
                            })
                          }
                        >
                          <FormControlLabel value="true" control={<Radio size="small" />} label="بله" />
                          <FormControlLabel value="false" control={<Radio size="small" />} label="خیر" />
                        </RadioGroup>
                      ) : Array.isArray(q.options) && q.options.length > 0 ? (
                        <Stack direction="row" spacing={1} flexWrap="wrap" gap={0.5}>
                          {q.options.map((opt) => {
                            const selected =
                              current.answer_status === "ANSWERED" &&
                              (Array.isArray(current.value)
                                ? current.value.includes(opt.key)
                                : current.value === opt.key);
                            return (
                              <Chip
                                key={opt.key}
                                label={opt.label_fa || opt.key}
                                color={selected ? "primary" : "default"}
                                onClick={() => {
                                  if (q.question_type === "MULTI_SELECT") {
                                    const arr = Array.isArray(current.value) ? current.value : [];
                                    const next = arr.includes(opt.key)
                                      ? arr.filter((x) => x !== opt.key)
                                      : [...arr, opt.key];
                                    updateAnswer(qKey, { answer_status: "ANSWERED", value: next });
                                  } else {
                                    updateAnswer(qKey, { answer_status: "ANSWERED", value: opt.key });
                                  }
                                }}
                              />
                            );
                          })}
                        </Stack>
                      ) : q.question_type === "FILE_DOCUMENT_REFERENCE" ? (
                        <TextField
                          size="small"
                          label="مرجع فایل / مدرک بالینی نمونه (شناسه یا نوع مدرک)"
                          placeholder="مثلاً lab_report: doc-1"
                          value={
                            current.answer_status === "ANSWERED"
                              ? typeof current.value === "object"
                                ? JSON.stringify(current.value)
                                : (current.value ?? "")
                              : ""
                          }
                          onChange={(e) =>
                            updateAnswer(qKey, {
                              answer_status: "ANSWERED",
                              value: e.target.value,
                            })
                          }
                        />
                      ) : (
                        <TextField
                          size="small"
                          type={
                            q.question_type === "NUMBER" || q.question_type === "SCALE"
                              ? "number"
                              : q.question_type === "DATETIME"
                                ? "datetime-local"
                                : q.question_type === "DATE"
                                  ? "date"
                                  : "text"
                          }
                          label={
                            q.question_type === "DURATION"
                              ? "مدت زمان (مثلاً 3 days یا 45m)"
                              : "پاسخ نمونه بیمار"
                          }
                          InputLabelProps={
                            q.question_type === "DATE" || q.question_type === "DATETIME"
                              ? { shrink: true }
                              : undefined
                          }
                          value={current.answer_status === "ANSWERED" ? (current.value ?? "") : ""}
                          onChange={(e) =>
                            updateAnswer(qKey, {
                              answer_status: "ANSWERED",
                              value:
                                q.question_type === "NUMBER" || q.question_type === "SCALE"
                                  ? Number(e.target.value)
                                  : e.target.value,
                            })
                          }
                        />
                      )}

                      <Stack direction="row" spacing={1} flexWrap="wrap">
                        {q.special_options?.unknown !== false && (
                          <Button
                            size="small"
                            variant={current.answer_status === "UNKNOWN" ? "contained" : "text"}
                            onClick={() => updateAnswer(qKey, { answer_status: "UNKNOWN", value: null })}
                          >
                            نمی‌دانم
                          </Button>
                        )}
                        {q.special_options?.none_of_the_above && (
                          <Button
                            size="small"
                            variant={current.answer_status === "NONE_OF_THE_ABOVE" ? "contained" : "text"}
                            onClick={() =>
                              updateAnswer(qKey, { answer_status: "NONE_OF_THE_ABOVE", value: null })
                            }
                          >
                            هیچ‌کدام
                          </Button>
                        )}
                        {q.special_options?.declined && (
                          <Button
                            size="small"
                            variant={current.answer_status === "DECLINED" ? "contained" : "text"}
                            onClick={() => updateAnswer(qKey, { answer_status: "DECLINED", value: null })}
                          >
                            ترجیح می‌دهم پاسخ ندهم
                          </Button>
                        )}
                      </Stack>
                    </>
                  )}
                </Stack>
              </Paper>
            );
          })}
        </Stack>
      </DialogContent>
      <DialogActions>
        <Button onClick={() => setPreviewAnswers({})}>پاک‌کردن پاسخ‌های شبیه‌سازی</Button>
        <Button variant="contained" onClick={onClose}>
          بستن پیش‌نمایش
        </Button>
      </DialogActions>
    </Dialog>
  );
}

export function GovernanceApprovalDashboard({
  overview,
  canPublish,
  statusLabels,
  onPublish,
  onJumpToTab,
}) {
  const counts = overview?.counts || {};
  const buckets = [
    { key: "pending_review", title: "در انتظار بررسی و تأیید بالینی", color: "warning", rows: overview?.pending_review || [] },
    { key: "approved_not_published", title: "تأییدشده آماده انتشار", color: "success", rows: overview?.approved_not_published || [] },
    { key: "changes_requested", title: "نیازمند اصلاح", color: "info", rows: overview?.changes_requested || [] },
    { key: "suspended", title: "معلق‌شده", color: "error", rows: overview?.suspended || [] },
    { key: "deprecated", title: "منسوخ‌شده", color: "default", rows: overview?.deprecated || [] },
  ];

  return (
    <Stack spacing={2}>
      <Stack direction="row" spacing={1} flexWrap="wrap" gap={1}>
        <Chip color="warning" label={`در انتظار تأیید: ${counts.pending_review ?? 0}`} />
        <Chip color="success" label={`تأییدشده منتشرنشده: ${counts.approved_not_published ?? 0}`} />
        <Chip color="primary" label={`منتشرشده فعال: ${counts.published ?? 0}`} />
        <Chip color="error" label={`معلق: ${counts.suspended ?? 0}`} />
        <Chip label={`منسوخ: ${counts.deprecated ?? 0}`} />
        <Chip label={`بایگانی: ${counts.archived ?? 0}`} />
      </Stack>

      {buckets.map((bucket) => (
        <Paper key={bucket.key} variant="outlined" sx={{ p: 1.5 }}>
          <Typography variant="subtitle1" fontWeight={700} gutterBottom>
            {bucket.title} ({bucket.rows.length})
          </Typography>
          {bucket.rows.length === 0 ? (
            <Typography variant="body2" color="text.secondary">
              موردی در این صف وجود ندارد.
            </Typography>
          ) : (
            <TableContainer>
              <Table size="small">
                <TableHead>
                  <TableRow>
                    <TableCell>نوع</TableCell>
                    <TableCell>کلید</TableCell>
                    <TableCell>عنوان</TableCell>
                    <TableCell>نسخه</TableCell>
                    <TableCell>وضعیت</TableCell>
                    <TableCell>اقدام</TableCell>
                  </TableRow>
                </TableHead>
                <TableBody>
                  {bucket.rows.map((item) => (
                    <TableRow key={`${item.entity_type}:${item.entity_id}`}>
                      <TableCell>{item.entity_type}</TableCell>
                      <TableCell>{item.entity_key}</TableCell>
                      <TableCell>{item.title_fa}</TableCell>
                      <TableCell>v{item.version}</TableCell>
                      <TableCell>
                        <Chip
                          size="small"
                          color={bucket.color}
                          label={statusLabels[item.governance_status] || item.governance_status}
                        />
                      </TableCell>
                      <TableCell>
                        <Stack direction="row" spacing={0.5}>
                          {canPublish && item.governance_status === "APPROVED" && (
                            <Button
                              size="small"
                              variant="contained"
                              onClick={() => onPublish(item.entity_type, item.entity_id)}
                            >
                              انتشار فوری
                            </Button>
                          )}
                          <Button size="small" onClick={() => onJumpToTab(item.entity_type)}>
                            مشاهده در بخش مربوط
                          </Button>
                        </Stack>
                      </TableCell>
                    </TableRow>
                  ))}
                </TableBody>
              </Table>
            </TableContainer>
          )}
        </Paper>
      ))}
    </Stack>
  );
}
