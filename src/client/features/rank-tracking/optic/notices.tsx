import { useLocale } from "@/client/lib/locale";
import { useQuery } from "@tanstack/react-query";
import { Link } from "@tanstack/react-router";
import {
  WarningIcon,
  ClockIcon,
  CreditCardIcon,
  LockIcon,
} from "@phosphor-icons/react";
import { useHostedPlanGate } from "@/client/features/billing/HostedPlanGate";
import { GetCreditsButton } from "@/client/features/billing/InsufficientCreditsError";
import { getScheduledRankChecksPaused } from "@/serverFunctions/rank-tracking";
import { SUBSCRIBE_ROUTE } from "@/shared/billing";
import {
  isOutOfCreditsRunError,
  isUnsupportedLocationRunError,
  RANK_CHECK_DELAYED_ERROR,
} from "@/shared/rank-tracking";
import type { useRankRunPolling } from "../useRankRunPolling";
import { ExternalTextLink, Notice, WHAT_CHANGED_URL } from "./cells";

/**
 * Shown while ops has paused scheduled checks during a provider outage. Free
 * plans never run scheduled checks, so they get the upgrade notice instead.
 */
export function ScheduledChecksPausedNotice({
  hasScheduledCheck,
}: {
  hasScheduledCheck: boolean;
}) {
  const { t } = useLocale();
  const affected = useHostedPlanGate() === "paid" && hasScheduledCheck;
  const { data: paused } = useQuery({
    queryKey: ["scheduledRankChecksPaused"],
    queryFn: () => getScheduledRankChecksPaused(),
    enabled: affected,
  });
  if (!affected || !paused) return null;
  return (
    <Notice
      tone="warn"
      icon={WarningIcon}
      title={t("Scheduled checks are paused", "定时检查已暂停")}
    >
      while our rankings data provider recovers from an outage. They catch up on
      their own once it's back.
    </Notice>
  );
}

export function FreePlanNotice() {
  const { t } = useLocale();
  return (
    <Notice
      tone="warn"
      icon={LockIcon}
      title={t(
        "Positions aren't checked on the free plan.",
        "免费套餐不提供排名检查。",
      )}
      action={
        <Link
          className="o-btn o-btn-secondary o-sm"
          to={SUBSCRIBE_ROUTE}
          search={{ upgrade: true }}
        >
          {t("Upgrade plan", "升级套餐")}
        </Link>
      }
    />
  );
}

/** What the latest check needs you to know: running, delayed, stale, failed or incomplete. */
export function RunNotice({
  run,
}: {
  run: ReturnType<typeof useRankRunPolling>;
}) {
  const { t } = useLocale();
  if (!run) return null;

  if (run.maybeStale) {
    return (
      <Notice
        tone="warn"
        icon={WarningIcon}
        title={t("This check stopped responding.", "此次检查已停止响应。")}
      >
        {t(
          "You can start a new one to replace it.",
          "你可以启动新检查来替换它。",
        )}
      </Notice>
    );
  }
  if (run.isDelayed) {
    return (
      <Notice
        tone="warn"
        icon={ClockIcon}
        title={t("This check is delayed", "此次检查延迟")}
      >
        because our search data provider is slow. We keep waiting for up to 6
        hours, and you can leave this page.
      </Notice>
    );
  }
  if (run.status === "pending" || run.status === "running") {
    return (
      <Notice
        icon={ClockIcon}
        title={t("This check takes about an hour", "此次检查大约需要一小时")}
      >
        because Google's results have been unreliable lately. You can leave this
        page while it runs.{" "}
        <ExternalTextLink href={WHAT_CHANGED_URL}>
          {t("Read what changed", "查看变更说明")}
        </ExternalTextLink>
      </Notice>
    );
  }
  if (run.status === "failed" && isOutOfCreditsRunError(run.errorMessage)) {
    return (
      <Notice
        tone="bad"
        icon={CreditCardIcon}
        title={t("Your last rank check didn't run.", "上次排名检查未运行。")}
        action={<GetCreditsButton />}
      >
        {t("There weren't enough credits for it.", "积分不足。")}
      </Notice>
    );
  }
  if (
    run.status === "failed" &&
    isUnsupportedLocationRunError(run.errorMessage)
  ) {
    return (
      <Notice
        tone="bad"
        icon={WarningIcon}
        title={t("Your last rank check didn't run.", "上次排名检查未运行。")}
      >
        {run.errorMessage}
      </Notice>
    );
  }
  if (
    run.status === "failed" &&
    run.errorMessage === RANK_CHECK_DELAYED_ERROR
  ) {
    return (
      <Notice
        tone="warn"
        icon={WarningIcon}
        title={t("We couldn't finish your last check.", "上次检查未能完成。")}
      >
        {t(
          "Our search data provider didn't return Google's results within 6 hours. Please try again later.",
          "搜索数据提供商未在 6 小时内返回 Google 结果。请稍后重试。",
        )}
      </Notice>
    );
  }
  if (run.status === "failed") {
    return (
      <Notice
        tone="warn"
        icon={WarningIcon}
        title={t("We couldn't finish your last check.", "上次检查未能完成。")}
      >
        {t(
          "Google's results have been unreliable for all rank trackers lately. Please try again later.",
          "近期所有排名跟踪器收到的 Google 结果均不稳定。请稍后重试。",
        )}{" "}
        <ExternalTextLink href={WHAT_CHANGED_URL}>
          {t("Read what changed", "查看变更说明")}
        </ExternalTextLink>
      </Notice>
    );
  }
  // A completed run only has an error message when some checks have no result.
  if (run.status === "completed" && run.errorMessage) {
    return (
      <Notice
        tone="warn"
        icon={WarningIcon}
        title={t("Some keywords couldn't be checked.", "部分关键词未能检查。")}
      >
        {t(
          "Google's results have been unreliable for all rank trackers lately, so these show their last known position.",
          "近期所有排名跟踪器收到的 Google 结果均不稳定，此处显示最后一次已知排名。",
        )}{" "}
        <ExternalTextLink href={WHAT_CHANGED_URL}>
          {t("Read what changed", "查看变更说明")}
        </ExternalTextLink>
      </Notice>
    );
  }
  return null;
}
