import { useLocale } from "@/client/lib/locale";
import { Link } from "@tanstack/react-router";
import {
  ChartBarIcon,
  CaretRightIcon,
  GlobeIcon,
  ClockCounterClockwiseIcon,
  QuotesIcon,
  SparkleIcon,
  TrendUpIcon,
  UsersIcon,
  XIcon,
} from "@phosphor-icons/react";
import { cn } from "cn";
import type { ResearchScope } from "@/shared/researchScope";
import { brandScopeLabel } from "./BrandScopeMenu";
import { COMPETITOR_COST_USD, LOOKUP_COST_USD } from "./BrandSearchBar";
import { ago } from "./marks";

type HistoryItem = {
  query: string;
  competitors: string[];
  scope?: ResearchScope;
  timestamp: number;
};

type Suggestion = {
  query: string;
  competitors: string[];
  note: string;
};

const WHAT_YOU_GET = [
  {
    icon: TrendUpIcon,
    title: "How often AI cites it",
    titleZh: "AI 引用频率",
    body: "Mentions in ChatGPT and Google AI Overview answers, and the search demand behind them.",
    bodyZh: "查看 ChatGPT 与 Google AI 概览回答中的提及和相应的搜索需求。",
  },
  {
    icon: QuotesIcon,
    title: "The prompts behind the mentions",
    titleZh: "获得提及的提示词",
    body: "Sample questions whose answers cite the brand, one click from Prompt Explorer.",
    bodyZh: "查看促使 AI 引用品牌的问题示例，可一键在提示词探索中打开。",
  },
  {
    icon: ChartBarIcon,
    title: "Who else gets cited",
    titleZh: "其他被引用的对象",
    body: "The pages cited alongside it, and its share of mentions against competitors.",
    bodyZh: "查看同时被引用的页面，以及该品牌相对竞争对手的提及份额。",
  },
];

/** The URL search for one lookup. */
function lookupSearch(
  query: string,
  competitors: string[],
  scope?: ResearchScope,
) {
  return {
    q: query,
    c: competitors.length > 0 ? competitors.join(",") : undefined,
    scope,
  };
}

/**
 * Before the first lookup: past lookups, and lookups worth running for this
 * project's own site and the competitors it tracks.
 */
export function BrandStartPanels({
  projectId,
  history,
  historyLoaded,
  onRemove,
  suggestions,
}: {
  projectId: string;
  history: HistoryItem[];
  historyLoaded: boolean;
  onRemove: (timestamp: number) => void;
  suggestions: Suggestion[];
}) {
  const { locale, t } = useLocale();
  const firstVisit = historyLoaded && history.length === 0;
  return (
    <div className={cn("o-start", suggestions.length === 0 && "o-one")}>
      <section
        className="o-panel o-thick o-cast"
        aria-labelledby="recent-title"
      >
        <div className="o-sub-head">
          <h2 className="o-sub-title flex items-center gap-2" id="recent-title">
            {firstVisit ? (
              <SparkleIcon className="size-4 text-(--o-ink-3)" aria-hidden />
            ) : (
              <ClockCounterClockwiseIcon
                className="size-4 text-(--o-ink-3)"
                aria-hidden
              />
            )}
            {firstVisit
              ? t("What a lookup shows", "查询结果包含什么")
              : t("Recent lookups", "最近查询")}
          </h2>
        </div>
        {firstVisit ? (
          <ul className="bl-gets">
            {WHAT_YOU_GET.map(
              ({ icon: Icon, title, titleZh, body, bodyZh }) => (
                <li key={title}>
                  <Icon aria-hidden />
                  <span>
                    <b>{t(title, titleZh)}</b>
                    <small>{t(body, bodyZh)}</small>
                  </span>
                </li>
              ),
            )}
          </ul>
        ) : (
          <ul className="o-tiles">
            {history.slice(0, 8).map((item) => (
              <li key={item.timestamp}>
                <Link
                  className="o-tile o-has-remove"
                  from="/p/$projectId/brand-lookup"
                  to="/p/$projectId/brand-lookup"
                  params={{ projectId }}
                  search={lookupSearch(
                    item.query,
                    item.competitors,
                    item.scope,
                  )}
                  replace
                >
                  <GlobeIcon aria-hidden />
                  <span className="o-tile-main">
                    <b>
                      {item.query}
                      {/* Only non-default scopes are stored, so this always adds
                          something the query doesn't say. */}
                      {item.scope ? (
                        <span className="bl-tile-scope">
                          {brandScopeLabel(item.scope, t)}
                        </span>
                      ) : null}
                    </b>
                    <small>
                      <span className="truncate">
                        {item.competitors.length > 0
                          ? t(
                              `vs ${item.competitors.join(", ")}`,
                              `对比 ${item.competitors.join("、")}`,
                            )
                          : t("No competitors", "未添加竞争对手")}
                      </span>
                    </small>
                  </span>
                  <span className="o-note o-tnum">
                    {ago(item.timestamp, locale)}
                  </span>
                </Link>
                <button
                  type="button"
                  className="o-btn o-btn-quiet o-sm o-icon-btn o-remove"
                  aria-label={t(
                    `Remove ${item.query} from recent lookups`,
                    `从最近查询中移除 ${item.query}`,
                  )}
                  onClick={() => onRemove(item.timestamp)}
                >
                  <XIcon aria-hidden />
                </button>
              </li>
            ))}
          </ul>
        )}
      </section>

      {suggestions.length > 0 ? (
        <section
          className="o-panel o-thick o-cast"
          aria-labelledby="suggested-title"
        >
          <div className="o-sub-head">
            <h2
              className="o-sub-title flex items-center gap-2"
              id="suggested-title"
            >
              <SparkleIcon className="size-4 text-(--o-ink-3)" aria-hidden />
              {t("Suggested for your site", "为你的网站推荐")}
            </h2>
          </div>
          <ul className="o-tiles">
            {suggestions.map((suggestion) => {
              const cost =
                LOOKUP_COST_USD +
                (suggestion.competitors.length > 0 ? COMPETITOR_COST_USD : 0);
              return (
                <li
                  key={`${suggestion.query}|${suggestion.competitors.join()}`}
                >
                  <Link
                    className="o-tile"
                    from="/p/$projectId/brand-lookup"
                    to="/p/$projectId/brand-lookup"
                    params={{ projectId }}
                    search={lookupSearch(
                      suggestion.query,
                      suggestion.competitors,
                    )}
                    replace
                  >
                    {suggestion.competitors.length > 0 ? (
                      <UsersIcon aria-hidden />
                    ) : (
                      <GlobeIcon aria-hidden />
                    )}
                    <span className="o-tile-main">
                      <b>
                        {suggestion.query}
                        {suggestion.competitors.length > 0
                          ? t(
                              ` vs ${suggestion.competitors.join(", ")}`,
                              ` 对比 ${suggestion.competitors.join("、")}`,
                            )
                          : ""}
                      </b>
                      <small>{suggestion.note}</small>
                    </span>
                    <span
                      className="o-note o-tnum"
                      title={t("Estimated cost", "预计费用")}
                    >
                      ${cost.toFixed(2)}
                    </span>
                    <CaretRightIcon className="o-chev" aria-hidden />
                  </Link>
                </li>
              );
            })}
          </ul>
        </section>
      ) : null}
    </div>
  );
}
