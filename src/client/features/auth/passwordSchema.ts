import { z } from "zod";
import {
  HOSTED_PASSWORD_MAX_LENGTH,
  HOSTED_PASSWORD_MIN_LENGTH,
} from "@/lib/auth-options";

export function createPasswordSchema(
  translate: (english: string, chinese: string) => string,
) {
  return z
    .string()
    .min(
      HOSTED_PASSWORD_MIN_LENGTH,
      translate(
        `Password must be at least ${HOSTED_PASSWORD_MIN_LENGTH} characters.`,
        `密码至少需要 ${HOSTED_PASSWORD_MIN_LENGTH} 个字符。`,
      ),
    )
    .max(
      HOSTED_PASSWORD_MAX_LENGTH,
      translate(
        `Password must be at most ${HOSTED_PASSWORD_MAX_LENGTH} characters.`,
        `密码不能超过 ${HOSTED_PASSWORD_MAX_LENGTH} 个字符。`,
      ),
    );
}
