import { useLocale } from "@/client/lib/locale";
import { useRef, useState, type ReactNode } from "react";
import { Link } from "@tanstack/react-router";
import { UsersIcon } from "@phosphor-icons/react";
import { sort } from "remeda";
import { cssVars, Panel, Favicon } from "@/client/components/optic";
import {
  AI_ENGINE_LABELS,
  aiBrandLabel,
  type AiBrandSummary,
  type AiEngine,
  type AiObservationRow,
  type AiTrackerState,
} from "@/shared/ai-visibility";
import { summarizeAiBrands } from "@/shared/ai-visibility-results";
import { EngineFilter } from "./EngineFilter";
import { EngineMark, pct, useWidth } from "./marks";
import { SuggestedCompetitors } from "./SuggestedCompetitors";
import { AiQueryError } from "./shared";

/**
 * Brands ranked by how often the latest run's answers name them, like the
 * server's competitor summary: non-branded prompts only, so prompts that name
 * you don't inflate your share.
 */
export function brandShares(rows: AiObservationRow[], engines: AiEngine[]) {
  const scoped = rows.filter(
    (row) => !row.branded && engines.includes(row.engine),
  );
  const summaries = sort(
    summarizeAiBrands(scoped),
    (a, b) => b.mentions - a.mentions || Number(b.own) - Number(a.own),
  );
  const total = summaries.reduce((sum, brand) => sum + brand.mentions, 0);
  return { scoped, summaries, total };
}

/** The Competitors view: share of voice by brand, and by AI model. */
export function CompetitorsView({
  projectId,
  state,
  runId,
  rows,
  loading,
  error,
  retry,
  collecting,
  views,
}: {
  projectId: string;
  state: AiTrackerState;
  runId: string | undefined;
  rows: AiObservationRow[] | undefined;
  loading: boolean;
  error: unknown;
  retry: () => void;
  collecting: boolean;
  views: ReactNode;
}) {
  const { t } = useLocale();
  const [selected, setSelected] = useState<AiEngine[] | null>(null);
  const engines = selected ?? state.engines;
  // Narrow panels drop the per-model columns, then citations and position.
  const boxRef = useRef<HTMLDivElement>(null);
  const width = useWidth(boxRef);
  const columns = {
    models: width >= 820 ? engines : [],
    detail: width >= 560,
  };
  const { scoped, summaries, total } = brandShares(rows ?? [], engines);
  const perEngine = new Map(
    engines.map((engine) => [
      engine,
      new Map(
        summarizeAiBrands(scoped.filter((row) => row.engine === engine)).map(
          (brand) => [brand.domain, brand],
        ),
      ),
    ]),
  );
  const tracks = [
    "minmax(140px, 1.4fr)",
    "minmax(120px, 1fr)",
    "88px",
    ...(columns.detail ? ["80px", "88px"] : []),
    ...columns.models.map(() => "64px"),
  ].join(" ");

  let body: ReactNode;
  if (!runId) {
    const competitors = state.brands.filter((brand) => !brand.own);
    body = (
      <div className="o-msg o-msg-divider">
        <span className="o-ic">
          <UsersIcon aria-hidden />
        </span>
        <h3>
          {competitors.length
            ? `${competitors.length} ${competitors.length === 1 ? "competitor" : "competitors"} saved`
            : t("No competitors saved yet", "暂无已保存的竞争对手")}
        </h3>
        <p>
          {competitors.length
            ? `${competitors.map((brand) => brand.name).join(", ")}. Run your prompts to see how often AI answers name and cite each one.`
            : t(
                "Add the brands you compete with in project context, then run your prompts to compare.",
                "在项目上下文中添加竞争品牌，然后运行提示词进行对比。",
              )}
        </p>
      </div>
    );
  } else if (error) {
    body = (
      <div className="av-strip">
        <AiQueryError error={error} retry={retry} />
      </div>
    );
  } else if (loading) {
    body = <GhostRows count={5} tracks={tracks} />;
  } else if (!summaries.length) {
    body = (
      <div className="o-msg o-msg-divider o-compact">
        <h3>
          {collecting
            ? t("Collecting answers", "正在收集回答")
            : t("No answers match this filter", "没有回答符合筛选条件")}
        </h3>
        <p>
          {collecting
            ? t(
                "Brands appear here as answers arrive.",
                "收到回答后，此处将显示品牌。",
              )
            : t(
                "Choose more AI models to compare brands.",
                "请选择更多 AI 模型来比较品牌。",
              )}
        </p>
      </div>
    );
  } else {
    body = (
      <div
        className="o-tbl av-ctbl"
        role="table"
        aria-label={t("Brands in AI answers", "AI 回答中的品牌")}
        style={cssVars({ "--cols": tracks })}
      >
        <div className="o-thead" role="row">
          <Th>{t("Brand", "品牌")}</Th>
          <Th
            help={t(
              "This brand's share of every tracked brand's mentions",
              "该品牌在所有已跟踪品牌的提及量中所占的比例",
            )}
          >
            {t("Share of voice", "声量份额")}
          </Th>
          <Th end help={t("Answers that name the brand", "提及品牌名称的回答")}>
            {t("Mentioned", "已提及")}
          </Th>
          {columns.detail ? (
            <>
              <Th
                end
                help={t(
                  "Answers that cite the brand's site",
                  "引用品牌网站的回答",
                )}
              >
                {t("Cited", "已引用")}
              </Th>
              <Th
                end
                help={t(
                  "Where answers name the brand, on average (1 = first)",
                  "品牌在回答中被提及的平均位置（1 表示最先提及）",
                )}
              >
                {t("Avg. position", "平均排名")}
              </Th>
            </>
          ) : null}
          {columns.models.map((engine) => (
            <Th
              key={engine}
              end
              help={t(
                `Mentioned in ${AI_ENGINE_LABELS[engine]}`,
                `被 ${AI_ENGINE_LABELS[engine]} 提及`,
              )}
            >
              <EngineMark engine={engine} />
              <span className="o-sr">{AI_ENGINE_LABELS[engine]}</span>
            </Th>
          ))}
        </div>
        <div className="o-tbody" role="rowgroup">
          {summaries.map((brand) => (
            <BrandRow
              key={brand.domain}
              brand={brand}
              total={total}
              engines={columns.models}
              detail={columns.detail}
              perEngine={perEngine}
            />
          ))}
        </div>
      </div>
    );
  }

  return (
    <Panel className="o-results av-view" labelledBy="av-view-title">
      <header className="o-res-head">
        <h2 className="o-sr" id="av-view-title">
          {t("Competitors", "竞争对手")}
        </h2>
        {views}
        <span className="o-grow" />
        <Link
          to="/p/$projectId/context"
          params={{ projectId }}
          className="o-btn o-btn-secondary o-sm"
        >
          {t("Manage competitors", "管理竞争对手")}
        </Link>
      </header>
      {runId && state.engines.length > 1 ? (
        <div className="av-toolbar">
          <EngineFilter
            label={t("Filter AI models", "筛选 AI 模型")}
            engines={state.engines}
            value={engines}
            onChange={setSelected}
          />
          <span className="av-toolbar-note">
            {t(
              "Non-branded prompts in the latest run",
              "上次运行中的非品牌相关提示词",
            )}
          </span>
        </div>
      ) : null}
      <div ref={boxRef}>{body}</div>
      {runId ? (
        <SuggestedCompetitors
          projectId={projectId}
          state={state}
          runId={runId}
        />
      ) : null}
    </Panel>
  );
}

