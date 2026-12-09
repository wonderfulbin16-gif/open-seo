import { useLocale } from "@/client/lib/locale";
import { Btn } from "@/client/components/optic";
import { aiMarketLabel, type AiCostEstimate } from "@/shared/ai-visibility";
import { EngineLabel } from "./EngineLabel";
import type { AiTrackerPatch } from "@/types/schemas/ai-visibility";
import { AiQueryError, aiMoney } from "./shared";

export type TrackerSetupReviewData = {
  patch: AiTrackerPatch;
  estimate: AiCostEstimate;
};

export function TrackerSetupReview({
  review,
  enabled,
  creating,
  pending,
  error,
  canSchedule,
  scheduling,
  onBack,
  onSave,
  onSaveAndSchedule,
}: {
  review: TrackerSetupReviewData;
  enabled: boolean;
  /** No tracker yet; saving creates one on the weekly schedule. */
  creating: boolean;
  pending: boolean;
  error: unknown;
  canSchedule: boolean;
  scheduling: boolean;
  onBack: () => void;
  onSave: () => void;
  onSaveAndSchedule: () => void;
}) {
  const { t } = useLocale();
  const paused = !enabled && !creating;
  return (
    <div className="flex flex-col gap-4">
      <p className="text-(--o-ink-2)">
        {t("Review your changes before saving.", "请确认更改后再保存。")}{" "}
        {enabled
          ? t(
              "These settings apply to your enabled schedule.",
              "这些设置将应用于已启用的计划。",
            )
          : creating
            ? t(
                "Tracking runs weekly. The first check is a week from now; use Run now for results sooner.",
                "跟踪每周运行，首次检查将在一周后执行。点击「立即运行」可以提前查看结果。",
              )
            : t(
                "Track weekly to collect fresh answers once a week. A tracker that has never run on a schedule also runs its first check now.",
                "启用每周跟踪，每周收集一次新回答。还没按计划运行过的跟踪器会立即执行首次检查。",
              )}
      </p>
      <dl className="av-review-box grid grid-cols-2 gap-4">
        {review.patch.engines && (
          <div>
            <dt className="text-(--o-ink-2)">{t("Engines", "引擎")}</dt>
            <dd className="mt-1 flex flex-wrap gap-x-3 gap-y-1">
              {review.patch.engines?.map((engine) => (
                <EngineLabel key={engine} engine={engine} />
              ))}
            </dd>
          </div>
        )}
        {review.patch.prompts !== undefined && (
          <div>
            <dt className="text-(--o-ink-2)">{t("New prompts", "新提示词")}</dt>
            <dd className="mt-1">{review.patch.prompts?.length ?? 0}</dd>
          </div>
        )}
        {review.patch.prompts?.[0]?.topic && (
          <div>
            <dt className="text-(--o-ink-2)">{t("Topic", "主题")}</dt>
            <dd className="mt-1">{review.patch.prompts[0].topic}</dd>
          </div>
        )}
        {review.patch.locationCode && review.patch.languageCode && (
          <div>
            <dt className="text-(--o-ink-2)">{t("Market", "市场")}</dt>
            <dd className="mt-1">
              {aiMarketLabel({
                locationCode: review.patch.locationCode,
                languageCode: review.patch.languageCode,
              })}
            </dd>
          </div>
        )}
      </dl>
      {!!review.patch.prompts?.length && (
        <div
          className="av-review-box max-h-56 space-y-2 overflow-y-auto"
          data-ph-mask
        >
          <h3 className="font-semibold">
            {t("Prompts to add", "要添加的提示词")}
          </h3>
          {review.patch.prompts.map((prompt) => (
            <p key={prompt.text} className="whitespace-pre-wrap">
              {prompt.text}
            </p>
          ))}
        </div>
      )}
      <div className="av-review-box space-y-1">
        <p>
          {t("Each run collects ", "每次运行收集 ")}
          <strong>{review.estimate.observations}</strong>
          {t(
            review.estimate.observations === 1
              ? " answer for "
              : " answers for ",
            " 条回答，费用为 ",
          )}
          <strong>{aiMoney(review.estimate.costUsd)}</strong>
        </p>
        <p>
          <strong>{aiMoney(review.estimate.monthlyCostUsd)}</strong>
          {t(
            ` estimated per month if it runs ${review.estimate.scheduleInterval}.`,
            ` 为${{ daily: "按日", weekly: "按周", monthly: "按月" }[review.estimate.scheduleInterval]}运行时的预计月费用。`,
          )}
        </p>
      </div>
      {!!error && <AiQueryError error={error} />}
      <div className="o-dialog-actions flex-wrap">
        <Btn variant="quiet" disabled={pending} onClick={onBack}>
          {t("Back to editing", "返回编辑")}
        </Btn>
        <Btn
          variant={paused ? "secondary" : "primary"}
          disabled={pending}
          pending={pending && !scheduling}
          onClick={onSave}
        >
          {enabled
            ? t("Save reviewed changes", "保存已确认的更改")
            : creating
              ? t("Save and track weekly", "保存并每周跟踪")
              : t("Save as paused", "保存并保持暂停")}
        </Btn>
        {paused && (
          <Btn
            variant="primary"
            disabled={
              pending || !canSchedule || review.estimate.observations === 0
            }
            pending={pending && scheduling}
            onClick={onSaveAndSchedule}
          >
            {t("Save and track weekly", "保存并每周跟踪")}
          </Btn>
        )}
      </div>
    </div>
  );
}
