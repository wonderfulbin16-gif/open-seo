import { useLocale } from "@/client/lib/locale";
import { useMemo, useState } from "react";
import { sort as sortRows } from "remeda";
import { Link, useNavigate } from "@tanstack/react-router";
import { useQuery } from "@tanstack/react-query";
import {
  WarningIcon,
  ArrowSquareOutIcon,
  FileTextIcon,
  GlobeIcon,
  LayoutIcon,
  MagnifyingGlassIcon,
  MagnifyingGlassMinusIcon,
  TrashIcon,
  XIcon,
} from "@phosphor-icons/react";
import {
  DataGrid,
  fmtInt,
  PageFrame,
  PageHead,
  Panel,
  PanelHead,
  SectionMessage,
  type GridColumn,
  type GridSort,
} from "@/client/components/optic";
import { getStandardErrorMessage } from "@/client/lib/error-messages";
import { formatRelativeTime } from "@/client/lib/relative-time";
import { listReports, type ReportListItem } from "@/serverFunctions/reports";
import { REPORT_APP_LIST_LIMIT } from "@/types/schemas/reports";
import { DeleteReportDialog } from "./dialogs";
import { fullDate, reportKind } from "./format";
import { ReportsLoading, ReportsStart } from "./ListStates";
import { RetryButton } from "./parts";
import { formatCreatedBy, reportsQueryKey, useDeleteReport } from "./shared";

/** Lists past this many rows get a filter field. */
const FILTER_FROM = 8;

export function ReportsListPage({ projectId }: { projectId: string }) {
  const { t } = useLocale();
  const [pendingDelete, setPendingDelete] = useState<ReportListItem | null>(
    null,
  );
  const reportsQuery = useQuery({
    queryKey: reportsQueryKey(projectId),
    queryFn: () =>
      listReports({ data: { projectId, limit: REPORT_APP_LIST_LIMIT } }),
    // This page exists to inspect what an agent just wrote; the app-wide
    // 5-minute staleTime would show a pre-save list as current.
    staleTime: 0,
  });
  const deleteMutation = useDeleteReport(projectId, () =>
    setPendingDelete(null),
  );
  const reports = reportsQuery.data?.reports;

  let body;
  if (reportsQuery.isPending) {
    body = <ReportsLoading />;
  } else if (!reports) {
    body = (
      <Panel>
        <SectionMessage
          icon={WarningIcon}
          tone="bad"
          title={t("Couldn't load your reports", "无法加载你的报告")}
          actions={
            <RetryButton
              pending={reportsQuery.isFetching}
              onClick={() => void reportsQuery.refetch()}
            />
          }
        >
          {getStandardErrorMessage(
            reportsQuery.error,
            t("Something went wrong.", "出现错误，请重试。"),
          )}
        </SectionMessage>
      </Panel>
    );
  } else if (reports.length === 0) {
    body = <ReportsStart projectId={projectId} />;
  } else {
    body = (
      <ReportsPanel
        projectId={projectId}
        reports={reports}
        refetchError={reportsQuery.isError ? reportsQuery.error : null}
        refetching={reportsQuery.isFetching}
        onRetry={() => void reportsQuery.refetch()}
        onDelete={setPendingDelete}
      />
    );
  }

  return (
    <div className="o-area-reports">
      <PageFrame
        head={
          <PageHead
            title={t("Reports", "报告")}
            description={t(
              "What your agents found, written up as reports you can read, share and print.",
              "查看智能体整理的研究报告，也可以分享或打印。",
            )}
            actions={
              <Link
                className="o-btn o-btn-secondary"
                to="/p/$projectId/reports/templates"
                params={{ projectId }}
              >
                <LayoutIcon aria-hidden />
                {t("Templates", "模板")}
              </Link>
            }
          />
        }
      >
        {body}
      </PageFrame>
      {pendingDelete ? (
        <DeleteReportDialog
          title={pendingDelete.title}
          pending={deleteMutation.isPending}
          onClose={() => setPendingDelete(null)}
          onConfirm={() => deleteMutation.mutate(pendingDelete.id)}
        />
      ) : null}
    </div>
  );
}

