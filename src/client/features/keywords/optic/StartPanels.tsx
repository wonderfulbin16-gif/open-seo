import { useLocale } from "@/client/lib/locale";
import { Link } from "@tanstack/react-router";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import {
  CaretRightIcon,
  ClockCounterClockwiseIcon,
  LightbulbIcon,
  MagnifyingGlassIcon,
  SparkleIcon,
  XIcon,
} from "@phosphor-icons/react";
import { cn } from "cn";
import { CountryFlag } from "@/client/components/CountryFlag";
import {
  getErrorCode,
  getStandardErrorMessage,
} from "@/client/lib/error-messages";
import { isHostedClientAuthMode } from "@/lib/auth-mode";
import { generateKeywordSuggestions } from "@/serverFunctions/keywords";
import { KeywordSuggestionReason } from "@/shared/keyword-suggestions";
import { GetCreditsButton } from "@/client/features/billing/InsufficientCreditsError";
import { keywordSuggestionsQueryOptions } from "@/client/features/keywords/page/KeywordSuggestions";
import type { KeywordResearchControllerState } from "@/client/features/keywords/page/types";
import { Spinner } from "@/client/components/optic";

// Most suggestions are the site's own topics, so only Search Console's are named.
const EXAMPLES = [
  "keyword research tool",
  "best * for small business",
  "how to start a podcast",
];

const relative = new Intl.RelativeTimeFormat("en", {
  numeric: "auto",
  style: "short",
});
const chineseRelative = new Intl.RelativeTimeFormat("zh-CN", {
  numeric: "auto",
  style: "short",
});

function ago(timestamp: number, locale: string) {
  const formatter = locale === "zh-CN" ? chineseRelative : relative;
  const minutes = Math.round((timestamp - Date.now()) / 60_000);
  if (Math.abs(minutes) < 60) return formatter.format(minutes, "minute");
  const hours = Math.round(minutes / 60);
  if (Math.abs(hours) < 24) return formatter.format(hours, "hour");
  return formatter.format(Math.round(hours / 24), "day");
}

