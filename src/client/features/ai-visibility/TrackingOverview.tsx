import { useLocale } from "@/client/lib/locale";
import { useState, type ReactNode } from "react";
import { useQuery } from "@tanstack/react-query";
import { InfoIcon, WarningIcon } from "@phosphor-icons/react";
import { cssVars, Seg } from "@/client/components/optic";
import type { AiTrend, AiTrendMetric } from "@/shared/ai-visibility";
import { Delta, EngineName } from "./marks";
import { SERIES, trendPoints, VisibilityChart } from "./VisibilityChart";
import {
  AiQueryError,
  aiDay,
  aiTrendQueryOptions,
  DEFAULT_AI_TREND_DAYS,
} from "./shared";

type Days = 7 | 28 | 90;

/** Your brand's share of every tracked brand's mentions in the latest run. */
export type ShareOfVoice = { share: number; rank: number; brands: number };

/** What the numbers can't show; an empty period is said by the chart. */
function notice(trend: AiTrend, t: ReturnType<typeof useLocale>["t"]) {
  switch (trend.comparison) {
    case "incomplete":
      return t(
        "Fewer than 90% of planned answers were collected in one period, so no change is shown.",
        "有一个周期的实际回答数低于计划数的 90%，因此不显示变化。",
      );
    case "scope_changed":
      return t(
        "No prompt and AI model has answers for the same market and brand in both periods. The tracked scope changed, so the periods can't be compared.",
        "两个周期没有在同一市场、同一品牌下重复采集到相同提示词和模型的回答。跟踪范围已变更，无法比较。",
      );
    default:
      return null;
  }
}

const rate = (value: number | null) =>
  value == null ? null : Math.round(value);

/**
 * The summary at the top of Prompt Tracking: how often AI answers name and
 * cite you over the chosen period, how that compares with the period before,
 * the trend run by run, and the same rates for each AI model.
 */
