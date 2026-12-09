import { useLocale } from "@/client/lib/locale";
import { Link } from "@tanstack/react-router";
import { useMutation, useQueryClient } from "@tanstack/react-query";
import {
  WarningIcon,
  CheckCircleIcon,
  GlobeIcon,
  ScanIcon,
} from "@phosphor-icons/react";
import { AuditStatus } from "@/shared/audit-status";
import { auditIssueCopy } from "@/client/features/audit/results/issueCopy";
import { getStandardErrorMessage } from "@/client/lib/error-messages";
import { cssVars, fmtInt, Spinner } from "@/client/components/optic";
import { startAudit } from "@/serverFunctions/audit";
import type { DashboardAuditSummary } from "@/server/features/dashboard/services/DashboardService";
import {
  DashPanel,
  formatDay,
  MetaParts,
  PanelError,
  PanelLink,
} from "./parts";

const SEVERITY = {
  critical: { label: ["Critical", "严重"], color: "var(--o-bad)" },
  warning: { label: ["Warning", "警告"], color: "var(--o-warn)" },
  info: { label: ["Info", "提示"], color: "var(--o-info)" },
} as const;

const icon = <GlobeIcon className="o-dash-src-ic" aria-hidden />;

/**
 * The latest site audit: its worst issues and how many pages each touches,
 * live progress while a scan runs, or the button that starts the first one.
 */
