import { useLocale } from "@/client/lib/locale";
import { useLayoutEffect, useRef } from "react";
import { cssVars } from "@/client/components/optic";
import {
  AI_ENGINE_LABELS,
  aiObservationStatusLabel,
  type AiEngine,
  type AiObservationRow,
  type AiPrompt,
  type AiRun,
} from "@/shared/ai-visibility";
import { getStandardErrorMessage } from "@/client/lib/error-messages";
import { AnswerContent } from "./AnswerContent";
import {
  answerResult,
  answerResultLabel,
  EngineName,
  ResultMark,
} from "./marks";
import { aiDate, aiDay } from "./shared";

export type Execution = {
  observation: AiObservationRow;
  run: Pick<AiRun, "id" | "createdAt" | "trigger">;
};

export const answered = ({ observation }: Execution) =>
  observation.status === "completed" && observation.answerStatus === "answered";

/** Rows are AI models, columns are runs: one mark per answer, each a button. */
export function AnswerGrid({
  runs,
  engines,
  executions,
  selectedId,
  onSelect,
}: {
  runs: Execution["run"][];
  engines: AiEngine[];
  executions: Execution[];
  selectedId: string | undefined;
  onSelect: (id: string) => void;
}) {
  const { locale, t } = useLocale();
  const find = (runId: string, engine: AiEngine) =>
    executions.find(
      ({ run, observation }) =>
        run.id === runId && observation.engine === engine,
    )?.observation;
  const picked = executions.find(
    ({ observation }) => observation.id === selectedId,
  );
  // The newest run is on the right; when the grid scrolls, start there.
  const wrapRef = useRef<HTMLDivElement>(null);
  useLayoutEffect(() => {
    const el = wrapRef.current;
    if (el) el.scrollLeft = el.scrollWidth;
  }, [runs.length]);
  return (
    <div ref={wrapRef} className="av-grid-wrap">
      <div
        className="av-agrid"
        role="grid"
        aria-label={t(
          "Answers by AI model and run",
          "各 AI 模型在每次运行中的回答",
        )}
        style={cssVars({ "--runs": String(runs.length) })}
      >
        <div className="av-agrid-row av-agrid-head" role="row">
          <span role="columnheader">
            <span className="o-sr">{t("AI model", "AI 模型")}</span>
          </span>
          {runs.map((run) => (
            <span
              key={run.id}
              role="columnheader"
              data-on={picked?.run.id === run.id ? "" : undefined}
              title={`${aiDate(run.createdAt, locale)}${run.trigger === "manual" ? t(" · Run now", " · 立即运行") : run.trigger === "baseline" ? t(" · First run", " · 首次运行") : ""}`}
            >
              {aiDay(run.createdAt, locale)}
            </span>
          ))}
        </div>
        {engines.map((engine) => (
          <div key={engine} className="av-agrid-row" role="row">
            <span
              role="rowheader"
              data-on={picked?.observation.engine === engine ? "" : undefined}
            >
              <EngineName engine={engine} />
            </span>
            {runs.map((run) => {
              const observation = find(run.id, engine);
              if (!observation)
                return (
                  <span key={run.id} role="gridcell" className="av-agrid-cell">
                    <ResultMark result="none" />
                  </span>
                );
              const result = answerResult(observation);
              const label = `${AI_ENGINE_LABELS[engine]}, ${aiDate(observation.collectedAt ?? run.createdAt, locale)}: ${answerResultLabel(engine, result, t)}`;
              return (
                <span key={run.id} role="gridcell" className="av-agrid-cell">
                  <button
                    type="button"
                    className="av-agrid-btn"
                    aria-label={label}
                    aria-pressed={observation.id === selectedId}
                    title={label}
                    onClick={() => onSelect(observation.id)}
                  >
                    <ResultMark result={result} />
                  </button>
                </span>
              );
            })}
          </div>
        ))}
      </div>
    </div>
  );
}

/** The answer picked in the grid: which model gave it, when, and whether it
 *  mentions you, then the answer itself. */
export function AnswerView({
  projectId,
  prompt,
  selected,
}: {
  projectId: string;
  prompt: AiPrompt | undefined;
  selected: Execution;
}) {
  const { locale, t } = useLocale();
  const { observation, run } = selected;
  const result = answerResult(observation);
  const own = observation.brands.find((brand) => brand.own);
  return (
    <>
      <header className="av-answer-head">
        <h3 className="av-answer-title">
          <EngineName engine={observation.engine} />
          <span className="av-answer-date">
            {aiDate(observation.collectedAt ?? run.createdAt, locale)}
          </span>
        </h3>
        {answered(selected) ? (
          <span className="av-verdict" data-r={result}>
            <ResultMark result={result} />
            {own?.mentioned
              ? own.cited
                ? t("Mentions and cites you", "提及并引用你的品牌")
                : t("Mentions you", "提及你的品牌")
              : own?.cited
                ? t(
                    "Cites you without mentioning you",
                    "引用你的网站，但未提及你的品牌",
                  )
                : t("Doesn't mention you", "未提及你的品牌")}
          </span>
        ) : null}
      </header>
      {prompt && observation.prompt !== prompt.text ? (
        <p className="av-collected" data-ph-mask>
          {t("Asked as:", "实际提问：")} {observation.prompt}
        </p>
      ) : null}
      {observation.status === "completed" ? (
        <AnswerContent
          key={observation.id}
          projectId={projectId}
          observationId={observation.id}
        />
      ) : (
        <div className="o-msg o-msg-divider o-compact">
          <h3>
            {observation.status === "failed"
              ? `${AI_ENGINE_LABELS[observation.engine]} didn't return this answer`
              : `${AI_ENGINE_LABELS[observation.engine]} · ${aiObservationStatusLabel(observation.status)}`}
          </h3>
          <p>
            {observation.error
              ? getStandardErrorMessage(new Error(observation.error))
              : t("This answer isn't available yet.", "此回答尚不可用。")}{" "}
            {t("It's left out of visibility rates.", "它不会计入可见性指标。")}
          </p>
        </div>
      )}
    </>
  );
}
