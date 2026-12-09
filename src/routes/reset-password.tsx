import { Link, createFileRoute } from "@tanstack/react-router";
import { useAppForm } from "@/client/components/form/useAppForm";
import { cn } from "cn";
import { Btn, btnClass } from "@/client/components/optic";
import {
  AuthPageCard,
  AuthPageShell,
  authRedirectSearchSchema,
} from "@/client/features/auth/AuthPage";
import { Note } from "@/client/features/settings/optic/layout";
import {
  AUTH_VALIDATION,
  formatAuthValidationMessage,
  passwordSchema,
} from "@/client/features/auth/passwordSchema";
import { getFormError } from "@/client/lib/forms";
import { useLocale } from "@/client/lib/locale";
import { authClient } from "@/lib/auth-client";
import { isHostedClientAuthMode } from "@/lib/auth-mode";
import { getSignInSearch, normalizeAuthRedirect } from "@/lib/auth-redirect";
import { z } from "zod";
import { pageHead } from "@/client/lib/pageHead";

const resetPasswordSearchSchema = authRedirectSearchSchema.extend({
  error: z.string().optional(),
  token: z.string().optional(),
});

const resetPasswordSchema = z
  .object({
    password: passwordSchema,
    confirmPassword: z.string(),
  })
  .refine((value) => value.password === value.confirmPassword, {
    message: AUTH_VALIDATION.passwordMismatch[0],
    path: ["confirmPassword"],
  });

export const Route = createFileRoute("/reset-password")({
  head: () => pageHead("Reset password"),
  validateSearch: resetPasswordSearchSchema,
  component: ResetPasswordPage,
});

function getResetPasswordErrorMessage(
  error: string | undefined,
  t: ReturnType<typeof useLocale>["t"],
) {
  switch ((error ?? "").toLowerCase()) {
    case "invalid_token":
      return t(
        "This reset link is no longer valid. Request a new one to keep going.",
        "该重置链接已失效，请申请新链接后继续。",
      );
    case "token_expired":
      return t(
        "This reset link has expired. Request a new one to keep going.",
        "该重置链接已过期，请申请新链接后继续。",
      );
    default:
      return error
        ? t(
            "This reset link can't be used anymore. Request a new one and try again.",
            "该重置链接已无法使用，请申请新链接后重试。",
          )
        : null;
  }
}

function getResetPasswordPageCopy({
  isHostedMode,
  isComplete,
  routeError,
  hasToken,
  t,
}: {
  isHostedMode: boolean;
  isComplete: boolean;
  routeError: string | null;
  hasToken: boolean;
  t: ReturnType<typeof useLocale>["t"];
}) {
  if (!isHostedMode) {
    return {
      title: t("Reset password", "重置密码"),
      helperText: t(
        "Password reset isn't available right now.",
        "暂时无法重置密码。",
      ),
    };
  }

  if (isComplete) {
    return {
      title: t("Password updated", "密码已更新"),
      helperText: t(
        "Your password has been updated. Sign in with your new password.",
        "密码已更新，请使用新密码登录。",
      ),
    };
  }

  if (routeError || !hasToken) {
    return {
      title: t("Reset link expired", "重置链接已失效"),
      helperText:
        routeError ||
        t(
          "This reset link is no longer valid. Request a new one to keep going.",
          "该重置链接已失效，请申请新链接后继续。",
        ),
    };
  }

  return {
    title: t("Reset password", "重置密码"),
    helperText: t(
      "Choose a new password for your account.",
      "请为账号设置新密码。",
    ),
  };
}

