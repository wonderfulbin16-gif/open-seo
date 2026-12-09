import { useQuery } from "@tanstack/react-query";
import { Link, createFileRoute, useNavigate } from "@tanstack/react-router";
import { useEffect, useState } from "react";
import { useAppForm } from "@/client/components/form/useAppForm";
import {
  AUTH_VALIDATION,
  formatAuthValidationMessage,
} from "@/client/features/auth/passwordSchema";
import { Btn } from "@/client/components/optic";
import {
  AuthPageCard,
  AuthMethodChooser,
  TermsAgreementNotice,
  authRedirectSearchSchema,
  useAuthPageState,
} from "@/client/features/auth/AuthPage";
import { signUpStatusQueryOptions } from "@/client/features/auth/signUpStatus";
import { useSocialAuth } from "@/client/features/auth/useSocialAuth";
import { getFormError } from "@/client/lib/forms";
import { useLocale } from "@/client/lib/locale";
import { captureClientEvent } from "@/client/lib/posthog";
import { authClient } from "@/lib/auth-client";
import {
  getSignInSearch,
  getVerifyEmailSearch,
  toAuthCallbackURL,
} from "@/lib/auth-redirect";
import { asksForChatGptSignIn } from "@/shared/chatgpt-sign-in";
import { z } from "zod";
import { pageHead } from "@/client/lib/pageHead";

const CHATGPT_AUTO_STARTED_KEY = "chatgpt-sign-in-auto-started";

const signInSchema = z.object({
  email: z.string().trim().email(AUTH_VALIDATION.email[0]),
  password: z.string().min(1, AUTH_VALIDATION.password[0]),
});

export const Route = createFileRoute("/_auth/sign-in")({
  head: () => pageHead("Sign in"),
  validateSearch: authRedirectSearchSchema,
  component: SignInPage,
});

