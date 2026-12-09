import { z } from "zod";
import {
  HOSTED_PASSWORD_MAX_LENGTH,
  HOSTED_PASSWORD_MIN_LENGTH,
} from "@/lib/auth-options";

export const AUTH_VALIDATION = {
  email: ["Enter a valid email address.", "请输入有效的邮箱地址。"],
  password: ["Enter your password.", "请输入密码。"],
  minimumLength: [
    `Password must be at least ${HOSTED_PASSWORD_MIN_LENGTH} characters.`,
    `密码至少需要 ${HOSTED_PASSWORD_MIN_LENGTH} 个字符。`,
  ],
  maximumLength: [
    `Password must be at most ${HOSTED_PASSWORD_MAX_LENGTH} characters.`,
    `密码不能超过 ${HOSTED_PASSWORD_MAX_LENGTH} 个字符。`,
  ],
  passwordMismatch: ["Passwords do not match.", "两次输入的密码不一致。"],
} as const;

export const passwordSchema = z
  .string()
  .min(HOSTED_PASSWORD_MIN_LENGTH, AUTH_VALIDATION.minimumLength[0])
  .max(HOSTED_PASSWORD_MAX_LENGTH, AUTH_VALIDATION.maximumLength[0]);

export const signUpSchema = z
  .object({
    email: z.string().trim().email(AUTH_VALIDATION.email[0]),
    password: passwordSchema,
    confirmPassword: z.string(),
  })
  .refine((value) => value.password === value.confirmPassword, {
    message: AUTH_VALIDATION.passwordMismatch[0],
    path: ["confirmPassword"],
  });

// Form validation errors survive a locale change; translate the retained value
// at render time so switching languages needs no new submission.
export function formatAuthValidationMessage(
  message: string,
  translate: (english: string, chinese: string) => string,
): string {
  const known = Object.values(AUTH_VALIDATION).find(
    ([english]) => english === message,
  );
  return known ? translate(known[0], known[1]) : message;
}
