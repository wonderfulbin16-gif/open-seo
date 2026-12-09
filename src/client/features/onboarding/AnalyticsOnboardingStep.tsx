import { useLocale } from "@/client/lib/locale";
import { useMutation } from "@tanstack/react-query";
import { ArrowRightIcon } from "@phosphor-icons/react";
import * as React from "react";
import { toast } from "sonner";
import { Btn, Switch } from "@/client/components/optic";
import {
  updatePrivacyChoices,
  usePrivacyChoices,
} from "@/client/components/PrivacyChoices";
import { WizardFooter } from "@/client/features/onboarding/WizardFooter";
import { useSession } from "@/lib/auth-client";
import { setProductUpdatesOptIn } from "@/serverFunctions/product-updates";
import type { PrivacyChoices } from "@/shared/privacy-choices";
import { PRIVACY_URL } from "@/shared/terms";

/** Onboarding step for usage analytics and product-update emails. Each switch
 *  starts from the current choice, which is the region default until the user
 *  picks. Continue saves both. */
export function AnalyticsOnboardingStep({
  onBack,
  onNext,
}: {
  onBack: () => void;
  onNext: () => void;
}) {
  const { t } = useLocale();
  const choices = usePrivacyChoices();
  const { data: session, refetch } = useSession();
  // Unset until the user flips a switch.
  const [analytics, setAnalytics] = React.useState<boolean>();
  const [productUpdates, setProductUpdates] = React.useState<boolean>();

  const save = useMutation({
    // The email choice is only sent when the switch was flipped: signup
    // already applied the region default.
    mutationFn: async (next: {
      privacy: PrivacyChoices;
      productUpdates: boolean | undefined;
    }) => {
      await Promise.all([
        updatePrivacyChoices(next.privacy, true),
        next.productUpdates === undefined
          ? null
          : setProductUpdatesOptIn({ data: { optIn: next.productUpdates } }),
      ]);
      // The session is served from a signed cookie cache, so bypass it for
      // Settings to show the saved email choice.
      await refetch({ query: { disableCookieCache: true } });
    },
    // A failed email sync shouldn't trap anyone in onboarding.
    onError: () =>
      toast.error(
        t(
          "We couldn't save your email choice. You can change it in Settings.",
          "无法保存邮件偏好，你可以在设置中修改。",
        ),
      ),
    onSettled: onNext,
  });

  if (!choices) return null;
  const analyticsOn = analytics ?? choices.analytics;
  const productUpdatesOn =
    productUpdates ?? session?.user.productUpdatesOptIn === true;

  return (
    <div className="space-y-6">
      <div>
        <h1 className="o-ob-title">
          {t("Help make OpenSEO better", "帮助改进 OpenSEO")}
        </h1>
        <p className="o-ob-lede">
          {t(
            "You can change these anytime in Settings. See our",
            "你可以随时在设置中修改。请参阅",
          )}{" "}
          <a href={PRIVACY_URL} target="_blank" rel="noreferrer">
            {t("Privacy Policy", "隐私政策")}
          </a>
          .
        </p>
      </div>
      <div className="o-ob-setting">
        <div>
          <p className="o-ob-setting-label">
            {t("Usage analytics", "使用情况分析")}
          </p>
          <p className="o-ob-setting-desc">
            {t(
              "Share usage analytics and session replays to help improve OpenSEO.",
              "共享使用情况分析数据和会话回放，帮助改进 OpenSEO。",
            )}
          </p>
        </div>
        <Switch
          checked={analyticsOn}
          onCheckedChange={setAnalytics}
          aria-label={t("Share usage analytics", "共享使用情况分析数据")}
        />
      </div>
      <div className="o-ob-setting">
        <div>
          <p className="o-ob-setting-label">
            {t("Product updates", "产品更新")}
          </p>
          <p className="o-ob-setting-desc">
            {t(
              "Occasional emails about new features and tips. Unsubscribe anytime.",
              "偶尔发送新功能和使用技巧邮件，可随时退订。",
            )}
          </p>
        </div>
        <Switch
          checked={productUpdatesOn}
          onCheckedChange={setProductUpdates}
          aria-label={t("Get product update emails", "接收产品更新邮件")}
        />
      </div>
      <WizardFooter
        onBack={onBack}
        continueAction={
          <Btn
            variant="primary"
            pending={save.isPending}
            onClick={() =>
              save.mutate({
                privacy: { ...choices, analytics: analyticsOn },
                productUpdates,
              })
            }
          >
            {t("Continue", "继续")}
            <ArrowRightIcon aria-hidden />
          </Btn>
        }
      />
    </div>
  );
}
