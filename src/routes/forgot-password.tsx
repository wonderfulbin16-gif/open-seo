import { Link, createFileRoute } from "@tanstack/react-router";
import { useAppForm } from "@/client/components/form/useAppForm";
import {
  AUTH_VALIDATION,
  formatAuthValidationMessage,
} from "@/client/features/auth/passwordSchema";
import { Btn } from "@/client/components/optic";
import {
  AuthPageCard,
  AuthPageShell,
  authRedirectSearchSchema,
} from "@/client/features/auth/AuthPage";
import { Note } from "@/client/features/settings/optic/layout";
import { getFormError } from "@/client/lib/forms";
import { useLocale } from "@/client/lib/locale";
import { authClient } from "@/lib/auth-client";
import { isHostedClientAuthMode, usesBetterAuthClient } from "@/lib/auth-mode";
import { getSignInSearch, normalizeAuthRedirect } from "@/lib/auth-redirect";
import { z } from "zod";
import { pageHead } from "@/client/lib/pageHead";

const forgotPasswordSchema = z.object({
  email: z.string().trim().email(AUTH_VALIDATION.email[0]),
});

export const Route = createFileRoute("/forgot-password")({
  head: () => pageHead("Forgot password"),
  validateSearch: authRedirectSearchSchema,
  component: ForgotPasswordPage,
});

function ForgotPasswordPage() {
  const { t } = useLocale();
  const formatError = (message: string) =>
    formatAuthValidationMessage(message, t);
  const search = Route.useSearch();
  const redirectTo = normalizeAuthRedirect(search.redirect);
  const isHostedMode = isHostedClientAuthMode();
  // Self-hosted accounts have no email transport; the operator resets
  // passwords with the admin command.
  const isOperatorReset = !isHostedMode && usesBetterAuthClient();

  const form = useAppForm({
    defaultValues: {
      email: "",
    },
    validators: {
      onSubmit: forgotPasswordSchema,
    },
    onSubmit: async ({ formApi, value }) => {
      try {
        const redirectUrl = new URL("/reset-password", window.location.origin);
        if (redirectTo !== "/")
          redirectUrl.searchParams.set("redirect", redirectTo);
        const result = await authClient.requestPasswordReset({
          email: value.email.trim(),
          redirectTo: redirectUrl.toString(),
        });

        if (result.error) {
          formApi.setErrorMap({
            onSubmit: {
              form:
                result.error.message ||
                t(
                  "We couldn't send the reset email.",
                  "无法发送密码重置邮件。",
                ),
              fields: {},
            },
          });
          return;
        }
      } catch {
        formApi.setErrorMap({
          onSubmit: {
            form: t(
              "We couldn't send the reset email right now. Please try again.",
              "暂时无法发送密码重置邮件，请重试。",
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
          isSuccess: state.isSubmitSuccessful && !state.errorMap.onSubmit,
          submittedEmail: state.values.email,
          submitError: state.errorMap.onSubmit,
          isSubmitting: state.isSubmitting,
        })}
      >
        {({ isSuccess, submittedEmail, submitError, isSubmitting }) => {
          const errorMessage = getFormError(submitError);

          return (
            <AuthPageCard
              title={
                isSuccess
                  ? t("Check your email", "查收邮件")
                  : t("Forgot password", "忘记密码")
              }
              helperText={
                isSuccess
                  ? undefined
                  : isHostedMode
                    ? t(
                        "Enter your email and we'll send you a password reset link.",
                        "请输入邮箱地址，我们会向你发送密码重置链接。",
                      )
                    : isOperatorReset
                      ? t(
                          "Ask your server administrator to reset your password.",
                          "请联系服务器管理员重置密码。",
                        )
                      : t(
                          "Password reset isn't available right now.",
                          "暂时无法重置密码。",
                        )
              }
              footer={
                <p>
                  <Link
                    to="/sign-in"
                    search={getSignInSearch(redirectTo)}
                    className="o-auth-link o-auth-link-quiet"
                  >
                    {t("Back to sign in", "返回登录")}
                  </Link>
                </p>
              }
            >
              {isSuccess ? (
                <Note tone="ok">
                  {t(
                    `If an account exists for ${submittedEmail}, you'll receive password reset instructions shortly. Don't see it? Check your spam folder.`,
                    `如果 ${submittedEmail} 已注册，你很快就会收到密码重置邮件。若未收到，请检查垃圾邮件文件夹。`,
                  )}
                </Note>
              ) : (
                <form.AppForm>
                  <form.Form className="space-y-4">
                    <form.AppField name="email">
                      {(field) => (
                        <field.TextField
                          formatError={formatError}
                          label={t("Email address", "邮箱地址")}
                          type="email"
                          placeholder={t("Email address...", "输入邮箱地址…")}
                          autoComplete="email"
                          disabled={!isHostedMode}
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
                      disabled={!isHostedMode}
                    >
                      {isSubmitting
                        ? t("Sending reset link...", "正在发送重置链接…")
                        : t("Send reset link", "发送重置链接")}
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
