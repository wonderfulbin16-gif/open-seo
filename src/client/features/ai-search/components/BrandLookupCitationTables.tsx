import { useLocale } from "@/client/lib/locale";
import { useState } from "react";
import { Link } from "@tanstack/react-router";
import { ArrowSquareOutIcon } from "@phosphor-icons/react";
import { fmtInt, type GridColumn, Favicon } from "@/client/components/optic";
import { safeHttpUrl } from "@/shared/safe-url";
import {
  formatPlatformLabel,
  PLATFORM_SHORT_LABEL,
} from "@/client/features/ai-search/platformLabels";
import type { BrandLookupResult } from "@/types/schemas/ai-search";
import { ModelIcon } from "./marks";

export type TopPageRow = BrandLookupResult["topPages"][number];
export type TopQueryRow = BrandLookupResult["topQueries"][number];
type Platform = TopPageRow["platform"];

type Translate = ReturnType<typeof useLocale>["t"];

function platformColumn<T extends { platform: Platform }>(
  t: Translate,
): GridColumn<T> {
  return {
    id: "platform",
    header: t("Platform", "平台"),
    width: "112px",
    hideBelow: 640,
    cell: (row) => (
      <span className="bl-platform" title={formatPlatformLabel(row.platform)}>
        <ModelIcon k={row.platform} />
        {PLATFORM_SHORT_LABEL[row.platform]}
      </span>
    ),
  };
}

function count(value: number | null) {
  return value == null ? <span className="o-nil">–</span> : fmtInt(value);
}

function urlPath(rawUrl: string): string {
  try {
    const url = new URL(rawUrl);
    const path = `${url.pathname}${url.search}`;
    return path === "/" ? "" : path;
  } catch {
    return "";
  }
}

function normalizeDomain(value: string): string {
  return value.replace(/^www\./i, "").toLowerCase();
}

/**
 * The lookup targets a domain with include_subdomains, so the target's own
 * pages can surface under any subdomain (docs.acme.com for acme.com): those
 * are marked as yours too.
 */
function isTargetDomain(domain: string, targetDomain: string): boolean {
  const candidate = normalizeDomain(domain);
  const target = normalizeDomain(targetDomain);
  return candidate === target || candidate.endsWith(`.${target}`);
}

/** A cited page: site first, then its path, linking out. */
function PageCell({
  row,
  targetDomain,
}: {
  row: TopPageRow;
  targetDomain: string | null;
}) {
  const { t } = useLocale();
  // Provider URLs are untrusted: only http(s) links become clickable.
  const href = safeHttpUrl(row.url);
  const domain = normalizeDomain(row.domain ?? "");
  const path = urlPath(row.url);
  const own =
    targetDomain != null &&
    row.domain != null &&
    isTargetDomain(row.domain, targetDomain);
  const body = (
    <>
      <span className="bl-page-top">
        <Favicon domain={domain} />
        <b>{domain || row.url}</b>
        {own ? <span className="bl-you">{t("You", "你的网站")}</span> : null}
        {href ? <ArrowSquareOutIcon className="bl-ext" aria-hidden /> : null}
      </span>
      {path ? <span className="bl-page-path">{path}</span> : null}
    </>
  );
  return href ? (
    <a
      className="bl-page"
      href={href}
      target="_blank"
      rel="noopener noreferrer"
      title={row.url}
    >
      {body}
    </a>
  ) : (
    <span className="bl-page" title={row.url}>
      {body}
    </span>
  );
}

const SHOWN_PROMPTS = 2;

/**
 * The sampled prompts whose answers cited this page, each one click from
 * Prompt Explorer. Two show; the rest open in place.
 */
function CitedForCell({
  keywords,
  projectId,
  brand,
}: {
  keywords: TopPageRow["keywords"];
  projectId: string;
  brand: string;
}) {
  const { t } = useLocale();
  const [open, setOpen] = useState(false);
  if (keywords.length === 0) return <span className="o-nil">–</span>;
  const shown = open ? keywords : keywords.slice(0, SHOWN_PROMPTS);
  const hidden = keywords.length - shown.length;
  return (
    <ul className="bl-cited">
      {shown.map((keyword) => (
        <li key={keyword.question}>
          <Link
            to="/p/$projectId/prompt-explorer"
            params={{ projectId }}
            search={{ q: keyword.question, hb: brand || undefined }}
            title={t(
              "Ask this prompt in Prompt Explorer",
              "在提示词探索中提交此提示词",
            )}
          >
            {keyword.question}
          </Link>
          {keyword.aiSearchVolume != null ? (
            <span
              className="bl-cited-vol"
              title={t(
                "AI search volume of this prompt",
                "此提示词的 AI 搜索量",
              )}
            >
              {fmtInt(keyword.aiSearchVolume)}
            </span>
          ) : null}
        </li>
      ))}
      {hidden > 0 || open ? (
        <li>
          <button
            type="button"
            className="bl-more"
            aria-expanded={open}
            onClick={() => setOpen((value) => !value)}
          >
            {open
              ? t("Show fewer", "收起")
              : t(`${hidden} more`, `另有 ${hidden} 条`)}
          </button>
        </li>
      ) : null}
    </ul>
  );
}

