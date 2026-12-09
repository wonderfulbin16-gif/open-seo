import { useLocale } from "@/client/lib/locale";
import { Link, createFileRoute } from "@tanstack/react-router";
import { useEffect, useState } from "react";
import { toast } from "sonner";
import { Btn, Spinner } from "@/client/components/optic";
import {
  AuthPageCard,
  AuthPageShell,
  authRedirectSearchSchema,
} from "@/client/features/auth/AuthPage";
import { captureClientEvent } from "@/client/lib/posthog";
import { authClient, useSession } from "@/lib/auth-client";
import {
  isEmailVerificationBypassed,
  isHostedClientAuthMode,
} from "@/lib/auth-mode";
import { getSignInSearch, normalizeAuthRedirect } from "@/lib/auth-redirect";
import { z } from "zod";
import { pageHead } from "@/client/lib/pageHead";

const verificationIssueSchema = z
  .enum(["invalid_token", "token_expired", "user_not_found", "unknown"])
  .catch("unknown");

const verifyEmailSearchSchema = authRedirectSearchSchema.extend({
  error: z.string().optional(),
  email: z.string().optional(),
});

export const Route = createFileRoute("/verify-email")({
  head: () => pageHead("Verify email"),
  validateSearch: verifyEmailSearchSchema,
  component: VerifyEmailPage,
});

type Translate = ReturnType<typeof useLocale>["t"];

function getVerificationErrorMessage(error: string | undefined, t: Translate) {
  switch ((error ?? "").toLowerCase()) {
    case "invalid_token":
      return t(
        "This link is no longer valid. Request a new email to keep going.",
        "此链接已失效，请重新发送验证邮件。",
      );
    case "token_expired":
      return t(
        "This link has expired. Request a new email to keep going.",
        "此链接已过期，请重新发送验证邮件。",
      );
    case "user_not_found":
      return t(
        "We couldn't find this account anymore. Try creating it again.",
        "找不到此账号，请尝试重新注册。",
      );
    default:
      return error
        ? t(
            "We couldn't confirm this email. Request a new email and try again.",
            "无法验证此邮箱，请重新发送验证邮件后重试。",
          )
        : null;
  }
}

function getVerifyEmailPageCopy({
  isHostedMode,
  errorMessage,
  isPending,
  isRedirecting,
  email,
  t,
}: {
  isHostedMode: boolean;
  errorMessage: string | null;
  isPending: boolean;
  isRedirecting: boolean;
  email: string | undefined;
  t: Translate;
}) {
  if (!isHostedMode) {
    return {
      title: t("Verify email", "验证邮箱"),
      helperText: t(
        "Email confirmation isn't available right now.",
        "暂时无法验证邮箱。",
      ),
    };
  }

  if (errorMessage) {
    return {
      title: t("We couldn't confirm your email", "无法验证你的邮箱"),
      helperText: undefined,
    };
  }

  if (isRedirecting) {
    return {
      title: t("Email confirmed", "邮箱已验证"),
      helperText: t(
        "You're all set. Taking you to your account now.",
        "设置完成，正在前往你的账号。",
      ),
    };
  }

  if (isPending) {
    return {
      title: t("Verify email", "验证邮箱"),
      helperText: t(
        "Checking your email confirmation.",
        "正在检查邮箱验证状态。",
      ),
    };
  }

  // Default: the user just signed up (or reloaded this page) and still needs to
  // click the verification link. There is never a sign-in CTA here — an
  // unverified hosted user would be bounced straight back by the verification
  // gate.
  return {
    title: t("Verify your email", "验证你的邮箱"),
    helperText: email
      ? t(
          `Click the link we sent to ${email} to verify your email.`,
          `请点击发送到 ${email} 的链接验证邮箱。`,
        )
      : t(
          "Check your inbox for the link to verify your email.",
          "请前往收件箱查看邮箱验证链接。",
        ),
  };
}

function VerifyEmailPage() {
  const { t } = useLocale();
  const search = Route.useSearch();
  const redirectTo = normalizeAuthRedirect(search.redirect);
  const isHostedMode = isHostedClientAuthMode();
  const { data: session, isPending } = useSession();
  const bypassEmailVerification = isEmailVerificationBypassed();
  const errorMessage = getVerificationErrorMessage(search.error, t);
  const verificationIssueType = search.error
    ? verificationIssueSchema.parse(search.error)
    : null;
  const email = search.email ?? session?.user?.email;
  const isVerified = !!session?.user?.emailVerified;
  const [isResending, setIsResending] = useState(false);
  // Verified (or bypass) users are sent on to the app by the effect below; until
  // that lands we show the redirecting state instead of the resend prompt.
  const isRedirecting =
    isVerified || (bypassEmailVerification && Boolean(session?.user?.id));
  const pageCopy = getVerifyEmailPageCopy({
    isHostedMode,
    errorMessage,
    isPending,
    isRedirecting,
    email,
    t,
  });

  useEffect(() => {
    if (
      isPending ||
      (!isVerified && !(bypassEmailVerification && session?.user?.id))
    ) {
      return;
    }

    if (isVerified) {
      captureClientEvent("auth:verification_success", {
        redirect_to: redirectTo,
      });
    }

    // Full page reload instead of client-side navigation: the auth→app
    // transition needs a clean server-side load so that all server function
    // handlers are freshly registered (client-side nav during Vite HMR can
    // hit the server before updated handlers are ready, causing
    // "action is not a function" errors).
    window.location.replace(redirectTo);
  }, [
    bypassEmailVerification,
    isPending,
    isVerified,
    redirectTo,
    session?.user?.id,
  ]);

  useEffect(() => {
    if (!verificationIssueType) {
      return;
    }

    captureClientEvent("auth:verification_issue", {
      issue_type: verificationIssueType,
    });
  }, [verificationIssueType]);

  async function handleResend() {
    if (!email) return;
    setIsResending(true);
    try {
      const callbackURL = new URL("/verify-email", window.location.origin);
      if (redirectTo !== "/")
        callbackURL.searchParams.set("redirect", redirectTo);
      const result = await authClient.sendVerificationEmail({
        email,
        callbackURL: callbackURL.toString(),
      });
      if (result.error) {
        toast.error(result.error.message || "We couldn't send another email.");
        return;
      }
      captureClientEvent("auth:verification_resend");
      toast.success(t("A new email is on the way.", "已重新发送邮件。"));
    } catch {
      toast.error(
        t(
          "We couldn't send another email right now. Please try again.",
          "暂时无法重新发送邮件，请重试。",
        ),
      );
    } finally {
      setIsResending(false);
    }
  }

  return (
    <AuthPageShell>
      <AuthPageCard
        title={pageCopy.title}
        helperText={pageCopy.helperText}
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
        {!isHostedMode ? null : errorMessage ? (
          <p className="o-auth-error">{errorMessage}</p>
        ) : isPending || isRedirecting ? (
          <div className="flex justify-center py-4">
            <Spinner label={t("Loading", "正在加载")} />
          </div>
        ) : email ? (
          <Btn
            size="lg"
            className="w-full"
            pending={isResending}
            onClick={() => void handleResend()}
          >
            {isResending
              ? t("Sending email...", "正在发送邮件…")
              : t("Resend email", "重新发送邮件")}
          </Btn>
        ) : null}
      </AuthPageCard>
    </AuthPageShell>
  );
}
