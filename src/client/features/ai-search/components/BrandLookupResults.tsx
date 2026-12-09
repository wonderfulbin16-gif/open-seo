import { useLocale } from "@/client/lib/locale";
import type { ReactNode } from "react";
import {
  InfoIcon,
  ArrowClockwiseIcon,
  MagnifyingGlassIcon,
  WarningIcon,
  UsersIcon,
} from "@phosphor-icons/react";
import { fmtInt, SectionMessage, Spinner } from "@/client/components/optic";
import {
  TrendChart,
  trendRange,
} from "@/client/features/keywords/optic/TrendChart";
import { formatPlatformLabel } from "@/client/features/ai-search/platformLabels";
import { brandScopeLabel } from "./BrandScopeMenu";
import type { BrandLookupResult } from "@/types/schemas/ai-search";
import { BrandLookupCitations } from "./BrandLookupCitationsCard";
import {
  BrandLookupShareOfVoice,
  sharePercent,
} from "./BrandLookupShareOfVoice";
import { DomainLevelBadge } from "./DomainLevelBadge";
import { ago, ModelIcon } from "./marks";

const DOMAIN_LEVEL_TIP =
  "AI search providers report mentions per domain, not per page. This number covers the whole domain; the cited pages below are limited to your scope.";

type Platform = BrandLookupResult["perPlatform"][number];

/**
 * A lookup's results, summary first: how often AI answers cite the brand, the
 * demand behind those answers, and its share against competitors. The prompts
 * and pages that cite it follow.
 */
export function BrandLookupResults({
  result,
  projectId,
  onAddCompetitors,
  onRetry,
  retrying,
  onSearchAgain,
}: {
  result: BrandLookupResult;
  projectId: string;
  /** Opens the competitors field in the search bar. */
  onAddCompetitors: () => void;
  onRetry: () => void;
  retrying: boolean;
  /** Focuses the search bar. */
  onSearchAgain: () => void;
}) {
  const { t } = useLocale();
  if (!result.hasData) {
    const failed = result.perPlatform.filter((p) => p.status === "error");
    const allFailed =
      result.perPlatform.length > 0 &&
      failed.length === result.perPlatform.length;
    return (
      <section className="o-panel o-thick o-cast">
        {allFailed ? (
          <SectionMessage
            icon={WarningIcon}
            tone="warn"
            title={t(
              "AI mention data isn't available right now",
              "暂时无法获取 AI 提及数据",
            )}
            actions={
              <button
                type="button"
                className="o-btn o-btn-secondary o-sm"
                onClick={onRetry}
                disabled={retrying}
              >
                {retrying ? (
                  <Spinner size="xs" />
                ) : (
                  <ArrowClockwiseIcon aria-hidden />
                )}
                {t("Try again", "重试")}
              </button>
            }
          >
            {t(
              `We couldn't reach ChatGPT or Google AI Overview data for ${result.resolvedTarget}. Try again in a few minutes.`,
              `暂时无法取得 ${result.resolvedTarget} 的 ChatGPT 或 Google AI 概览数据，请稍后重试。`,
            )}
          </SectionMessage>
        ) : (
          <SectionMessage
            icon={InfoIcon}
            title={t(
              `No AI mentions found for ${result.resolvedTarget}`,
              `未找到提及 ${result.resolvedTarget} 的 AI 回答`,
            )}
            actions={
              <button
                type="button"
                className="o-btn o-btn-secondary o-sm"
                onClick={onSearchAgain}
              >
                <MagnifyingGlassIcon aria-hidden />
                {t("Look up another brand", "查询其他品牌")}
              </button>
            }
          >
            {failed.length > 0
              ? t(
                  `${failed.map((p) => formatPlatformLabel(p.platform)).join(" and ")} ${failed.length === 1 ? "was" : "were"} unavailable, so some mentions may be missing.`,
                  `${failed.map((p) => formatPlatformLabel(p.platform)).join("、")} 暂不可用，可能缺少部分提及记录。`,
                )
              : t(
                  "Neither ChatGPT nor Google AI Overview cites it in the answers the provider samples.",
                  "在数据提供商抽样的回答中，ChatGPT 和 Google AI 概览都未引用此对象。",
                )}
          </SectionMessage>
        )}
      </section>
    );
  }

  return (
    <>
      <Overview result={result} onAddCompetitors={onAddCompetitors} />
      <BrandLookupCitations result={result} projectId={projectId} />
    </>
  );
}