const sorters: Record<
  string,
  (a: ReportListItem, b: ReportListItem) => number
> = {
  title: (a, b) => a.title.localeCompare(b.title),
  kind: (a, b) =>
    (reportKind(a)?.label ?? "￿").localeCompare(reportKind(b)?.label ?? "￿"),
  updated: (a, b) => a.updatedAt.localeCompare(b.updatedAt),
};

function ReportsPanel({
  projectId,
  reports,
  refetchError,
  refetching,
  onRetry,
  onDelete,
}: {
  projectId: string;
  reports: ReportListItem[];
  refetchError: unknown;
  refetching: boolean;
  onRetry: () => void;
  onDelete: (report: ReportListItem) => void;
}) {
  const { locale, t } = useLocale();
  const navigate = useNavigate();
  const [query, setQuery] = useState("");
  const [sort, setSort] = useState<GridSort>({
    field: "updated",
    dir: "desc",
  });

  const rows = useMemo(() => {
    const needle = query.trim().toLowerCase();
    const matched = needle
      ? reports.filter((report) =>
          [report.title, reportKind(report)?.label ?? ""].some((text) =>
            text.toLowerCase().includes(needle),
          ),
        )
      : reports;
    const compare = sorters[sort.field];
    return sortRows(matched, (a, b) =>
      sort.dir === "desc" ? compare(b, a) : compare(a, b),
    );
  }, [reports, query, sort]);

  const filtered = query.trim() !== "";
  const open = (report: ReportListItem) =>
    void navigate({
      to: "/p/$projectId/reports/$reportId",
      params: { projectId, reportId: report.id },
    });

  const columns: GridColumn<ReportListItem>[] = [
    {
      id: "title",
      header: t("Title", "标题"),
      width: "minmax(240px, 1fr)",
      sortable: true,
      cell: (report) => (
        <span className="o-rp-title">
          <FileTextIcon aria-hidden />
          <Link
            to="/p/$projectId/reports/$reportId"
            params={{ projectId, reportId: report.id }}
            title={report.title}
            // The row opens the report too; this keeps cmd-click and
            // middle-click working without opening it twice.
            onClick={(event) => event.stopPropagation()}
            tabIndex={-1}
          >
            {report.title}
          </Link>
          {report.shareToken ? (
            <span
              className="o-rp-public"
              title={t(
                "Anyone with the link can read it",
                "拥有链接的任何人均可阅读",
              )}
            >
              <GlobeIcon aria-hidden />
              {t("Public", "公开")}
            </span>
          ) : null}
        </span>
      ),
    },
    {
      id: "kind",
      header: t("Type", "类型"),
      width: "minmax(150px, 240px)",
      sortable: true,
      hideBelow: 560,
      cell: (report) => {
        const kind = reportKind(report);
        if (!kind) return <span className="o-rp-nil">—</span>;
        return (
          <span
            className="o-rp-kind"
            title={
              kind.template
                ? t("Written from a template", "使用模板生成")
                : undefined
            }
          >
            {kind.template ? <LayoutIcon aria-hidden /> : null}
            {kind.label}
          </span>
        );
      },
    },
    {
      id: "by",
      header: t("Created by", "创建者"),
      width: "minmax(130px, 220px)",
      hideBelow: 820,
      cell: (report) => (
        <span className="o-rp-by">{formatCreatedBy(report)}</span>
      ),
    },
    {
      id: "updated",
      header: t("Updated", "更新时间"),
      width: "128px",
      align: "end",
      sortable: true,
      cell: (report) => (
        <time
          className="o-rp-when"
          dateTime={report.updatedAt}
          title={fullDate(report.updatedAt, locale)}
        >
          {formatRelativeTime(report.updatedAt, locale)}
        </time>
      ),
    },
  ];

  return (
    <Panel className="o-results" labelledBy="reports-title">
      <PanelHead
        id="reports-title"
        title={t("All reports", "全部报告")}
        count={
          filtered
            ? t(
                `${fmtInt(rows.length)} of ${fmtInt(reports.length)}`,
                `${fmtInt(rows.length)} / ${fmtInt(reports.length)}`,
              )
            : fmtInt(reports.length)
        }
      >
        {reports.length > FILTER_FROM ? (
          <FilterField value={query} onChange={setQuery} />
        ) : null}
      </PanelHead>
      {refetchError ? (
        <div className="o-error-strip" role="alert">
          <WarningIcon aria-hidden />
          <span>
            {t("Couldn't refresh the list.", "无法刷新列表。")}{" "}
            {getStandardErrorMessage(
              refetchError,
              t("Something went wrong.", "出现错误，请重试。"),
            )}
          </span>
          <RetryButton pending={refetching} onClick={onRetry} />
        </div>
      ) : null}
      {rows.length === 0 ? (
        <SectionMessage
          icon={MagnifyingGlassMinusIcon}
          title={t(
            `No reports match “${query.trim()}”`,
            `没有与“${query.trim()}”匹配的报告`,
          )}
          divider
          actions={
            <button
              type="button"
              className="o-btn o-btn-secondary o-sm"
              onClick={() => setQuery("")}
            >
              {t("Clear filter", "清除筛选")}
            </button>
          }
        />
      ) : (
        <DataGrid
          label={t("Reports", "报告")}
          columns={columns}
          rows={rows}
          getRowId={(report) => report.id}
          sort={sort}
          onSort={(field) =>
            setSort((current) =>
              current.field === field
                ? { field, dir: current.dir === "asc" ? "desc" : "asc" }
                : { field, dir: field === "updated" ? "desc" : "asc" },
            )
          }
          onRowOpen={open}
          rowActions={(report) => (
            <>
              <a
                className="o-btn o-btn-quiet o-sm o-icon-btn"
                href={`/r/${report.id}`}
                target="_blank"
                rel="noreferrer"
                aria-label={t(
                  `Open ${report.title} in a new tab`,
                  `在新标签页打开${report.title}`,
                )}
                title={t("Open in a new tab", "在新标签页打开")}
              >
                <ArrowSquareOutIcon aria-hidden />
              </a>
              <button
                type="button"
                className="o-btn o-btn-quiet o-sm o-icon-btn"
                aria-label={t(`Delete ${report.title}`, `删除${report.title}`)}
                title={t("Delete", "删除")}
                onClick={() => onDelete(report)}
              >
                <TrashIcon aria-hidden />
              </button>
            </>
          )}
        />
      )}
      {reports.length >= REPORT_APP_LIST_LIMIT ? (
        <footer className="o-res-foot">
          <span>
            {t("Showing the", "显示")} {fmtInt(REPORT_APP_LIST_LIMIT)}{" "}
            {t("most recent reports.", "份最新报告。")}
          </span>
        </footer>
      ) : null}
    </Panel>
  );
}

function FilterField({
  value,
  onChange,
}: {
  value: string;
  onChange: (value: string) => void;
}) {
  const { t } = useLocale();
  return (
    <div className="o-field o-rp-filter">
      <MagnifyingGlassIcon aria-hidden />
      <input
        type="search"
        value={value}
        placeholder={t("Filter by title or type", "按标题或类型筛选")}
        aria-label={t("Filter reports", "筛选报告")}
        onChange={(event) => onChange(event.target.value)}
        onKeyDown={(event) => {
          if (event.key === "Escape" && value) {
            event.preventDefault();
            onChange("");
          }
        }}
      />
      {value ? (
        <button
          type="button"
          className="o-rp-clear"
          aria-label={t("Clear filter", "清除筛选")}
          onClick={() => onChange("")}
        >
          <XIcon aria-hidden />
        </button>
      ) : null}
    </div>
  );
}
