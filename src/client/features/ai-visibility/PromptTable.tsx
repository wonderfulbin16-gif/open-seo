import { useLocale } from "@/client/lib/locale";
import { useRef, useState } from "react";
import {
  ArrowDownIcon,
  MagnifyingGlassIcon,
  XIcon,
} from "@phosphor-icons/react";
import { sort as sortList } from "remeda";
import {
  AI_ENGINE_LABELS,
  type AiEngine,
  type AiObservationRow,
  type AiPrompt,
} from "@/shared/ai-visibility";
import { ConfirmAction, cssVars, Seg } from "@/client/components/optic";
import {
  Tooltip,
  TooltipContent,
  TooltipTrigger,
} from "@/client/components/ui/tooltip";
import type { AiTrackerPatch } from "@/types/schemas/ai-visibility";
import { EngineMark, useWidth } from "./marks";
import {
  namedCompetitors,
  PromptRow,
  rates,
  TopicRow,
  type PromptColumns,
  type RowActions,
} from "./PromptRows";
import { RenameTopicDialog } from "./RenameTopicDialog";

export enum BrandedFilter {
  All = "all",
  NonBranded = "neutral",
  Branded = "branded",
}

type SortField = "mentioned" | "cited" | "competitors";

export function promptMatches(
  prompt: AiPrompt,
  search: string,
  branded: BrandedFilter,
) {
  return (
    (branded === BrandedFilter.All ||
      prompt.branded === (branded === BrandedFilter.Branded)) &&
    (!search ||
      prompt.text.toLocaleLowerCase().includes(search.toLocaleLowerCase()))
  );
}
type Sort = { field: SortField; dir: "asc" | "desc" } | null;

/** The search box and branded filter above the prompt table. */
export function PromptFilters({
  search,
  onSearch,
  branded,
  onBranded,
}: {
  search: string;
  onSearch: (value: string) => void;
  branded: BrandedFilter;
  onBranded: (value: BrandedFilter) => void;
}) {
  const { t } = useLocale();
  return (
    <>
      <label className="o-field av-search">
        <MagnifyingGlassIcon aria-hidden />
        <input
          aria-label={t("Search tracked prompts", "搜索已跟踪的提示词")}
          placeholder={t("Search prompts", "搜索提示词")}
          value={search}
          onChange={(event) => onSearch(event.target.value)}
        />
        {search ? (
          <button
            type="button"
            className="av-field-clear"
            aria-label={t("Clear search", "清除搜索")}
            onClick={() => onSearch("")}
          >
            <XIcon aria-hidden />
          </button>
        ) : null}
      </label>
      <Seg
        label={t("Branded prompts", "品牌相关提示词")}
        value={branded}
        onChange={onBranded}
        options={[
          { value: BrandedFilter.All, label: t("All", "全部") },
          {
            value: BrandedFilter.NonBranded,
            label: t("Non-branded", "非品牌相关"),
          },
          { value: BrandedFilter.Branded, label: t("Branded", "品牌相关") },
        ]}
      />
    </>
  );
}

/**
 * Tracked prompts grouped by topic. Each AI model gets a narrow column with
 * one mark for what its latest answer did for you, so a row reads at a glance;
 * the rates and the competitors named sum the row up.
 */
