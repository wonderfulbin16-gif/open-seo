import { useLocale } from "@/client/lib/locale";
import { ConfirmAction, fmtInt } from "@/client/components/optic";
import { devicesCount, RANK_CHECK_DURATION_COPY } from "@/shared/rank-tracking";
import type { RankTrackingConfig } from "@/types/schemas/rank-tracking";

/* Confirmations for the rank-tracking pages: one question, what happens, two buttons. */

export function RemoveDialog({
  open,
  count,
  pending,
  onConfirm,
  onClose,
}: {
  open: boolean;
  count: number;
  pending: boolean;
  onConfirm: () => void;
  onClose: () => void;
}) {
  const { t } = useLocale();
  if (!open) return null;
  const noun = count === 1 ? "keyword" : "keywords";
  return (
    <ConfirmAction
      title={`Stop tracking ${count} ${noun}?`}
      confirmLabel={`Remove ${count} ${noun}`}
      pending={pending}
      onConfirm={onConfirm}
      onClose={onClose}
    >
      {t(
        "They leave the table and future checks. Their ranking history is kept.",
        "这些关键词会从表格和后续检查中移除，排名历史将保留。",
      )}
    </ConfirmAction>
  );
}

export function CheckDialog({
  open,
  keywordCount,
  devices,
  costUsd,
  isScheduled,
  pending,
  onConfirm,
  onClose,
}: {
  open: boolean;
  keywordCount: number;
  devices: RankTrackingConfig["devices"];
  /** Server estimate; it prices each keyword's text (operators cost 5x). */
  costUsd: number | undefined;
  isScheduled: boolean;
  pending: boolean;
  onConfirm: () => void;
  onClose: () => void;
}) {
  const { t } = useLocale();
  if (!open) return null;
  const dc = devicesCount(devices);
  const noun = keywordCount === 1 ? "keyword" : "keywords";
  return (
    <ConfirmAction
      className="o-area-rank-tracking"
      title={`Check ${keywordCount} ${noun} now?`}
      confirmLabel={t("Start check", "开始检查")}
      tone="default"
      pending={pending}
      onConfirm={onConfirm}
      onClose={onClose}
      extra={
        <dl className="rt-cost">
          <div>
            <dt>{t("Checks", "检查项目")}</dt>
            <dd>
              {keywordCount} {noun} × {dc} {dc === 1 ? "device" : "devices"}
            </dd>
          </div>
          {costUsd != null ? (
            <div>
              <dt>Costs up to</dt>
              <dd>${costUsd.toFixed(2)}</dd>
            </div>
          ) : null}
        </dl>
      }
    >
      {RANK_CHECK_DURATION_COPY}
      {isScheduled ? " Your scheduled checks don't change." : null}
    </ConfirmAction>
  );
}

export function RefreshStatsDialog({
  open,
  keywordCount,
  onConfirm,
  onClose,
}: {
  open: boolean;
  keywordCount: number;
  onConfirm: () => void;
  onClose: () => void;
}) {
  const { t } = useLocale();
  if (!open) return null;
  return (
    <ConfirmAction
      title={t("Update keyword stats?", "更新关键词数据？")}
      confirmLabel={t("Update stats", "更新数据")}
      tone="default"
      onConfirm={onConfirm}
      onClose={onClose}
    >
      This fetches new volume, difficulty and CPC for all {fmtInt(keywordCount)}{" "}
      tracked {keywordCount === 1 ? "keyword" : "keywords"}. Each keyword uses
      credits. Positions don't change.
    </ConfirmAction>
  );
}

export function ArchiveDialog({
  target,
  pending,
  onConfirm,
  onClose,
}: {
  target: { id: string; domain: string } | null;
  pending: boolean;
  onConfirm: (id: string) => void;
  onClose: () => void;
}) {
  const { t } = useLocale();
  if (!target) return null;
  return (
    <ConfirmAction
      title={`Archive ${target.domain}?`}
      confirmLabel={t("Archive domain", "归档域名")}
      pending={pending}
      onConfirm={() => onConfirm(target.id)}
      onClose={onClose}
    >
      {t(
        "Scheduled checks stop and the domain leaves this list. Its ranking history is kept.",
        "停止定时检查并从列表移除此域名，排名历史将保留。",
      )}
    </ConfirmAction>
  );
}
