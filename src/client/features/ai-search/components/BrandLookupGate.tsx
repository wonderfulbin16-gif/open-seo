import type { ReactNode } from "react";
import { ChartBarIcon, QuotesIcon, TrendUpIcon } from "@phosphor-icons/react";
import { PlanGate } from "@/client/features/billing/PlanGate";
import { useLocale } from "@/client/lib/locale";

const GATE_FEATURES = [
  {
    icon: TrendUpIcon,
    title: "Track AI visibility",
    titleZh: "跟踪 AI 可见度",
    body: "See estimated counts for ChatGPT and Google AI Overview answers that cite your brand, and the search demand behind them.",
    bodyZh:
      "查看 ChatGPT 和 Google AI 概览的回答中引用你品牌的估算次数，以及相关搜索需求。",
  },
  {
    icon: QuotesIcon,
    title: "See the prompts",
    titleZh: "查看提示词",
    body: "View sample user questions where LLMs reference your brand or domain.",
    bodyZh: "查看模型提到你的品牌或域名时对应的用户问题示例。",
  },
  {
    icon: ChartBarIcon,
    title: "Map the competition",
    titleZh: "了解竞争格局",
    body: "Spot the pages LLMs cite alongside you so you know who's competing for attention in AI answers.",
    bodyZh: "查看与自己同时获得 AI 引用的页面，了解谁在争夺回答中的曝光。",
  },
];

export function BrandLookupGate({
  projectId,
  children,
}: {
  projectId: string;
  children: ReactNode;
}) {
  const { t } = useLocale();
  return (
    <PlanGate
      projectId={projectId}
      feature={t("Brand Lookup", "品牌查询")}
      description={t(
        "See how ChatGPT and Google AI Overview cite any brand or domain: total mentions, sample prompts where it appears, and the pages cited alongside it.",
        "查看 ChatGPT 和 Google AI 概览如何引用品牌或域名，包括提及总量、对应的提示词示例，以及同时被引用的页面。",
      )}
      features={GATE_FEATURES.map(({ icon, title, titleZh, body, bodyZh }) => ({
        icon,
        title: t(title, titleZh),
        body: t(body, bodyZh),
      }))}
    >
      {children}
    </PlanGate>
  );
}
