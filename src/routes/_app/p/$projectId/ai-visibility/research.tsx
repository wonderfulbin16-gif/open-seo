import { useLocale } from "@/client/lib/locale";
import { createFileRoute } from "@tanstack/react-router";
import { LinkIcon, ListPlusIcon, ChatsIcon } from "@phosphor-icons/react";
import { z } from "zod";
import { PromptResearchPage } from "@/client/features/ai-visibility/PromptResearchPage";
import { PlanGate } from "@/client/features/billing/PlanGate";
import { pageHead } from "@/client/lib/pageHead";

export const Route = createFileRoute(
  "/_app/p/$projectId/ai-visibility/research",
)({
  head: () => pageHead("Prompt Research"),
  validateSearch: z.object({ q: z.string().trim().max(100).optional() }),
  component: AiResearchRoute,
});

const PROMPT_RESEARCH_FEATURES = [
  {
    icon: ChatsIcon,
    title: "Questions about your market",
    titleZh: "查找与你的市场相关的问题",
    body: "See the questions people ask about a keyword, most common first, with ChatGPT's answer to each.",
    bodyZh:
      "按热度查看人们围绕某个关键词提出的问题，以及 ChatGPT 对每个问题的回答。",
  },
  {
    icon: LinkIcon,
    title: "Who gets cited",
    titleZh: "谁获得了引用",
    body: "See which sites ChatGPT cited when it answered, and whether yours is one of them.",
    bodyZh: "查看 ChatGPT 的回答引用了哪些网站，其中是否有你的网站。",
  },
  {
    icon: ListPlusIcon,
    title: "Track the ones that matter",
    titleZh: "跟踪关键问题",
    body: "Pick the questions worth watching and add them to Prompt Tracking in one step.",
    bodyZh: "选择值得关注的问题，一键加入提示词跟踪。",
  },
];

function AiResearchRoute() {
  const { t } = useLocale();
  const { projectId } = Route.useParams();
  const { q } = Route.useSearch();
  return (
    <PlanGate
      projectId={projectId}
      feature={t("Prompt Research", "提示词研究")}
      description={t(
        "Find questions people ask about your market, see how ChatGPT answers them, and check which sites the answers cite.",
        "了解人们对你的市场提出的问题、ChatGPT 的回答以及其中引用的网站。",
      )}
      features={PROMPT_RESEARCH_FEATURES.map(
        ({ icon, title, titleZh, body, bodyZh }) => ({
          icon,
          title: t(title, titleZh),
          body: t(body, bodyZh),
        }),
      )}
    >
      <PromptResearchPage key={projectId} projectId={projectId} keyword={q} />
    </PlanGate>
  );
}
