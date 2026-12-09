import { useLocale } from "@/client/lib/locale";
import { useState } from "react";
import { keepPreviousData, useQuery } from "@tanstack/react-query";
import { WarningIcon, MagnifyingGlassIcon } from "@phosphor-icons/react";
import { cn } from "cn";
import { Seg, fmtInt } from "@/client/components/optic";
import { GoogleConnectionCard } from "@/client/features/integrations/GoogleConnectionCard";
import { GoogleSearchConsoleLogo } from "@/client/features/integrations/GoogleProductLogos";
import {
  formatCount,
  formatCtr,
  formatPosition,
} from "@/client/features/search-performance/SearchPerformanceColumns";
import { percentChange } from "@/client/components/MetricsTable";
import { getSearchPerformanceReport } from "@/serverFunctions/searchPerformance";
import { getDashboardEmergingQueries } from "@/serverFunctions/dashboard";
import type { SearchPerformanceDateRange } from "@/types/schemas/search-performance";
import {
  DashPanel,
  Delta,
  Freshness,
  Ghost,
  InfoTip,
  PanelError,
  PanelLink,
  Stat,
} from "./parts";
import { Legend, TrendLines } from "./TrendLines";

const RANGES = [
  { value: "last_7_days", label: ["7 days", "7 天"] },
  { value: "last_28_days", label: ["28 days", "28 天"] },
  { value: "last_3_months", label: ["3 months", "3 个月"] },
] as const;

const SERIES = [
  {
    key: "clicks",
    label: ["Clicks", "点击次数"] as const,
    color: "var(--o-dash-c1)",
    format: formatCount,
  },
  {
    key: "impressions",
    label: ["Impressions", "展示次数"] as const,
    color: "var(--o-dash-c2)",
    format: formatCount,
  },
];

/**
 * Google Search: the headline numbers against the previous period, the daily
 * trend, and the searches that started finding the site this week. Until
 * Search Console is connected, the connection card takes its place.
 */
export function SearchPanel({
  projectId,
  connected,
  siteUrl,
}: {
  projectId: string;
  connected: boolean;
  siteUrl: string | null;
}) {
  const { t } = useLocale();
  const [dateRange, setDateRange] =
    useState<SearchPerformanceDateRange>("last_28_days");
  const reportQuery = useQuery({
    queryKey: ["dashboardGscReport", projectId, siteUrl, dateRange],
    queryFn: () =>
      getSearchPerformanceReport({ data: { projectId, dateRange } }),
    enabled: connected,
    staleTime: 10 * 60_000,
    placeholderData: keepPreviousData,
  });
  const report = reportQuery.data;

  // Not connected (or a dead grant discovered by the report call): the
  // connection card sells and runs the whole flow itself.
  if (!connected || (report && !report.connected)) {
    return (
      <div id="connect-gsc" className="o-dash-connect">
        <GoogleConnectionCard provider="gsc" projectId={projectId} prominent />
      </div>
    );
  }

  const rangeLabel = RANGES.find((range) => range.value === dateRange)?.label;
  const vs = t(
    `vs the previous ${rangeLabel?.[0] ?? "period"}`,
    `与之前${rangeLabel ? ` ${rangeLabel[1]}` : "一段时间"}相比`,
  );
  const series = SERIES.map((item) => ({
    ...item,
    label: t(item.label[0], item.label[1]),
  }));

  return (
    <DashPanel
      id="search"
      wide
      title={t("Google Search", "Google 搜索")}
      icon={<GoogleSearchConsoleLogo className="size-4" />}
      action={
        <>
          <Seg
            size="sm"
            label={t("Date range", "日期范围")}
            value={dateRange}
            onChange={setDateRange}
            options={RANGES.map(({ value, label }) => ({
              value,
              label: t(label[0], label[1]),
            }))}
          />
          <PanelLink
            to="/p/$projectId/search-performance"
            params={{ projectId }}
            search={{ range: dateRange }}
          >
            {t("GSC insights", "Search Console 数据")}
          </PanelLink>
        </>
      }
    >
      <div className="o-dash-split">
        <div className="o-dash-main">
          {reportQuery.isError && !report ? (
            <PanelError
              title={t(
                "Couldn't load Search Console data",
                "无法加载 Search Console 数据",
              )}
              error={reportQuery.error}
              icon={WarningIcon}
              retrying={reportQuery.isFetching}
              onRetry={() => void reportQuery.refetch()}
            />
          ) : !report ? (
            <SearchGhost />
          ) : (
            <div
              className={cn(
                "o-dash-body",
                reportQuery.isPlaceholderData && "o-dash-refetch",
              )}
              aria-busy={reportQuery.isPlaceholderData || undefined}
            >
              <dl className="o-dash-stats">
                <Stat
                  label={t("Clicks", "点击次数")}
                  value={formatCount(report.totals.clicks)}
                >
                  <Delta
                    change={percentChange(
                      report.totals.clicks,
                      report.prevTotals.clicks,
                    )}
                    label={vs}
                  />
                </Stat>
                <Stat
                  label={t("Impressions", "展示次数")}
                  value={formatCount(report.totals.impressions)}
                >
                  <Delta
                    change={percentChange(
                      report.totals.impressions,
                      report.prevTotals.impressions,
                    )}
                    label={vs}
                  />
                </Stat>
                <Stat
                  label={t("Click-through rate", "点击率")}
                  value={formatCtr(report.totals.ctr)}
                >
                  <Delta
                    change={
                      report.prevTotals.impressions > 0
                        ? round1(
                            (report.totals.ctr - report.prevTotals.ctr) * 100,
                          )
                        : null
                    }
                    unit=" pts"
                    label={vs}
                  />
                </Stat>
                <Stat
                  label={t("Average position", "平均排名")}
                  value={
                    report.totals.impressions > 0
                      ? formatPosition(report.totals.position)
                      : "–"
                  }
                  nil={report.totals.impressions === 0}
                >
                  <Delta
                    change={
                      report.totals.impressions > 0 &&
                      report.prevTotals.impressions > 0
                        ? round1(
                            report.totals.position - report.prevTotals.position,
                          )
                        : null
                    }
                    unit=""
                    lowerIsBetter
                    label={vs}
                  />
                </Stat>
              </dl>
              <div className="o-dash-chart-head">
                <h3 className="o-sub-title">{t("Daily", "每日")}</h3>
                <Legend series={series} />
              </div>
              {report.totals.impressions > 0 ? (
                <TrendLines
                  series={series}
                  data={report.trend}
                  label={t(
                    "Daily clicks and impressions from Google Search",
                    "Google 搜索每日点击和展示次数",
                  )}
                />
              ) : (
                <div className="o-dash-chart-empty">
                  {t(
                    "No search data for this period yet.",
                    "此时间段暂无搜索数据。",
                  )}
                </div>
              )}
            </div>
          )}
        </div>
        <NewQueries projectId={projectId} siteUrl={siteUrl} />
      </div>
    </DashPanel>
  );
}