function Th({
  children,
  end = false,
  help,
}: {
  children: ReactNode;
  end?: boolean;
  help?: string;
}) {
  return (
    <span role="columnheader">
      <span
        className={end ? "o-th o-static o-num" : "o-th o-static"}
        title={help}
      >
        {children}
      </span>
    </span>
  );
}

function BrandRow({
  brand,
  total,
  engines,
  detail,
  perEngine,
}: {
  brand: AiBrandSummary;
  total: number;
  engines: AiEngine[];
  detail: boolean;
  perEngine: Map<AiEngine, Map<string, AiBrandSummary>>;
}) {
  const { t } = useLocale();
  const share = pct(brand.mentions, total) ?? 0;
  return (
    <div
      className="o-row o-row-static av-brow"
      role="row"
      data-own={brand.own ? "" : undefined}
    >
      <i className="o-row-lens" aria-hidden />
      <span className="o-cell" role="cell">
        <span className="av-brand">
          <Favicon domain={brand.domain} />
          <span className="av-brand-name">{aiBrandLabel(brand)}</span>
          {brand.own ? (
            <span className="av-pill av-pill-you">{t("You", "你")}</span>
          ) : null}
        </span>
      </span>
      <span className="o-cell" role="cell">
        <span className="av-share" style={cssVars({ "--v": `${share}%` })}>
          <span className="av-share-track" aria-hidden>
            <i />
          </span>
          <b>{share}%</b>
        </span>
      </span>
      <span
        className="o-cell o-num"
        role="cell"
        title={`${brand.mentions} of ${brand.answers} answers`}
      >
        {pct(brand.mentions, brand.answers) ?? "–"}
        {brand.answers ? "%" : ""}
      </span>
      {detail ? (
        <>
          <span
            className="o-cell o-num"
            role="cell"
            title={`${brand.citations} of ${brand.answers} answers`}
          >
            {pct(brand.citations, brand.answers) ?? "–"}
            {brand.answers ? "%" : ""}
          </span>
          <span className="o-cell o-num" role="cell">
            {brand.positionCount ? (
              (brand.positionTotal / brand.positionCount).toFixed(1)
            ) : (
              <span className="o-nil">–</span>
            )}
          </span>
        </>
      ) : null}
      {engines.map((engine) => {
        const summary = perEngine.get(engine)?.get(brand.domain);
        const value = summary ? pct(summary.mentions, summary.answers) : null;
        return (
          <span
            key={engine}
            className="o-cell o-num av-heat"
            role="cell"
            style={cssVars({ "--v": String(value ?? 0) })}
            title={
              summary
                ? `${AI_ENGINE_LABELS[engine]}: ${summary.mentions} of ${summary.answers} answers`
                : `${AI_ENGINE_LABELS[engine]}: no answers`
            }
          >
            {value == null ? <span className="o-nil">–</span> : `${value}%`}
          </span>
        );
      })}
    </div>
  );
}

function GhostRows({ count, tracks }: { count: number; tracks: string }) {
  return (
    <div
      className="o-tbl o-skeleton"
      aria-hidden
      style={cssVars({ "--cols": tracks })}
    >
      {Array.from({ length: count }, (_, index) => (
        <div key={index} className="o-row">
          <span className="o-cell">
            <span className="o-ghost" style={{ width: `${60 - index * 6}%` }} />
          </span>
          <span className="o-cell">
            <span className="o-ghost" style={{ width: "70%" }} />
          </span>
        </div>
      ))}
    </div>
  );
}
