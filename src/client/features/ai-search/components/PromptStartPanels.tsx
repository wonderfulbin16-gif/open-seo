import { useLocale } from "@/client/lib/locale";
import { Link } from "@tanstack/react-router";
import { useQuery } from "@tanstack/react-query";
import {
  AtIcon,
  CaretRightIcon,
  ClockCounterClockwiseIcon,
  ListChecksIcon,
  ChatCenteredIcon,
  XIcon,
} from "@phosphor-icons/react";
import { cn } from "cn";
import { Spinner } from "@/client/components/optic";
import { getStandardErrorMessage } from "@/client/lib/error-messages";
import { aiTrackerQueryOptions } from "@/client/features/ai-visibility/shared";
import type { PromptExplorerSearch } from "@/client/features/ai-search/promptExplorerQuery";
import { formatModelLabel } from "@/shared/prompt-explorer-labels";
import { ago, ModelIcon } from "./marks";

type HistoryItem = PromptExplorerSearch & { timestamp: number };

/** The URL search for one Prompt Explorer ask. */
function askSearch(search: PromptExplorerSearch) {
  return {
    q: search.prompt,
    models: search.models,
    web: search.webSearch ? undefined : false,
    cc: search.webSearchCountryCode,
    hb: search.highlightBrand || undefined,
  };
}

/**
 * Before the first ask: past asks, and the prompts this project already tracks,
 * one click from a side-by-side answer.
 */
