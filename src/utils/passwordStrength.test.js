/**
 * passwordStrength — the panel's mirror of RegisterDto's five rules.
 * The scoring must stay DETERMINISTIC and must never claim more than the
 * backend enforces: only 5/5 is "قوی" (meets every YARA requirement).
 */
import {
  PASSWORD_RULES,
  assessPassword,
  validatePassword,
} from "./passwordStrength";

describe("passwordStrength", () => {
  it("exposes exactly the five backend rules, in stable order", () => {
    expect(PASSWORD_RULES.map((r) => r.id)).toEqual([
      "length",
      "upperCase",
      "lowerCase",
      "number",
      "specialChar",
    ]);
  });

  it("assesses each rule independently and deterministically", () => {
    const empty = assessPassword("");
    expect(empty.passed).toBe(0);
    expect(empty.level.key).toBe("veryWeak");
    expect(empty.allSatisfied).toBe(false);

    const lowercaseOnly = assessPassword("abc");
    expect(lowercaseOnly.passed).toBe(1);
    expect(lowercaseOnly.level.key).toBe("weak");
    expect(lowercaseOnly.rules).toMatchObject({
      length: false,
      upperCase: false,
      lowerCase: true,
      number: false,
      specialChar: false,
    });

    const fourOfFive = assessPassword("Abcdef12"); // no special char
    expect(fourOfFive.passed).toBe(4);
    expect(fourOfFive.level.key).toBe("good");
    expect(fourOfFive.allSatisfied).toBe(false);

    const allFive = assessPassword("Abc123!@");
    expect(allFive.passed).toBe(5);
    expect(allFive.level.key).toBe("strong");
    expect(allFive.allSatisfied).toBe(true);
  });

  it("keeps the backward-compatible validatePassword shape", () => {
    const weak = validatePassword("abc");
    expect(weak.strength).toBe("Weak");
    expect(weak.rules.lowerCase).toBe(true);

    const strong = validatePassword("Abc123!@");
    expect(strong.strength).toBe("Strong");
    expect(strong.total).toBe(5);
  });
});
