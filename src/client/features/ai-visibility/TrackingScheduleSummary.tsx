import { useLocale } from "@/client/lib/locale";
import { CalendarDotsIcon, PauseIcon } from "@phosphor-icons/react";
import type { AiTracker } from "@/shared/ai-visibility";
import { scheduleLabel } from "@/shared/rank-tracking";
import { aiDate } from "./shared";

/** The schedule section of Tracking settings. Changes go through a cost review. */
export function TrackingScheduleSummary({
  tracker,
  canSchedule,
  pausePending,
  onSchedule,
  onPause,
}: {
  tracker: AiTracker;
  canSchedule: boolean;
  pausePending: boolean;
  onSchedule: () => void;
  onPause: () => void;
}) {
  const { locale, t } = useLocale();
  return (
    <section className="space-y-3">
      <h3 className="text-sm font-semibold">{t("Schedule", "检查计划")}</h3>
      {tracker.enabled ? (
        <div className="flex flex-wrap items-center justify-between gap-3 rounded-(--o-r-ctl) bg-(--o-fill) px-3 py-2.5 shadow-[inset_0_0_0_1px_var(--o-line)]">
          <p className="text-sm">
            {scheduleLabel(tracker.scheduleInterval)}
            <span className="text-(--o-ink-2)">
              {" "}
              {t("· Next run", "· 下次运行")}{" "}
              {aiDate(tracker.nextCheckAt, locale)}
            </span>
          </p>
          <div className="flex flex-wrap gap-2">
            <button
              type="button"
              className="o-btn o-btn-quiet o-sm"
              disabled={pausePending}
              onClick={onPause}
            >
              <PauseIcon aria-hidden />
              {t("Pause", "暂停")}
            </button>
            <button
              type="button"
              className="o-btn o-btn-secondary o-sm"
              disabled={!canSchedule}
              onClick={onSchedule}
            >
              <CalendarDotsIcon aria-hidden />
              {t("Change schedule", "更改运行计划")}
            </button>
          </div>
        </div>
      ) : (
        <div className="flex flex-wrap items-center justify-between gap-3 rounded-(--o-r-ctl) bg-(--o-fill) px-3 py-2.5 shadow-[inset_0_0_0_1px_var(--o-line)]">
          <p className="text-sm text-(--o-ink-2)">
            {t(
              "Not scheduled. Prompts run only when you use Run now.",
              "尚未设置计划。点击「立即运行」才会运行提示词。",
            )}
          </p>
          <button
            type="button"
            className="o-btn o-btn-secondary o-sm"
            disabled={!canSchedule}
            onClick={onSchedule}
          >
            <CalendarDotsIcon aria-hidden />
            {t("Schedule tracking", "设置跟踪计划")}
          </button>
        </div>
      )}
    </section>
  );
}
