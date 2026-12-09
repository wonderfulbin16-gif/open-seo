import {
  TerminalWindowIcon,
  ClipboardTextIcon,
  FolderPlusIcon,
  GlobeIcon,
  LightbulbIcon,
  SparkleIcon,
  UsersIcon,
} from "@phosphor-icons/react";
import type { DashboardActivation } from "@/server/features/dashboard/services/DashboardService";
import type { DashboardSetupStep } from "@/types/schemas/dashboard";

export const setupSteps: {
  id: DashboardSetupStep;
  label: readonly [string, string];
  detail: readonly [string, string];
  icon: typeof GlobeIcon;
  skipLabel: readonly [string, string];
}[] = [
  {
    id: "competitor",
    label: ["Explore a competitor", "研究竞争对手"],
    detail: [
      "Find topics and links worth learning from.",
      "寻找值得借鉴的主题和外链。",
    ],
    icon: GlobeIcon,
    skipLabel: ["Skip for now", "暂时跳过"],
  },
  {
    id: "keywords",
    label: ["Get keyword ideas", "查找关键词灵感"],
    detail: [
      "Start from one keyword and see what people search for.",
      "从一个关键词出发，了解大家在搜索什么。",
    ],
    icon: LightbulbIcon,
    skipLabel: ["Skip for now", "暂时跳过"],
  },
  {
    id: "audit",
    label: ["Audit your site", "审计你的网站"],
    detail: [
      "Crawl for broken links, missing tags, and indexability problems.",
      "抓取网站，检查失效链接、缺失标签和收录问题。",
    ],
    icon: ClipboardTextIcon,
    skipLabel: ["Skip for now", "暂时跳过"],
  },
  {
    id: "mcp",
    label: ["Connect your AI agent", "连接 AI 助手"],
    detail: [
      "Use OpenSEO inside Claude or your favorite agent.",
      "在 Claude 或其他常用 AI 助手中使用 OpenSEO。",
    ],
    icon: TerminalWindowIcon,
    skipLabel: ["Skip for now", "暂时跳过"],
  },
  {
    id: "skills",
    label: ["Try OpenSEO skills", "试用 OpenSEO 技能"],
    detail: [
      "Give your agent repeatable SEO workflows.",
      "让 AI 助手执行可重复的 SEO 工作流程。",
    ],
    icon: SparkleIcon,
    skipLabel: ["Dismiss", "关闭"],
  },
  {
    id: "team",
    label: ["Invite a teammate", "邀请团队成员"],
    detail: [
      "Share the work, or keep things solo for now.",
      "邀请同事协作，也可以暂时独自使用。",
    ],
    icon: UsersIcon,
    skipLabel: ["Skip", "跳过"],
  },
  {
    id: "project",
    label: ["Working on multiple websites?", "管理多个网站？"],
    detail: [
      "Create another project, or let your AI agent set up a list of sites.",
      "创建另一个项目，或让 AI 助手为一批网站创建项目。",
    ],
    icon: FolderPlusIcon,
    skipLabel: ["I only need one project", "我只需要一个项目"],
  },
];

export function isAgentConnected(activation: DashboardActivation) {
  return (
    activation.mcp.authorizedAt !== null ||
    activation.mcp.firstToolCallAt !== null
  );
}

export function getVisibleSteps(
  activation: DashboardActivation,
  includeTeam: boolean,
) {
  return setupSteps.filter((step) => {
    if (step.id === "team") return includeTeam;
    if (step.id === "skills") return isAgentConnected(activation);
    return true;
  });
}

export function getStepStatus(
  activation: DashboardActivation,
  step: DashboardSetupStep,
): "done" | "skipped" | "todo" {
  const completed: Record<DashboardSetupStep, boolean> = {
    competitor: activation.competitorResearchedAt !== null,
    keywords: activation.keywordsResearchedAt !== null,
    audit: activation.hasAudit,
    mcp: isAgentConnected(activation),
    skills: activation.hasSkillReport,
    team: activation.hasTeammate,
    project: activation.hasMultipleProjects,
  };
  if (completed[step]) return "done";
  if (!activation.dismissedSteps.includes(step)) return "todo";
  return completeWhenSkipped.has(step) ? "done" : "skipped";
}

// Skipping these marks them complete, so they never wait in "saved for later".
const completeWhenSkipped = new Set<DashboardSetupStep>([
  "skills",
  "team",
  "project",
]);
