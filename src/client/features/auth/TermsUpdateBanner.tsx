import { useLocale } from "@/client/lib/locale";
import { useMutation } from "@tanstack/react-query";
import { toast } from "sonner";
import { Btn } from "@/client/components/optic";
import { AppBanner } from "@/client/layout/AppBanner";
import { useSession } from "@/lib/auth-client";
import { acceptTermsUpdate } from "@/serverFunctions/terms";
import {
  CURRENT_TERMS_EFFECTIVE_DATE,
  CURRENT_TERMS_VERSION,
  PRIVACY_URL,
  TERMS_URL,
} from "@/shared/terms";

// Asks existing users to affirmatively accept updated Terms. It never blocks
// the app: a user who doesn't accept stays on their prior agreement.
export function TermsUpdateBanner() {
  const { t } = useLocale();
  const { data: session, refetch } = useSession();
  const acceptMutation = useMutation({
    mutationFn: () => acceptTermsUpdate(),
    // The session is served from a signed cookie cache, so bypass it to pick
    // up the new acceptance and hide the banner.
    onSuccess: () => refetch({ query: { disableCookieCache: true } }),
    onError: () =>
      toast.error(
        t("We couldn't record your acceptance.", "无法记录你的确认。"),
      ),
  });

  if (!session || session.user.termsAcceptedVersion === CURRENT_TERMS_VERSION) {
    return null;
  }

  return (
    <AppBanner variant="info">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <span>
          {t("We’ve updated our", "我们已更新")}{" "}
          <a href={TERMS_URL} target="_blank" rel="noreferrer">
            {t("Terms", "服务条款")}
          </a>{" "}
          {t("and", "和")}{" "}
          <a href={PRIVACY_URL} target="_blank" rel="noreferrer">
            {t("Privacy Policy", "隐私政策")}
          </a>{" "}
          {t("(effective ", "（生效： ")}
          {CURRENT_TERMS_EFFECTIVE_DATE}
          {t("). Please review and accept.", "）。请阅读并接受。")}
        </span>
        <Btn
          variant="primary"
          size="sm"
          pending={acceptMutation.isPending}
          onClick={() => acceptMutation.mutate()}
        >
          {t("Accept", "接受")}
        </Btn>
      </div>
    </AppBanner>
  );
}
