import { useLocale } from "@/client/lib/locale";
import { plural } from "./positions";
import { useMemo, useState } from "react";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { Link, useNavigate } from "@tanstack/react-router";
import { toast } from "sonner";
import {
  WarningIcon,
  PlusIcon,
  MagnifyingGlassMinusIcon,
} from "@phosphor-icons/react";
import {
  fmtInt,
  PageFrame,
  PageHead,
  Panel,
  PanelHead,
  SectionMessage,
} from "@/client/components/optic";
import { useDebouncedDraft } from "@/client/hooks/useDebouncedDraft";
import { getStandardErrorMessage } from "@/client/lib/error-messages";
import {
  getRankTrackingConfigSummaries,
  updateRankTrackingConfig,
} from "@/serverFunctions/rank-tracking";
import { SUBSCRIBE_ROUTE } from "@/shared/billing";
import { isScheduledRankTrackingInterval } from "@/shared/rank-tracking";
import type { RankTrackingListSearch } from "@/types/schemas/rank-tracking-search";
import {
  applyDomainListFilters,
  countActiveDomainListFilters,
  type DomainListFilters,
} from "../RankTrackingFilters";
import { Notice } from "./cells";
import { ScheduledChecksPausedNotice } from "./notices";
import { ArchiveDialog } from "./dialogs";
import { ListFilters, TrackerGrid, type ConfigSummary } from "./TrackerGrid";
import {
  CreditsSkipNotice,
  ListSkeleton,
  RetryButton,
  StartPanel,
} from "./ListStates";

// Below this many domains the list is short enough to scan by eye, so the
// filter controls are more chrome than help. Still shown if filters are active
// (e.g. archiving dropped the count) so they never get orphaned.
const FILTER_BAR_MIN_DOMAINS = 6;

