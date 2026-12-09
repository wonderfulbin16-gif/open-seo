import { useLocale } from "@/client/lib/locale";
import { useMutation } from "@tanstack/react-query";
import { useId } from "react";
import { toast } from "sonner";
import { Switch } from "@/client/components/optic";
import {
  updatePrivacyChoices,
  usePrivacyChoices,
} from "@/client/components/PrivacyChoices";
import { useSession } from "@/lib/auth-client";
import { setProductUpdatesOptIn } from "@/serverFunctions/product-updates";
import { Row, Section } from "./optic/layout";

export function PrivacySettings() {
  const { t } = useLocale();
  const analyticsId = useId();
  const updatesId = useId();
  const choices = usePrivacyChoices();
  const { data: session, refetch } = useSession();
  const productUpdates = useMutation({
    mutationFn: (optIn: boolean) => setProductUpdatesOptIn({ data: { optIn } }),
    // The session is served from a signed cookie cache, so bypass it to pick
    // up the saved choice.
    onSuccess: () => refetch({ query: { disableCookieCache: true } }),
    onError: () =>
      toast.error(
        t("We couldn't save your email choice.", "无法保存邮件偏好。"),
      ),
  });
  if (!choices || !session) return null;

  return (
    <Section title={t("Privacy and emails", "隐私与邮件")}>
      <Row
        label={t("Usage analytics", "使用分析")}
        htmlFor={analyticsId}
        description={t(
          "Share usage analytics and session replays to help improve OpenSEO.",
          "分享使用分析与会话回放，帮助改进 OpenSEO。",
        )}
      >
        <Switch
          id={analyticsId}
          checked={choices.analytics}
          onCheckedChange={(analytics) =>
            void updatePrivacyChoices({ ...choices, analytics }, true)
          }
        />
      </Row>
      <Row
        label={t("Product updates", "产品动态")}
        htmlFor={updatesId}
        description={t(
          "Occasional emails about new features and tips. Unsubscribe anytime.",
          "偶尔发送新功能和使用技巧。可随时取消订阅。",
        )}
      >
        <Switch
          id={updatesId}
          checked={
            productUpdates.isPending
              ? productUpdates.variables
              : session.user.productUpdatesOptIn === true
          }
          disabled={productUpdates.isPending}
          onCheckedChange={(optIn) => productUpdates.mutate(optIn)}
        />
      </Row>
    </Section>
  );
}