function ResetPasswordPage() {
  const { t } = useLocale();
  const formatError = (message: string) =>
    formatAuthValidationMessage(message, t);
  const search = Route.useSearch();
  const redirectTo = normalizeAuthRedirect(search.redirect);
  const isHostedMode = isHostedClientAuthMode();
  const routeError = getResetPasswordErrorMessage(search.error, t);
  const token = search.token;
  const form = useAppForm({
    defaultValues: {
      password: "",
      confirmPassword: "",
    },
    validators: {
      onSubmit: resetPasswordSchema,
    },
    // The form only renders when the URL carries a token.
    onSubmit: async ({ formApi, value }) => {
      try {
        const result = await authClient.resetPassword({
          newPassword: value.password,
          token,
        });

        if (result.error) {
          formApi.setErrorMap({
            onSubmit: {
              form:
                result.error.code === "INVALID_TOKEN" || !result.error.message
                  ? t(
                      "This reset link is no longer valid. Request a new one and try again.",
                      "该重置链接已失效，请申请新链接后重试。",
                    )
                  : result.error.message,
              fields: {},
            },
          });
          return;
        }
      } catch {
        formApi.setErrorMap({
          onSubmit: {
            form: t(
              "We couldn't update your password right now. Please try again.",
              "暂时无法更新密码，请重试。",
            ),
            fields: {},
          },
        });
      }
    },
  });

  return (
    <AuthPageShell>
      <form.Subscribe
        selector={(state) => ({
          isComplete: state.isSubmitSuccessful && !state.errorMap.onSubmit,
          submitError: state.errorMap.onSubmit,
          isSubmitting: state.isSubmitting,
        })}
      >
        {({ isComplete, submitError, isSubmitting }) => {
          const errorMessage = getFormError(submitError);
          const pageCopy = getResetPasswordPageCopy({
            isHostedMode,
            isComplete,
            routeError,
            hasToken: !!token,
            t,
          });

          return (
            <AuthPageCard
              title={pageCopy.title}
              helperText={pageCopy.helperText}
              footer={
                isComplete ? undefined : (
                  <p>
                    <Link
                      to="/sign-in"
                      search={getSignInSearch(redirectTo)}
                      className="o-auth-link o-auth-link-quiet"
                    >
                      {t("Sign in", "登录")}
                    </Link>
                  </p>
                )
              }
            >
              {!isHostedMode ? null : isComplete ? (
                <Link
                  to="/sign-in"
                  search={getSignInSearch(redirectTo)}
                  className={cn(btnClass("secondary", "lg"), "w-full")}
                >
                  {t("Continue to sign in", "前往登录")}
                </Link>
              ) : routeError || !token ? (
                <Link
                  to="/forgot-password"
                  search={getSignInSearch(redirectTo)}
                  className={cn(btnClass("secondary", "lg"), "w-full")}
                >
                  {t("Request a new reset link", "申请新的重置链接")}
                </Link>
              ) : (
                <form.AppForm>
                  <form.Form className="space-y-4">
                    <form.AppField name="password">
                      {(field) => (
                        <field.TextField
                          formatError={formatError}
                          label={t("New password", "新密码")}
                          type="password"
                          placeholder={t("New password...", "输入新密码…")}
                          autoComplete="new-password"
                          required
                        />
                      )}
                    </form.AppField>
                    <form.AppField name="confirmPassword">
                      {(field) => (
                        <field.TextField
                          formatError={formatError}
                          label={t("Confirm new password", "确认新密码")}
                          type="password"
                          placeholder={t(
                            "Confirm new password...",
                            "再次输入新密码…",
                          )}
                          autoComplete="new-password"
                          required
                        />
                      )}
                    </form.AppField>

                    {errorMessage ? (
                      <Note tone="bad">{errorMessage}</Note>
                    ) : null}
                    <Btn
                      type="submit"
                      size="lg"
                      className="w-full"
                      pending={isSubmitting}
                    >
                      {isSubmitting
                        ? t("Updating password...", "正在更新密码…")
                        : t("Update password", "更新密码")}
                    </Btn>
                  </form.Form>
                </form.AppForm>
              )}
            </AuthPageCard>
          );
        }}
      </form.Subscribe>
    </AuthPageShell>
  );
}