export function pageColumns({
  showPlatform,
  targetDomain,
  projectId,
  brand,
  t,
}: {
  showPlatform: boolean;
  targetDomain: string | null;
  projectId: string;
  brand: string;
  t: Translate;
}): GridColumn<TopPageRow>[] {
  return [
    {
      id: "url",
      header: t("Cited page", "被引用页面"),
      width: "minmax(200px, 1.1fr)",
      help: t(
        "A page cited as a source in AI answers where the searched brand or domain appears.",
        "出现所查询品牌或域名的 AI 回答中引用的来源页面。",
      ),
      cell: (row) => <PageCell row={row} targetDomain={targetDomain} />,
    },
    ...(showPlatform ? [platformColumn<TopPageRow>(t)] : []),
    {
      id: "keywords",
      header: t("Cited for", "相关提示词"),
      width: "minmax(200px, 1fr)",
      help: t(
        "Example prompts from the fetched sample where this page was cited.",
        "抽样数据中获得此页面引用的提示词示例。",
      ),
      hideBelow: 720,
      cell: (row) => (
        <CitedForCell
          keywords={row.keywords}
          projectId={projectId}
          brand={brand}
        />
      ),
    },
    {
      id: "mentions",
      header: t("Mentions", "提及次数"),
      width: "100px",
      align: "end",
      sortable: true,
      help: t(
        "How many AI answers cite this page, as the provider reports it.",
        "数据提供商统计的 AI 回答引用此页面的次数。",
      ),
      hideBelow: 520,
      cell: (row) => count(row.mentions),
    },
    {
      id: "capturedVolume",
      header: t("AI search volume", "AI 搜索量"),
      width: "144px",
      align: "end",
      sortable: true,
      help: t(
        "Estimated monthly prompt demand the provider reports for this cited page, across prompts where the searched brand or domain appears.",
        "在出现所查品牌或域名的提示词中，数据提供商估算与此引用页面相关的月度搜索需求。",
      ),
      cell: (row) => count(row.capturedVolume),
    },
  ];
}

export function queryColumns({
  showPlatform,
  projectId,
  brand,
  t,
}: {
  showPlatform: boolean;
  projectId: string;
  brand: string;
  t: Translate;
}): GridColumn<TopQueryRow>[] {
  return [
    {
      id: "question",
      header: t("Prompt", "提示词"),
      width: "minmax(220px, 1fr)",
      help: t(
        "A sampled prompt whose AI answer cited the searched brand or domain in its text or sources. The prompt itself may not name the brand.",
        "抽样提示词的 AI 回答在正文或来源中引用了所查品牌或域名，提示词本身可能没有出现该名称。",
      ),
      cell: (row) => (
        <span className="bl-q">
          <Link
            className="bl-q-text"
            to="/p/$projectId/prompt-explorer"
            params={{ projectId }}
            search={{ q: row.question, hb: brand || undefined }}
            title={t(
              "Ask this prompt in Prompt Explorer",
              "在提示词探索中提交此提示词",
            )}
          >
            {row.question}
          </Link>
          {row.brandsMentioned.length > 0 ? (
            <span className="bl-q-sub">
              {t(
                `Brands named: ${row.brandsMentioned.slice(0, 5).join(", ")}`,
                `提及品牌：${row.brandsMentioned.slice(0, 5).join("、")}`,
              )}
            </span>
          ) : null}
        </span>
      ),
    },
    ...(showPlatform ? [platformColumn<TopQueryRow>(t)] : []),
    {
      id: "aiSearchVolume",
      header: t("AI search volume", "AI 搜索量"),
      width: "144px",
      align: "end",
      sortable: true,
      help: t(
        "Estimated monthly search demand for this prompt's topic. This is prompt demand, not the number of brand mentions.",
        "此提示词主题的估算月度搜索需求。品牌提及次数单独统计。",
      ),
      cell: (row) => count(row.aiSearchVolume),
    },
  ];
}