function SignInPage() {
  const { t } = useLocale();
  const formatError = (message: string) =>
    formatAuthValidationMessage(message, t);
  const search = Route.useSearch();
  const navigate = useNavigate();
  const {
    redirectTo,
    oauthQuery,
    isHostedMode,
    isBetterAuthMode,
    chatGptEnabled,
  } = useAuthPageState(search.redirect);
  const [showEmailForm, setShowEmailForm] = useState(false);
  // The standalone Docker edition has accounts but no Google sign-in and no
  // emailed password reset: go straight to the email form. Accounts come from
  // invitations, and a fresh installation has nobody to sign in, so its first
  // visitor is sent to create the admin account instead.
  const emailOnly = isBetterAuthMode && !isHostedMode;
  const emailFormVisible = showEmailForm || emailOnly;
  const google = useSocialAuth("google", { redirectTo });
  const chatGpt = useSocialAuth("chatgpt", { redirectTo });
  // Someone who chose "Continue with ChatGPT" in ChatGPT's connect window has
  // already picked how to sign in, so start it without another click. Once
  // per connection: coming back here (the browser's back button) shows the
  // buttons, so nobody is trapped bouncing to ChatGPT.
  useEffect(() => {
    if (!chatGptEnabled || !asksForChatGptSignIn(redirectTo)) return;
    try {
      if (sessionStorage.getItem(CHATGPT_AUTO_STARTED_KEY) === redirectTo) {
        return;
      }
      sessionStorage.setItem(CHATGPT_AUTO_STARTED_KEY, redirectTo);
    } catch {
      // Without sessionStorage nothing stops the bounce, so leave the click.
      return;
    }
    void chatGpt.start();
    // eslint-disable-next-line react-hooks/exhaustive-deps -- start is a new function each render
  }, [chatGptEnabled, redirectTo]);
  const signUpStatus = useQuery({
    ...signUpStatusQueryOptions(),
    enabled: emailOnly,
  });
  const firstAccount = signUpStatus.data?.firstAccount === true;
  useEffect(() => {
    if (!firstAccount) return;
    void navigate({
      to: "/sign-up",
      search: getSignInSearch(redirectTo),
      replace: true,
    });
  }, [firstAccount, navigate, redirectTo]);

  const form = useAppForm({
    defaultValues: {
      email: "",
      password: "",
    },
    validators: {
      onSubmit: signInSchema,
    },
    onSubmit: async ({ formApi, value }) => {
      try {
        const email = value.email.trim();
        captureClientEvent("auth:sign_in_submit", {
          redirect_to: redirectTo,
        });

        const result = await authClient.signIn.email({
          email,
          password: value.password,
          callbackURL: toAuthCallbackURL(redirectTo),
          ...(oauthQuery ? { oauth_query: oauthQuery } : {}),
        });

        if (!result.error) {
          captureClientEvent("auth:sign_in_success", {
            redirect_to: redirectTo,
          });
          return;
        }

        if (result.error.status === 403) {
          captureClientEvent("auth:sign_in_block_unverified", {
            redirect_to: redirectTo,
          });
          // Email not verified yet: send them to the verification page (which
          // shows "check your inbox" + resend) instead of leaving them on a
          // sign-in form that will keep rejecting them.
          void navigate({
            to: "/verify-email",
            search: getVerifyEmailSearch(email, redirectTo),
          });
          return;
        }

        formApi.setErrorMap({
          onSubmit: {
            form:
              result.error.message ||
              t("We couldn't sign you in.", "登录失败。"),
            fields: {},
          },
        });
      } catch {
        formApi.setErrorMap({
          onSubmit: {
            form: t(
              "Unable to sign in right now. Please try again.",
              "暂时无法登录，请重试。",
            ),
            fields: {},
          },
        });
      }
    },
  });

  return (
    <AuthPageCard
      title={t("Sign in", "登录")}
      footer={
        emailOnly ? (
          <p>
            {t(
              "Need an account? Ask an administrator for an invitation. Forgot your password? Ask your server administrator to reset it.",
              "需要账号？请联系管理员发送邀请。忘记密码？请联系服务器管理员重置。",
            )}
          </p>
        ) : isHostedMode ? (
          <div
            className={showEmailForm ? "flex w-full justify-between" : "w-full"}
          >
            {showEmailForm ? (
              <Link
                to="/forgot-password"
                search={getSignInSearch(redirectTo)}
                className="o-auth-link"
              >
                {t("Forgot password?", "忘记密码？")}
              </Link>
            ) : null}
            <Link
              to="/sign-up"
              search={getSignInSearch(redirectTo)}
              className="o-auth-link"
            >
              {t("Create account", "创建账号")}
            </Link>
          </div>
        ) : null
      }
    >
      {!emailFormVisible ? (
        <>
          <AuthMethodChooser
            googleLabel={t("Continue with Google", "使用 Google 继续")}
            disabled={!isHostedMode}
            google={google}
            chatGpt={chatGptEnabled ? chatGpt : undefined}
            onContinueWithEmail={() => {
              setShowEmailForm(true);
              google.clearError();
              chatGpt.clearError();
            }}
          />
          {isHostedMode ? (
            <TermsAgreementNotice
              action={
                chatGptEnabled
                  ? t(
                      "By continuing with Google or ChatGPT",
                      "继续使用 Google 或 ChatGPT",
                    )
                  : t("By continuing with Google", "继续使用 Google")
              }
            />
          ) : null}
          {(google.error ?? chatGpt.error) ? (
            <p className="o-auth-error">{google.error ?? chatGpt.error}</p>
          ) : null}
        </>
      ) : (
        <form.AppForm>
          <form.Form className="space-y-4">
            <form.AppField name="email">
              {(field) => (
                <field.TextField
                  formatError={formatError}
                  label={t("Email address", "邮箱地址")}
                  hideLabel
                  type="email"
                  placeholder={t("Email address...", "输入邮箱地址…")}
                  autoComplete="email"
                  required
                />
              )}
            </form.AppField>
            <form.AppField name="password">
              {(field) => (
                <field.TextField
                  formatError={formatError}
                  label={t("Password", "密码")}
                  hideLabel
                  type="password"
                  placeholder={t("Password...", "输入密码…")}
                  autoComplete="current-password"
                  required
                />
              )}
            </form.AppField>

            <form.Subscribe
              selector={(state) => ({
                submitError: state.errorMap.onSubmit,
                isSubmitting: state.isSubmitting,
              })}
            >
              {({ submitError, isSubmitting }) => {
                const errorMessage = getFormError(submitError);
                return (
                  <>
                    {errorMessage ? (
                      <p className="o-auth-error">{errorMessage}</p>
                    ) : null}
                    <Btn
                      type="submit"
                      size="lg"
                      className="w-full"
                      pending={isSubmitting}
                    >
                      {isSubmitting
                        ? t("Signing in...", "正在登录…")
                        : t("Sign in", "登录")}
                    </Btn>
                  </>
                );
              }}
            </form.Subscribe>
          </form.Form>
        </form.AppForm>
      )}
    </AuthPageCard>
  );
}