export function TrackingOverview({
  projectId,
  brand,
  collecting,
  share,
  notices,
}: {
  projectId: string;
  brand: string;
  collecting: boolean;
  /** undefined while the latest answers load. */
  share: ShareOfVoice | null | undefined;
  /** Notices about the latest run, shown under the numbers. */
  notices?: ReactNode;
}) {
  const { locale, t } = useLocale();
  const [days, setDays] = useState<Days>(DEFAULT_AI_TREND_DAYS);
  const query = useQuery(aiTrendQueryOptions(projectId, days));
  const trend = query.data;
  const message = trend ? notice(trend, t) : null;
  const warning =
    trend?.comparison === "incomplete" || trend?.comparison === "scope_changed";
  const points = trend ? trendPoints(trend, locale) : [];
  const byModel = trend && trend.engines.length > 1 ? trend.engines : null;
  const compared = trend?.comparison === "comparable";

  return (
    <section
      className="o-panel o-thick o-cast o-overview av-overview"
      // One column only once the trend shows a single model, so the panel
      // doesn't widen when the trend arrives.
      data-single={query.isError || (trend && !byModel) ? "" : undefined}
      aria-labelledby="av-brand"
    >
      <div className="o-ov-main">
        <div className="o-ov-top">
          <div className="o-ov-head">
            <h2 id="av-brand" title={brand}>
              {brand}
            </h2>
            <span className="o-grow" />
            <Seg
              label={t("Period", "时段")}
              size="sm"
              value={days}
              onChange={setDays}
              options={[
                { value: 7, label: t("7 days", "7 天") },
                { value: 28, label: t("28 days", "28 天") },
                { value: 90, label: t("90 days", "90 天") },
              ]}
            />
          </div>
          {query.isError ? (
            <div className="av-gap-top">
              <AiQueryError
                error={query.error}
                retry={() => void query.refetch()}
                retrying={query.isFetching}
              />
            </div>
          ) : (
            <dl className="o-metrics">
              <Metric
                label={t("Brand mentions", "品牌提及")}
                help={t(
                  "How often answers name your brand, averaged over prompts and AI models.",
                  "所有提示词和 AI 模型的回答中，提及你的品牌的平均频率。",
                )}
                value={trend ? rate(trend.mentions.current) : undefined}
                change={trend?.mentions}
                compared={compared}
              />
              <Metric
                label={t("Owned citations", "自有网站引用")}
                help={t(
                  "How often answers cite a page on your site.",
                  "回答引用你网站上页面的频率。",
                )}
                value={trend ? rate(trend.citations.current) : undefined}
                change={trend?.citations}
                compared={compared}
              />
              <div
                className="o-metric"
                title={t(
                  "Your share of every tracked brand's mentions in the latest run, non-branded prompts only.",
                  "上次运行中，你的品牌在所有已跟踪品牌的提及量中所占的比例，仅统计非品牌相关提示词。",
                )}
              >
                <dt>{t("Share of voice", "声量份额")}</dt>
                <dd>
                  {share === undefined ? (
                    <span className="o-ghost av-ghost-v" />
                  ) : share ? (
                    <>
                      <span className="o-v">{share.share}%</span>
                      <span className="o-u">
                        #{share.rank} of {share.brands} · latest run
                      </span>
                    </>
                  ) : (
                    <span className="o-v o-nil">–</span>
                  )}
                </dd>
              </div>
              <div className="o-metric">
                <dt>{t("Answers collected", "已收集回答")}</dt>
                <dd>
                  {trend && !trend.current.coverage.expected ? (
                    <span className="o-v o-nil">–</span>
                  ) : trend ? (
                    <>
                      <span className="o-v">
                        {trend.current.coverage.answered}
                      </span>
                      <span className="o-u">
                        of {trend.current.coverage.expected}
                      </span>
                    </>
                  ) : (
                    <span className="o-ghost av-ghost-v" />
                  )}
                </dd>
              </div>
            </dl>
          )}
          {message ? (
            <p
              className="o-notice av-notice"
              data-tone={warning ? "warn" : "info"}
              role="status"
            >
              {warning ? <WarningIcon aria-hidden /> : <InfoIcon aria-hidden />}
              <span>{message}</span>
            </p>
          ) : null}
          {notices}
        </div>
        <div className="o-trend-wrap">
          <div className="o-sub-head">
            <h3 className="o-sub-title">
              {t("Visibility over time", "可见性趋势")}
              {trend ? (
                <span className="o-hint">
                  {aiDay(trend.current.start, locale)} –{" "}
                  {aiDay(trend.current.end, locale)}
                </span>
              ) : null}
            </h3>
            <span className="av-key">
              {SERIES.map((series) => (
                <span key={series.key} className={series.className}>
                  <i aria-hidden />
                  {t(series.label, series.labelZh)}
                </span>
              ))}
            </span>
          </div>
          {query.isPending ? (
            <div className="av-chart av-chart-wait" aria-hidden>
              <span className="o-ghost" />
            </div>
          ) : query.isError ? (
            <div className="o-chart-empty av-chart-empty">
              {t("The trend isn't available right now.", "暂时无法查看趋势。")}
            </div>
          ) : points.length ? (
            <VisibilityChart points={points} />
          ) : (
            <div className="o-chart-empty av-chart-empty">
              {collecting
                ? t(
                    "The first points appear when this run finishes.",
                    "本次运行完成后，将显示首批点位。",
                  )
                : t(
                    `No finished runs in the last ${days} days.`,
                    `过去 ${days} 天没有已完成的运行。`,
                  )}
            </div>
          )}
        </div>
      </div>
      {query.isPending ? (
        <div className="av-models" aria-hidden>
          <div className="o-sub-head">
            <span className="o-ghost" style={{ width: 96 }} />
          </div>
          {[0, 1, 2].map((index) => (
            <div key={index} className="av-models-ghost">
              <span className="o-ghost" style={{ width: 110 }} />
              <span className="o-ghost" />
              <span className="o-ghost" />
            </div>
          ))}
        </div>
      ) : byModel ? (
        <div className="av-models">
          <div className="o-sub-head">
            <h3 className="o-sub-title">{t("By AI model", "按 AI 模型")}</h3>
            <span className="av-key av-key-sm" aria-hidden>
              {SERIES.map((series) => (
                <span key={series.key} className={series.className}>
                  <i />
                  {series.key === "mention"
                    ? t("Mentions", "提及")
                    : t("Citations", "引用")}
                </span>
              ))}
            </span>
          </div>
          <ul
            className="av-models-list"
            aria-label={t("Rates by AI model", "各 AI 模型的比例")}
          >
            {byModel.map((row) => (
              <li key={row.engine}>
                <EngineName engine={row.engine} />
                <ModelBar
                  label={t("Brand mentions", "品牌提及")}
                  className="av-s-mention"
                  metric={row.mentions}
                  compared={compared}
                />
                <ModelBar
                  label={t("Owned citations", "自有网站引用")}
                  className="av-s-citation"
                  metric={row.citations}
                  compared={compared}
                />
              </li>
            ))}
          </ul>
        </div>
      ) : null}
    </section>
  );
}

function Metric({
  label,
  help,
  value,
  change,
  compared,
}: {
  label: string;
  help: string;
  /** undefined while loading, null when there is nothing to rate. */
  value: number | null | undefined;
  change: AiTrendMetric | undefined;
  compared: boolean;
}) {
  return (
    <div className="o-metric" title={help}>
      <dt>{label}</dt>
      <dd>
        {value === undefined ? (
          <span className="o-ghost av-ghost-v" />
        ) : value === null ? (
          <span className="o-v o-nil">–</span>
        ) : (
          <>
            <span className="o-v">{value}%</span>
            {compared ? (
              <Delta change={change?.change ?? null} />
            ) : (
              <span className="o-u">no earlier period</span>
            )}
          </>
        )}
      </dd>
    </div>
  );
}

/** One rate for one AI model: a bar on the 0–100% scale, the value and its change. */
function ModelBar({
  label,
  className,
  metric,
  compared,
}: {
  label: string;
  className: string;
  metric: AiTrendMetric;
  compared: boolean;
}) {
  const value = rate(metric.current);
  return (
    <span
      className={`av-model-bar ${className}`}
      title={`${label}: ${value == null ? "no answers" : `${value}%`}`}
    >
      <span className="av-model-track" aria-hidden>
        <i style={cssVars({ "--v": `${value ?? 0}%` })} />
      </span>
      <b>{value == null ? "–" : `${value}%`}</b>
      <span className="av-model-delta">
        {compared ? <Delta change={metric.change} short /> : null}
      </span>
    </span>
  );
}
