import { useLocale } from "@/client/lib/locale";
import { useRef, useState, type ReactNode } from "react";
import { keepPreviousData, useQuery } from "@tanstack/react-query";
import { LinkIcon } from "@phosphor-icons/react";
import { cssVars, Pager, Panel, Seg } from "@/client/components/optic";
import { getAiVisibilitySources } from "@/serverFunctions/ai-visibility";
import {
  AI_ENGINE_LABELS,
  type AiEngine,
  type AiTrackerState,
} from "@/shared/ai-visibility";
import { SourceRow, Th } from "./CitationRow";
import { EngineFilter } from "./EngineFilter";
import { EngineMark, useWidth } from "./marks";
import { AiQueryError, aiVisibilityKey } from "./shared";

const PAGE = 25;

type Ownership = "all" | "own" | "competitor" | "other";

/** The Citations view: the pages and sites AI answers cite, most cited first. */
export function CitationsView({
  projectId,
  state,
  runId,
  collecting,
  views,
}: {
  projectId: string;
  state: AiTrackerState;
  runId: string | undefined;
  collecting: boolean;
  views: ReactNode;
}) {
  const { t } = useLocale();
  const [groupBy, setGroupBy] = useState<"url" | "domain">("url");
  const [ownership, setOwnership] = useState<Ownership>("all");
  const [selected, setSelected] = useState<AiEngine[] | null>(null);
  const [page, setPage] = useState(1);
  const [expanded, setExpanded] = useState<string | null>(null);
  const engines = selected ?? state.engines;
  // Narrow panels drop the per-model counts, then the owner and prompts.
  const boxRef = useRef<HTMLDivElement>(null);
  const width = useWidth(boxRef);
  const columns = {
    models: width >= 880 ? state.engines : [],
    owner: width >= 600,
    prompts: width >= 500,
  };
  const cursor = page > 1 ? String((page - 1) * PAGE) : undefined;
  const query = useQuery({
    queryKey: [
      ...aiVisibilityKey(projectId),
      "sources",
      runId,
      groupBy,
      ownership,
      engines,
      cursor,
    ],
    queryFn: () =>
      getAiVisibilitySources({
        data: {
          projectId,
          runId,
          groupBy,
          branded: "all",
          ownership,
          engines,
          cursor,
        },
      }),
    enabled: Boolean(runId),
    // A new page or filter keeps the table in place until it arrives.
    placeholderData: keepPreviousData,
  });
  const reset = () => {
    setPage(1);
    setExpanded(null);
  };
  const data = query.data;
  const pageCount = data ? Math.ceil(data.totalCount / PAGE) : 1;
  const tracks = [
    "28px",
    "minmax(0, 1fr)",
    columns.owner ? "112px" : null,
    "80px",
    columns.prompts ? "76px" : null,
    ...columns.models.map(() => "48px"),
  ]
    .filter(Boolean)
    .join(" ");

  let body: ReactNode;
  if (!runId) {
    body = (
      <div className="o-msg o-msg-divider">
        <span className="o-ic">
          <LinkIcon aria-hidden />
        </span>
        <h3>{t("No citations yet", "暂无引用")}</h3>
        <p>
          {t(
            "Run your prompts to see which pages AI answers cite.",
            "运行提示词，查看 AI 回答引用了哪些页面。",
          )}
        </p>
      </div>
    );
  } else if (query.isError && !data) {
    body = (
      <div className="av-strip">
        <AiQueryError
          error={query.error}
          retry={() => void query.refetch()}
          retrying={query.isFetching}
        />
      </div>
    );
  } else if (!data) {
    body = (
      <div
        className="o-tbl o-skeleton"
        aria-hidden
        style={cssVars({ "--cols": tracks })}
      >
        {Array.from({ length: 6 }, (_, index) => (
          <div key={index} className="o-row av-srow">
            <span className="o-cell" />
            <span className="o-cell">
              <span
                className="o-ghost"
                style={{ width: `${68 - index * 5}%` }}
              />
            </span>
          </div>
        ))}
      </div>
    );
  } else if (!data.rows.length) {
    body = (
      <div className="o-msg o-msg-divider o-compact">
        <h3>
          {collecting
            ? t("Collecting answers", "正在收集回答")
            : t("No citations match", "没有引用符合条件")}
        </h3>
        <p>
          {collecting
            ? t(
                "Cited pages appear here as answers arrive.",
                "收到回答后，此处将显示被引用的页面。",
              )
            : t(
                "Try another owner or more AI models.",
                "请尝试其他归属类型或选择更多 AI 模型。",
              )}
        </p>
      </div>
    );
  } else {
    body = (
      <div
        className="o-tbl av-stbl"
        role="table"
        aria-label={
          groupBy === "domain"
            ? t("Cited sites", "被引用网站")
            : t("Cited pages", "被引用页面")
        }
        aria-busy={query.isFetching}
        style={cssVars({ "--cols": tracks })}
      >
        <div className="o-thead" role="row">
          <span role="columnheader">
            <span className="o-sr">{t("Expand", "展开")}</span>
          </span>
          <Th>
            {groupBy === "domain"
              ? t("Site", "网站")
              : t("Cited page", "被引用页面")}
          </Th>
          {columns.owner ? <Th>{t("Owner", "归属")}</Th> : null}
          <Th end>{t("Answers", "回答")}</Th>
          {columns.prompts ? <Th end>{t("Prompts", "提示词")}</Th> : null}
          {columns.models.map((engine) => (
            <Th
              key={engine}
              end
              help={t(
                `Answers from ${AI_ENGINE_LABELS[engine]}`,
                `来自 ${AI_ENGINE_LABELS[engine]} 的回答`,
              )}
            >
              <EngineMark engine={engine} />
              <span className="o-sr">{AI_ENGINE_LABELS[engine]}</span>
            </Th>
          ))}
        </div>
        <div className="o-tbody" role="rowgroup">
          {data.rows.map((row) => (
            <SourceRow
              key={row.key}
              projectId={projectId}
              row={row}
              prompts={state.prompts.filter((prompt) =>
                row.promptIds.includes(prompt.id),
              )}
              engines={columns.models}
              owner={columns.owner}
              promptCount={columns.prompts}
              selectedEngines={engines}
              expanded={expanded === row.key}
              onToggle={() =>
                setExpanded(expanded === row.key ? null : row.key)
              }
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
          {t("Citations", "引用")}
        </h2>
        {views}
      </header>
      {runId ? (
        <div className="av-toolbar">
          <Seg
            label={t("Group citations by", "引用分组依据")}
            value={groupBy}
            onChange={(value) => {
              setGroupBy(value);
              reset();
            }}
            options={[
              { value: "url", label: t("Pages", "页面") },
              { value: "domain", label: t("Sites", "网站") },
            ]}
          />
          <Seg
            label={t("Owner", "归属")}
            value={ownership}
            onChange={(value) => {
              setOwnership(value);
              reset();
            }}
            options={[
              { value: "all", label: t("All owners", "所有归属类型") },
              { value: "own", label: t("Yours", "自有") },
              { value: "competitor", label: t("Competitors", "竞争对手") },
              { value: "other", label: t("Third party", "第三方") },
            ]}
          />
          {state.engines.length > 1 ? (
            <EngineFilter
              label={t("Filter AI models", "筛选 AI 模型")}
              engines={state.engines}
              value={engines}
              onChange={(next) => {
                setSelected(next);
                reset();
              }}
            />
          ) : null}
        </div>
      ) : null}
      {query.isError && data ? (
        <div className="av-strip">
          <AiQueryError
            error={query.error}
            retry={() => void query.refetch()}
            retrying={query.isFetching}
          />
        </div>
      ) : null}
      <div ref={boxRef}>{body}</div>
      {data && data.totalCount > 0 ? (
        <footer className="o-res-foot">
          <span>
            {(page - 1) * PAGE + 1}–{Math.min(page * PAGE, data.totalCount)} of{" "}
            {data.totalCount} {groupBy === "domain" ? "sites" : "pages"}
          </span>
          <Pager
            page={page}
            pageCount={pageCount}
            onPage={(next) => {
              setPage(next);
              setExpanded(null);
            }}
          />
        </footer>
      ) : null}
    </Panel>
  );
}
