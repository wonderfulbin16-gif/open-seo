import { useLocale } from "@/client/lib/locale";
import { useState } from "react";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { Link } from "@tanstack/react-router";
import {
  WarningIcon,
  CaretRightIcon,
  PlusIcon,
  TrashIcon,
} from "@phosphor-icons/react";
import { toast } from "sonner";
import { getStandardErrorMessage } from "@/client/lib/error-messages";
import {
  ConfirmAction,
  PageFrame,
  PageHead,
  SectionMessage,
  Spinner,
} from "@/client/components/optic";
import {
  deleteLocalTracker,
  listLocalTrackers,
} from "@/serverFunctions/local-seo";
import { localAreaLabel } from "@/shared/local-seo";
import { LOCAL_AREAS, localAreaOf } from "./localAreas";
import { GridGlyph, rankBand } from "./LocalParts";
import { useDistanceUnit } from "./useDistanceUnit";

type Tracker = Awaited<ReturnType<typeof listLocalTrackers>>[number];

const DESCRIPTION =
  "See where each business shows up on Google Maps, point by point across the area around it.";

/** The tracked businesses, or how to start when there are none. */
export function LocalTrackerList({
  projectId,
  onAdd,
}: {
  projectId: string;
  onAdd: () => void;
}) {
  const { t } = useLocale();
  const query = useQuery({
    queryKey: ["localSeo", projectId, "trackers"],
    queryFn: () => listLocalTrackers({ data: { projectId } }),
  });
  const [deleteTarget, setDeleteTarget] = useState<Tracker | null>(null);
  const firstVisit = query.isSuccess && query.data.length === 0;

  return (
    <PageFrame
      head={
        <PageHead
          title={t("Local SEO", "本地 SEO")}
          description={t(
            DESCRIPTION,
            "查看每个商家在 Google 地图上各个周边点位的展示情况。",
          )}
          actions={
            firstVisit ? null : (
              <button
                type="button"
                className="o-btn o-btn-primary"
                onClick={onAdd}
              >
                <PlusIcon aria-hidden />
                {t("Add business", "添加商家")}
              </button>
            )
          }
        />
      }
    >
      {firstVisit ? (
        <StartPanel onAdd={onAdd} />
      ) : (
        <section
          className="o-panel o-thick o-cast"
          aria-labelledby="ls-list-title"
        >
          <header className="o-res-head">
            <h2 className="o-panel-title" id="ls-list-title">
              {t("Tracked businesses", "已跟踪的商家")}
              {query.data ? (
                <span className="o-count">{query.data.length}</span>
              ) : null}
            </h2>
          </header>
          {query.isPending ? (
            <ListGhost />
          ) : query.isError ? (
            <SectionMessage
              icon={WarningIcon}
              tone="bad"
              title={t("Couldn't load your businesses", "无法加载商家")}
              divider
              actions={
                <button
                  type="button"
                  className="o-btn o-btn-secondary o-sm"
                  disabled={query.isFetching}
                  onClick={() => void query.refetch()}
                >
                  {query.isFetching ? <Spinner size="xs" /> : null}
                  {t("Try again", "重试")}
                </button>
              }
            >
              {getStandardErrorMessage(
                query.error,
                t("Something went wrong.", "出现问题。"),
              )}
            </SectionMessage>
          ) : (
            <ul className="o-ls-list">
              {query.data.map((tracker) => (
                <TrackerRow
                  key={tracker.id}
                  projectId={projectId}
                  tracker={tracker}
                  onDelete={() => setDeleteTarget(tracker)}
                />
              ))}
            </ul>
          )}
        </section>
      )}
      {deleteTarget ? (
        <DeleteDialog
          projectId={projectId}
          tracker={deleteTarget}
          onClose={() => setDeleteTarget(null)}
        />
      ) : null}
    </PageFrame>
  );
}

function TrackerRow({
  projectId,
  tracker,
  onDelete,
}: {
  projectId: string;
  tracker: Tracker;
  onDelete: () => void;
}) {
  const { t } = useLocale();
  const unit = useDistanceUnit();
  const area = localAreaOf(tracker);
  return (
    <li className="o-ls-biz">
      <Link
        to="/p/$projectId/local-seo/$trackerId"
        params={{ projectId, trackerId: tracker.id }}
        search={{}}
        className="o-ls-biz-link"
        aria-label={`Open ${tracker.title}`}
      >
        <span className="o-ls-biz-art">
          <GridGlyph size={tracker.gridSize} />
        </span>
        <span className="o-ls-biz-main">
          <b title={tracker.title}>{tracker.title}</b>
          <small>
            {tracker.address ?? t("No public address", "无公开地址")}
          </small>
        </span>
        <span className="o-ls-biz-area">
          {area ? <b>{LOCAL_AREAS[area].name}</b> : null}
          <small>{localAreaLabel(tracker, unit)}</small>
        </span>
        {/* Room for the delete button, which can't sit inside the link. */}
        <span aria-hidden />
        <CaretRightIcon className="o-ls-chev" aria-hidden />
      </Link>
      <button
        type="button"
        className="o-btn o-btn-quiet o-sm o-icon-btn o-ls-biz-del"
        aria-label={`Delete ${tracker.title}`}
        title={t("Delete business", "删除商家")}
        onClick={onDelete}
      >
        <TrashIcon aria-hidden />
      </button>
    </li>
  );
}