export function PromptTable({
  projectId,
  prompts,
  topics,
  search,
  branded,
  engines,
  rows,
  loading,
  scheduled,
  pending,
  onEdit,
  onReduce,
  onReview,
  onClearFilters,
}: {
  projectId: string;
  /** Unarchived prompts; topic pause and archive act on all of them. */
  prompts: AiPrompt[];
  topics: string[];
  search: string;
  branded: BrandedFilter;
  engines: AiEngine[];
  rows: AiObservationRow[] | undefined;
  /** The run's answers are still loading; prompts show before their rates. */
  loading: boolean;
  /** Whether the tracker has a schedule; pausing only skips scheduled runs. */
  scheduled: boolean;
  pending: boolean;
  onEdit: (prompt: AiPrompt) => void;
  /** Saves with no cost review: pause, archive and topic changes add no answers. */
  onReduce: (patch: AiTrackerPatch) => void;
  onReview: (patch: AiTrackerPatch) => void;
  onClearFilters: () => void;
}) {
  const { t } = useLocale();
  const [collapsed, setCollapsed] = useState<string[]>([]);
  const [sort, setSort] = useState<Sort>(null);
  const [archiving, setArchiving] = useState<{
    kind: "prompt" | "topic";
    name: string;
    promptIds: string[];
  } | null>(null);
  const [renaming, setRenaming] = useState<string | null>(null);

  const matches = (prompt: AiPrompt) => promptMatches(prompt, search, branded);
  const rowsFor = (ids: string[]) =>
    rows?.filter((row) => ids.includes(row.promptId)) ?? [];
  // null: no answers to rate, which sorts last either way.
  const sortValue = (prompt: AiPrompt) => {
    if (!sort) return 0;
    const own = rowsFor([prompt.id]);
    if (sort.field === "competitors")
      return own.length ? namedCompetitors(own).length : null;
    const r = rates(own);
    return r.eligible ? r[sort.field] / r.eligible : null;
  };
  const toggleSort = (field: SortField) =>
    setSort((current) =>
      current?.field !== field
        ? { field, dir: "desc" }
        : current.dir === "desc"
          ? { field, dir: "asc" }
          : null,
    );
  const actions: RowActions = {
    scheduled,
    pending,
    // Resuming adds answers, so it goes through a cost review; pausing doesn't.
    onTogglePause: (targets, paused) => {
      const patch = {
        prompts: targets.map((prompt) => ({
          id: prompt.id,
          text: prompt.text,
          paused,
        })),
      };
      if (paused) onReduce(patch);
      else onReview(patch);
    },
    onArchive: (kind, name, promptIds) =>
      setArchiving({ kind, name, promptIds }),
  };

  // Narrow tables drop the competitors, then the cited rate, and pack the
  // model columns tighter; the marks are what a row is read by, so they stay.
  const boxRef = useRef<HTMLDivElement>(null);
  const width = useWidth(boxRef);
  const columns: PromptColumns = {
    engines,
    cited: width >= 560,
    competitors: width >= 760,
  };
  const tracks = [
    // The prompt takes the spare width, so the table ends at its last column.
    width >= 560 ? "minmax(240px, 1fr)" : "minmax(0, 1fr)",
    ...engines.map(() =>
      width >= 640 ? "40px" : width >= 440 ? "32px" : "26px",
    ),
    width >= 560 ? "92px" : "64px",
    columns.cited ? "80px" : null,
    columns.competitors ? "132px" : null,
    width >= 440 ? "44px" : "36px",
  ]
    .filter(Boolean)
    .join(" ");

  if (!prompts.some(matches))
    return (
      <div className="o-msg o-msg-divider">
        <span className="o-ic">
          <MagnifyingGlassIcon aria-hidden />
        </span>
        <h3>{t("No prompts match", "没有匹配的提示词")}</h3>
        <p>
          {search
            ? `Nothing tracked contains “${search}”.`
            : t(
                "No tracked prompts match this filter.",
                "没有已跟踪的提示词符合筛选条件。",
              )}
        </p>
        <div className="o-actions">
          <button
            type="button"
            className="o-btn o-btn-secondary o-sm"
            onClick={onClearFilters}
          >
            {t("Clear filters", "清除筛选")}
          </button>
        </div>
      </div>
    );

  const header = (field: SortField, label: string, help: string) => (
    <span role="columnheader">
      <button
        type="button"
        className={field === "competitors" ? "o-th" : "o-th o-num"}
        title={help}
        aria-sort={
          sort?.field !== field
            ? undefined
            : sort.dir === "asc"
              ? "ascending"
              : "descending"
        }
        onClick={() => toggleSort(field)}
      >
        {field === "competitors" ? null : <ArrowDownIcon aria-hidden />}
        {label}
        {field === "competitors" ? <ArrowDownIcon aria-hidden /> : null}
      </button>
    </span>
  );

  return (
    <>
      <div
        ref={boxRef}
        className="o-tbl av-ptbl"
        role="table"
        aria-label={t("Tracked prompts", "已跟踪的提示词")}
        style={cssVars({ "--cols": tracks })}
      >
        <div className="o-thead" role="row">
          <span role="columnheader">
            <span className="o-th o-static av-prompt-th">
              {t("Prompt", "提示词")}
            </span>
          </span>
          {engines.map((engine) => (
            <span key={engine} role="columnheader" className="av-eng-th">
              <Tooltip>
                <TooltipTrigger
                  delay={100}
                  render={<span className="o-th o-static" />}
                  aria-label={AI_ENGINE_LABELS[engine]}
                >
                  <EngineMark engine={engine} />
                </TooltipTrigger>
                <TooltipContent>{AI_ENGINE_LABELS[engine]}</TooltipContent>
              </Tooltip>
            </span>
          ))}
          {header(
            "mentioned",
            width >= 560 ? "Mentioned" : "Named",
            "Share of answers in the latest run that name your brand",
          )}
          {columns.cited
            ? header(
                "cited",
                "Cited",
                "Share of answers in the latest run that cite your site",
              )
            : null}
          {columns.competitors
            ? header(
                "competitors",
                "Competitors",
                "Competitors the latest answers name",
              )
            : null}
          <span role="columnheader">
            <span className="o-sr">{t("Actions", "操作")}</span>
          </span>
        </div>
        {topics.map((topic) => {
          const topicPrompts = prompts.filter(
            (prompt) => prompt.topic === topic,
          );
          const shown = topicPrompts.filter(matches);
          if (!shown.length) return null;
          const open = !collapsed.includes(topic);
          const ordered = sort
            ? sortList(shown, (a, b) => {
                const x = sortValue(a);
                const y = sortValue(b);
                if (x === null || y === null)
                  return Number(x === null) - Number(y === null);
                return (x - y) * (sort.dir === "asc" ? 1 : -1);
              })
            : shown;
          return (
            <div key={topic} role="rowgroup" className="o-tbody av-group">
              <TopicRow
                topic={topic}
                prompts={topicPrompts}
                shownCount={shown.length}
                rows={rowsFor(shown.map((prompt) => prompt.id))}
                loading={loading}
                open={open}
                onToggle={() =>
                  setCollapsed((names) =>
                    open
                      ? [...names, topic]
                      : names.filter((name) => name !== topic),
                  )
                }
                columns={columns}
                actions={actions}
                onRename={() => setRenaming(topic)}
              />
              {open
                ? ordered.map((prompt) => (
                    <PromptRow
                      key={prompt.id}
                      projectId={projectId}
                      prompt={prompt}
                      rows={rowsFor([prompt.id])}
                      allRows={rows}
                      loading={loading}
                      columns={columns}
                      actions={actions}
                      onEdit={() => onEdit(prompt)}
                    />
                  ))
                : null}
            </div>
          );
        })}
      </div>
      {renaming && (
        <RenameTopicDialog
          topic={renaming}
          onClose={() => setRenaming(null)}
          onRename={(name) => {
            // A topic is the name its prompts share, so renaming moves them.
            onReduce({
              prompts: prompts
                .filter((prompt) => prompt.topic === renaming)
                .map((prompt) => ({
                  id: prompt.id,
                  text: prompt.text,
                  topic: name,
                })),
            });
            setRenaming(null);
          }}
        />
      )}
      {archiving && (
        <ConfirmAction
          title={`Archive ${archiving.kind}?`}
          confirmLabel={t("Archive", "归档")}
          onConfirm={() => {
            onReduce({ archivePromptIds: archiving.promptIds });
            setArchiving(null);
          }}
          onClose={() => setArchiving(null)}
        >
          {archiving.kind === "topic"
            ? `This stops tracking every prompt in "${archiving.name}".`
            : `This stops tracking "${archiving.name}".`}{" "}
          {t(
            "You can't view archived prompts yet. Their answer history is kept and returns if you add the same prompt again.",
            "暂时无法查看已归档的提示词。历史回答会保留，重新添加相同提示词后会恢复显示。",
          )}
        </ConfirmAction>
      )}
    </>
  );
}