export function PromptStartPanels({
  projectId,
  history,
  historyLoaded,
  onRemove,
  settings,
  ownBrand,
}: {
  projectId: string;
  history: HistoryItem[];
  historyLoaded: boolean;
  onRemove: (timestamp: number) => void;
  /** The bar's current models and options, which a suggestion keeps. */
  settings: Omit<PromptExplorerSearch, "prompt" | "highlightBrand">;
  ownBrand: string | null;
}) {
  const { locale, t } = useLocale();
  const trackerQuery = useQuery(aiTrackerQueryOptions(projectId));
  const asked = new Set(
    history.map((item) => item.prompt.trim().toLowerCase()),
  );
  const tracked = (trackerQuery.data?.prompts ?? []).filter(
    (prompt) =>
      !prompt.archived && !asked.has(prompt.text.trim().toLowerCase()),
  );
  const showTracked =
    trackerQuery.isPending || trackerQuery.isError || tracked.length > 0;
  const firstVisit = historyLoaded && history.length === 0;
  const brand = ownBrand ?? "";
  const examples = [
    t(
      "What are the best tools to check backlinks?",
      "有哪些好用的反向链接查询工具？",
    ),
    t(
      "Which project management app is best for a small agency?",
      "哪个项目管理工具适合小型代理商？",
    ),
    ...(ownBrand
      ? [t(`Is ${ownBrand} worth it?`, `${ownBrand} 值得使用吗？`)]
      : []),
  ];

  return (
    <div className={cn("o-start", !showTracked && "o-one")}>
      <section
        className="o-panel o-thick o-cast"
        aria-labelledby="recent-title"
      >
        <div className="o-sub-head">
          <h2 className="o-sub-title flex items-center gap-2" id="recent-title">
            {firstVisit ? null : (
              <ClockCounterClockwiseIcon
                className="size-4 text-(--o-ink-3)"
                aria-hidden
              />
            )}
            {firstVisit
              ? t("Try a prompt", "试用提示词")
              : t("Recent searches", "最近搜索")}
          </h2>
        </div>
        {firstVisit ? (
          <ul className="o-tiles">
            {examples.map((example) => (
              <li key={example}>
                <Link
                  className="o-tile"
                  from="/p/$projectId/prompt-explorer"
                  to="/p/$projectId/prompt-explorer"
                  params={{ projectId }}
                  search={askSearch({
                    ...settings,
                    prompt: example,
                    highlightBrand: brand,
                  })}
                  replace
                >
                  <ChatCenteredIcon aria-hidden />
                  <span className="o-tile-main">
                    <b>{example}</b>
                  </span>
                  <CaretRightIcon className="o-chev" aria-hidden />
                </Link>
              </li>
            ))}
          </ul>
        ) : (
          <ul className="o-tiles">
            {history.slice(0, 8).map((item) => (
              <li key={item.timestamp}>
                <Link
                  className="o-tile o-has-remove"
                  from="/p/$projectId/prompt-explorer"
                  to="/p/$projectId/prompt-explorer"
                  params={{ projectId }}
                  search={askSearch(item)}
                  replace
                >
                  <ChatCenteredIcon aria-hidden />
                  <span className="o-tile-main">
                    <b>{item.prompt}</b>
                    <small>
                      <span className="pe-model-ics" aria-hidden>
                        {item.models.map((model) => (
                          <ModelIcon key={model} k={model} />
                        ))}
                      </span>
                      <span className="truncate">
                        {item.models.map(formatModelLabel).join(", ")}
                      </span>
                      {item.highlightBrand ? (
                        <span className="pe-tile-brand">
                          <AtIcon aria-hidden />
                          {item.highlightBrand}
                        </span>
                      ) : null}
                    </small>
                  </span>
                  <span className="o-note o-tnum">
                    {ago(item.timestamp, locale)}
                  </span>
                </Link>
                <button
                  type="button"
                  className="o-btn o-btn-quiet o-sm o-icon-btn o-remove"
                  aria-label={t(
                    `Remove “${item.prompt}” from recent searches`,
                    `从最近搜索中移除「${item.prompt}」`,
                  )}
                  onClick={() => onRemove(item.timestamp)}
                >
                  <XIcon aria-hidden />
                </button>
              </li>
            ))}
          </ul>
        )}
      </section>

      {showTracked ? (
        <section
          className="o-panel o-thick o-cast"
          aria-labelledby="tracked-title"
        >
          <div className="o-sub-head">
            <h2
              className="o-sub-title flex items-center gap-2"
              id="tracked-title"
            >
              {t("Prompts you track", "你正在跟踪的提示词")}
            </h2>
            <Link
              className="o-btn o-btn-quiet o-sm pe-head-link"
              to="/p/$projectId/ai-visibility"
              params={{ projectId }}
            >
              {t("Prompt Tracking", "提示词跟踪")}
              <CaretRightIcon aria-hidden />
            </Link>
          </div>
          {trackerQuery.isPending ? (
            <div className="o-serp-wait">
              <Spinner />
              <p>{t("Loading your tracked prompts", "正在加载跟踪的提示词")}</p>
            </div>
          ) : trackerQuery.isError ? (
            <div className="o-msg o-compact" role="alert">
              <h3>
                {t(
                  "Couldn't load your tracked prompts",
                  "无法加载跟踪的提示词",
                )}
              </h3>
              <p>
                {getStandardErrorMessage(
                  trackerQuery.error,
                  t("Something went wrong.", "出了点问题。"),
                )}
              </p>
              <div className="o-actions">
                <button
                  type="button"
                  className="o-btn o-btn-secondary o-sm"
                  onClick={() => void trackerQuery.refetch()}
                  disabled={trackerQuery.isFetching}
                >
                  {t("Try again", "重试")}
                </button>
              </div>
            </div>
          ) : (
            <ul className="o-tiles">
              {tracked.slice(0, 8).map((prompt) => (
                <li key={prompt.id}>
                  <Link
                    className="o-tile"
                    from="/p/$projectId/prompt-explorer"
                    to="/p/$projectId/prompt-explorer"
                    params={{ projectId }}
                    search={askSearch({
                      ...settings,
                      prompt: prompt.text,
                      highlightBrand: brand,
                    })}
                    replace
                  >
                    <ListChecksIcon aria-hidden />
                    <span className="o-tile-main">
                      <b>{prompt.text}</b>
                      <small>{prompt.topic}</small>
                    </span>
                    <CaretRightIcon className="o-chev" aria-hidden />
                  </Link>
                </li>
              ))}
            </ul>
          )}
        </section>
      ) : null}
    </div>
  );
}