function ListGhost() {
  const { t } = useLocale();
  return (
    <ul
      className="o-ls-list"
      aria-busy
      aria-label={t("Loading businesses", "正在加载商家")}
    >
      {[180, 240, 150].map((width) => (
        <li key={width} className="o-ls-biz o-ls-biz-ghost">
          <span className="o-ls-biz-link">
            <span className="o-ls-biz-art">
              <span className="o-ghost" style={{ width: 20, height: 20 }} />
            </span>
            <span className="o-ls-biz-main">
              <span className="o-ghost" style={{ width, height: 10 }} />
              <span
                className="o-ghost"
                style={{ width: width + 60, height: 8, marginTop: 8 }}
              />
            </span>
          </span>
        </li>
      ))}
    </ul>
  );
}

// A made-up check, drawn the way the real map draws ranks.
const SAMPLE_RANKS = [
  9,
  6,
  5,
  7,
  12,
  6,
  3,
  2,
  4,
  8,
  4,
  2,
  1,
  2,
  6,
  7,
  3,
  2,
  3,
  9,
  14,
  8,
  6,
  11,
  null,
];

function StartPanel({ onAdd }: { onAdd: () => void }) {
  const { t } = useLocale();
  return (
    <section
      className="o-panel o-thick o-cast o-ls-start"
      aria-labelledby="ls-start-title"
    >
      <div className="o-ls-start-art" aria-hidden>
        <div className="o-ls-sample">
          {SAMPLE_RANKS.map((rank, index) => (
            <i key={index} data-band={rankBand(rank)}>
              {rank ?? "–"}
            </i>
          ))}
        </div>
      </div>
      <div className="o-ls-start-head">
        <h2 id="ls-start-title">
          {t(
            "Track where you rank on Google Maps",
            "跟踪你在 Google 地图上的排名",
          )}
        </h2>
        <button type="button" className="o-btn o-btn-primary" onClick={onAdd}>
          <PlusIcon aria-hidden />
          {t("Add business", "添加商家")}
        </button>
      </div>
      <ol className="o-ls-steps">
        <li>
          <b>{t("Find the listing", "查找商家")}</b>
          <small>
            {t(
              "Search the business name and its city.",
              "输入商家名称和所在城市进行搜索。",
            )}
          </small>
        </li>
        <li>
          <b>{t("Choose keywords and an area", "选择关键词和区域")}</b>
          <small>
            {t(
              "From a neighborhood to a whole metro area.",
              "支持从街区到整个都市圈的范围。",
            )}
          </small>
        </li>
        <li>
          <b>{t("Check rankings", "检查排名")}</b>
          <small>
            {t(
              "Each check runs one search per keyword at every point.",
              "每次检查会在各个点位搜索每个关键词一次。",
            )}
          </small>
        </li>
      </ol>
    </section>
  );
}

function DeleteDialog({
  projectId,
  tracker,
  onClose,
}: {
  projectId: string;
  tracker: Tracker;
  onClose: () => void;
}) {
  const { t } = useLocale();
  const queryClient = useQueryClient();
  const remove = useMutation({
    mutationFn: () =>
      deleteLocalTracker({ data: { projectId, trackerId: tracker.id } }),
    onSuccess: async ({ deleted }) => {
      if (!deleted) {
        toast.error(
          t(
            "Wait for the current check to finish, then delete this business.",
            "请在当前检查完成后删除此商家。",
          ),
        );
        return;
      }
      // Drop the detail entry too, or a later visit to that URL renders the
      // deleted business from cache before the refetch fails.
      queryClient.removeQueries({
        queryKey: ["localSeo", projectId, "tracker", tracker.id],
      });
      await queryClient.invalidateQueries({
        queryKey: ["localSeo", projectId, "trackers"],
      });
      onClose();
      toast.success(t("Business deleted", "已删除商家"));
    },
  });
  return (
    <ConfirmAction
      title={`Delete ${tracker.title}?`}
      confirmLabel={t("Delete business", "删除商家")}
      pending={remove.isPending}
      onClose={onClose}
      onConfirm={() => remove.mutate()}
    >
      {t(
        "Its keywords and ranking history are deleted too. This can't be undone.",
        "其关键词和排名历史也会永久删除。",
      )}
    </ConfirmAction>
  );
}
