import { useQuery } from "@tanstack/react-query";
import { Link, createFileRoute, useNavigate } from "@tanstack/react-router";
import { useEffect, useRef, useState } from "react";
import { PageLoading } from "@/client/components/Spinner";
import { useAppForm } from "@/client/components/form/useAppForm";
import { Btn } from "@/client/components/optic";
import {
  AuthPageCard,
  AuthMethodChooser,
  TermsAgreementNotice,
  authRedirectSearchSchema,
  useAuthPageState,
} from "@/client/features/auth/AuthPage";
import {
  TURNSTILE_SITE_KEY,
  TurnstileWidget,
  useTurnstileCaptcha,
} from "@/client/features/auth/TurnstileWidget";
import { createPasswordSchema } from "@/client/features/auth/passwordSchema";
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
import { z } from "zod";
import { pageHead } from "@/client/lib/pageHead";

const UTM_PARAMS = [
  "utm_source",
  "utm_medium",
  "utm_campaign",
  "utm_content",
] as const;

export const Route = createFileRoute("/_auth/sign-up")({
  head: () => pageHead("Sign up"),
  validateSearch: authRedirectSearchSchema.extend({
    // A site checked with the marketing site's free tool; onboarding
    // prefills it, and the website step validates it on save.
    domain: z.string().optional().catch(undefined),
    // An ad's campaign tags, which the marketing site's landing pages carry
    // onto the sign-up link. Passed on through the post-signup redirect so the
    // server can save the campaign on the new account.
    utm_source: z.string().optional().catch(undefined),
    utm_medium: z.string().optional().catch(undefined),
    utm_campaign: z.string().optional().catch(undefined),
    utm_content: z.string().optional().catch(undefined),
    // The method a visitor already picked on the marketing site's ad landing
    // page, so they don't have to pick it again here.
    method: z.enum(["google", "email"]).optional().catch(undefined),
  }),
  component: SignUpPage,
});

