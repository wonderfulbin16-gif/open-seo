import type { ReportListItem } from "@/serverFunctions/reports";

const ACRONYMS: Record<string, string> = {
  ai: "AI",
  ga4: "GA4",
  gsc: "GSC",
  seo: "SEO",
  serp: "SERP",
};

const CHINESE_SKILLS: Readonly<Record<string, string>> = {
  "seo-coach": "SEO 指导",
  "seo-project-setup": "SEO 项目设置",
  "seo-audit": "SEO 审计",
  "ai-visibility-audit": "AI 可见度审计",
  "ai-prompt-research": "AI 提示词研究",
  "keyword-research": "关键词研究",
  "keyword-clustering": "关键词聚类",
  "competitive-landscape": "竞争格局",
  "competitor-analysis": "竞争对手分析",
  "link-prospecting": "潜在外链分析",
  "local-seo": "本地 SEO",
  "seo-report": "SEO 报告",
};

/** "seo-audit" reads as "SEO audit", "ai-visibility-audit" as "AI visibility audit". */
function skillLabel(skill: string): string {
  const words = skill
    .split(/[-_\s]+/)
    .filter(Boolean)
    .map((word) => ACRONYMS[word.toLowerCase()] ?? word.toLowerCase());
  const sentence = words.join(" ");
  return sentence.charAt(0).toUpperCase() + sentence.slice(1);
}

/**
 * What kind of report it is: the template it followed, else the skill that
 * produced it, else nothing. A reader tells two reports on one site apart by it.
 */
export function reportKind(
  report: Pick<ReportListItem, "templateName" | "skill">,
  locale?: string,
): { label: string; template: boolean } | null {
  if (report.templateName)
    return { label: report.templateName, template: true };
  if (report.skill) {
    const chinese =
      locale === "zh-CN" && Object.hasOwn(CHINESE_SKILLS, report.skill)
        ? CHINESE_SKILLS[report.skill]
        : undefined;
    return { label: chinese ?? skillLabel(report.skill), template: false };
  }
  return null;
}

export const reportSorters: Record<
  string,
  (a: ReportListItem, b: ReportListItem, locale: string) => number
> = {
  title: (a, b) => a.title.localeCompare(b.title),
  kind: (a, b, locale) =>
    (reportKind(a, locale)?.label ?? "￿").localeCompare(
      reportKind(b, locale)?.label ?? "￿",
      locale === "zh-CN" ? locale : undefined,
    ),
  updated: (a, b) => a.updatedAt.localeCompare(b.updatedAt),
};

const dateTimeOptions = { dateStyle: "medium", timeStyle: "short" } as const;
const dateTime = new Intl.DateTimeFormat("en-US", dateTimeOptions);
const dateTimeChinese = new Intl.DateTimeFormat("zh-CN", dateTimeOptions);

/** "Nov 28, 2026, 3:04 PM", for a tooltip beside a relative time. */
export function fullDate(iso: string, locale?: string): string {
  const date = new Date(iso);
  if (Number.isNaN(date.getTime())) return "";
  return (locale === "zh-CN" ? dateTimeChinese : dateTime).format(date);
}