function Overview({
  result,
  onAddCompetitors,
}: {
  result: BrandLookupResult;
  onAddCompetitors: () => void;
}) {
  const { locale, t } = useLocale();
  const sov = result.shareOfVoice;
  const target = sov?.entries.find((entry) => entry.isTarget) ?? null;
  const rank = target && sov ? sov.entries.indexOf(target) + 1 : null;
  const trend = result.monthlyVolume.map((entry) => ({
    year: entry.year,
    month: entry.month,
    searchVolume: entry.volume ?? 0,
  }));
  const range = trendRange(trend);
  const domainLevel = result.aggregatesAreDomainLevel;

  return (
    <section
      className="o-panel bl-overview o-thick o-cast"
      aria-labelledby="bl-title"
    >
      <div className="bl-ov-main">
        <div className="o-ov-top">
          <div className="o-ov-head">
            <h2 id="bl-title" title={result.resolvedTarget}>
              {result.resolvedTarget}
            </h2>
            <span className="o-tag">
              {result.detectedTargetType === "domain"
                ? t("Domain", "域名")
                : t("Brand name", "品牌名称")}
              {result.scope ? (
                <>
                  <span className="bl-tag-sep" aria-hidden>
                    ·
                  </span>
                  {brandScopeLabel(result.scope, t)}
                </>
              ) : null}
            </span>
            {domainLevel ? (
              <DomainLevelBadge
                tooltip={t(
                  DOMAIN_LEVEL_TIP,
                  "AI 搜索数据按域名统计提及次数。此数字覆盖整个域名，下方引用页面仅显示所选范围。",
                )}
              />
            ) : null}
            <span className="o-grow" />
            <span className="pe-when">
              {t("Updated", "更新于")}{" "}
              {ago(new Date(result.fetchedAt).getTime(), locale)}
            </span>
          </div>
          <dl className="o-metrics">
            <Metric
              label={t("AI mentions", "AI 提及次数")}
              help={t(
                "AI answers that mention the brand or cite its website.",
                "提及该品牌或引用其网站的 AI 回答。",
              )}
              value={result.totalMentions}
              split={result.perPlatform.map((p) => ({
                platform: p,
                value: p.mentions,
              }))}
            />
            <Metric
              label={t("AI search volume", "AI 搜索量")}
              help={t(
                "Estimated monthly searches for prompts where the brand appears in AI answers.",
                "AI 回答中出现该品牌的提示词，估算每月搜索次数。",
              )}
              value={result.totalAiSearchVolume}
              split={result.perPlatform.map((p) => ({
                platform: p,
                value: p.aiSearchVolume,
              }))}
            />
            {target && sov ? (
              <div className="o-metric">
                <dt>{t("Share of voice", "提及份额")}</dt>
                <dd>
                  <span
                    className={target.sharePct == null ? "o-v o-nil" : "o-v"}
                  >
                    {target.sharePct == null
                      ? "–"
                      : sharePercent(target.sharePct)}
                  </span>
                </dd>
                <p className="bl-split">
                  {rank === 1
                    ? t(
                        `Leads ${sov.entries.length - 1} ${sov.entries.length === 2 ? "competitor" : "competitors"}`,
                        `领先 ${sov.entries.length - 1} 个竞争对手`,
                      )
                    : t(
                        `${ordinal(rank ?? 0)} of ${sov.entries.length}, behind ${sov.entries[0]?.label}`,
                        `在 ${sov.entries.length} 个对象中排名第 ${rank ?? 0}，落后于 ${sov.entries[0]?.label}`,
                      )}
                </p>
              </div>
            ) : null}
          </dl>
        </div>
        <div className="o-trend-wrap">
          <div className="o-sub-head">
            <h3 className="o-sub-title">
              {t("Search demand by month", "每月搜索需求")}
              {range ? <span className="o-hint">{range}</span> : null}
            </h3>
          </div>
          {trend.length > 0 ? (
            <TrendChart
              trend={trend}
              label={t(
                `Monthly searches for prompts whose answers cite ${result.resolvedTarget}`,
                `回答引用 ${result.resolvedTarget} 的提示词月度搜索量`,
              )}
            />
          ) : (
            <div className="o-chart-empty">
              {t("No monthly data for this lookup", "此次查询暂无月度数据")}
            </div>
          )}
          <p className="bl-trend-note">
            {t(
              `Monthly searches for the sampled prompts whose AI answers cite ${result.resolvedTarget}.`,
              `抽样提示词的月度搜索量（其 AI 回答引用了 ${result.resolvedTarget}）。`,
            )}
          </p>
        </div>
      </div>
      <aside
        className="bl-ov-side"
        aria-label={t("Share of voice", "提及份额")}
      >
        {sov ? (
          <BrandLookupShareOfVoice
            shareOfVoice={sov}
            isDomainLevel={domainLevel}
          />
        ) : (
          <CompareInvite onAdd={onAddCompetitors} />
        )}
      </aside>
    </section>
  );
}

