import { describe, expect, it } from "vitest";
import { formatAuthValidationMessage, signUpSchema } from "./passwordSchema";

const english = (message: string) => message;
const chinese = (_message: string, translation: string) => translation;

describe("auth validation messages", () => {
  it("translates the same retained validation error after switching languages", () => {
    const result = signUpSchema.safeParse({
      email: "user@example.com",
      password: "password-one",
      confirmPassword: "password-two",
    });
    if (result.success)
      throw new Error("Mismatched passwords must be rejected");
    const storedMessage = result.error.issues[0].message;

    expect(formatAuthValidationMessage(storedMessage, chinese)).toBe(
      "两次输入的密码不一致。",
    );
    expect(formatAuthValidationMessage(storedMessage, english)).toBe(
      "Passwords do not match.",
    );
  });

  it("preserves other error messages", () => {
    const providerError = "The invitation has expired.";
    expect(formatAuthValidationMessage(providerError, chinese)).toBe(
      providerError,
    );
  });
});