function round1(value: number) {
  return Math.round(value * 10) / 10;
}

/** Searches seen this week that weren't in the four weeks before. */
function NewQueries({
  projectId,
  siteUrl,
}: {
  projectId: string;
  siteUrl: string | null;
}) {
  const { t } = useLocale();
  const query = useQuery({
    queryKey: ["dashboardEmergingQueries", projectId, siteUrl],
    queryFn: () => getDashboardEmergingQueries({ data: { projectId } }),
    staleTime: 10 * 60_000,
    retry: false,
  });
  const data = query.data;
  const rows = data?.value.rows ?? [];

  return (
    <aside className="o-dash-side" aria-labelledby="new-queries-title">
      <div className="o-sub-head">
        <h3 className="o-sub-title o-dash-side-title" id="new-queries-title">
          {t("New this week", "本周新增")}
          {rows.length ? (
            <span className="o-count o-tnum">{fmtInt(rows.length)}</span>
          ) : null}
        </h3>
        <InfoTip label={t("About new keywords", "关于新增关键词")}>
          <p>
            {t(
              "Searches where your website recently appeared on Google.",
              "你的网站近期在 Google 搜索中出现时对应的查询词。",
            )}
          </p>
          <p>
            {t(
              "We saw these in the latest week of Search Console data, but not in the previous four weeks.",
              "这些查询词在 Search Console 最近一周的数据中出现，前四周未出现。",
            )}
          </p>
        </InfoTip>
      </div>
      {query.isPending ? (
        <ul className="o-dash-list" aria-hidden>
          {[70, 52, 64, 44, 58].map((width, index) => (
            <li key={index}>
              <Ghost width={`${width}%`} />
              <Ghost width={36} className="o-dash-n" />
              <Ghost width={24} className="o-dash-n" />
            </li>
          ))}
        </ul>
      ) : query.isError ? (
        <PanelError
          title={t("Couldn't load new keywords", "无法加载新增关键词")}
          error={query.error}
          retrying={query.isFetching}
          onRetry={() => void query.refetch()}
        />
      ) : rows.length === 0 ? (
        <div className="o-msg o-compact o-dash-fill">
          <span className="o-ic">
            <MagnifyingGlassIcon aria-hidden />
          </span>
          <h3>
            {data?.value.hasSearchData
              ? t("No new keywords this week", "本周没有新增关键词")
              : t("No search data yet", "暂无搜索数据")}
          </h3>
          {data?.value.hasSearchData ? null : (
            <p>
              {t(
                "Google hasn't reported searches for your website yet.",
                "Google 尚未提供与你的网站相关的搜索数据。",
              )}
            </p>
          )}
        </div>
      ) : (
        <>
          <div className="o-dash-list-head" aria-hidden>
            <span>{t("Keyword", "关键词")}</span>
            <span>{t("Impr.", "展示")}</span>
            <span>{t("Clicks", "点击次数")}</span>
          </div>
          <ul className="o-dash-list">
            {rows.slice(0, 6).map((row) => (
              <li key={row.query}>
                <span className="o-dash-kw" title={row.query}>
                  {row.query}
                </span>
                <span className="o-tnum o-dash-n">
                  {fmtInt(row.impressions)}
                </span>
                <span className="o-tnum o-dash-n">{fmtInt(row.clicks)}</span>
              </li>
            ))}
          </ul>
        </>
      )}
      {data ? <Freshness {...data} /> : null}
      <div className="o-dash-side-foot">
        <PanelLink
          to="/p/$projectId"
          params={{ projectId }}
          search={{ tab: "keywords" }}
          aria-label={t("View all new keywords", "查看全部新增关键词")}
        >
          {rows.length > 6
            ? `All ${fmtInt(rows.length)} new keywords`
            : t("All keywords", "所有关键词")}
        </PanelLink>
      </div>
    </aside>
  );
}

function SearchGhost() {
  return (
    <div className="o-dash-body" aria-hidden>
      <div className="o-dash-stats">
        {[64, 72, 52, 44].map((width, index) => (
          <div key={index} className="o-stat">
            <Ghost width={72} height={6} />
            <Ghost width={width} height={14} className="o-dash-ghost-v" />
          </div>
        ))}
      </div>
      <div className="o-dash-chart-head">
        <Ghost width={48} />
      </div>
      <div className="o-dash-ghost-chart" />
    </div>
  );
}