function SignUpPage() {
  const { t } = useLocale();
  const search = Route.useSearch();
  const navigate = useNavigate();
  const { redirectTo, isHostedMode, isBetterAuthMode, chatGptEnabled } =
    useAuthPageState(search.redirect);
  const onboardingSearch = new URLSearchParams();
  if (search.domain) onboardingSearch.set("domain", search.domain);
  for (const name of UTM_PARAMS) {
    const value = search[name];
    if (value) onboardingSearch.set(name, value);
  }
  const postSignupRedirect =
    redirectTo !== "/"
      ? redirectTo
      : onboardingSearch.size > 0
        ? `/onboarding?${onboardingSearch.toString()}`
        : "/onboarding";
  const [showEmailForm, setShowEmailForm] = useState(search.method === "email");
  const google = useSocialAuth("google", { redirectTo, postSignupRedirect });
  const chatGpt = useSocialAuth("chatgpt", { redirectTo, postSignupRedirect });

  // Sent from a "Continue with Google" button: go straight to Google. `method`
  // leaves the URL first, so Back from Google's page shows the buttons here
  // instead of opening Google again.
  const startedGoogle = useRef(false);
  useEffect(() => {
    if (search.method !== "google" || !isHostedMode || startedGoogle.current) {
      return;
    }
    startedGoogle.current = true;
    void navigate({
      to: "/sign-up",
      search: { ...search, method: undefined },
      replace: true,
    });
    void google.start();
  }, [google, isHostedMode, navigate, search]);
  // The standalone Docker edition: no Google, no email verification, and the
  // server accepts a sign-up only for the first account or an invited address
  // (src/server/standalone/sign-up.ts).
  const standalone = isBetterAuthMode && !isHostedMode;
  const invited = redirectTo.startsWith("/accept-invitation/");
  const signUpStatus = useQuery({
    ...signUpStatusQueryOptions(),
    enabled: standalone,
  });
  const firstAccount = signUpStatus.data?.firstAccount === true;
  const emailFormVisible = showEmailForm || standalone;

  // Turnstile is active only in hosted mode with a configured site key.
  const isTurnstileEnabled = isHostedMode && Boolean(TURNSTILE_SITE_KEY);
  const captcha = useTurnstileCaptcha();

  const form = useAppForm({
    defaultValues: {
      email: "",
      password: "",
      confirmPassword: "",
    },
    validators: {
      onSubmit: z
        .object({
          email: z
            .string()
            .trim()
            .email(t("Enter a valid email address.", "请输入有效的邮箱地址。")),
          password: createPasswordSchema(t),
          confirmPassword: z.string(),
        })
        .refine((value) => value.password === value.confirmPassword, {
          message: t("Passwords do not match.", "两次输入的密码不一致。"),
          path: ["confirmPassword"],
        }),
    },
    onSubmit: async ({ formApi, value }) => {
      const captchaToken = captcha.tokenRef.current;
      try {
        const email = value.email.trim();
        captureClientEvent("auth:sign_up_submit", {
          redirect_to: redirectTo,
        });
        const verificationCallbackURL = new URL(
          "/verify-email",
          window.location.origin,
        );
        const verificationSearch = getVerifyEmailSearch(
          undefined,
          postSignupRedirect,
        );
        if (verificationSearch.redirect) {
          verificationCallbackURL.searchParams.set(
            "redirect",
            verificationSearch.redirect,
          );
        }
        const result = await authClient.signUp.email({
          name: email.split("@")[0] || "OpenSEO User",
          email,
          password: value.password,
          callbackURL: verificationCallbackURL.toString(),
          ...(isTurnstileEnabled && captchaToken
            ? {
                fetchOptions: {
                  headers: { "x-captcha-response": captchaToken },
                },
              }
            : {}),
        });

        if (result.error) {
          // Turnstile tokens are single-use; re-challenge so a retry can succeed.
          if (isTurnstileEnabled) captcha.reset();
          formApi.setErrorMap({
            onSubmit: {
              form:
                result.error.message ||
                t("Unable to create account.", "无法创建账号。"),
              fields: {},
            },
          });
          return;
        }

        captureClientEvent("auth:sign_up_success", {
          redirect_to: redirectTo,
        });
        if (standalone) {
          // Nothing to verify here, and autoSignIn is off so the operator's
          // create-user never mints a session: sign in explicitly, and the
          // layout sends the new session to redirectTo.
          const signedIn = await authClient.signIn.email({
            email,
            password: value.password,
            callbackURL: toAuthCallbackURL(redirectTo),
          });
          if (signedIn.error) {
            formApi.setErrorMap({
              onSubmit: {
                form:
                  signedIn.error.message ||
                  t(
                    "Account created. Sign in to continue.",
                    "账号已创建，请登录后继续。",
                  ),
                fields: {},
              },
            });
          }
          return;
        }
        void navigate({
          to: "/verify-email",
          search: getVerifyEmailSearch(email, postSignupRedirect),
          replace: true,
        });
      } catch {
        if (isTurnstileEnabled) captcha.reset();
        formApi.setErrorMap({
          onSubmit: {
            form: t(
              "Unable to create account right now. Please try again.",
              "暂时无法创建账号，请重试。",
            ),
            fields: {},
          },
        });
      }
    },
  });

  if (standalone && !firstAccount && !invited) {
    if (signUpStatus.isPending) return <PageLoading />;
    return (
      <AuthPageCard
        title={t("Registration is closed", "注册已关闭")}
        helperText={t(
          "Ask an administrator for an invitation.",
          "请联系管理员发送邀请。",
        )}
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
        {null}
      </AuthPageCard>
    );
  }

  return (
    <AuthPageCard
      title={
        firstAccount
          ? t("Create the admin account", "创建管理员账号")
          : t("Create your account", "创建账号")
      }
      helperText={
        firstAccount
          ? t(
              "This installation has no accounts yet. The first one becomes the administrator.",
              "此实例还没有账号。第一个创建的账号将成为管理员。",
            )
          : invited
            ? t(
                "Use the email address that received the invitation.",
                "请使用收到邀请的邮箱地址。",
              )
            : undefined
      }
      footer={
        isHostedMode || (standalone && !firstAccount) ? (
          <SignUpFooter
            redirectTo={redirectTo}
            onBack={
              isHostedMode && showEmailForm
                ? () => {
                    setShowEmailForm(false);
                    google.clearError();
                  }
                : undefined
            }
          />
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
            <TermsAgreementNotice action={t("By continuing", "继续操作")} />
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
                  label={t("Password", "密码")}
                  hideLabel
                  type="password"
                  placeholder={t("Password...", "输入密码…")}
                  autoComplete="new-password"
                  required
                />
              )}
            </form.AppField>
            <form.AppField name="confirmPassword">
              {(field) => (
                <field.TextField
                  label={t("Confirm password", "确认密码")}
                  hideLabel
                  type="password"
                  placeholder={t("Confirm password...", "再次输入密码…")}
                  autoComplete="new-password"
                  required
                />
              )}
            </form.AppField>

            {isTurnstileEnabled ? (
              <TurnstileWidget
                onToken={captcha.onToken}
                resetNonce={captcha.resetNonce}
              />
            ) : null}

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
                      disabled={isTurnstileEnabled && !captcha.hasToken}
                    >
                      {isSubmitting
                        ? t("Creating account...", "正在创建账号…")
                        : t("Create account", "创建账号")}
                    </Btn>
                    {isHostedMode ? (
                      <TermsAgreementNotice
                        action={t("By creating an account", "创建账号")}
                      />
                    ) : null}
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

function SignUpFooter({
  redirectTo,
  onBack,
}: {
  redirectTo: string;
  onBack?: () => void;
}) {
  const { t } = useLocale();

  if (onBack) {
    return (
      <button type="button" className="o-auth-link" onClick={onBack}>
        {t("Back to signup", "返回注册")}
      </button>
    );
  }

  return (
    <p>
      {t("Already have an account? ", "已有账号？")}
      <Link
        to="/sign-in"
        search={getSignInSearch(redirectTo)}
        className="o-auth-link"
      >
        {t("Sign in", "登录")}
      </Link>
    </p>
  );
}