/** Before the first search: past searches, and searches worth running next. */
export function StartPanels({
  controller,
  projectId,
}: {
  controller: KeywordResearchControllerState;
  projectId: string;
}) {
  const { locale, t } = useLocale();
  const reasonNotes: Record<KeywordSuggestionReason, string | null> = {
    [KeywordSuggestionReason.CloseToTopThree]: t(
      "Close to top 3",
      "接近前 3 名",
    ),
    [KeywordSuggestionReason.CloseToPageOne]: t(
      "Close to page 1",
      "接近第一页",
    ),
    [KeywordSuggestionReason.FromYourSite]: null,
  };
  const suggestionsQuery = useQuery(keywordSuggestionsQueryOptions(projectId));
  const searched = new Set(
    controller.history.map((item) => item.keyword.trim().toLowerCase()),
  );
  const suggestions = (suggestionsQuery.data?.suggestions ?? []).filter(
    (suggestion) => !searched.has(suggestion.keyword),
  );
  const showSuggestions =
    suggestionsQuery.isPending ||
    suggestionsQuery.isError ||
    suggestions.length > 0 ||
    Boolean(suggestionsQuery.data?.canGenerate);
  const group = controller.preferredGroupKeywords ? true : undefined;
  const firstVisit =
    controller.historyLoaded && controller.history.length === 0;

  return (
    <div className={cn("o-start", !showSuggestions && "o-one")}>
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
              ? t("Try a search", "试着搜索")
              : t("Recent searches", "最近搜索")}
          </h2>
        </div>
        {firstVisit ? (
          <ul className="o-tiles">
            {EXAMPLES.map((example) => (
              <li key={example}>
                <Link
                  className="o-tile"
                  from="/p/$projectId/keywords"
                  to="/p/$projectId/keywords"
                  params={{ projectId }}
                  search={{ q: example, grp: group }}
                  replace
                >
                  <MagnifyingGlassIcon aria-hidden />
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
            {controller.history.slice(0, 8).map((item) => (
              <li key={item.timestamp}>
                <Link
                  className="o-tile o-has-remove"
                  aria-label={`${item.keyword} ${item.locationName}`}
                  from="/p/$projectId/keywords"
                  to="/p/$projectId/keywords"
                  params={{ projectId }}
                  search={{
                    q: item.keyword,
                    loc: item.locationCode,
                    locName: item.localLocationName,
                    grp: group,
                  }}
                  replace
                >
                  <MagnifyingGlassIcon aria-hidden />
                  <span className="o-tile-main">
                    <b>{item.keyword}</b>
                    <small>
                      <CountryFlag locationCode={item.locationCode} />
                      {item.locationName}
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
                    `Remove ${item.keyword} from recent searches`,
                    `从最近搜索中移除 ${item.keyword}`,
                  )}
                  onClick={() => controller.removeHistoryItem(item.timestamp)}
                >
                  <XIcon aria-hidden />
                </button>
              </li>
            ))}
          </ul>
        )}
      </section>

      {showSuggestions ? (
        <section
          className="o-panel o-thick o-cast"
          aria-labelledby="suggested-title"
        >
          <div className="o-sub-head">
            <h2
              className="o-sub-title flex items-center gap-2"
              id="suggested-title"
            >
              <LightbulbIcon className="size-4 text-(--o-ink-3)" aria-hidden />
              {t("Suggested for your site", "为你的网站推荐")}
            </h2>
          </div>
          {suggestionsQuery.isPending ? (
            <div className="o-serp-wait">
              <Spinner />
              <p>{t("Loading suggestions", "正在加载建议")}</p>
            </div>
          ) : suggestionsQuery.isError ? (
            <div className="o-msg o-compact" role="alert">
              <h3>{t("Couldn't load suggestions", "无法加载建议")}</h3>
              <p>
                {getStandardErrorMessage(
                  suggestionsQuery.error,
                  t("Something went wrong.", "出现问题。"),
                )}
              </p>
              <div className="o-actions">
                <button
                  type="button"
                  className="o-btn o-btn-secondary o-sm"
                  onClick={() => void suggestionsQuery.refetch()}
                  disabled={suggestionsQuery.isFetching}
                >
                  {t("Try again", "重试")}
                </button>
              </div>
            </div>
          ) : (
            <>
              {suggestions.length > 0 ? (
                <ul className="o-tiles">
                  {suggestions.slice(0, 8).map((suggestion) => (
                    <li key={suggestion.keyword}>
                      <Link
                        className="o-tile"
                        from="/p/$projectId/keywords"
                        to="/p/$projectId/keywords"
                        params={{ projectId }}
                        search={{ q: suggestion.keyword, grp: group }}
                        replace
                      >
                        <SparkleIcon aria-hidden />
                        <span className="o-tile-main">
                          <b>{suggestion.keyword}</b>
                        </span>
                        {reasonNotes[suggestion.reason] ? (
                          <span className="o-note">
                            {reasonNotes[suggestion.reason]}
                          </span>
                        ) : null}
                        <CaretRightIcon className="o-chev" aria-hidden />
                      </Link>
                    </li>
                  ))}
                </ul>
              ) : null}
              {suggestionsQuery.data?.canGenerate ? (
                <GenerateSuggestions projectId={projectId} />
              ) : null}
            </>
          )}
        </section>
      ) : null}
    </div>
  );
}

function GenerateSuggestions({ projectId }: { projectId: string }) {
  const { t } = useLocale();
  const queryClient = useQueryClient();
  const generate = useMutation({
    mutationFn: () => generateKeywordSuggestions({ data: { projectId } }),
    // The error shows inline above the button.
    meta: { errorToast: false },
    // Stay pending until the new topics load.
    onSuccess: () =>
      queryClient.invalidateQueries({
        queryKey: keywordSuggestionsQueryOptions(projectId).queryKey,
      }),
  });
  const outOfCredits = getErrorCode(generate.error) === "INSUFFICIENT_CREDITS";

  return (
    <div className="o-msg o-compact">
      <span className="o-ic">
        <SparkleIcon aria-hidden />
      </span>
      <h3>{t("Get suggestions from your website", "根据你的网站生成建议")}</h3>
      <p>
        {isHostedClientAuthMode()
          ? t(
              "We read your site and suggest topics to research. Uses a small amount of credits.",
              "根据你的网站内容推荐研究主题，会消耗少量积分。",
            )
          : t(
              "We read your site and suggest topics to research.",
              "根据你的网站内容推荐研究主题。",
            )}
      </p>
      {generate.isError ? (
        <p className="mt-2 text-(--o-bad)" role="alert">
          {outOfCredits
            ? t("You're out of credits.", "积分不足。")
            : t(
                "We couldn't generate suggestions. Check that your website loads, then try again.",
                "未能生成建议。请确认网站可以打开后再试。",
              )}
        </p>
      ) : null}
      <div className="o-actions">
        {outOfCredits ? (
          <GetCreditsButton />
        ) : (
          <button
            type="button"
            className="o-btn o-btn-secondary o-sm"
            disabled={generate.isPending}
            onClick={() => generate.mutate()}
          >
            {generate.isPending ? <Spinner size="xs" /> : null}
            {t("Generate suggestions", "生成建议")}
          </button>
        )}
      </div>
    </div>
  );
}
