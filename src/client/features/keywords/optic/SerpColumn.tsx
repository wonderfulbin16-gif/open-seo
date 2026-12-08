import { useLocale } from "@/client/lib/locale";
import { useCallback, useEffect, useRef, useState } from "react";
import {
  WarningIcon,
  CaretLeftIcon,
  CaretRightIcon,
  DownloadSimpleIcon,
  ArrowSquareOutIcon,
} from "@phosphor-icons/react";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuGroup,
  DropdownMenuItem,
  DropdownMenuLabel,
  DropdownMenuTrigger,
} from "@/client/components/ui/dropdown-menu";
import { exportRows } from "@/client/lib/exportRows";
import { safeHttpUrl } from "@/shared/safe-url";
import { GetCreditsButton } from "@/client/features/billing/InsufficientCreditsError";
import type { SerpResultItem } from "@/types/keywords";
import type { KeywordResearchControllerState } from "@/client/features/keywords/page/types";
import { Spinner, Favicon } from "@/client/components/optic";

/** The top organic results for the keyword in the overview. */
export function SerpColumn({
  controller,
}: {
  controller: KeywordResearchControllerState;
}) {
  const { t } = useLocale();
  const {
    serpResults: items,
    activeSerpKeyword: keyword,
    serpLoading: loading,
    serpLoadingMore: loadingMore,
    canLoadMoreSerp: canLoadMore,
    serpError: error,
    serpOutOfCredits: outOfCredits,
    retrySerp,
    serpRetrying: retrying,
    deepFetchFailed,
    serpPage: page,
    SERP_PAGE_SIZE: pageSize,
    setSerpPage,
  } = controller;
  const totalPages = Math.max(1, Math.ceil(items.length / pageSize));
  const pageItems = items.slice(page * pageSize, (page + 1) * pageSize);
  const hasItems = !loading && items.length > 0;
  // Fade the list's last row while more of it is below, so it reads as scrollable.
  const bodyRef = useRef<HTMLDivElement>(null);
  const [more, setMore] = useState(false);
  const syncMore = useCallback(() => {
    const el = bodyRef.current;
    if (el) setMore(el.scrollTop + el.clientHeight < el.scrollHeight - 2);
  }, []);
  useEffect(() => {
    const el = bodyRef.current;
    if (!el) return;
    syncMore();
    const resize = new ResizeObserver(syncMore);
    resize.observe(el);
    if (el.firstElementChild) resize.observe(el.firstElementChild);
    return () => resize.disconnect();
  }, [syncMore, page, items.length, loading]);
  const waiting = loading || (pageItems.length === 0 && loadingMore);

  return (
    <section
      className="o-serp"
      aria-labelledby="serp-title"
      aria-busy={waiting || undefined}
    >
      <div className="o-sub-head">
        <h3 className="o-sub-title" id="serp-title">
          {t("Top results", "排名靠前的结果")}
          {hasItems ? (
            <span className="o-hint o-tnum">{items.length} organic</span>
          ) : null}
        </h3>
        {hasItems ? (
          <DropdownMenu>
            <DropdownMenuTrigger
              render={
                <button
                  type="button"
                  className="o-btn o-btn-quiet o-sm o-icon-btn"
                  aria-label={t("Export top results", "导出排名靠前的结果")}
                />
              }
            >
              <DownloadSimpleIcon aria-hidden />
            </DropdownMenuTrigger>
            <DropdownMenuContent align="end" className="w-56 p-1.5">
              <DropdownMenuGroup>
                <DropdownMenuLabel>
                  {t("Export", "导出")} {items.length} results for “{keyword}”
                </DropdownMenuLabel>
                {(["csv", "sheets"] as const).map((format) => (
                  <DropdownMenuItem
                    key={format}
                    onClick={() =>
                      void exportRows({
                        format,
                        feature: "serp_analysis",
                        headers: ["Rank", "Title", "URL", "Domain"],
                        rows: items.map((item) => [
                          item.rank,
                          item.title ?? "",
                          item.url,
                          item.domain,
                        ]),
                        filename: "serp-analysis",
                      })
                    }
                  >
                    {format === "csv"
                      ? t("Download CSV", "下载 CSV")
                      : t("Open in Google Sheets", "在 Google 表格中打开")}
                  </DropdownMenuItem>
                ))}
              </DropdownMenuGroup>
            </DropdownMenuContent>
          </DropdownMenu>
        ) : null}
      </div>

      <div
        ref={bodyRef}
        className="o-serp-body"
        aria-live="polite"
        data-more={more ? "" : undefined}
        onScroll={syncMore}
      >
        {error && !hasItems ? (
          <SerpProblem
            error={error}
            outOfCredits={outOfCredits}
            deepFetchFailed={deepFetchFailed}
            retrying={retrying}
            onRetry={retrySerp}
          />
        ) : waiting ? (
          <SerpWaiting deep={loadingMore} />
        ) : items.length === 0 ? (
          <div className="o-msg o-compact">
            <h3>{t("No results to show yet", "暂无结果")}</h3>
            <p>
              {keyword
                ? t(
                    "Google returned no organic results for this keyword.",
                    "Google 没有返回此关键词的自然搜索结果。",
                  )
                : t(
                    "Pick a keyword to see who ranks for it.",
                    "选择关键词以查看排名结果。",
                  )}
            </p>
          </div>
        ) : (
          <>
            {error ? (
              <div className="o-error-strip" style={{ margin: "0 0 8px" }}>
                <WarningIcon aria-hidden />
                <span>{error}</span>
                <button
                  type="button"
                  className="o-btn o-btn-secondary o-sm"
                  onClick={retrySerp}
                  disabled={retrying}
                >
                  {deepFetchFailed
                    ? t("Show top results", "显示排名靠前的结果")
                    : t("Retry", "重试")}
                </button>
              </div>
            ) : null}
            <ol className="o-serp-list">
              {pageItems.map((item) => (
                <li key={`${item.rank}-${item.url}`}>
                  <SerpRow item={item} />
                </li>
              ))}
            </ol>
          </>
        )}
      </div>

      {hasItems && (totalPages > 1 || canLoadMore) ? (
        <div className="o-serp-foot">
          <span className="o-tnum">
            {page * pageSize + 1}–
            {Math.min(items.length, (page + 1) * pageSize)} of {items.length}
          </span>
          <div className="o-pager">
            {totalPages > 1 ? (
              <button
                type="button"
                className="o-btn o-btn-quiet o-sm o-icon-btn"
                aria-label={t("Previous results", "上一组结果")}
                disabled={page === 0}
                onClick={() => setSerpPage(page - 1)}
              >
                <CaretLeftIcon aria-hidden />
              </button>
            ) : null}
            {page + 1 < totalPages ? (
              <button
                type="button"
                className="o-btn o-btn-quiet o-sm o-icon-btn"
                aria-label={t("Next results", "下一组结果")}
                onClick={() => setSerpPage(page + 1)}
              >
                <CaretRightIcon aria-hidden />
              </button>
            ) : canLoadMore ? (
              // Past the loaded results, a deeper crawl is a new paid fetch. Say so.
              <button
                type="button"
                className="o-btn o-btn-secondary o-sm"
                disabled={loadingMore}
                onClick={() => setSerpPage(page + 1)}
                title={t(
                  "Fetches the top 100 results: a new, larger request that uses more credits.",
                  "获取排名前 100 的结果。查询范围更大，会消耗更多积分。",
                )}
              >
                {loadingMore ? <Spinner size="xs" /> : null}
                {t("Load top 100", "加载前 100 名")}
              </button>
            ) : (
              <button
                type="button"
                className="o-btn o-btn-quiet o-sm o-icon-btn"
                aria-label={t("Next results", "下一组结果")}
                disabled
              >
                <CaretRightIcon aria-hidden />
              </button>
            )}
          </div>
        </div>
      ) : null}
    </section>
  );
}

