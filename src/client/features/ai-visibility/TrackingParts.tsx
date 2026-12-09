import { useLocale } from "@/client/lib/locale";
import {
  ChatCenteredTextIcon,
  PlusIcon,
  WarningIcon,
  PlayIcon,
} from "@phosphor-icons/react";
import { GetCreditsButton } from "@/client/features/billing/InsufficientCreditsError";
import {
  JobMeter,
  PageFrame,
  PageHead,
  Panel,
  SectionMessage,
} from "@/client/components/optic";
import {
  AI_ENGINE_LABELS,
  aiLiveRunDuration,
  type AiRun,
  type AiTrackerState,
} from "@/shared/ai-visibility";
import { scheduleLabel } from "@/shared/rank-tracking";
import { brandShares } from "./CompetitorsView";
import { pct } from "./marks";
import type { ShareOfVoice } from "./TrackingOverview";
import { AiQueryError, aiDate, isRunPending } from "./shared";

export const DESCRIPTION = [
  "See how often AI answers name and cite your business, and who they name instead.",
  "查看 AI 回答提及或引用你的商家的频率，了解它们还会推荐哪些商家。",
] as const;

/** "ChatGPT and Gemini", "ChatGPT, Gemini and Perplexity". */
function engineList(state: AiTrackerState, locale: string) {
  const names = state.engines.map((engine) => AI_ENGINE_LABELS[engine]);
  if (locale === "zh-CN") {
    return names.length ? new Intl.ListFormat(locale).format(names) : "AI 模型";
  }
  return names.length > 1
    ? `${names.slice(0, -1).join(", ")} and ${names.at(-1)}`
    : (names[0] ?? "AI models");
}

export function shareOfVoice(
  rows: Parameters<typeof brandShares>[0] | undefined,
  state: AiTrackerState,
): ShareOfVoice | null {
  if (!rows?.length) return null;
  const { summaries, total } = brandShares(rows, state.engines);
  const index = summaries.findIndex((brand) => brand.own);
  const own = summaries[index];
  if (!own || !total) return null;
  return {
    share: pct(own.mentions, total) ?? 0,
    rank: index + 1,
    brands: summaries.length,
  };
}

/**
 * "Run now", or while a run collects, its progress in the button's place: the
 * run's one progress sign.
 */
export function RunNowAction({
  run,
  disabled,
  onRun,
}: {
  run: AiRun | null;
  disabled: boolean;
  onRun: () => void;
}) {
  const { t } = useLocale();
  if (run && isRunPending(run))
    return (
      <JobMeter
        label={t("Collecting answers", "正在收集回答")}
        done={run.completed + run.failed}
        total={run.expected}
        unit="answers"
      />
    );
  return (
    <button
      type="button"
      className="o-btn o-btn-primary"
      disabled={disabled}
      onClick={onRun}
    >
      <PlayIcon aria-hidden />
      {t("Run now", "立即运行")}
    </button>
  );
}

/** Under the title: the schedule and the last update, or a run's progress. */
export function StatusLine({
  run,
  tracker,
}: {
  run: AiRun | null;
  tracker: AiTrackerState["tracker"];
}) {
  const { locale, t } = useLocale();
  // While a run collects, the head's meter shows its progress; this line
  // only says when the answers should be in.
  if (run && isRunPending(run)) {
    const left = Math.max(run.expected - run.completed - run.failed, 1);
    return (
      <span className="av-status" role="status">
        <span>{t("Collecting answers", "正在收集回答")}</span>
        {run.trigger === "manual" ? (
          <>
            <Sep />
            <span className="av-status-dim">
              ready in {aiLiveRunDuration(left)}
            </span>
          </>
        ) : null}
      </span>
    );
  }
  return (
    <span className="av-status">
      <span
        className="av-sched"
        data-on={tracker?.enabled ? "" : undefined}
        aria-hidden
      />
      <span>
        {tracker?.enabled
          ? `${scheduleLabel(tracker.scheduleInterval)} tracking`
          : t("Not scheduled", "未设置计划")}
      </span>
      {tracker?.enabled ? (
        <>
          <Sep />
          <span className="av-status-dim">
            {t("Next run", "下次运行")} {aiDate(tracker.nextCheckAt, locale)}
          </span>
        </>
      ) : null}
      {run ? (
        <>
          <Sep />
          <span className="av-status-dim">
            {t("Updated", "已更新")}{" "}
            {aiDate(run.completedAt ?? run.createdAt, locale)}
          </span>
        </>
      ) : null}
      {run?.status === "failed" || run?.status === "partial" ? (
        <>
          <Sep />
          <span className="av-status-warn">
            {run.status === "failed"
              ? t("The last run failed", "上次运行失败")
              : t(
                  `${run.failed} ${run.failed === 1 ? "answer" : "answers"} failed in the last run`,
                  `上次运行有 ${run.failed} 条回答收集失败`,
                )}
          </span>
        </>
      ) : null}
    </span>
  );
}

