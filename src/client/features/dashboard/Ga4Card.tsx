import { useLocale } from "@/client/lib/locale";
import { useQuery } from "@tanstack/react-query";
import { WarningIcon } from "@phosphor-icons/react";
import { percentChange } from "@/client/components/MetricsTable";
import { GoogleAnalyticsLogo } from "@/client/features/integrations/GoogleProductLogos";
import {
  formatCount,
  formatCtr,
} from "@/client/features/search-performance/SearchPerformanceColumns";
import { getGa4DashboardReport } from "@/serverFunctions/ga4";
import { Ga4ConnectCard } from "./Ga4ConnectCard";
import {
  DashPanel,
  Delta,
  Ghost,
  MetaParts,
  PanelError,
  PanelLink,
  Stat,
} from "./parts";
import { TrendLines } from "./TrendLines";

const SERIES = [
  {
    key: "sessions",
    label: ["Sessions", "会话"] as const,
    color: "var(--o-dash-c1)",
    format: formatCount,
  },
];

function statValue(value: number | null, format: (value: number) => string) {
  return value === null ? "–" : format(value);
}

/** Organic traffic from Google Analytics over the last 28 days. */
export function Ga4Card({
  projectId,
  connected,
}: {
  projectId: string;
  connected: boolean;
}) {
  const { t } = useLocale();
  const reportQuery = useQuery({
    queryKey: ["dashboardGa4Report", projectId],
    queryFn: () => getGa4DashboardReport({ data: { projectId } }),
    enabled: connected,
  });
  const report = reportQuery.data;

  // Not connected (or a dead grant discovered by the report call): the
  // connection card sells and runs the whole flow itself.
  if (!connected || (report && !report.connected)) {
    return <Ga4ConnectCard projectId={projectId} connected={connected} />;
  }

  const vs = t("vs the previous 28 days", "与之前 28 天相比");
  return (
    <DashPanel
      id="traffic"
      title={t("Organic traffic", "自然搜索流量")}
      icon={<GoogleAnalyticsLogo className="size-4" />}
      meta={
        <MetaParts
          parts={["Google Analytics", t("last 28 days", "过去 28 天")]}
        />
      }
      action={
        <PanelLink
          to="/p/$projectId/settings"
          params={{ projectId }}
          hash="google-analytics"
        >
          {t("Manage", "管理")}
        </PanelLink>
      }
    >
      {reportQuery.isError ? (
        <PanelError
          title={t(
            "Couldn't load Google Analytics data",
            "无法加载 Google Analytics 数据",
          )}
          error={reportQuery.error}
          icon={WarningIcon}
          retrying={reportQuery.isFetching}
          onRetry={() => void reportQuery.refetch()}
        />
      ) : !report ? (
        <div className="o-dash-body" aria-hidden>
          <div className="o-dash-stats">
            {[56, 48, 52, 40].map((width, index) => (
              <div key={index} className="o-stat">
                <Ghost width={72} height={6} />
                <Ghost width={width} height={14} className="o-dash-ghost-v" />
              </div>
            ))}
          </div>
          <div className="o-dash-ghost-chart o-short" />
        </div>
      ) : !report.totals.sessions ? (
        // Null sessions (no report row) and 0 both land here: a zero-session
        // period would otherwise draw a flat line in an empty box.
        <div className="o-dash-body">
          <div className="o-dash-chart-empty o-dash-fill">
            {t(
              "No organic search traffic recorded in the last 28 days yet.",
              "过去 28 天暂无自然搜索流量记录。",
            )}
          </div>
        </div>
      ) : (
        <div className="o-dash-body">
          <dl className="o-dash-stats">
            <Stat
              label={t("Sessions", "会话")}
              value={statValue(report.totals.sessions, formatCount)}
            >
              <Delta
                change={percentChange(
                  report.totals.sessions,
                  report.prevTotals.sessions,
                )}
                label={vs}
              />
            </Stat>
            <Stat
              label={t("Active users", "活跃用户")}
              value={statValue(report.totals.activeUsers, formatCount)}
            >
              <Delta
                change={percentChange(
                  report.totals.activeUsers,
                  report.prevTotals.activeUsers,
                )}
                label={vs}
              />
            </Stat>
            <Stat
              label={t("Engagement rate", "互动率")}
              value={statValue(report.totals.engagementRate, formatCtr)}
            >
              <Delta
                change={
                  report.totals.engagementRate !== null &&
                  report.prevTotals.engagementRate !== null &&
                  report.prevTotals.sessions
                    ? Math.round(
                        (report.totals.engagementRate -
                          report.prevTotals.engagementRate) *
                          1000,
                      ) / 10
                    : null
                }
                unit=" pts"
                label={vs}
              />
            </Stat>
            <Stat
              label={t("Key events", "关键事件")}
              value={statValue(report.totals.keyEvents, formatCount)}
            >
              <Delta
                change={percentChange(
                  report.totals.keyEvents,
                  report.prevTotals.keyEvents,
                )}
                label={vs}
              />
            </Stat>
          </dl>
          <TrendLines
            series={SERIES.map((series) => ({
              ...series,
              label: t(...series.label),
            }))}
            data={report.trend}
            label={t("Daily organic sessions", "每日自然搜索会话")}
          />
        </div>
      )}
    </DashPanel>
  );
}
