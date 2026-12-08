import { useLocale } from "@/client/lib/locale";
import { useState } from "react";
import {
  ClockCounterClockwiseIcon,
  ChatCenteredTextIcon,
} from "@phosphor-icons/react";
import { sort, uniqueBy } from "remeda";
import { Favicon, Panel } from "@/client/components/optic";
import { aiBrandLabel, type AiPrompt } from "@/shared/ai-visibility";
import { summarizeAiBrands } from "@/shared/ai-visibility-results";
import type { getAiVisibilityResults } from "@/serverFunctions/ai-visibility";
import { aiEngineSchema } from "@/types/schemas/ai-visibility";
import {
  AnswerGrid,
  AnswerView,
  answered,
  type Execution,
} from "./AnswerPanel";
import { pct, ResultLegend } from "./marks";
import {
  inPromptPeriod,
  periodIsValid,
  PromptDateRange,
  PromptRange,
  promptPeriod,
} from "./PromptDateRange";

const VISIBLE_BRANDS = 5;

/**
 * A prompt's answers over a period: how often they mention and cite you and
 * the brands they mention, then a grid of every answer by AI model and run,
 * with the one picked in the grid below it.
 */
export function PromptAnalysis({
  projectId,
  prompt,
  history,
  canRun,
}: {
  projectId: string;
  prompt: AiPrompt | undefined;
  history: Awaited<ReturnType<typeof getAiVisibilityResults>>;
  canRun: boolean;
}) {
  const { t } = useLocale();
  const [period, setPeriod] = useState(() => promptPeriod());
  const [selectedId, setSelectedId] = useState<string | null>(null);
  const [allBrands, setAllBrands] = useState(false);
  const executions: Execution[] = sort(
    history.historyRuns.flatMap((run) =>
      history.rows
        .filter(
          (row) =>
            row.runId === run.id &&
            inPromptPeriod(row.collectedAt ?? run.createdAt, period),
        )
        .map((observation) => ({ observation, run })),
    ),
    (a, b) =>
      b.run.createdAt.localeCompare(a.run.createdAt) ||
      (b.observation.collectedAt ?? b.run.createdAt).localeCompare(
        a.observation.collectedAt ?? a.run.createdAt,
      ),
  );
  const selected =
    executions.find(({ observation }) => observation.id === selectedId) ??
    executions.find(answered) ??
    executions[0];
  const summaries = sort(
    summarizeAiBrands(executions.map(({ observation }) => observation)),
    (a, b) =>
      b.mentions - a.mentions ||
      Number(b.own) - Number(a.own) ||
      b.citations - a.citations,
  );
  const own = summaries.find((brand) => brand.own);
  const totalMentions = summaries.reduce((sum, b) => sum + b.mentions, 0);
  // Oldest on the left, so time reads left to right like the tracking chart.
  const runs = sort(
    uniqueBy(
      executions.map(({ run }) => run),
      (run) => run.id,
    ),
    (a, b) => a.createdAt.localeCompare(b.createdAt),
  );
  const engines = aiEngineSchema.options.filter((engine) =>
    executions.some(({ observation }) => observation.engine === engine),
  );
  // With one answer there is nothing to pick, so no grid.
  const showGrid = executions.length > 1;
  const shownBrands = allBrands
    ? summaries
    : summaries.slice(0, VISIBLE_BRANDS);

  if (!history.rows.length)
    return (
      <Panel>
        <div className="o-msg">
          <span className="o-ic">
            <ChatCenteredTextIcon aria-hidden />
          </span>
          <h3>{t("No answers yet", "暂无回答")}</h3>
          <p>
            {canRun
              ? t(
                  "Use Run now to collect what each AI model answers, who it names and what it cites.",
                  "点击「立即运行」，收集各 AI 模型的回答、提及的品牌和引用来源。",
                )
              : t(
                  "This prompt has no answers. Resume it to collect them on the next run.",
                  "此提示词尚无回答。恢复后可在下次运行时收集回答。",
                )}
          </p>
        </div>
      </Panel>
    );

  return (
    <>
      <section
        className="o-panel o-thick o-cast av-psum"
        data-empty={executions.length ? undefined : ""}
        aria-labelledby="av-psum-title"
      >
        <div className="av-psum-top">
          <div className="o-ov-head">
            <h2 className="o-sr" id="av-psum-title">
              {t("Answers in this period", "此期间的回答")}
            </h2>
            <PromptDateRange value={period} onChange={setPeriod} />
          </div>
          {executions.length ? (
            <dl className="o-metrics">
              <div className="o-metric">
                <dt>{t("Mentioned", "已提及")}</dt>
                <dd>
                  <span className="o-v">
                    {own ? `${pct(own.mentions, own.answers) ?? 0}%` : "–"}
                  </span>
                  {own ? (
                    <span className="o-u">
                      in {own.mentions} of {own.answers} answers
                    </span>
                  ) : null}
                </dd>
              </div>
              <div className="o-metric">
                <dt>{t("Cited", "已引用")}</dt>
                <dd>
                  <span className="o-v">
                    {own ? `${pct(own.citations, own.answers) ?? 0}%` : "–"}
                  </span>
                  {own ? (
                    <span className="o-u">
                      in {own.citations} of {own.answers} answers
                    </span>
                  ) : null}
                </dd>
              </div>
              <div
                className="o-metric"
                title={t(
                  "Where answers mention you, on average (1 = mentioned first)",
                  "你在回答中被提及的平均位置（1 表示最先提及）",
                )}
              >
                <dt>{t("Avg. position", "平均排名")}</dt>
                <dd>
                  {own?.positionCount ? (
                    <>
                      <span className="o-v">
                        {(own.positionTotal / own.positionCount).toFixed(1)}
                      </span>
                      <span className="o-u">when mentioned</span>
                    </>
                  ) : (
                    <span className="o-v o-nil">–</span>
                  )}
                </dd>
              </div>
              <div className="o-metric">
                <dt>{t("Share of voice", "声量份额")}</dt>
                <dd>
                  <span className="o-v">
                    {own && totalMentions
                      ? `${pct(own.mentions, totalMentions)}%`
                      : "–"}
                  </span>
                  {own && totalMentions ? (
                    <span className="o-u">of brand mentions</span>
                  ) : null}
                </dd>
              </div>
            </dl>
          ) : null}
        </div>
        {executions.length ? (
          <div className="av-brands">
            <h3 className="o-sub-title">{t("Brands", "品牌")}</h3>
            <div
              role="table"
              aria-label={t("Brands in these answers", "这些回答中的品牌")}
            >
              <div className="av-brands-row av-brands-th" role="row">
                <span role="columnheader">{t("Brand", "品牌")}</span>
                <span role="columnheader">{t("Mentioned in", "提及于")}</span>
                <span role="columnheader">{t("Cited in", "引用于")}</span>
              </div>
              {shownBrands.map((brand) => (
                <div
                  key={brand.domain}
                  className="av-brands-row"
                  role="row"
                  title={`Mentioned in ${brand.mentions} of ${brand.answers} answers, cited in ${brand.citations}`}
                >
                  <span className="av-brands-name" role="cell">
                    <Favicon domain={brand.domain} />
                    <span>{aiBrandLabel(brand)}</span>
                    {brand.own ? (
                      <span className="av-pill av-pill-you">
                        {t("You", "你")}
                      </span>
                    ) : null}
                  </span>
                  <span role="cell">
                    {pct(brand.mentions, brand.answers) ?? 0}%
                  </span>
                  <span role="cell">
                    {pct(brand.citations, brand.answers) ?? 0}%
                  </span>
                </div>
              ))}
            </div>
            {summaries.length > VISIBLE_BRANDS ? (
              <button
                type="button"
                className="o-btn o-btn-quiet o-sm av-brands-more"
                onClick={() => setAllBrands(!allBrands)}
              >
                {allBrands
                  ? t("Show fewer", "收起")
                  : `Show ${summaries.length - VISIBLE_BRANDS} more`}
              </button>
            ) : null}
          </div>
        ) : (
          <div className="o-msg o-msg-divider o-compact">
            <span className="o-ic">
              <ClockCounterClockwiseIcon aria-hidden />
            </span>
            <h3>{t("No answers in this period", "此期间没有回答")}</h3>
            <p>
              {periodIsValid(period)
                ? t(
                    "Choose a longer period to see this prompt's answers.",
                    "请选择更长的时段查看此提示词的回答。",
                  )
                : t(
                    "Choose a start date on or before the end date.",
                    "开始日期不能晚于结束日期。",
                  )}
            </p>
            <div className="o-actions">
              <button
                type="button"
                className="o-btn o-btn-secondary o-sm"
                onClick={() => setPeriod(promptPeriod(PromptRange.All))}
              >
                {t("Show all history", "显示全部历史记录")}
              </button>
            </div>
          </div>
        )}
      </section>
      {selected ? (
        <section
          className="o-panel o-thick o-cast"
          aria-label={t("Answers", "回答")}
        >
          {showGrid ? (
            <div className="av-answers-top">
              <div className="o-sub-head">
                <h2 className="o-sub-title">{t("Answers", "回答")}</h2>
                <ResultLegend />
              </div>
              <AnswerGrid
                runs={runs}
                engines={engines}
                executions={executions}
                selectedId={selected.observation.id}
                onSelect={setSelectedId}
              />
            </div>
          ) : null}
          <AnswerView
            projectId={projectId}
            prompt={prompt}
            selected={selected}
          />
        </section>
      ) : null}
      {history.truncated ? (
        <p className="av-foot-note">
          {t(
            "History covers the latest 50 project runs. Older answers aren't in these numbers.",
            "历史记录涵盖项目最近 50 次运行。统计不含更早的回答。",
          )}
        </p>
      ) : null}
    </>
  );
}
