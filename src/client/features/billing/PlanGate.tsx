import { useLocale } from "@/client/lib/locale";
import type { ReactNode } from "react";
import { Link } from "@tanstack/react-router";
import { LockIcon, type Icon as PhosphorIcon } from "@phosphor-icons/react";
import { PageFrame, PageHead } from "@/client/components/optic";
import { useHostedPlanGate } from "@/client/features/billing/HostedPlanGate";
import { BASE_PLAN_OFFER } from "@/client/features/billing/plan-offers";
import { SUBSCRIBE_ROUTE } from "@/shared/billing";

/**
 * Stands in for a page that needs the paid plan, in the page's own frame. A UX
 * layer only: the server checks the plan before it spends anything.
 */
export function PlanGate({
  projectId,
  feature,
  description,
  features,
  children,
}: {
  projectId: string;
  feature: string;
  description: string;
  features: { icon: PhosphorIcon; title: string; body: string }[];
  children: ReactNode;
}) {
  const { t } = useLocale();
  const planStatus = useHostedPlanGate();
  if (planStatus === "paid") return children;
  return (
    <PageFrame head={<PageHead title={feature} />}>
      {planStatus === "loading" ? null : (
        <section
          className="o-panel o-plan-gate o-thick o-cast"
          aria-labelledby="gate-title"
        >
          <div className="o-plan-gate-main">
            <span className="o-plan-gate-ic">
              <LockIcon aria-hidden />
            </span>
            <h2 id="gate-title">
              {t("Unlock ", "解锁 ")}
              {feature}
            </h2>
            <p>{description}</p>
            <p>
              {t(
                "It runs on costlier AI data, so it's part of the",
                "该功能需要费用较高的 AI 数据，因此包含在",
              )}{" "}
              {BASE_PLAN_OFFER.name}: ${BASE_PLAN_OFFER.priceUsd}
              {t(" a month, with $", " /月，含 $")}
              {BASE_PLAN_OFFER.monthlyCreditsUsd}
              {t(" of usage credits included.", " 使用积分。")}
            </p>
            <div className="o-plan-gate-actions">
              <Link
                className="o-btn o-btn-primary"
                to={SUBSCRIBE_ROUTE}
                search={{ upgrade: true }}
              >
                {t("View plan", "查看套餐")}
              </Link>
              <Link
                className="o-btn o-btn-secondary"
                to="/p/$projectId/ai-visibility"
                params={{ projectId }}
              >
                {t(
                  "Use Prompt Tracking without upgrading",
                  "继续使用提示词跟踪",
                )}
              </Link>
            </div>
          </div>
          <ul className="o-plan-gate-list">
            {features.map(({ icon: Icon, title, body }) => (
              <li key={title}>
                <Icon aria-hidden />
                <span>
                  <b>{title}</b>
                  <small>{body}</small>
                </span>
              </li>
            ))}
          </ul>
        </section>
      )}
    </PageFrame>
  );
}
