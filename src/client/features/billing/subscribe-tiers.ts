import {
  MAX_PLAN_OFFER,
  BASE_PLAN_OFFER,
  PRO_PLAN_OFFER,
  type PlanOffer,
} from "@/client/features/billing/plan-offers";
import {
  AUTUMN_MAX_ANNUAL_PLAN_ID,
  AUTUMN_PAID_ANNUAL_PLAN_ID,
  AUTUMN_PRO_ANNUAL_PLAN_ID,
  type CheckoutPlanId,
} from "@/shared/billing";

// The tiers on openseo.so/pricing, with the same copy. Its "Get started"
// links highlight one with ?plan=. Each tier's yearly plan costs ten months
// and grants the same monthly credits.
export const TIERS = {
  base: {
    offer: BASE_PLAN_OFFER,
    annual: { planId: AUTUMN_PAID_ANNUAL_PLAN_ID, priceUsd: 100 },
    description: ["For your own website.", "适合管理自己的网站。"],
    features: [
      [
        "Keyword research, backlinks, rank tracking, and site audits",
        "关键词研究、反向链接、排名跟踪和网站审计",
      ],
      [
        "AI visibility, prompt research, and tracking",
        "AI 可见度、提示词研究和跟踪",
      ],
      [
        "Works inside Claude, Cursor, and ChatGPT",
        "可在 Claude、Cursor 和 ChatGPT 中使用",
      ],
      ["Free Google Search Console data", "免费的 Google Search Console 数据"],
    ],
  },
  pro: {
    offer: PRO_PLAN_OFFER,
    annual: { planId: AUTUMN_PRO_ANNUAL_PLAN_ID, priceUsd: 300 },
    description: [
      "For freelancers and growing teams.",
      "适合自由职业者和成长中的团队。",
    ],
    features: [
      ["Everything in Base", "包含基础套餐的全部功能"],
      ["20% more usage than you pay for", "用量比付费金额多 20%"],
      ["Priority email support", "优先电子邮件支持"],
    ],
  },
  max: {
    offer: MAX_PLAN_OFFER,
    annual: { planId: AUTUMN_MAX_ANNUAL_PLAN_ID, priceUsd: 1000 },
    description: [
      "For teams running SEO at scale.",
      "适合大规模开展 SEO 的团队。",
    ],
    features: [
      ["Everything in Pro", "包含专业套餐的全部功能"],
      ["20% more usage than you pay for", "用量比付费金额多 20%"],
      ["Dedicated Slack Connect channel", "专属 Slack Connect 频道"],
      [
        "AI enablement: hands-on help setting up agents and workflows for your team",
        "AI 实施指导：协助团队配置智能体和工作流程",
      ],
    ],
  },
} satisfies Record<
  string,
  {
    offer: PlanOffer;
    annual: { planId: CheckoutPlanId; priceUsd: number };
    description: [string, string];
    features: [string, string][];
  }
>;
export type Tier = keyof typeof TIERS;

export function isTier(value: unknown): value is Tier {
  return typeof value === "string" && Object.hasOwn(TIERS, value);
}
