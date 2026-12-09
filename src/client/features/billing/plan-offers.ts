import {
  AUTUMN_MAX_PLAN_ID,
  AUTUMN_PAID_PLAN_ID,
  AUTUMN_PRO_PLAN_ID,
  type CheckoutPlanId,
} from "@/shared/billing";

// What a checkout page advertises before the customer holds the plan. Once
// they do, everything shown about it comes from the Autumn customer (see
// billing-account.ts), so these only need to match the Autumn plans they sell.
export type PlanOffer = {
  planId: CheckoutPlanId;
  name: string;
  priceUsd: number;
  monthlyCreditsUsd: number;
};

export const BASE_PLAN_OFFER: PlanOffer = {
  planId: AUTUMN_PAID_PLAN_ID,
  name: "Base Plan",
  priceUsd: 10,
  monthlyCreditsUsd: 10,
};

export const PRO_PLAN_OFFER: PlanOffer = {
  planId: AUTUMN_PRO_PLAN_ID,
  name: "Pro Plan",
  priceUsd: 30,
  monthlyCreditsUsd: 36,
};

export const MAX_PLAN_OFFER: PlanOffer = {
  planId: AUTUMN_MAX_PLAN_ID,
  name: "Max Plan",
  priceUsd: 100,
  monthlyCreditsUsd: 120,
};

export function monthlyCreditsFeature(
  offer: PlanOffer,
  t: (english: string, chinese: string) => string = (english) => english,
) {
  const amount = offer.monthlyCreditsUsd.toFixed(2);
  return t(
    `Includes $${amount} of Usage Credits each month`,
    `每月含 $${amount} 的使用积分`,
  );
}

const PLAN_NAMES_ZH = new Map([
  ["Base Plan", "基础套餐"],
  ["Pro Plan", "专业套餐"],
  ["Max Plan", "高级套餐"],
]);

export function planDisplayName(
  name: string | null,
  t: (english: string, chinese: string) => string,
) {
  return name ? t(name, PLAN_NAMES_ZH.get(name) ?? name) : name;
}
