/**
 * Password rules — the SINGLE SOURCE OF TRUTH for the panel, mirroring the
 * backend RegisterDto exactly (`src/modules/auth/dtos/register.dto.ts`).
 *
 * Backend is the security authority; these rules only mirror it for UX so a
 * user sees before submit what the server will enforce. Do NOT add a rule
 * here that the backend does not enforce, and do NOT drop one it does:
 *   - MinLength(8)                    → AUTH.PASSWORD_MIN_LENGTH
 *   - Matches(/[A-Z]/)                → AUTH.PASSWORD_UPPERCASE_REQUIRED
 *   - Matches(/[a-z]/)                → AUTH.PASSWORD_LOWERCASE_REQUIRED
 *   - Matches(/[0-9]/)                → AUTH.PASSWORD_DIGIT_REQUIRED
 *   - Matches(/[\W_]/)                → AUTH.PASSWORD_SPECIAL_REQUIRED
 */
export const PASSWORD_RULES = [
  {
    id: "length",
    label: "حداقل ۸ کاراکتر",
    test: (pw) => pw.length >= 8,
  },
  {
    id: "upperCase",
    label: "حداقل یک حرف بزرگ انگلیسی",
    test: (pw) => /[A-Z]/.test(pw),
  },
  {
    id: "lowerCase",
    label: "حداقل یک حرف کوچک انگلیسی",
    test: (pw) => /[a-z]/.test(pw),
  },
  {
    id: "number",
    label: "حداقل یک عدد",
    test: (pw) => /[0-9]/.test(pw),
  },
  {
    id: "specialChar",
    label: "حداقل یک کاراکتر ویژه",
    test: (pw) => /[^A-Za-z0-9]/.test(pw),
  },
];

/** Evaluate every backend rule against a candidate password. */
export function evaluatePasswordRules(password) {
  const rules = {};
  for (const rule of PASSWORD_RULES) {
    rules[rule.id] = rule.test(password);
  }
  return rules;
}

/** How many of the backend rules the password satisfies. */
export function passedRuleCount(rules) {
  return Object.values(rules).filter(Boolean).length;
}

/**
 * Strength level — DETERMINISTIC and explainable, derived only from how many
 * of the 5 backend rules pass. It never claims a password is "secure" beyond
 * what the server actually enforces: 5/5 means "meets every YARA requirement",
 * nothing more.
 *
 *   0        → very weak
 *   1..2     → weak
 *   3        → medium
 *   4        → good
 *   5        → strong (all backend rules satisfied)
 */
/**
 * `color` is an MUI theme palette path, not a literal: the meter and its
 * caption resolve through the design-system theme, so they stay readable in
 * light and dark modes and can never drift from the shared semantic pairs.
 */
export const STRENGTH_LEVELS = [
  { min: 5, key: "strong", label: "قوی", color: "success.main" },
  { min: 4, key: "good", label: "خوب", color: "success.main" },
  { min: 3, key: "medium", label: "متوسط", color: "warning.main" },
  { min: 1, key: "weak", label: "ضعیف", color: "error.main" },
  { min: 0, key: "veryWeak", label: "بسیار ضعیف", color: "error.main" },
];

export function strengthFromCount(passed) {
  return STRENGTH_LEVELS.find((level) => passed >= level.min) ?? STRENGTH_LEVELS[STRENGTH_LEVELS.length - 1];
}

/**
 * Backward-compatible API (used by RegisterForm and older tests): returns
 * { rules, strength } where strength is the coarse English label.
 */
export const validatePassword = (password) => {
  const rules = evaluatePasswordRules(password);
  const passed = passedRuleCount(rules);

  let strength = "Weak";
  if (passed >= 5) strength = "Strong";
  else if (passed >= 3) strength = "Medium";

  return { rules, strength, passed, total: PASSWORD_RULES.length };
};

/** Full assessment used by the Register UX. */
export function assessPassword(password) {
  const rules = evaluatePasswordRules(password);
  const passed = passedRuleCount(rules);
  const level = strengthFromCount(passed);
  const allSatisfied = passed === PASSWORD_RULES.length;

  return { rules, passed, total: PASSWORD_RULES.length, level, allSatisfied };
}
