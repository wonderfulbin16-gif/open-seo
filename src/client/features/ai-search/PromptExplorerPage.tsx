import { useLocale } from "@/client/lib/locale";
import { useCallback, useMemo, useRef, useState, type FormEvent } from "react";
import { useQuery } from "@tanstack/react-query";
import { identity, sortBy } from "remeda";
import {
  ColumnsIcon,
  ClockCounterClockwiseIcon,
  SealCheckIcon,
  SparkleIcon,
} from "@phosphor-icons/react";
import {
  PageFrame,
  PageHead,
  usePageShortcuts,
} from "@/client/components/optic";
import { SearchTabs } from "@/client/components/optic/SearchTabs";
import { useHostedPlanGate } from "@/client/features/billing/HostedPlanGate";
import { aiTrackerQueryOptions } from "@/client/features/ai-visibility/shared";
import { projectsQueryOptions } from "@/client/features/projects/projectQueries";
import {
  PROMPT_EXPLORER_STALE_TIME_MS,
  buildPromptExplorerQueryKey,
  promptExplorerQueryFn,
  type PromptExplorerSearch,
} from "@/client/features/ai-search/promptExplorerQuery";
import type {
  PromptSearchTabInput,
  SearchTabInput,
} from "@/client/features/search-tabs/types";
import { useSearchTabNavigation } from "@/client/features/search-tabs/useSearchTabNavigation";
import { usePromptExplorerSearchHistory } from "@/client/hooks/usePromptExplorerSearchHistory";
import { getStandardErrorMessage } from "@/client/lib/error-messages";
import { isDefaultProjectName, ownBrandName } from "@/shared/ai-visibility";
import { projectWebSearchCountry } from "@/shared/prompt-search-countries";
import {
  BRAND_LOOKUP_MAX_INPUT_LENGTH,
  PROMPT_EXPLORER_MAX_PROMPT_LENGTH,
} from "@/types/schemas/ai-search";
import { PlanGate } from "@/client/features/billing/PlanGate";
import { PromptExplorerLoadingState } from "./components/PromptExplorerLoadingState";
import { PromptExplorerResults } from "./components/PromptExplorerResults";
import { PromptSearchBar } from "./components/PromptSearchBar";
import { PromptStartPanels } from "./components/PromptStartPanels";
import { SearchError } from "./components/SearchError";
import { useSearchLifecycle } from "./useSearchLifecycle";

type Props = {
  projectId: string;
  urlState: PromptExplorerSearch;
  /** The project's market, for the resting country hint. */
  projectLocationCode: number | undefined;
  onSubmit: (values: PromptExplorerSearch) => void;
  /** Clears the active search, back to recent searches. */
  onClear: () => void;
};

const GATE_FEATURES = [
  {
    icon: ColumnsIcon,
    title: "Four models side by side",
    zhTitle: "并排比较四个模型",
    body: "Run one prompt across ChatGPT, Claude, Gemini, and Perplexity and compare answers in a single view.",
    zhBody:
      "同时用 ChatGPT、Claude、Gemini 和 Perplexity 回答同一条提示词，并在同一页面比较结果。",
  },
  {
    icon: SealCheckIcon,
    title: "See what the models cite",
    zhTitle: "查看模型引用的来源",
    body: "Every answer lists the sources it drew from, so you can audit where each model gets its information.",
    zhBody: "每条回答会列出参考来源，方便你了解各模型从哪里获取信息。",
  },
  {
    icon: SparkleIcon,
    title: "Check brand mentions",
    zhTitle: "查看品牌提及",
    body: "Highlight a brand to see whether it shows up in the answer text or the cited sources.",
    zhBody: "高亮一个品牌，查看它是否出现在回答正文或引用来源里。",
  },
];

// The tab strip truncates labels to its width; the tooltip shows the full prompt.
function promptTabLabel(input: SearchTabInput) {
  if (input.type !== "prompt") return "";
  return input.models.length > 1
    ? `${input.prompt} · ${input.models.length} models`
    : input.prompt;
}

/**
 * Prompt Explorer in the Optic finish, a sibling of Keyword Research: the
 * title and open searches on one row, the search bar sticking under them, and
 * the answers below.
 */
