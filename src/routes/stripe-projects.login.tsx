import { useLocale } from "@/client/lib/locale";
import { Link, createFileRoute, notFound } from "@tanstack/react-router";
import { useState } from "react";
import { z } from "zod";
import { cn } from "cn";
import { Btn, btnClass } from "@/client/components/optic";
import { AuthPageCard, AuthPageShell } from "@/client/features/auth/AuthPage";
import { Note } from "@/client/features/settings/optic/layout";
import { clearLastProjectId } from "@/client/lib/active-project";
import { pageHead } from "@/client/lib/pageHead";
import { authClient } from "@/lib/auth-client";
import { isHostedClientAuthMode } from "@/lib/auth-mode";
import { getStripeProjectsLoginAccount } from "@/serverFunctions/stripe-projects";

const loginResultSchema = z.object({ path: z.string() });

/**
 * Where `stripe projects open openseo` lands. Signing in takes a click on a
 * page that names the account, so a link someone else sent can't quietly sign
 * the visitor in to that person's account.
 */
export const Route = createFileRoute("/stripe-projects/login")({
  head: () => pageHead("Sign in"),
  beforeLoad: () => {
    if (!isHostedClientAuthMode()) throw notFound();
  },
  validateSearch: z.object({ token: z.string().optional() }),
  loaderDeps: ({ search }) => ({ token: search.token }),
  loader: ({ deps }) =>
    deps.token
      ? getStripeProjectsLoginAccount({ data: { token: deps.token } })
      : null,
  component: StripeProjectsLoginPage,
});

function StripeProjectsLoginPage() {
  const { t } = useLocale();
  const account = Route.useLoaderData();
  const { token } = Route.useSearch();
  const [pending, setPending] = useState(false);
  const [failed, setFailed] = useState(false);

  async function signIn() {
    setPending(true);
    const result = await authClient.$fetch("/stripe-projects/login", {
      method: "POST",
      body: { token },
    });
    const login = loginResultSchema.safeParse(result.data);
    if (!login.success) {
      setFailed(true);
      setPending(false);
      return;
    }
    // Full navigation: cached queries and the remembered project may belong
    // to another account that was signed in here.
    clearLastProjectId();
    window.location.assign(login.data.path);
  }

  if (!account || failed) {
    return (
      <AuthPageShell>
        <AuthPageCard
          title={t("This link has expired", "此链接已过期")}
          helperText={t(
            "Sign-in links work once and last ten minutes.",
            "登录链接仅可使用一次，有效期为十分钟。",
          )}
        >
          <Note>
            {t("Run ", "运行 ")}
            <code>stripe projects open openseo</code>
            {t(" again for a new one.", " 重新获取一个新链接。")}
          </Note>
          <Link
            to="/sign-in"
            className={cn(btnClass("secondary", "lg"), "w-full")}
          >
            {t("Sign in another way", "使用其他方式登录")}
          </Link>
        </AuthPageCard>
      </AuthPageShell>
    );
  }

  return (
    <AuthPageShell>
      <AuthPageCard
        title={t("Sign in to OpenSEO", "登录 OpenSEO")}
        helperText={`You opened this from Stripe Projects. You'll be signed in as ${account.email}.`}
      >
        <Btn
          variant="primary"
          size="lg"
          className="w-full"
          disabled={pending}
          onClick={signIn}
        >
          {t("Continue as ", "继续使用 ")}
          {account.email}
        </Btn>
        <p className="o-auth-foot">
          {t(
            "Not your account? Close this page.",
            "如果这不是你的账号，请关闭此页面。",
          )}
        </p>
      </AuthPageCard>
    </AuthPageShell>
  );
}
