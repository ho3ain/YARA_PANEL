/**
 * authErrors — the ONE place login/register failures become Persian UX.
 *
 * The mapping switches on the envelope's stable code/status (never on raw
 * backend strings), mirrors the backend contract:
 *   AUTH.INVALID_CREDENTIALS / generic 401 → one secure message (login)
 *   AUTH.ACCOUNT_SUSPENDED                 → suspension message (OPS-010)
 *   AUTH.DUPLICATE_ACCOUNT                 → combined email/phone message
 *   AUTH.* validation codes in details.validation_errors → field-level
 *   429 / 5xx / no-response each get their own honest message.
 */
import { describeAuthError, AUTH_MESSAGES } from "./authErrors";

const envelope = (overrides) => ({
  code: null,
  status: null,
  message: "",
  details: undefined,
  correlation_id: "req-1",
  path: "/auth/login",
  raw: {},
  ...overrides,
});

describe("describeAuthError — login", () => {
  it("renders ONE secure generic message for invalid credentials (code-based)", () => {
    const res = describeAuthError(
      envelope({ code: "AUTH.INVALID_CREDENTIALS", status: 401, message: "Invalid email or password" }),
      "login",
    );
    expect(res).toMatchObject({ field: null, message: AUTH_MESSAGES.invalidCredentials });
  });

  it("never leaks the raw server message for an unknown 401 on login", () => {
    const res = describeAuthError(
      envelope({ code: "UNAUTHORIZED", status: 401, message: "weird internal text" }),
      "login",
    );
    expect(res.message).toBe(AUTH_MESSAGES.invalidCredentials);
    expect(res.message).not.toContain("weird");
  });

  it("maps suspension through the stable code only", () => {
    const res = describeAuthError(
      envelope({ code: "AUTH.ACCOUNT_SUSPENDED", status: 401, message: "Account is suspended" }),
      "login",
    );
    expect(res).toMatchObject({ field: null, message: AUTH_MESSAGES.accountSuspended });
  });

  it("maps a Panel role denial to a specific Persian message without rendering server text", () => {
    const res = describeAuthError(
      envelope({
        code: "AUTH.PANEL_ROLE_NOT_ALLOWED",
        status: 403,
        message: "This account is not allowed to access the operations panel",
      }),
      "login",
    );
    expect(res).toMatchObject({
      field: null,
      message: AUTH_MESSAGES.panelRoleNotAllowed,
    });
    expect(res.message).not.toContain("operations panel");
  });

  it("maps 429, 500 and network failures distinctly", () => {
    expect(describeAuthError(envelope({ status: 429 }), "login").message)
      .toBe(AUTH_MESSAGES.rateLimited);
    expect(describeAuthError(envelope({ status: 500, message: "SQL error near token" }), "login").message)
      .toBe(AUTH_MESSAGES.serverError);
    // No HTTP status at all (axios network error / timeout).
    expect(describeAuthError(new Error("Network Error"), "login").message)
      .toBe(AUTH_MESSAGES.networkError);
  });

  it("accepts a raw axios-shaped error and still maps by status", () => {
    const axiosLike = {
      response: {
        status: 401,
        data: { code: "AUTH.INVALID_CREDENTIALS", message: "Invalid email or password" },
      },
    };
    expect(describeAuthError(axiosLike, "login").message).toBe(AUTH_MESSAGES.invalidCredentials);
  });

  it("maps DTO validation errors to their fields", () => {
    const res = describeAuthError(
      envelope({
        status: 400,
        code: "VALIDATION_FAILED",
        details: { validation_errors: ["AUTH.PASSWORD_MIN_LENGTH"] },
      }),
      "login",
    );
    expect(res.field).toBe("password");
    expect(res.message).toContain("۸ کاراکتر");
  });

  it("maps the codeless @IsEmail failure to the email field", () => {
    const res = describeAuthError(
      envelope({
        status: 400,
        code: "VALIDATION_FAILED",
        details: { validation_errors: ["email must be an email"] },
      }),
      "login",
    );
    expect(res).toMatchObject({ field: "email", message: "فرمت ایمیل صحیح نیست." });
  });
});

describe("describeAuthError — register", () => {
  it("maps duplicate accounts to the combined (non-oracle) Persian message", () => {
    const res = describeAuthError(
      envelope({ code: "AUTH.DUPLICATE_ACCOUNT", status: 401, message: "Email or phone number already in use" }),
      "register",
    );
    expect(res).toMatchObject({ field: null, message: AUTH_MESSAGES.duplicateAccount });
    // The message must not claim to know WHICH of the two was taken.
    expect(res.message).toContain("ایمیل یا شمارهٔ موبایل");
  });

  it("never claims a duplicate for an unknown 401 on register", () => {
    const res = describeAuthError(
      envelope({ code: "UNAUTHORIZED", status: 401, message: "something else" }),
      "register",
    );
    expect(res.message).toBe(AUTH_MESSAGES.registerFailed);
  });

  it("maps phone-required and every password rule code to its field", () => {
    const cases = [
      ["AUTH.PHONE_REQUIRED", "phone_number", "شمارهٔ موبایل را وارد کنید."],
      ["AUTH.PASSWORD_REQUIRED", "password", "رمز عبور را وارد کنید."],
      ["AUTH.PASSWORD_UPPERCASE_REQUIRED", "password", "حرف بزرگ"],
      ["AUTH.PASSWORD_LOWERCASE_REQUIRED", "password", "حرف کوچک"],
      ["AUTH.PASSWORD_DIGIT_REQUIRED", "password", "عدد"],
      ["AUTH.PASSWORD_SPECIAL_REQUIRED", "password", "کاراکتر ویژه"],
    ];

    for (const [code, field, fragment] of cases) {
      const res = describeAuthError(
        envelope({ status: 400, details: { validation_errors: [code] } }),
        "register",
      );
      expect(res.field).toBe(field);
      expect(res.message).toContain(fragment);
    }
  });

  it("keeps the correlation id available for diagnostics", () => {
    const res = describeAuthError(
      envelope({ code: "AUTH.INVALID_CREDENTIALS", status: 401, correlation_id: "req-xyz" }),
      "login",
    );
    expect(res.correlationId).toBe("req-xyz");
  });
});
