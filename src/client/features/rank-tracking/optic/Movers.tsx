import { useLocale } from "@/client/lib/locale";
import { useMemo } from "react";
import { ArrowRightIcon } from "@phosphor-icons/react";
import type { RankTrackingRow } from "@/types/schemas/rank-tracking";
import { MoveBadge } from "./cells";
import { biggestMoves, type Device, type Mover } from "./positions";

const MOVER_LIMIT = 5;

export function MoversColumn({
  rows,
  device,
  depth,
  since,
  hasChecks,
  compared,
  onOpenKeyword,
}: {
  rows: RankTrackingRow[];
  device: Device;
  depth: number;
  since: string;
  hasChecks: boolean;
  compared: boolean;
  onOpenKeyword: (row: RankTrackingRow) => void;
}) {
  const { t } = useLocale();
  const { gains, drops } = useMemo(
    () => biggestMoves(rows, device, depth, MOVER_LIMIT),
    [rows, device, depth],
  );
  const none = gains.length === 0 && drops.length === 0;

  return (
    <div className="o-serp rt-movers">
      <div className="o-sub-head">
        <h3 className="o-sub-title">
          {t("Biggest moves", "排名变动最大")}
          <span className="o-hint">since {since}</span>
        </h3>
      </div>
      <div className="o-serp-body">
        {!hasChecks ? (
          <p className="rt-movers-empty">
            {t(
              "Moves show here once the keywords have been checked twice.",
              "关键词完成两次检查后，此处将显示排名变化。",
            )}
          </p>
        ) : !compared ? (
          <p className="rt-movers-empty">
            {t(
              "Nothing to compare yet. Moves show after the next check.",
              "暂无对比数据，下次检查后将显示排名变化。",
            )}
          </p>
        ) : none ? (
          <p className="rt-movers-empty">No keyword moved since {since}.</p>
        ) : (
          <>
            {gains.length > 0 ? (
              <MoverGroup
                title={t("Up", "上升")}
                movers={gains}
                device={device}
                depth={depth}
                onOpenKeyword={onOpenKeyword}
              />
            ) : null}
            {drops.length > 0 ? (
              <MoverGroup
                title={t("Down", "下降")}
                movers={drops}
                device={device}
                depth={depth}
                onOpenKeyword={onOpenKeyword}
              />
            ) : null}
          </>
        )}
      </div>
    </div>
  );
}

function MoverGroup({
  title,
  movers,
  device,
  depth,
  onOpenKeyword,
}: {
  title: string;
  movers: Mover[];
  device: Device;
  depth: number;
  onOpenKeyword: (row: RankTrackingRow) => void;
}) {
  return (
    <div className="rt-mover-group">
      <h4>{title}</h4>
      <ul>
        {movers.map(({ row, move }) => {
          const result = row[device];
          return (
            <li key={row.trackingKeywordId}>
              <button
                type="button"
                className="rt-mover"
                onClick={() => onOpenKeyword(row)}
                title={`${row.keyword}: position history`}
              >
                <span className="rt-mover-move">
                  <MoveBadge move={move} />
                </span>
                <span className="rt-mover-kw">{row.keyword}</span>
                <span className="rt-mover-path">
                  <span>{result.previousPosition ?? `>${depth}`}</span>
                  <ArrowRightIcon aria-hidden />
                  <b>{result.position ?? `>${depth}`}</b>
                </span>
              </button>
            </li>
          );
        })}
      </ul>
    </div>
  );
}