export function PromptExplorerPage(props: Props) {
  const { t } = useLocale();
  return (
    <PlanGate
      projectId={props.projectId}
      feature={t("Prompt Explorer", "提示词探索")}
      description={t(
        "Ask one prompt across ChatGPT, Claude, Gemini, and Perplexity at the same time and compare their answers, including which sources each model cites.",
        "同时向 ChatGPT、Claude、Gemini 和 Perplexity 提出同一个问题，比较它们的回答和引用来源。",
      )}
      features={GATE_FEATURES.map(({ icon, title, body, zhTitle, zhBody }) => ({
        icon,
        title: t(title, zhTitle),
        body: t(body, zhBody),
      }))}
    >
      <PromptExplorer {...props} />
    </PlanGate>
  );
}

function PromptExplorer({
  projectId,
  urlState,
  projectLocationCode,
  onSubmit,
  onClear,
}: Props) {
  const { t } = useLocale();
  const planStatus = useHostedPlanGate();
  const inputRef = useRef<HTMLTextAreaElement>(null);
  const [form, setForm] = useState<PromptExplorerSearch>(urlState);
  const [validationError, setValidationError] = useState<string | null>(null);
  const {
    history,
    isLoaded: historyLoaded,
    addSearch,
    removeHistoryItem,
  } = usePromptExplorerSearchHistory(projectId);

  const projectsQuery = useQuery(projectsQueryOptions());
  const trackerQuery = useQuery(aiTrackerQueryOptions(projectId));
  const project = projectsQuery.data?.find((row) => row.id === projectId);
  const trackedOwn = trackerQuery.data?.brands.find((brand) => brand.own)?.name;
  const ownBrand =
    trackedOwn ??
    (project && !isDefaultProjectName(ownBrandName(project))
      ? ownBrandName(project)
      : null);
  const brandSuggestions = [
    ...(ownBrand ? [ownBrand] : []),
    ...(trackerQuery.data?.brands ?? [])
      .filter((brand) => !brand.own)
      .map((brand) => brand.name),
  ].slice(0, 6);
  const defaultCountry =
    (projectLocationCode != null &&
      projectWebSearchCountry(projectLocationCode, form.models)) ||
    "default";

  const trimmedPrompt = urlState.prompt.trim();
  const hasActivePrompt = trimmedPrompt.length > 0;

  const urlInput = useMemo<PromptSearchTabInput | null>(() => {
    const prompt = urlState.prompt.trim();
    if (!prompt) return null;
    return {
      type: "prompt",
      ...urlState,
      prompt,
      highlightBrand: urlState.highlightBrand.trim(),
    };
  }, [urlState]);

  const searchTabs = useSearchTabNavigation({
    storageKey: `prompt-explorer:${projectId}`,
    urlInput,
    getLabel: promptTabLabel,
    navigateToInput: useCallback(
      (input: SearchTabInput | null) => {
        if (input?.type !== "prompt") {
          onClear();
          return;
        }
        const { type: _type, ...search } = input;
        onSubmit(search);
      },
      [onClear, onSubmit],
    ),
  });

  const exploreQuery = useQuery({
    queryKey: buildPromptExplorerQueryKey(projectId, urlState),
    queryFn: () => promptExplorerQueryFn(projectId, urlState),
    // Client-side gate is a UX optimization only; the paywall is enforced
    // in the shared service before any DataForSEO spend,
    // so a stale free-plan window here just yields a rejected request, not cost.
    enabled: hasActivePrompt && planStatus === "paid",
    staleTime: PROMPT_EXPLORER_STALE_TIME_MS,
    gcTime: PROMPT_EXPLORER_STALE_TIME_MS,
    retry: false,
    refetchOnReconnect: false,
    refetchOnWindowFocus: false,
  });

  // The project is part of both keys, so switching projects resets the form
  // and records the search in the new project's history.
  const historyKey = [
    projectId,
    trimmedPrompt,
    urlState.highlightBrand.trim(),
    sortBy(urlState.models, identity()).join(","),
    urlState.webSearch,
    urlState.webSearchCountryCode,
  ].join("|");

  useSearchLifecycle({
    // Covers browser back/forward and history links. The route builds a
    // fresh `urlState` object per URL, so compare by value.
    urlKey: `${projectId}:${JSON.stringify(urlState)}`,
    onUrlChange: () => {
      setForm(urlState);
      setValidationError(null);
    },
    historyKey,
    succeeded: hasActivePrompt && exploreQuery.isSuccess,
    onSuccess: () =>
      addSearch({
        prompt: trimmedPrompt,
        highlightBrand: urlState.highlightBrand.trim(),
        models: urlState.models,
        webSearch: urlState.webSearch,
        webSearchCountryCode: urlState.webSearchCountryCode,
      }),
  });

  usePageShortcuts({
    "/": () => {
      const input = inputRef.current;
      input?.focus();
      input?.setSelectionRange(input.value.length, input.value.length);
    },
  });

  const update = <K extends keyof PromptExplorerSearch>(
    key: K,
    value: PromptExplorerSearch[K],
  ) => {
    setForm((prev) => ({ ...prev, [key]: value }));
    if (validationError) setValidationError(null);
  };

  const handleSubmit = (event: FormEvent) => {
    event.preventDefault();
    const trimmed = form.prompt.trim();
    if (trimmed.length === 0) {
      setValidationError(t("Enter a prompt to ask.", "请输入提示词。"));
      inputRef.current?.focus();
      return;
    }
    if (trimmed.length > PROMPT_EXPLORER_MAX_PROMPT_LENGTH) return;
    if (form.highlightBrand.trim().length > BRAND_LOOKUP_MAX_INPUT_LENGTH) {
      setValidationError(
        t(
          `Keep the brand under ${BRAND_LOOKUP_MAX_INPUT_LENGTH} characters.`,
          `品牌名称请控制在 ${BRAND_LOOKUP_MAX_INPUT_LENGTH} 个字符以内。`,
        ),
      );
      return;
    }
    if (form.models.length === 0) {
      setValidationError(
        t("Choose at least one model.", "请至少选择一个模型。"),
      );
      return;
    }
    setValidationError(null);
    onSubmit({
      ...form,
      prompt: trimmed,
      highlightBrand: form.highlightBrand.trim(),
    });
  };

  const errorMessage =
    hasActivePrompt && exploreQuery.isError
      ? getStandardErrorMessage(
          exploreQuery.error,
          t(
            "We couldn't get answers for this prompt.",
            "无法取得这条提示词的回答。",
          ),
        )
      : null;
  const result = hasActivePrompt ? exploreQuery.data : undefined;
  const retry = () => void exploreQuery.refetch();

  return (
    <PageFrame
      head={
        hasActivePrompt ? (
          <PageHead
            title={t("Prompt Explorer", "提示词探索")}
            tabs={
              <SearchTabs
                projectId={projectId}
                tabs={searchTabs.tabs}
                activeTabId={searchTabs.activeTabId}
                onSelect={searchTabs.selectTab}
                onClose={searchTabs.closeTab}
                onViewed={searchTabs.markTabViewed}
              />
            }
            actions={
              <button
                type="button"
                className="o-btn o-btn-quiet o-sm"
                onClick={() => {
                  searchTabs.setActiveTab(null);
                  onClear();
                }}
              >
                <ClockCounterClockwiseIcon aria-hidden />
                {t("Recent searches", "最近搜索")}
              </button>
            }
          />
        ) : (
          <PageHead
            title={t("Prompt Explorer", "提示词探索")}
            description={t(
              "Ask a prompt the way your customers would, and see what each AI model answers and cites.",
              "像客户一样向各个 AI 模型提问，查看回答和引用来源。",
            )}
          />
        )
      }
      band={
        <PromptSearchBar
          form={form}
          update={update}
          onSubmit={handleSubmit}
          validationError={validationError}
          inputRef={inputRef}
          defaultCountry={defaultCountry}
          brandSuggestions={brandSuggestions}
        />
      }
    >
      {!hasActivePrompt ? (
        <PromptStartPanels
          projectId={projectId}
          history={history}
          historyLoaded={historyLoaded}
          onRemove={removeHistoryItem}
          settings={{
            models: form.models,
            webSearch: form.webSearch,
            webSearchCountryCode: form.webSearchCountryCode,
          }}
          ownBrand={ownBrand}
        />
      ) : exploreQuery.isPending ? (
        <PromptExplorerLoadingState models={urlState.models} />
      ) : result ? (
        <>
          {errorMessage ? (
            <SearchError
              title={t("The models couldn't be asked", "无法向模型发送请求")}
              error={exploreQuery.error}
              message={t(
                `${errorMessage} Showing the earlier answers.`,
                `${errorMessage} 下方显示之前取得的回答。`,
              )}
              onRetry={retry}
              retrying={exploreQuery.isFetching}
              inline
            />
          ) : null}
          <PromptExplorerResults
            key={`${result.fetchedAt}:${historyKey}`}
            result={result}
            projectId={projectId}
            onRetry={retry}
            retrying={exploreQuery.isFetching}
          />
        </>
      ) : errorMessage ? (
        <SearchError
          title={t("The models couldn't be asked", "无法向模型发送请求")}
          error={exploreQuery.error}
          message={errorMessage}
          onRetry={retry}
          retrying={exploreQuery.isFetching}
          inline={false}
        />
      ) : null}
    </PageFrame>
  );
}
