import {
  RESEARCH_SCOPE_DESCRIPTIONS,
  RESEARCH_SCOPE_LABELS,
  type ResearchScope,
} from "@/shared/researchScope";

const chineseLabels: Record<ResearchScope, string> = {
  exact_url: "精确网址",
  subfolder: "子目录",
  domain: "域名",
  subdomains: "所有子域名",
};

const chineseDescriptions: Record<ResearchScope, string> = {
  exact_url: "仅此页面",
  subfolder: "包括此路径和下级页面",
  domain: "仅此主机名，不含子域名",
  subdomains: "包括此域名及其所有子域名",
};

export function researchScopeCopy(scope: ResearchScope, locale: string) {
  return locale === "zh-CN"
    ? { label: chineseLabels[scope], description: chineseDescriptions[scope] }
    : {
        label: RESEARCH_SCOPE_LABELS[scope],
        description: RESEARCH_SCOPE_DESCRIPTIONS[scope],
      };
}