function SerpRow({ item }: { item: SerpResultItem }) {
  // Provider URLs are untrusted: only http(s) links become clickable.
  const safeUrl = safeHttpUrl(item.url);
  const domain = item.domain.replace(/^www\./, "");
  const pageTitle = item.title?.trim() ?? "";
  // The site leads, since "who ranks" is what you scan for; the page title
  // follows, muted. Without a site name the title takes the lead.
  const content = (
    <>
      <span className="o-pos">{item.rank}</span>
      <Favicon domain={domain} letter={(domain || pageTitle).charAt(0)} />
      <span className="o-url">
        {domain || pageTitle || item.url}
        {domain && pageTitle ? <span>{pageTitle}</span> : null}
      </span>
      <ArrowSquareOutIcon className="o-ext" aria-hidden />
    </>
  );
  const tooltip = [pageTitle, domain].filter(Boolean).join("\n") || item.url;
  return safeUrl ? (
    <a
      className="o-serp-row"
      href={safeUrl}
      target="_blank"
      rel="noopener noreferrer"
      title={tooltip}
    >
      {content}
    </a>
  ) : (
    <div className="o-serp-row" title={tooltip}>
      {content}
    </div>
  );
}

/** The site's favicon over its first letter, which shows if the icon can't load. */
function SerpWaiting({ deep }: { deep: boolean }) {
  const { t } = useLocale();
  return (
    <div role="status">
      <div className="o-serp-wait">
        <Spinner />
        <p>
          {deep
            ? t(
                "Fetching the top 100 results. This can take up to a minute.",
                "正在获取排名前 100 的结果，可能需要一分钟。",
              )
            : t(
                "Fetching live search results. This can take up to a minute.",
                "正在获取实时搜索结果，可能需要一分钟。",
              )}
        </p>
      </div>
      {[64, 48, 72, 40, 56, 68, 44, 60].map((width, index) => (
        <div key={index} className="o-serp-ghost" aria-hidden>
          <span className="o-ghost" style={{ width: 12, marginLeft: "auto" }} />
          <span className="o-ghost" style={{ width: 16, height: 16 }} />
          <span className="o-ghost" style={{ width: `${width}%` }} />
        </div>
      ))}
    </div>
  );
}

function SerpProblem({
  error,
  outOfCredits,
  deepFetchFailed,
  retrying,
  onRetry,
}: {
  error: string;
  outOfCredits: boolean;
  deepFetchFailed: boolean;
  retrying: boolean;
  onRetry: () => void;
}) {
  const { t } = useLocale();
  return (
    <div className="o-msg o-compact" role="alert">
      <span className={outOfCredits ? "o-ic o-warn" : "o-ic o-bad"}>
        <WarningIcon aria-hidden />
      </span>
      <h3>
        {outOfCredits
          ? t("You're out of credits", "积分不足")
          : t("Couldn't load search results", "无法加载搜索结果")}
      </h3>
      <p>{error}</p>
      <div className="o-actions">
        {outOfCredits ? <GetCreditsButton /> : null}
        {deepFetchFailed || !outOfCredits ? (
          <button
            type="button"
            className="o-btn o-btn-secondary o-sm"
            onClick={onRetry}
            disabled={retrying}
          >
            {retrying ? <Spinner size="xs" /> : null}
            {deepFetchFailed
              ? t("Show top results", "显示排名靠前的结果")
              : t("Try again", "重试")}
          </button>
        ) : null}
      </div>
    </div>
  );
}
