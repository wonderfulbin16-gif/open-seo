import type { ReportListItem } from "@/serverFunctions/reports";

const ACRONYMS: Record<string, string> = {
  ai: "AI",
  ga4: "GA4",
  gsc: "GSC",
  seo: "SEO",
  serp: "SERP",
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
): { label: string; template: boolean } | null {
  if (report.templateName)
    return { label: report.templateName, template: true };
  if (report.skill) return { label: skillLabel(report.skill), template: false };
  return null;
}

const dateTimeOptions = { dateStyle: "medium", timeStyle: "short" } as const;
const dateTime = new Intl.DateTimeFormat("en-US", dateTimeOptions);
const dateTimeChinese = new Intl.DateTimeFormat("zh-CN", dateTimeOptions);

/** "Nov 28, 2026, 3:04 PM", for a tooltip beside a relative time. */
export function fullDate(iso: string, locale?: string): string {
  const date = new Date(iso);
  if (Number.isNaN(date.getTime())) return "";
  return (locale === "zh-CN" ? dateTimeChinese : dateTime).format(date);
}