export function SiteHealthPanel({
  projectId,
  domain,
  audit,
  error,
  retrying,
  onRetry,
}: {
  projectId: string;
  domain: string | null;
  audit: DashboardAuditSummary | null;
  /** The overview failed to load; shown in place of the audit. */
  error: unknown;
  retrying: boolean;
  onRetry: () => void;
}) {
  const { locale, t } = useLocale();
  const queryClient = useQueryClient();
  const scan = useMutation({
    mutationFn: () =>
      startAudit({
        data: {
          projectId,
          startUrl: `https://${domain}`,
          maxPages: 50,
          renderJavaScript: true,
        },
      }),
    onSuccess: () =>
      void queryClient.invalidateQueries({
        queryKey: ["dashboardOverview", projectId],
      }),
    meta: { errorToast: false },
  });

  if (error && !audit)
    return (
      <DashPanel
        id="health"
        title={t("Site health", "网站健康状况")}
        icon={icon}
      >
        <PanelError
          title={t("Couldn't load site health", "无法加载网站健康数据")}
          error={error}
          icon={WarningIcon}
          retrying={retrying}
          onRetry={onRetry}
        />
      </DashPanel>
    );

  if (!audit)
    return (
      <DashPanel
        id="health"
        title={t("Site health", "网站健康状况")}
        icon={icon}
      >
        <div className="o-msg o-dash-fill">
          <span className="o-ic">
            <ScanIcon aria-hidden />
          </span>
          <h3>
            {t(
              "Find what's holding your website back",
              "找出影响网站表现的问题",
            )}
          </h3>
          <p>
            {t(
              "Scan up to 50 pages for broken links, missing titles and pages Google can't index.",
              "最多扫描 50 个页面，查找失效链接、缺失标题和 Google 无法收录的页面。",
            )}
          </p>
          {scan.isError ? (
            <p className="o-dash-error" role="alert">
              {getStandardErrorMessage(
                scan.error,
                "Could not start your scan.",
              )}
            </p>
          ) : null}
          <div className="o-actions">
            {domain ? (
              <button
                type="button"
                className="o-btn o-btn-primary o-sm"
                disabled={scan.isPending}
                onClick={() => scan.mutate()}
              >
                {scan.isPending ? <Spinner size="xs" /> : null}
                {scan.isPending
                  ? t("Starting scan", "正在启动扫描")
                  : t("Scan my website", "扫描我的网站")}
              </button>
            ) : (
              <Link
                to="/p/$projectId/settings"
                params={{ projectId }}
                className="o-btn o-btn-primary o-sm"
              >
                {t("Add your website", "添加你的网站")}
              </Link>
            )}
          </div>
        </div>
      </DashPanel>
    );

  if (audit.status === AuditStatus.Running) {
    const isLighthouse = audit.currentPhase === "lighthouse";
    const isFinalizing = audit.currentPhase === "finalizing";
    const checked = isLighthouse
      ? audit.lighthouseCompleted + audit.lighthouseFailed
      : audit.pagesCrawled;
    const total = isLighthouse ? audit.lighthouseTotal : audit.pagesTotal;
    // A running crawl has at most a partial issue list, and an empty one is
    // not the same as a healthy site, so show progress instead.
    return (
      <DashPanel
        id="health"
        title={t("Site health", "网站健康状况")}
        icon={icon}
        meta={t(
          `Started ${formatDay(audit.startedAt)}`,
          `${formatDay(audit.startedAt)}开始`,
        )}
        action={
          <PanelLink
            to="/p/$projectId/audit"
            params={{ projectId }}
            search={{ auditId: audit.id }}
          >
            {t("View progress", "查看进度")}
          </PanelLink>
        }
      >
        <div className="o-dash-body o-dash-progress" role="status">
          <div className="o-dash-progress-head">
            <Spinner />
            <b>
              {isLighthouse
                ? t("Running Lighthouse checks", "正在运行 Lighthouse 检查")
                : isFinalizing
                  ? t("Preparing your results", "正在准备结果")
                  : audit.currentPhase === "discovery"
                    ? t("Finding pages to scan", "正在查找待扫描的页面")
                    : t("Scanning your website", "正在扫描你的网站")}
            </b>
          </div>
          {!isFinalizing ? (
            <div
              className="o-dash-bar"
              role="progressbar"
              aria-label={
                isLighthouse
                  ? t("Lighthouse checks", "Lighthouse 检查")
                  : t("Pages crawled", "已抓取页面")
              }
              aria-valuemin={0}
              aria-valuemax={total || 1}
              aria-valuenow={checked}
            >
              <i
                style={{
                  width: `${Math.min(100, (checked / (total || 1)) * 100)}%`,
                }}
              />
            </div>
          ) : null}
          <p className="o-dash-quiet o-tnum">
            {isLighthouse
              ? `${fmtInt(checked)} of ${fmtInt(total)} checks${audit.lighthouseFailed > 0 ? ` (${fmtInt(audit.lighthouseFailed)} failed)` : ""}`
              : isFinalizing
                ? `${fmtInt(audit.pagesCrawled)} pages crawled. Finishing your report.`
                : `${fmtInt(checked)} of up to ${fmtInt(total)} pages crawled`}
          </p>
        </div>
      </DashPanel>
    );
  }

  const failed = audit.status === AuditStatus.Failed;
  const refused = audit.status === AuditStatus.Refused;
  const completed = audit.status === AuditStatus.Completed;
  return (
    <DashPanel
      id="health"
      title={t("Site health", "网站健康状况")}
      icon={icon}
      meta={
        <MetaParts
          parts={[
            t(
              `${fmtInt(audit.pagesCrawled)} ${audit.pagesCrawled === 1 ? "page" : "pages"}`,
              `${fmtInt(audit.pagesCrawled)} 个页面`,
            ),
            t(
              `scanned ${formatDay(audit.startedAt)}`,
              `${formatDay(audit.startedAt)}扫描`,
            ),
          ]}
        />
      }
      action={
        <PanelLink
          to="/p/$projectId/audit"
          params={{ projectId }}
          search={{ auditId: audit.id, tab: "issues" }}
        >
          {t("Review issues", "查看问题")}
        </PanelLink>
      }
    >
      <div className="o-dash-body">
        {failed || refused ? (
          <p className="o-error-strip o-dash-inline-strip" role="status">
            <WarningIcon aria-hidden />
            <span>
              {refused
                ? t(
                    "Your site refused our crawler, so the latest scan couldn't reach any pages.",
                    "你的网站拒绝抓取请求，因此最新扫描无法访问任何页面。",
                  )
                : t(
                    "The latest scan didn't finish. Review the results or try again.",
                    "最新扫描未完成。请查看结果或重试。",
                  )}
            </span>
          </p>
        ) : null}
        {audit.topIssues.length === 0 ? (
          completed ? (
            <p className="o-dash-healthy">
              <CheckCircleIcon aria-hidden />
              {t(
                "No issues found. Your site looks healthy.",
                "未发现问题，你的网站运行良好。",
              )}
            </p>
          ) : (
            <p className="o-dash-quiet">
              {t(
                "Run the audit again to see issues.",
                "重新运行审计以查看问题。",
              )}
            </p>
          )
        ) : (
          <>
            <div className="o-dash-chart-head">
              <h3 className="o-sub-title">{t("Top issues", "主要问题")}</h3>
              <span className="o-hint">
                {t("Pages affected", "受影响的页面")}
              </span>
            </div>
            <ul className="o-dash-list o-dash-issues">
              {audit.topIssues.map((issue) => (
                <li key={issue.issueType}>
                  <span
                    className="o-dash-sev"
                    title={t(
                      SEVERITY[issue.severity].label[0],
                      SEVERITY[issue.severity].label[1],
                    )}
                  >
                    <i
                      className="o-dot"
                      style={cssVars({ "--c": SEVERITY[issue.severity].color })}
                    />
                    <span className="o-sr">
                      {t(
                        SEVERITY[issue.severity].label[0],
                        SEVERITY[issue.severity].label[1],
                      )}
                      :{" "}
                    </span>
                  </span>
                  <span className="o-dash-kw">
                    {auditIssueCopy(issue.issueType, locale)?.title ??
                      issue.issueType}
                  </span>
                  <span className="o-tnum o-dash-n">{fmtInt(issue.count)}</span>
                </li>
              ))}
            </ul>
          </>
        )}
      </div>
    </DashPanel>
  );
}