function Metric({
  label,
  help,
  value,
  split,
}: {
  label: string;
  help: string;
  value: number | null;
  split: { platform: Platform; value: number | null }[];
}) {
  const { t } = useLocale();
  return (
    <div className="o-metric">
      <dt title={help}>{label}</dt>
      <dd>
        <span className={value == null ? "o-v o-nil" : "o-v"}>
          {fmtInt(value)}
        </span>
      </dd>
      <p className="bl-split">
        {split.map(({ platform, value: part }) => (
          <span
            key={platform.platform}
            title={
              platform.platform === "chat_gpt"
                ? t(
                    "ChatGPT data covers US English only.",
                    "ChatGPT 数据仅覆盖美国英语。",
                  )
                : undefined
            }
          >
            <ModelIcon k={platform.platform} />
            {platform.platform === "chat_gpt" ? "ChatGPT" : "Google"}{" "}
            {platform.status === "error" ? (
              <em className="bl-bad">{t("unavailable", "不可用")}</em>
            ) : (
              <b className="o-tnum">{fmtInt(part)}</b>
            )}
          </span>
        ))}
      </p>
    </div>
  );
}

function CompareInvite({ onAdd }: { onAdd: () => void }): ReactNode {
  const { t } = useLocale();
  return (
    <div className="bl-invite">
      <span className="bl-invite-ic">
        <UsersIcon aria-hidden />
      </span>
      <h3>{t("Compare with competitors", "比较竞争对手")}</h3>
      <p>
        {t(
          "Add up to five brands or domains to see your share of AI mentions next to theirs.",
          "最多添加五个品牌或域名，比较你与竞争对手在 AI 回答中的提及份额。",
        )}
      </p>
      <button
        type="button"
        className="o-btn o-btn-secondary o-sm"
        onClick={onAdd}
      >
        {t("Add competitors", "添加竞争对手")}
      </button>
    </div>
  );
}

function ordinal(n: number) {
  const suffix =
    n % 100 >= 11 && n % 100 <= 13
      ? "th"
      : (({ 1: "st", 2: "nd", 3: "rd" } as Record<number, string>)[n % 10] ??
        "th");
  return `${n}${suffix}`;
}