export function TrackerListPage({
  projectId,
  search,
  onSearchChange,
  onAddDomain,
}: {
  projectId: string;
  search: RankTrackingListSearch;
  onSearchChange: (next: RankTrackingListSearch) => void;
  onAddDomain: () => void;
}) {
  const { t } = useLocale();
  const queryClient = useQueryClient();
  const navigate = useNavigate();
  const [archiveTarget, setArchiveTarget] = useState<ConfigSummary | null>(
    null,
  );
  const [query, setQuery] = useDebouncedDraft(search.q ?? "", (q) =>
    onSearchChange({ ...search, q: q || undefined }),
  );
  const filters: DomainListFilters = {
    query,
    device: search.device ?? "all",
    locationCode: search.loc ? String(search.loc) : "all",
  };
  const setFilters = (next: DomainListFilters) => {
    setQuery(next.query);
    if (
      next.device === filters.device &&
      next.locationCode === filters.locationCode
    ) {
      return;
    }
    // Carry the typed query too, so the navigation does not revert it.
    onSearchChange({
      q: next.query || undefined,
      device: next.device === "all" ? undefined : next.device,
      loc: next.locationCode === "all" ? undefined : Number(next.locationCode),
    });
  };
  const clearFilters = () => {
    setQuery("");
    onSearchChange({});
  };

  const summariesQuery = useQuery({
    queryKey: ["rankTrackingConfigSummaries", projectId],
    queryFn: () => getRankTrackingConfigSummaries({ data: { projectId } }),
  });
  const summaries = summariesQuery.data;
  const all = useMemo(() => summaries ?? [], [summaries]);
  const shown = applyDomainListFilters(all, filters);
  const activeFilterCount = countActiveDomainListFilters(filters);

  const archiveMutation = useMutation({
    mutationFn: (configId: string) =>
      updateRankTrackingConfig({
        data: { projectId, configId, isActive: false },
      }),
    onSuccess: () => {
      setArchiveTarget(null);
      void queryClient.invalidateQueries({
        queryKey: ["rankTrackingConfigSummaries", projectId],
      });
      void queryClient.invalidateQueries({
        queryKey: ["rankTrackingConfigs", projectId],
      });
      toast.success(t("Domain archived", "已归档域名"));
    },
  });

  const open = (summary: ConfigSummary) =>
    void navigate({
      to: "/p/$projectId/rank-tracking/$configId",
      params: { projectId, configId: summary.id },
    });

  const isEmpty = summaries?.length === 0;
  const showFilters =
    all.length >= FILTER_BAR_MIN_DOMAINS || activeFilterCount > 0;
  const creditSkips = all.filter(
    (summary) => summary.lastSkipReason === "insufficient_credits",
  ).length;
  const planSkips = all.filter(
    (summary) => summary.lastSkipReason === "plan_required",
  ).length;

  return (
    <PageFrame
      head={
        <PageHead
          title={t("Rank Tracking", "排名跟踪")}
          description={t(
            "Where your site ranks on Google for the keywords you choose, checked on a schedule.",
            "按计划检查你的网站在 Google 上对所选关键词的排名。",
          )}
          actions={
            isEmpty ? null : (
              <button
                type="button"
                className="o-btn o-btn-primary"
                onClick={onAddDomain}
              >
                <PlusIcon aria-hidden />
                {t("Add domain", "添加域名")}
              </button>
            )
          }
        />
      }
    >
      <ScheduledChecksPausedNotice
        hasScheduledCheck={all.some((summary) =>
          isScheduledRankTrackingInterval(summary.scheduleInterval),
        )}
      />
      {creditSkips > 0 ? <CreditsSkipNotice count={creditSkips} /> : null}
      {planSkips > 0 ? (
        <Notice
          tone="warn"
          icon={WarningIcon}
          title={`${plural(planSkips, "scheduled check")} ${planSkips === 1 ? "was" : "were"} skipped.`}
          action={
            <Link
              className="o-btn o-btn-secondary o-sm"
              to={SUBSCRIBE_ROUTE}
              search={{ upgrade: true }}
            >
              {t("Upgrade plan", "升级套餐")}
            </Link>
          }
        >
          {t("Scheduled checks need a paid plan.", "定时检查需要付费套餐。")}
        </Notice>
      ) : null}

      {isEmpty ? (
        <StartPanel onAddDomain={onAddDomain} />
      ) : (
        <Panel className="rt-list" labelledBy="rt-list-title">
          <PanelHead
            id="rt-list-title"
            title={t("Tracked domains", "已跟踪的域名")}
            count={
              summaries
                ? activeFilterCount > 0
                  ? `${fmtInt(shown.length)} of ${fmtInt(all.length)}`
                  : fmtInt(all.length)
                : null
            }
          >
            {showFilters ? (
              <ListFilters
                all={all}
                search={search}
                filters={filters}
                activeFilterCount={activeFilterCount}
                onChange={setFilters}
                onClear={clearFilters}
              />
            ) : null}
          </PanelHead>
          {summariesQuery.isError && summaries ? (
            <div className="o-error-strip" role="alert">
              <WarningIcon aria-hidden />
              <span>
                {getStandardErrorMessage(
                  summariesQuery.error,
                  t(
                    "Couldn't refresh tracked domains.",
                    "无法刷新已跟踪的域名。",
                  ),
                )}
              </span>
              <RetryButton
                busy={summariesQuery.isFetching}
                onClick={() => void summariesQuery.refetch()}
              />
            </div>
          ) : null}
          {summariesQuery.isPending ? (
            <ListSkeleton />
          ) : !summaries ? (
            <SectionMessage
              icon={WarningIcon}
              tone="bad"
              divider
              title={t("Couldn't load tracked domains", "无法加载已跟踪的域名")}
              actions={
                <RetryButton
                  busy={summariesQuery.isFetching}
                  onClick={() => void summariesQuery.refetch()}
                />
              }
            >
              {getStandardErrorMessage(
                summariesQuery.error,
                t(
                  "Something went wrong. Try again in a moment.",
                  "出现问题，请稍后重试。",
                ),
              )}
            </SectionMessage>
          ) : shown.length === 0 ? (
            <SectionMessage
              icon={MagnifyingGlassMinusIcon}
              divider
              title={t("No tracked domains match", "没有符合条件的已跟踪域名")}
              actions={
                <button
                  type="button"
                  className="o-btn o-btn-secondary o-sm"
                  onClick={clearFilters}
                >
                  {t("Clear filters", "清除筛选")}
                </button>
              }
            >
              {t(
                "Try another search, device or country.",
                "请尝试换一个搜索词、设备或国家或地区。",
              )}
            </SectionMessage>
          ) : (
            <TrackerGrid
              projectId={projectId}
              rows={shown}
              all={all}
              onOpen={open}
              onArchive={setArchiveTarget}
            />
          )}
        </Panel>
      )}

      <ArchiveDialog
        target={archiveTarget}
        pending={archiveMutation.isPending}
        onConfirm={(id) => archiveMutation.mutate(id)}
        onClose={() => setArchiveTarget(null)}
      />
    </PageFrame>
  );
}