function Sep() {
  return (
    <span className="av-sep" aria-hidden>
      ·
    </span>
  );
}

export function TrackingSkeleton() {
  const { t } = useLocale();
  return (
    <PageFrame
      head={
        <PageHead
          title={t("Prompt Tracking", "提示词跟踪")}
          description={t(...DESCRIPTION)}
        />
      }
    >
      <section
        className="o-panel o-thick o-cast o-overview av-overview"
        aria-busy
      >
        <div className="o-ov-main">
          <div className="o-ov-top">
            <div className="o-ov-head">
              <span className="o-ghost" style={{ width: 160, height: 14 }} />
            </div>
            <div className="o-metrics">
              {[64, 56, 72, 60].map((width, index) => (
                <div key={index} className="o-metric">
                  <span className="o-ghost" style={{ width: 84, height: 6 }} />
                  <span
                    className="o-ghost"
                    style={{ width, height: 14, marginTop: 14 }}
                  />
                </div>
              ))}
            </div>
          </div>
          <div className="o-trend-wrap">
            <div className="o-sub-head">
              <span className="o-ghost" style={{ width: 140 }} />
            </div>
            <div className="av-chart av-chart-wait">
              <span className="o-ghost" />
            </div>
          </div>
        </div>
        <div className="av-models" />
      </section>
      <section className="o-panel o-thick o-cast" aria-hidden>
        <header className="o-res-head">
          <span className="o-ghost" style={{ width: 260, height: 14 }} />
        </header>
        <div className="o-tbl o-skeleton">
          {[62, 48, 70, 40, 56, 66].map((width, index) => (
            <div key={index} className="o-row">
              <span className="o-cell">
                <span className="o-ghost" style={{ width: `${width}%` }} />
              </span>
            </div>
          ))}
        </div>
      </section>
    </PageFrame>
  );
}

/** Under the overview's numbers: a failed progress read, a skipped run. */
export function RunNotices({
  error,
  skipReason,
}: {
  error: unknown;
  /** Why the last scheduled run was skipped; stale while a run collects. */
  skipReason: string | null;
}) {
  const { t } = useLocale();
  return (
    <>
      {error ? (
        <div className="av-gap-top">
          <AiQueryError error={error} />
        </div>
      ) : null}
      {skipReason ? (
        <p className="o-notice av-notice" role="status">
          <WarningIcon aria-hidden />
          <span>
            {skipReason === "INSUFFICIENT_CREDITS"
              ? t(
                  "The last scheduled run was skipped: you were out of credits.",
                  "由于积分不足，上次定时运行已跳过。",
                )
              : `The last scheduled run was skipped: ${skipReason}`}
          </span>
          {skipReason === "INSUFFICIENT_CREDITS" ? <GetCreditsButton /> : null}
        </p>
      ) : null}
    </>
  );
}

export function TrackingStart({ onAddPrompts }: { onAddPrompts: () => void }) {
  const { t } = useLocale();
  return (
    <Panel>
      <SectionMessage
        icon={ChatCenteredTextIcon}
        title={t(
          "Add the questions your customers ask AI",
          "添加客户会向 AI 提出的问题",
        )}
        actions={
          <button
            type="button"
            className="o-btn o-btn-primary"
            onClick={onAddPrompts}
          >
            <PlusIcon aria-hidden />
            {t("Add prompts", "添加提示词")}
          </button>
        }
      >
        {t("We run them on a schedule.", "系统会按计划运行。")}
      </SectionMessage>
    </Panel>
  );
}

export function TrackingNoAnswers({
  state,
  promptCount,
}: {
  state: AiTrackerState;
  promptCount: number;
}) {
  const { locale, t } = useLocale();
  const engines = engineList(state, locale);
  const promptLabel = promptCount === 1 ? "prompt" : "prompts";
  return (
    <Panel>
      <SectionMessage
        icon={ChatCenteredTextIcon}
        title={t("No answers yet", "暂无回答")}
      >
        {t(
          `Use Run now to ask ${engines} your ${promptCount} ${promptLabel} and see which answers name or cite you. Tracking settings can run them on a schedule.`,
          `点击「立即运行」，向 ${engines} 提出 ${promptCount} 条提示词，查看哪些回答提及或引用你。也可以在跟踪设置中按计划运行。`,
        )}
      </SectionMessage>
    </Panel>
  );
}
